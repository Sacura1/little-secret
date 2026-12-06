import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import { createHandler, fileStore } from '../server/api.mjs';

const fixture = { type:'treat', title:'Dinner on me', message:'Your favourite place. My treat.', from:'Maya', to:'Sam', question:'What do I always order?', answer:'Hot chocolate', hint:'Marshmallows', code:'', url:'' };
function memoryStore() { const map = new Map(); return { get: async key => map.get(key), set: async (key,value) => map.set(key,value), map }; }
function client(handler) { return async (path, body, headers={}) => { const response = await handler(new Request(`https://gift.example${path}`, { method:body === undefined ? 'GET':'POST', headers:{...(body !== undefined ? {'Content-Type':'application/json'}:{}), ...headers}, ...(body !== undefined ? {body:JSON.stringify(body)}:{}) }), {ip:'test'}); return {status:response.status, body:await response.json(), headers:response.headers}; }; }

test('unopened links disclose only greeting, question, and hint; neither answers nor gifts leak',async()=>{
 const storage=memoryStore(), call=client(createHandler(storage));
 const made=await call('/api/gifts',fixture); assert.equal(made.status,201); const {id}=made.body;
 const greeting=await call(`/api/gifts/${id}`);
 assert.deepEqual(Object.keys(greeting.body).sort(),['from','hint','id','question','to']);
 assert.equal(greeting.headers.get('cache-control'),'no-store');
 assert.equal((await call(`/api/gifts/${id}/reveal`)).status,403);
 assert.equal(storage.map.get(id).answer,undefined);
 assert.notEqual(storage.map.get(id).answerHash,fixture.answer);
 const wrong=await call(`/api/gifts/${id}/answer`,{answer:'Coffee'}); assert.deepEqual(wrong.body,{correct:false});
 const right=await call(`/api/gifts/${id}/answer`,{answer:'  HOT   CHOCOLATE  '}); assert.equal(right.body.correct,true);
 const reveal=await call(`/api/gifts/${id}/reveal`,undefined,{Authorization:`Bearer ${right.body.unlock}`});
 assert.equal(reveal.body.title,fixture.title); assert.equal(reveal.body.message,fixture.message); assert.equal(reveal.body.answerHash,undefined);
 assert.equal((await call(`/api/gifts/${id}/reveal`,undefined,{Authorization:`Bearer ${'é'.repeat(32)}`})).status,403);
});
test('a solved gift token never unlocks a different gift',async()=>{
 const call=client(createHandler(memoryStore()));
 const a=(await call('/api/gifts',fixture)).body.id, b=(await call('/api/gifts',{...fixture,title:'Something else'})).body.id;
 const solved=await call(`/api/gifts/${a}/answer`,{answer:fixture.answer});
 assert.equal((await call(`/api/gifts/${b}/reveal`,undefined,{Authorization:`Bearer ${solved.body.unlock}`})).status,403);
});
test('all gift types validate their required payload and reject executable URLs',async()=>{
 const call=client(createHandler(memoryStore()));
 for(const type of ['treat','physical','card','digital']) {
   const result=await call('/api/gifts',{...fixture,type,...(type==='card'?{code:'SAMPLE-CODE'}:{}),...(type==='digital'?{url:'https://example.com/video'}:{})}); assert.equal(result.status,201);
 }
 for(const value of [{type:'card'},{type:'digital'},{type:'crypto'},{to:''},{answer:''},{message:'x'.repeat(501)},{url:'javascript:alert(1)'},{url:'https://user:password@example.com'}]) assert.equal((await call('/api/gifts',{...fixture,...value})).status,400);
});
test('invalid, oversized, and cross-origin requests fail safely',async()=>{
 const handler=createHandler(memoryStore());
 const call=client(handler);
 assert.equal((await call('/api/gifts',fixture,{Origin:'https://unrelated.example'})).status,403);
 const huge=await handler(new Request('https://gift.example/api/gifts',{method:'POST',headers:{'Content-Type':'application/json'},body:'x'.repeat(13000)})); assert.equal(huge.status,413);
 const invalid=await handler(new Request('https://gift.example/api/gifts',{method:'POST',headers:{'Content-Type':'application/json'},body:'{bad json'})); assert.equal(invalid.status,400);
 assert.equal((await call('/api/gifts/not-a-valid-id')).status,404);
});
test('repeated guesses are limited without exposing or losing the gift',async()=>{
 const call=client(createHandler(memoryStore())); const {id}=(await call('/api/gifts',fixture)).body;
 for(let i=0;i<15;i++) assert.equal((await call(`/api/gifts/${id}/answer`,{answer:'Nope'})).status,200);
 assert.equal((await call(`/api/gifts/${id}/answer`,{answer:'Nope'})).status,429);
 assert.equal((await call(`/api/gifts/${id}`)).status,200);
});
test('gift documents survive a server restart and remain unlockable',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'little-secret-test-'));
 try {
   const call=client(createHandler(fileStore(directory))); const {id}=(await call('/api/gifts',fixture)).body;
   const afterRestart=client(createHandler(fileStore(directory)));
   assert.equal((await afterRestart(`/api/gifts/${id}`)).body.to,'Sam');
   assert.equal((await afterRestart(`/api/gifts/${id}/answer`,{answer:'Hot chocolate'})).body.correct,true);
 } finally { assert.equal(dirname(resolve(directory)),resolve(tmpdir())); assert.ok(basename(directory).startsWith('little-secret-test-')); await rm(directory,{recursive:true,force:true}); }
});
