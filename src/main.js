import '@fontsource/fraunces/latin-400.css';
import '@fontsource/fraunces/latin-400-italic.css';
import '@fontsource/fraunces/latin-500.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import './style.css';
import './bunny-3d.css';
import './gift-form.css';
import { sound } from './sound.js';
import { demoGifts } from './demo-gifts.js';

const $ = selector => document.querySelector(selector);
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const icons = {
  bow: '<path d="M12 12C7 3 1 4 3 9c1 3 6 4 9 3Zm0 0c5-9 11-8 9-3-1 3-6 4-9 3Zm0 0-5 8m5-8 5 8"/>',
  gift: '<path d="M4 10h16v11H4zM3 6h18v4H3zM12 6v15M12 6C4 7 5 0 9 3l3 3Zm0 0c8 1 7-6 3-3l-3 3Z"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  star: '<path d="m12 2 2.6 6.9L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-3.1Z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  sound: '<path d="M11 4 5 9H2v6h3l6 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
  check: '<path d="m5 12 4 4L20 5"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  dinner: '<path d="M4 2v7m3-7v7M2 2v5a3 3 0 0 0 6 0V2M5 10v12M20 2v20m0-20c-5 3-5 10 0 10"/><circle cx="13" cy="12" r="4"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.gift}</svg>`;
const ornament = `<div class="ornament" aria-hidden="true"><span></span>${icon('bow')}<span></span></div>`;
const types = { treat: { name: 'A little treat', short: 'A treat', icon: 'heart', title: 'Dinner on me', placeholder: 'Your favourite place. My treat.', note: 'A promise to make a lovely memory together.' }, card: { name: 'A gift card', short: 'Gift card', icon: 'card', title: 'A little shopping spree', placeholder: 'Something you love, just because.', note: 'Wrap a gift card you have already purchased.' }, digital: { name: 'Something digital', short: 'Digital', icon: 'star', title: 'Made just for you', placeholder: 'I made you a little something.', note: 'A playlist, video, photo album, artwork, or ticket link.' }, physical: { name: 'A real-life present', short: 'A present', icon: 'gift', title: 'A surprise is waiting', placeholder: 'Look under the tree. The little red one is yours.', note: 'Reveal the present and tell them where to find it.' } };
let stage = 'home', mood = 'curious', demo = false, currentGift, currentId, unlock, busy = false, hintVisible = false, wrongCount = 0, revealTimer;
let draft = { type: 'treat', title: '', message: '', from: '', to: '', question: '', answer: '', hint: '', code: '', url: '' };
let bunny3d;
const examples = __LOCAL_DEMOS__ ? demoGifts : [];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

$('#app').innerHTML = `
  <div class="room" aria-hidden="true"></div><div class="vignette" aria-hidden="true"></div>
  <div class="snow" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 31 + 8) % 100}%;--delay:-${i * 1.1}s;--duration:${12 + i % 9}s;--size:${2 + i % 3}px"></i>`).join('')}</div>
  <header><a class="wordmark" href="/" aria-label="Little Secret home"><span class="brand-bow">${icon('bow')}</span> little secret<span class="brand-dot">.</span></a><button class="sound-toggle" id="sound" aria-label="${sound.enabled ? 'Mute sound' : 'Enable sound'}" aria-pressed="${sound.enabled}">${icon(sound.enabled ? 'sound' : 'mute')}<span>Sound ${sound.enabled ? 'on' : 'off'}</span></button></header>
  <main id="main" data-stage="home">
    <div class="theatre" id="theatre">
      <div class="ground-shadow"></div><div class="warm-glow"></div>
      <button class="bunny" id="bunny" aria-label="Give the bunny a little hello"><span class="bunny-sprite pose-curious"></span><span class="bunny-sprite pose-no"></span><span class="bunny-sprite pose-joy"></span><span class="bunny-sprite pose-sad"></span></button>
      <div class="bunny-bubble" id="bunny-bubble" role="status"></div>
      <div class="parcel" id="parcel"><div class="light-beam"></div><div class="parcel-base parcel-part"></div><div class="rising-note">${icon('heart')}<span>For you</span></div><div class="parcel-lid parcel-part"></div><button class="parcel-bow parcel-part" id="bow" aria-label="Give the gift a little shake"></button><div class="tiny-tag" id="tiny-tag">a little<br>something ♡</div></div>
      <div class="sparkles" id="sparkles" aria-hidden="true"></div><div class="scene-caption" id="scene-caption">Keeper of very lovely secrets.</div>
    </div>
    <section class="story" id="story" aria-live="polite" aria-atomic="false"></section>
  </main>
  <footer><span>A little thought goes a long way.</span><button id="about" class="text-button">How it works ${icon('arrow')}</button></footer>
  <div id="toast" class="toast" role="status"></div>
  <dialog id="about-dialog"><button class="dialog-close" aria-label="Close">×</button><p class="eyebrow">THE LITTLE SECRET</p><h2>Wrap a gift<br>in a memory.</h2><ol><li><b>Choose a surprise.</b> A personal treat, a gift card you own, a digital link, or a real-life present.</li><li><b>Ask your person a question.</b> A shared memory makes the best key. Add a hint if they might need one.</li><li><b>Send the link.</b> Our bunny keeps the surprise tucked away until they answer correctly.</li></ol><p class="small-print">Gift cards are supplied by the sender. Personal treats and physical gifts are fulfilled by the sender. Keep your gift link between you and your person.</p><button class="ribbon-button dialog-done">Lovely. Let’s go ${icon('heart')}</button></dialog>`;

function action(label, id, secondary = false, extra = '') { return `<button class="${secondary ? 'text-button' : 'ribbon-button'}" ${id ? `id="${id}"` : ''} ${extra}>${label}${icon(secondary ? 'arrow' : 'star')}</button>`; }
function title(eyebrow, heading, description = '') { return `<p class="eyebrow">${eyebrow}</p><h1 tabindex="-1">${heading.replaceAll('<br>', '<span class="heading-break"> </span>')}</h1>${ornament}${description ? `<p class="intro">${description}</p>` : ''}`; }
function field(label, name, placeholder = '', options = {}) {
  const value = draft[name];
  return `<label class="field ${options.class || ''}"><span>${label}</span>${options.area ? `<textarea name="${name}" placeholder="${escape(placeholder)}" maxlength="${options.max || 500}" ${options.required === false ? '' : 'required'} rows="2">${escape(value)}</textarea>` : `<input name="${name}" type="${options.type || 'text'}" value="${escape(value)}" placeholder="${escape(placeholder)}" maxlength="${options.max || 70}" ${options.required === false ? '' : 'required'} autocomplete="off"/>`}</label>`;
}
function setMood(value) { mood = value; $('#bunny').dataset.mood = value; bunny3d?.setMood(value, stage); }
function setStage(value, focus = true) {
  clearTimeout(revealTimer); stage = value; busy = false;
  $('#main').dataset.stage = value;
  $('#parcel').classList.remove('opening', 'opened');
  $('#bunny').classList.remove('shake-no', 'happy-hop');
  $('#bow').setAttribute('aria-label', value === 'correct' ? 'Pull the ribbon to unwrap your gift' : 'Give the gift a little shake');
  setMood(['correct', 'reveal', 'share'].includes(value) ? 'joy' : value === 'wrong' ? 'sad' : 'curious');
  const creator = ['create', 'question', 'share'].includes(stage);
  $('#scene-caption').textContent = stage === 'correct' ? 'Go on. Pull the ribbon.' : stage === 'reveal' ? 'Some things are worth a little guessing.' : creator ? 'Your secret is safe with me.' : 'Keeper of very lovely secrets.';
  $('#tiny-tag').innerHTML = currentGift && !creator && stage !== 'home' ? `for<br><b>${escape(currentGift.to)}</b>` : 'a little<br>something ♡';
  render({ animate: true });
  if (focus && stage !== 'opening') requestAnimationFrame(() => { $('#story h1')?.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); });
}
function render({ animate = false } = {}) {
  let html = '';
  if (stage === 'home') html = `<div class="home-copy">${title('DELIVERED WITH A LITTLE MAGIC', 'A little secret.<br>A lovely <em>surprise.</em>', 'A gift. A question only they would know.<br>And a bunny who won’t tell a soul.')}<div class="home-actions">${action('Make someone smile', 'create')}${__LOCAL_DEMOS__ ? action('Try three example gifts', 'demo', true) : ''}</div><div class="home-footnote">${icon('heart')} Made for your favourite people.</div></div>`;
  if (__LOCAL_DEMOS__ && stage === 'examples') html = `${title('THREE LOCAL EXAMPLES', 'Pick a little<br><em>surprise.</em>', 'Try the question, or go straight to the unwrapping.')}<div class="example-gifts">${examples.map((gift, i) => `<button class="paper example-gift" data-example="${gift.id}" aria-label="Try ${escape(gift.label.toLowerCase())}"><span class="example-stamp">${icon(types[gift.type].icon)}</span><span><small>0${i + 1} · ${escape(types[gift.type].short)}</small><strong>${escape(gift.label)}</strong><span>${escape(gift.description)}</span></span>${icon('arrow')}</button>`).join('')}</div><p class="examples-note">Preview gifts only. The gift card has no monetary value.</p><button class="back-link" id="home">${icon('back')} Back to the bunny</button>`;
  if (stage === 'create') html = `${title('01 / THE SURPRISE', 'What’s in<br>your <em>heart?</em>')}<form id="gift-form" class="paper creator-paper"><div class="gift-types" role="group" aria-label="Gift type">${Object.entries(types).map(([key, type]) => `<button type="button" class="gift-type ${draft.type === key ? 'selected' : ''}" data-type="${key}" aria-pressed="${draft.type === key}">${icon(type.icon)}<span>${type.short}</span></button>`).join('')}</div><p class="type-note">${types[draft.type].note}</p>${field('Give it a name', 'title', types[draft.type].title)}${field(draft.type === 'physical' ? 'The surprise & where to find it' : 'Your little note', 'message', types[draft.type].placeholder, { area: true })}<div class="gift-extra ${draft.type === 'card' ? 'is-visible' : ''}" data-extra="code"><div>${field('Gift card code', 'code', 'Your purchased code', { max: 250, required: false })}</div></div><div class="gift-extra ${['card', 'digital'].includes(draft.type) ? 'is-visible' : ''}" data-extra="url"><div>${field(draft.type === 'card' ? 'Or a redemption link' : 'Link to their surprise', 'url', 'https://…', { type: 'url', max: 1500, required: draft.type === 'digital' })}</div></div><p class="form-error" role="alert"></p>${action('Add a little mystery', '', false, 'type="submit"')}</form><button class="back-link" id="home">${icon('back')} Back to the bunny</button>`;
  if (stage === 'question') html = `${title('02 / THE LITTLE SECRET', 'Only <em>they</em><br>would know.')}<form id="question-form" class="paper creator-paper"><div class="name-fields">${field('To', 'to', 'Their name', { max: 40 })}${field('With love, from', 'from', 'Your name', { max: 40 })}</div>${field('Your question', 'question', 'What do I always order?', { max: 160 })}${field('The secret answer', 'answer', 'Hot chocolate', { max: 160 })}<p class="private-note">${icon('lock')} Just between you and the bunny. Capitals don’t matter.</p><details ${draft.hint ? 'open' : ''}><summary>Add a helpful hint <span>optional</span></summary>${field('A little nudge', 'hint', 'Think warm, chocolatey, and marshmallows…', { required: false, max: 160 })}</details><p class="form-error" role="alert"></p>${action('Wrap it with love', '', false, 'type="submit"')}</form><button class="back-link" id="back-create">${icon('back')} Back to your gift</button>`;
  if (stage === 'share') html = `${title('SEALED WITH A LITTLE LOVE', `Ready for<br><em>${escape(draft.to)}.</em>`, 'One lovely surprise. One little link.')}<div class="paper share-paper"><span class="postmark">BUNNY POST<br>♡<br>SPECIAL DELIVERY</span><p class="paper-kicker">TO ${escape(draft.to).toUpperCase()}</p><p class="handwritten">Something wonderful<br>is waiting for you.</p><label class="link-label" for="share-link">Your private gift link</label><div class="copy-field"><input id="share-link" readonly value="${escape(`${location.origin}/?gift=${currentId}`)}" aria-label="Gift link"/><button id="copy" aria-label="Copy gift link">${icon('copy')}</button></div>${action('Share their surprise', 'share-link-button')}<button class="text-button dark" id="preview">Preview their surprise ${icon('arrow')}</button></div><button class="back-link" id="another">${icon('heart')} Make another little gift</button>`;
  if (stage === 'arrival') html = `${demo ? '<div class="demo-label">A little preview · For Sam, from Maya</div>' : ''}${title('SPECIAL DELIVERY', 'Psst…<br>this one’s <em>for you.</em>', 'Someone has left a little happiness<br>in the bunny’s care.')}<div class="paper recipient-tag"><div class="tag-hole"></div><p>To <strong>${escape(currentGift.to)}</strong></p><p class="from-line">with love, ${escape(currentGift.from)}</p></div>${action('Meet your surprise', 'meet')}${demo ? '<button class="back-link" id="home">Back to make a gift</button>' : ''}`;
  if (stage === 'answer' || stage === 'wrong') html = `${title(stage === 'wrong' ? 'A LITTLE NUDGE, NOT A NO' : `A SECRET FROM ${escape(currentGift.from).toUpperCase()}`, stage === 'wrong' ? 'Mmm…<br><em>not quite!</em>' : 'One little<br><em>question…</em>', stage === 'wrong' ? 'Your surprise is still safe. Have another go.' : 'You know this one. The bunny believes in you.')}<form id="answer-form" class="paper answer-paper"><div class="holly" aria-hidden="true">❧ <span>●</span> ❧</div><label for="answer-input" class="the-question">${escape(currentGift.question)}</label><div class="answer-line"><input id="answer-input" name="answer" placeholder="Your answer…" autocomplete="off" required maxlength="160" aria-describedby="answer-help"/><span aria-hidden="true">♡</span></div><p id="answer-help" class="answer-help">${stage === 'wrong' ? 'Take your time. There’s no rush.' : 'A shared memory makes the loveliest key.'}</p><p class="form-error" role="alert"></p>${action(stage === 'wrong' ? 'Let’s try again' : 'Tell the bunny', '', false, 'type="submit"')}${currentGift.hint ? `<button type="button" class="text-button dark hint-button" id="hint">${hintVisible ? 'A little hint' : 'Need a tiny hint?'} ${icon('star')}</button>${hintVisible ? `<p class="hint-text">${escape(currentGift.hint)}</p>` : ''}` : ''}</form>${demo ? '<p class="demo-answer">Just exploring? The answer is <b>Hot chocolate</b>.</p>' : ''}`;
  if (stage === 'correct') html = `${title('THAT’S THE ONE!', 'You<br><em>remembered!</em>', 'The best gifts start with a little connection.')}<div class="correct-seal">${icon('check')}<span>A secret shared. A surprise unlocked.</span></div>${action('Let’s open it', 'unwrap')}<p class="under-button">Or tap the bow. It’s yours to untie.</p>`;
  if (stage === 'opening') html = `<div class="opening-copy">${title('JUST FOR YOU', 'A little<br><em>magic…</em>')}<p class="intro">Some surprises are worth slowing down for.</p></div>`;
  if (stage === 'reveal') html = `${demo ? '<div class="demo-label">A sample surprise · no gift card or purchase</div>' : ''}<p class="eyebrow">IT WAS ALWAYS MEANT FOR YOU</p><div class="paper invitation"><div class="invitation-border"><p class="paper-kicker">A LITTLE SOMETHING FOR ${escape(currentGift.to).toUpperCase()}</p><div class="invitation-icon">${icon(currentGift.type === 'treat' ? 'dinner' : types[currentGift.type].icon)}</div><h1 tabindex="-1">${escape(currentGift.title)}</h1>${ornament}<p class="gift-message">${escape(currentGift.message).replace(/\n/g, '<br>')}</p>${currentGift.code ? `<div class="gift-code"><span>Your gift code</span><button id="copy-code" title="Copy gift code">${escape(currentGift.code)} ${icon('copy')}</button></div>` : ''}<p class="signature">With love, ${escape(currentGift.from)}</p><div class="seal-heart">♡</div></div></div><div class="reveal-actions">${currentGift.url ? `<a class="ribbon-button" href="${escape(currentGift.url)}" target="_blank" rel="noopener noreferrer">${currentGift.type === 'card' ? 'Open my gift card' : 'Open my surprise'}${icon('arrow')}</a>` : action('Save my invitation', 'save')}<button class="text-button" id="thank">Send a little thank-you ${icon('heart')}</button></div><button class="back-link" id="replay">Relive the little magic</button>`;
  if (stage === 'error') html = `${title('OH, LITTLE SNOWFLAKES', 'A tiny<br><em>hiccup.</em>', escape(currentGift?.error || 'We couldn’t reach this gift.'))}${action('Try the link again', 'retry')}${action('Make a little gift', 'home', true)}`;
  if (stage === 'loading') html = `${title('THE BUNNY IS ON ITS WAY', 'Fetching your<br><em>little secret…</em>')}<div class="loading-dots"><i></i><i></i><i></i></div>`;
  $('#story').innerHTML = html;
  if (__LOCAL_DEMOS__ && demo) {
    const label = $('#story .demo-label');
    if (label) label.textContent = `Local example · ${currentGift.label} · No real reward`;
    const helper = $('#story .demo-answer');
    if (helper) helper.innerHTML = `Example answer: <b>${escape(currentGift.answer)}</b>`;
    if (stage === 'arrival' || stage === 'answer' || stage === 'wrong') $('#story').insertAdjacentHTML('beforeend', `<button class="back-link demo-skip" id="demo-skip">Skip the question & see the unwrap ${icon('arrow')}</button>`);
    if (stage === 'reveal') $('#story').insertAdjacentHTML('beforeend', `<button class="text-button next-example" id="demo">Try another example ${icon('gift')}</button>`);
  }
  if (animate) { $('#story').classList.remove('enter'); void $('#story').offsetWidth; $('#story').classList.add('enter'); }
  bind();
  if (stage === 'create') syncGiftType();
  if (stage === 'reveal') $('#parcel').classList.add('opened');
}

async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers }, signal: AbortSignal.timeout(18000) });
  let result; try { result = await response.json(); } catch { throw new Error('Bunny could not reach the gift cupboard. Please try again.'); }
  if (!response.ok) throw new Error(result.error || 'Something went wrong. Please try again.');
  return result;
}
function preserve(form) { if (form) for (const [key, value] of new FormData(form)) draft[key] = value; }
function syncGiftType() {
  const form = $('#gift-form');
  if (!form) return;
  const type = types[draft.type];
  form.querySelectorAll('[data-type]').forEach(button => {
    const selected = button.dataset.type === draft.type;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', selected);
  });
  form.querySelector('.type-note').textContent = type.note;
  form.elements.title.placeholder = type.title;
  form.elements.message.placeholder = type.placeholder;
  form.elements.message.closest('label').querySelector('span').textContent = draft.type === 'physical' ? 'The surprise & where to find it' : 'Your little note';
  form.elements.url.closest('label').querySelector('span').textContent = draft.type === 'card' ? 'Or a redemption link' : 'Link to their surprise';
  form.elements.url.required = draft.type === 'digital';
  for (const name of ['code', 'url']) {
    const visible = name === 'code' ? draft.type === 'card' : ['card', 'digital'].includes(draft.type);
    const group = form.querySelector(`[data-extra="${name}"]`);
    group.classList.toggle('is-visible', visible);
    group.inert = !visible;
    group.setAttribute('aria-hidden', !visible);
    form.elements[name].disabled = !visible;
  }
  form.querySelector('.form-error').textContent = '';
}
function formError(message) { const el = $('.form-error'); if (el) el.textContent = message; else toast(message); }
function on(id, fn) { document.getElementById(id)?.addEventListener('click', fn); }
function loadingButton(form, text) { const button = form.querySelector('[type=submit]'); button.disabled = true; button.dataset.label = button.innerHTML; button.innerHTML = `<span class="button-spinner"></span>${text}`; return () => { if (button.isConnected) { button.disabled = false; button.innerHTML = button.dataset.label; } }; }
function bind() {
  on('create', () => { sound.paper(); setStage('create'); });
  on('home', home);
  if (__LOCAL_DEMOS__) {
    on('demo', () => { demo = false; currentGift = null; setStage('examples'); });
    document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
      const selected = examples.find(gift => gift.id === button.dataset.example);
      if (!selected) return;
      demo = true; currentGift = { ...selected }; currentId = null; unlock = null; hintVisible = false; wrongCount = 0;
      sound.paper(); setStage('arrival');
    }));
    on('demo-skip', () => { if (!demo) return; setStage('correct'); unwrap(); });
  }
  on('meet', () => { sound.paper(); setStage('answer'); });
  on('back-create', () => { preserve($('#question-form')); setStage('create'); });
  on('hint', () => { hintVisible = true; const answer = $('#answer-input').value; render(); $('#answer-input').value = answer; });
  document.querySelectorAll('[data-type]').forEach(button => button.addEventListener('click', () => {
    if (draft.type === button.dataset.type) return;
    preserve($('#gift-form')); draft.type = button.dataset.type; sound.paper(); syncGiftType();
  }));
  $('#gift-form')?.addEventListener('submit', event => {
    event.preventDefault(); preserve(event.currentTarget);
    if (draft.type === 'card' && !draft.code && !draft.url) return formError('Pop in your purchased gift card code or a redemption link.');
    if (draft.url && ['card', 'digital'].includes(draft.type) && !draft.url.startsWith('https://')) return formError('Use a full link starting with https://.');
    sound.paper(); setStage('question');
  });
  $('#question-form')?.addEventListener('submit', async event => {
    event.preventDefault(); if (busy) return; busy = true; preserve(event.currentTarget);
    const restore = loadingButton(event.currentTarget, 'Tying the ribbon…'); sound.wrap();
    try {
      const payload = { ...draft, code: draft.type === 'card' ? draft.code : '', url: ['card', 'digital'].includes(draft.type) ? draft.url : '' };
      const result = await api('/api/gifts', { method: 'POST', body: JSON.stringify(payload) });
      currentId = result.id; demo = false; setStage('share'); burst(18); sound.yes();
    } catch (error) { formError(error.message); } finally { busy = false; restore(); }
  });
  on('copy', () => copy(`${location.origin}/?gift=${currentId}`, 'Gift link copied. A little happiness, ready to send.'));
  on('share-link-button', async () => {
    const url = `${location.origin}/?gift=${currentId}`;
    if (navigator.share) { try { await navigator.share({ title: `A little surprise for ${draft.to}`, text: `${draft.from} has left you a little surprise. One little question first…`, url }); } catch (error) { if (error.name !== 'AbortError') await copy(url, 'Gift link copied.'); } }
    else await copy(url, 'Gift link copied. Send it to your favourite person.');
  });
  on('preview', () => { window.open(`/?gift=${currentId}`, '_blank', 'noopener'); });
  on('another', () => { draft = { type: 'treat', title: '', message: '', from: draft.from, to: '', question: '', answer: '', hint: '', code: '', url: '' }; setStage('create'); });
  $('#answer-form')?.addEventListener('submit', async event => {
    event.preventDefault(); if (busy) return; busy = true;
    const answer = $('#answer-input').value;
    const restore = loadingButton(event.currentTarget, 'A tiny moment…');
    try {
      const result = demo ? { correct: answer.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ') === currentGift.answer.toLowerCase() } : await api(`/api/gifts/${currentId}/answer`, { method: 'POST', body: JSON.stringify({ answer }) });
      if (result.correct) { unlock = result.unlock; if (!demo) sessionStorage.setItem(`gift-${currentId}`, unlock); sound.yes(); setStage('correct'); burst(16); }
      else { wrongCount++; setStage('wrong'); $('#answer-input').value = answer; sound.no(); $('#bunny').classList.remove('shake-no'); void $('#bunny').offsetWidth; $('#bunny').classList.add('shake-no'); }
    } catch (error) { formError(error.message); } finally { busy = false; restore(); }
  });
  on('unwrap', unwrap);
  on('replay', () => { setStage('correct'); });
  on('save', saveInvitation);
  on('copy-code', () => copy(currentGift.code, 'Gift code copied.'));
  on('thank', async () => {
    const text = `Thank you, ${currentGift.from}! Your “${currentGift.title}” surprise made me smile. With love, ${currentGift.to} ♡`;
    if (navigator.share) { try { await navigator.share({ title: 'A little thank-you', text }); } catch (error) { if (error.name !== 'AbortError') await copy(text, 'Thank-you copied. Send it back with a little love.'); } }
    else await copy(text, 'Thank-you copied. Send it back with a little love.');
  });
  on('retry', loadGift);
}
function home() { history.pushState({}, '', '/'); currentGift = null; currentId = null; demo = false; hintVisible = false; setStage('home'); }
async function loadGift() {
  currentId = new URLSearchParams(location.search).get('gift'); demo = false;
  setStage('loading', false);
  try {
    currentGift = await api(`/api/gifts/${currentId}`);
    unlock = sessionStorage.getItem(`gift-${currentId}`);
    if (unlock) { currentGift = { ...currentGift, ...await api(`/api/gifts/${currentId}/reveal`, { headers: { Authorization: `Bearer ${unlock}` } }) }; setStage('reveal', false); }
    else setStage('arrival', false);
  } catch (error) { currentGift = { error: error.message }; setStage('error', false); }
}
async function unwrap() {
  if (busy || stage !== 'correct') return; busy = true;
  try {
    if (!demo) currentGift = { ...currentGift, ...await api(`/api/gifts/${currentId}/reveal`, { headers: { Authorization: `Bearer ${unlock}` } }) };
    setStage('opening'); setMood('joy'); sound.reveal();
    $('#parcel').classList.add('opening'); $('#bunny').classList.add('happy-hop');
    revealTimer = setTimeout(() => burst(50), reduced ? 100 : 1200);
    setTimeout(() => { if (stage === 'opening') { setStage('reveal'); $('#bunny').classList.remove('happy-hop'); } }, reduced ? 350 : 3400);
  } catch (error) { toast(error.message); busy = false; }
}
function burst(count = 20) {
  const container = $('#sparkles'); container.innerHTML = Array.from({ length: count }, (_, i) => `<span style="--dx:${(Math.random() - .5) * 530}px;--dy:${-120 - Math.random() * 330}px;--spin:${Math.random() * 480 - 240}deg;--delay:${Math.random() * .45}s;--scale:${.4 + Math.random() * .8}">${i % 4 === 0 ? '♡' : '✦'}</span>`).join('');
}
let toastTimer, bubbleTimer;
function toast(message) { clearTimeout(toastTimer); $('#toast').textContent = message; $('#toast').classList.add('visible'); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 4400); }
async function copy(value, message) { try { await navigator.clipboard.writeText(value); toast(message); sound.yes(); } catch { if ($('#share-link')) { $('#share-link').focus(); $('#share-link').select(); toast('Select and copy your gift link.'); } else toast('Copying is unavailable in this browser. Try the share menu.'); } }
function petBunny() {
  sound.pet(); $('#bunny').classList.remove('pet'); void $('#bunny').offsetWidth; $('#bunny').classList.add('pet');
  setMood('no'); $('#bunny-bubble').textContent = ['Oh, hello there ♡', 'My lips are sealed.', 'A little love, all wrapped up.'][Math.floor(Math.random() * 3)]; $('#bunny-bubble').classList.add('visible');
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { $('#bunny-bubble').classList.remove('visible'); setMood(['correct', 'reveal', 'opening', 'share'].includes(stage) ? 'joy' : stage === 'wrong' ? 'sad' : 'curious'); $('#bunny').classList.remove('pet'); }, 1700);
}
on('bunny', petBunny);
on('bow', () => { if (stage === 'correct') unwrap(); else if (!['opening', 'reveal'].includes(stage)) { sound.paper(); $('#parcel').classList.remove('wiggle'); void $('#parcel').offsetWidth; $('#parcel').classList.add('wiggle'); if (stage === 'answer' || stage === 'wrong') toast('One little answer, then it’s all yours.'); } });
on('sound', () => { sound.toggle(); $('#sound').innerHTML = `${icon(sound.enabled ? 'sound' : 'mute')}<span>Sound ${sound.enabled ? 'on' : 'off'}</span>`; $('#sound').setAttribute('aria-label', sound.enabled ? 'Mute sound' : 'Enable sound'); $('#sound').setAttribute('aria-pressed', sound.enabled); });
on('about', () => $('#about-dialog').showModal());
$('.dialog-close').addEventListener('click', () => $('#about-dialog').close());
$('.dialog-done').addEventListener('click', () => $('#about-dialog').close());
$('#about-dialog').addEventListener('click', event => { if (event.target === event.currentTarget) $('#about-dialog').close(); });
document.addEventListener('click', event => { if (event.target.closest('button,a') && !event.target.closest('#sound,#bunny,#bow')) sound.click(); });
document.addEventListener('pointermove', event => { if (!reduced && event.pointerType === 'mouse') { $('#theatre').style.setProperty('--look-x', `${(event.clientX / innerWidth - .5) * 7}px`); $('#theatre').style.setProperty('--look-y', `${(event.clientY / innerHeight - .5) * 4}px`); } });
window.addEventListener('popstate', () => new URLSearchParams(location.search).has('gift') ? loadGift() : setStage('home'));

function saveInvitation() {
  const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 1500;
  const c = canvas.getContext('2d');
  c.fillStyle = '#f8eedc'; c.fillRect(0, 0, 1200, 1500); c.strokeStyle = '#b69660'; c.lineWidth = 3; c.strokeRect(65, 65, 1070, 1370); c.lineWidth = 1; c.strokeRect(79, 79, 1042, 1342);
  c.textAlign = 'center'; c.fillStyle = '#8d3340'; c.font = '32px "DM Sans", sans-serif'; c.fillText(`A LITTLE SOMETHING FOR ${currentGift.to.toUpperCase()}`, 600, 215, 950);
  c.font = '100px Georgia'; c.fillText('♡', 600, 365);
  const wrap = (text, y, font, lineHeight, width = 900) => { c.font = font; for (const paragraph of text.split('\n')) { let line = ''; for (const word of paragraph.split(' ')) { const trial = `${line} ${word}`.trim(); if (line && c.measureText(trial).width > width) { c.fillText(line, 600, y, width); y += lineHeight; line = word; } else line = trial; } c.fillText(line, 600, y, width); y += lineHeight; } return y; };
  let y = wrap(currentGift.title, 510, '64px Fraunces, Georgia', 80);
  c.fillStyle = '#6c4b3e'; y = wrap(currentGift.message, y + 70, '34px Fraunces, Georgia', 50);
  if (currentGift.code) y = wrap(`Gift code: ${currentGift.code}`, y + 40, '26px monospace', 40);
  c.font = 'italic 38px Fraunces, Georgia'; c.fillText(`With love, ${currentGift.from}`, 600, Math.max(y + 80, 1130), 900);
  c.font = '26px Fraunces, Georgia'; c.fillText('little secret.   ·   a gift worth guessing', 600, 1350);
  canvas.toBlob(blob => { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.download = 'a-little-surprise.png'; a.href = url; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000); toast('Your invitation is ready to keep.'); }, 'image/png');
}

history.scrollRestoration = 'manual';
if (new URLSearchParams(location.search).has('gift')) loadGift(); else setStage('home', false);
requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));

// Keep the illustrated character visible until the real Meshy character is ready.
async function initBunny3d() {
  if (new URLSearchParams(location.search).get('bunny') === 'illustrated') return;
  try {
    const { createBunny } = await import('./bunny-3d.js');
    bunny3d = await createBunny($('#bunny'), { reduced, onFailure: () => toast('The illustrated bunny is keeping your gift safe.') });
    bunny3d.setMood(mood, stage);
    bunny3d.setEnabled(true);
    if (__LOCAL_DEMOS__) {
      $('footer').insertAdjacentHTML('beforeend', '<button class="bunny-version" id="bunny-version" aria-pressed="true">Compare illustrated bunny</button>');
      on('bunny-version', () => {
        const enabled = !$('#bunny').classList.contains('has-3d');
        bunny3d.setEnabled(enabled);
        $('#bunny-version').setAttribute('aria-pressed', enabled);
        $('#bunny-version').textContent = enabled ? 'Compare illustrated bunny' : 'Back to 3D bunny';
      });
    }
  } catch (error) { console.warn('Keeping the illustrated bunny:', error); }
}
initBunny3d();

