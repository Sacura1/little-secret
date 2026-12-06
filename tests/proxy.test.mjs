import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../server/api.mjs';
test('Netlify site origin is accepted behind a local proxy, unrelated origins are rejected', async()=>{
  const handler=createHandler({set:async()=>{},get:async()=>null});
  const body={type:'treat',title:'Dinner',message:'My treat',from:'Maya',to:'Sam',question:'Favourite drink?',answer:'Cocoa',hint:'',code:'',url:''};
  const request=origin=>new Request('http://127.0.0.1:50000/api/gifts',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)});
  const context={url:new URL('http://127.0.0.1:50000/api/gifts'),site:{url:'http://localhost:8888'}};
  assert.equal((await handler(request('http://localhost:8888'),context)).status,201);
  assert.equal((await handler(request('https://unrelated.example'),context)).status,403);
});
