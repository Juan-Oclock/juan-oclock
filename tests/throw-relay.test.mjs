import test from 'node:test';
import assert from 'node:assert/strict';
import {createRelay} from '../src/lib/throw-relay.mjs';

// By default simulate two Vercel instances with a shared regional cache.
// Set THROW_TEST_ORIGIN to run the same throw against an actual deployment.
const target=process.env.THROW_TEST_ORIGIN;
const origin=target||'https://portfolio.test';

test('pair one controller, aim, throw, receive a return, and retire the invitation',async ()=>{
  const memory=new Map();
  const cache={get:k=>memory.get(k),set:(k,v)=>memory.set(k,v),delete:k=>memory.delete(k)};
  const hostServer=createRelay(cache), phoneServer=createRelay(cache);
  async function post(data,status=200){
    const request=new Request(origin+'/api/throw',{
      method:'POST',headers:{origin,'content-type':'application/json'},
      body:JSON.stringify(data),signal:AbortSignal.timeout(14000),
    });
    const res=target ? await fetch(request) : await (data.role==='phone'?phoneServer:hostServer)(request);
    assert.equal(res.status,status,data.op+' returned '+res.status);
    return res.json();
  }
  const host={...await post({op:'create'}),role:'host'};
  let phone;
  try{
    const join={room:host.room,role:'phone',op:'join'};
    phone={...await post(join),role:'phone'};
    assert.ok(phone.peer);
    await post(join,409);
    const pairing=await post({...host,op:'listen',peer:null,after:0});
    assert.ok(pairing.peer);
    host.peer=pairing.peer;
    const shot=[{seq:1,type:'aim',power:.44},{seq:2,type:'throw',power:.55}];
    await post({...phone,op:'send',events:shot});
    assert.deepEqual((await post({...host,op:'listen',after:0})).events,shot);
    assert.deepEqual((await post({...host,op:'listen',after:1})).events,shot.slice(1));
    const result=['busy','perfect','return','ready'].map((type,i)=>({seq:i+1,type}));
    await post({...host,op:'send',events:result});
    assert.deepEqual((await post({...phone,op:'listen',after:0})).events,result);
    if(!target){
      await post({...phone,op:'send',events:result},400);
      await post({...phone,op:'send',events:[{type:'throw',power:2,seq:3}]},400);
      await post({...host,token:phone.token,op:'leave'},410);
    }
    await post({...phone,op:'leave'});
    phone=null;
    assert.equal((await post({...host,op:'listen',after:2})).peer,null);
  } finally {
    if(phone)await post({...phone,op:'leave'});
    await post({...host,op:'leave'});
  }
  await post({op:'join',role:'phone',room:host.room},410);
});
