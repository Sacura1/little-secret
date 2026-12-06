import assert from 'node:assert/strict';
const base = process.argv[2] || 'http://localhost:8888';
const gift = { type:'card',title:'A little shopping spree',message:'A sample code for verification.',from:'Maya',to:'Sam',question:'What do I always order?',answer:'Hot chocolate',hint:'Warm and sweet',code:'SAMPLE-ONLY-NOT-REDEEMABLE',url:'' };
async function request(path, body, headers = {}) {
  const response = await fetch(`${base}${path}`, { method:body ? 'POST':'GET',headers:{...(body ? {'Content-Type':'application/json',Origin:base}:{}),...headers},...(body ? {body:JSON.stringify(body)}:{}) });
  const text=await response.text(); let data; try { data=JSON.parse(text); } catch { throw new Error(`${response.status}: ${text.slice(0,200)}`); }
  return {status:response.status,data};
}
const created=await request('/api/gifts',gift); assert.equal(created.status,201,JSON.stringify(created.data));
const id=created.data.id;
const greeting=await request(`/api/gifts/${id}`); assert.equal(greeting.data.to,'Sam'); assert.equal(greeting.data.code,undefined);
assert.equal((await request(`/api/gifts/${id}/reveal`)).status,403);
assert.equal((await request(`/api/gifts/${id}/answer`,{answer:'coffee'})).data.correct,false);
const answer=await request(`/api/gifts/${id}/answer`,{answer:'HOT   CHOCOLATE'}); assert.equal(answer.data.correct,true);
assert.equal((await request(`/api/gifts/${id}/reveal`,undefined,{Authorization:`Bearer ${answer.data.unlock}`})).data.code,gift.code);
const page=await fetch(`${base}/?gift=${id}`); assert.equal(page.status,200); const html=await page.text(); assert.match(html,/Little Secret/);
const assets=[...html.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)].map(match=>match[1]);
assert.ok(assets.length>=2,'Expected built script and stylesheet');
for(const path of [...assets,'/art/bunny-atlas.webp','/art/parcel-atlas.webp','/art/winter-room.webp']) {
  const response=await fetch(`${base}${path}`); assert.equal(response.status,200,`Asset failed: ${path}`); assert.ok(!response.headers.get('content-type').includes('application/json'),`API intercepted ${path}`); assert.ok((await response.arrayBuffer()).byteLength > 0);
}
console.log(`Verified creation, private greeting, failed answer, normalized correct answer, protected reveal, shared links, scripts, styles, and artwork on ${base}.`);
