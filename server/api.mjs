import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { getStore } from '@netlify/blobs';

const token = () => randomBytes(24).toString('base64url');
export const normalizeAnswer = value => value.normalize('NFKC').trim().toLocaleLowerCase('en').replace(/\s+/g, ' ');
const digest = (answer, salt) => scryptSync(normalizeAnswer(answer), salt, 32).toString('hex');
const safeEqual = (a, b) => typeof a === 'string' && Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const json = (value, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const field = (body, name, max, required = true) => {
  const value = body[name];
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw fail(`Please check ${name.replace(/([A-Z])/g, ' $1').toLowerCase()}.`);
  return value.trim();
};
export function validateGift(body) {
  if (!body || Array.isArray(body) || typeof body !== 'object') throw fail('Please fill in your gift.');
  const type = field(body, 'type', 20);
  if (!['treat', 'card', 'digital', 'physical'].includes(type)) throw fail('Choose a gift type.');
  const gift = { type, title: field(body, 'title', 70), message: field(body, 'message', 500), from: field(body, 'from', 40), to: field(body, 'to', 40), question: field(body, 'question', 160), answer: field(body, 'answer', 160), hint: field(body, 'hint', 160, false), code: field(body, 'code', 250, false), url: field(body, 'url', 1500, false) };
  if (gift.url) {
    let url; try { url = new URL(gift.url); } catch { throw fail('Add a full https:// link.'); }
    if (url.protocol !== 'https:' || url.username || url.password) throw fail('Gift links must start with https://.');
  }
  if (type === 'card' && !gift.code && !gift.url) throw fail('Add your purchased gift card code or redemption link.');
  if (type === 'digital' && !gift.url) throw fail('Add the link to your digital surprise.');
  return gift;
}

export function fileStore(directory = resolve('.data/gifts')) {
  return {
    async get(key) { try { return JSON.parse(await readFile(resolve(directory, `${key}.json`), 'utf8')); } catch (error) { if (error.code === 'ENOENT') return null; throw error; } },
    async set(key, value) { await mkdir(directory, { recursive: true }); await writeFile(resolve(directory, `${key}.json`), JSON.stringify(value), { flag: 'wx', mode: 0o600 }); },
  };
}
function durableStore() {
  if (!process.env.NETLIFY && !process.env.NETLIFY_BLOBS_CONTEXT) return fileStore();
  // Immutable gift documents; no counters, balances, or redemption transactions.
  const context = process.env.CONTEXT === 'production' ? 'production' : (process.env.BRANCH || process.env.CONTEXT || 'preview').replace(/[^a-zA-Z0-9-]/g, '-').slice(0, 35);
  const store = getStore({ name: `little-secret-${context}`, consistency: 'strong' });
  return { get: key => store.get(key, { type: 'json' }), set: (key, value) => store.setJSON(key, value, { onlyIfNew: true }) };
}
export function createHandler(storage, { rateLimit = true } = {}) {
  let store = storage;
  const attempts = new Map();
  function throttle(key, max) {
    if (!rateLimit) return;
    const now = Date.now();
    if (attempts.size > 3000) for (const [k, v] of attempts) if (v.until < now) attempts.delete(k);
    const value = attempts.get(key);
    if (!value || value.until < now) { attempts.set(key, { count: 1, until: now + 60000 }); return; }
    if (++value.count > max) throw fail('Bunny needs a little breather. Try again in a minute.', 429);
  }
  return async (request, context = {}) => {
    try {
      const url = new URL(context.url || request.url);
      const ip = context.ip || 'local';
      if (request.method === 'POST') {
        const origin = request.headers.get('origin');
        const allowedOrigins = new Set([url.origin]);
        // Netlify Dev forwards to an ephemeral loopback origin; site.url retains its public origin.
        if (context.site?.url) allowedOrigins.add(new URL(context.site.url).origin);
        if (origin && !allowedOrigins.has(origin)) throw fail('Please open the original gift link.', 403);
        if (!request.headers.get('content-type')?.includes('application/json')) throw fail('Expected a gift request.', 415);
      }
      if (url.pathname === '/api/health') return json({ ok: true });
      const readBody = async () => {
        if (Number(request.headers.get('content-length')) > 12000) throw fail('That message is a little too long.', 413);
        const reader = request.body?.getReader();
        let bytes = 0, pieces = [];
        if (!reader) throw fail('Missing your message.');
        while (true) { const { value, done } = await reader.read(); if (done) break; bytes += value.length; if (bytes > 12000) { await reader.cancel(); throw fail('That message is a little too long.', 413); } pieces.push(value); }
        try { return JSON.parse(Buffer.concat(pieces).toString()); } catch { throw fail('Bunny could not read that message.'); }
      };
      if (url.pathname === '/api/gifts' && request.method === 'POST') {
        throttle(`create:${ip}`, 12);
        const gift = validateGift(await readBody());
        const id = token(), salt = token(), unlock = token();
        const { answer, ...document } = gift;
        const saved = { ...document, id, salt, answerHash: digest(answer, salt), unlock, createdAt: new Date().toISOString() };
        store ||= durableStore();
        await store.set(id, saved);
        return json({ id }, 201);
      }
      const match = url.pathname.match(/^\/api\/gifts\/([a-zA-Z0-9_-]{32})(?:\/(answer|reveal))?$/);
      if (!match) return json({ error: 'This little gift could not be found.' }, 404);
      const [, id, action] = match;
      store ||= durableStore();
      const gift = await store.get(id);
      if (!gift) return json({ error: 'This gift link is missing or no longer available. Ask the sender for their link again.' }, 404);
      if (!action && request.method === 'GET') return json({ id, to: gift.to, from: gift.from, question: gift.question, hint: gift.hint });
      if (action === 'answer' && request.method === 'POST') {
        throttle(`guess:${ip}:${id}`, 15);
        const body = await readBody();
        const answer = field(body || {}, 'answer', 160);
        if (!safeEqual(digest(answer, gift.salt), gift.answerHash)) return json({ correct: false });
        return json({ correct: true, unlock: gift.unlock });
      }
      if (action === 'reveal' && request.method === 'GET') {
        if (!safeEqual(request.headers.get('authorization')?.replace(/^Bearer /, ''), gift.unlock)) return json({ error: 'One little question first.' }, 403);
        const { type, title, message, from, to, code, url: giftUrl } = gift;
        return json({ type, title, message, from, to, code, url: giftUrl });
      }
      return json({ error: 'Bunny does not know that action.' }, 405);
    } catch (error) {
      if (!error.status) console.error('Gift storage request failed:', error.name, error.message);
      return json({ error: error.status ? error.message : 'Bunny could not reach the gift cupboard. Please try again.' }, error.status || 503);
    }
  };
}
export default createHandler();
