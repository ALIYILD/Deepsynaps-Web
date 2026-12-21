import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {sandbox} from '../netlify/functions/_hub/sandbox.mjs'
const origin='https://deepsynaps.ai',account='account/'+'f'.repeat(64)
const env={HUB_TEST_PRICE:'price_test',HUB_TEST_SECRET:'sk_test_fixture',HUB_TEST_SIGNING_SECRET:'whsec_fixture',HUB_TEST_CREDITS:'30'}
const id='cs_test_sandbox'
function fixture(){
 const row={etag:'v1',data:{id:'user',purchases:[]}}
 const session={id,client_reference_id:'user',livemode:false,mode:'payment',payment_status:'paid',amount_total:100,metadata:{origin,hub:'passkey-1',account,units:'30'},line_items:{has_more:false,data:[{quantity:1,price:{id:'price_test'}}]}}
 const store={getWithMetadata:async key=>key===account?structuredClone(row):null,setJSON:async(k,v,opts)=>{
  if(k!==account||opts.onlyIfMatch!==row.etag)return {modified:false}
  row.etag='v2';row.data=v;return {modified:true}
 }}
 const billing=sandbox(env,store,origin,async()=>Response.json(session))
 const event=async(valid=true)=>{
  const raw=JSON.stringify({type:'checkout.session.completed',data:{object:{id}},livemode:false})
  const t=Math.floor(Date.now()/1000)
  const mac=createHmac('sha256',valid?env.HUB_TEST_SIGNING_SECRET:'incorrect').update(t+'.'+raw).digest('hex')
  return billing.webhook(new Request(origin,{method:'POST',headers:{'stripe-signature':'t='+t+',v1='+mac},body:raw}))
 }
 return {row,session,event}
}
test('member billing requires an isolated sandbox and never accepts live keys',()=>{
 for(const e of [{},{...env,HUB_TEST_SECRET:'sk_live_fixture'}])assert.equal(sandbox(e,{},origin).offer,null)
})
test('member sandbox rejects unsigned, substituted and live events',async()=>{
 const {row,session,event}=fixture()
 assert.equal((await event(false)).status,400)
 session.livemode=true;assert.equal((await event()).status,409)
 session.livemode=false;session.line_items.data[0].price.id='price_other'
 assert.equal((await event()).status,409)
 assert.equal(row.data.purchases.length,0)
})
test('member sandbox grants test balance once across simultaneous deliveries and retries',async()=>{
 const {row,event}=fixture()
 await Promise.all([event(),event()])
 assert.deepEqual(await (await event()).json(),{duplicate:true})
 assert.equal(row.data.purchases.length,1)
 assert.equal(row.data.purchases[0].id,id)
 assert.equal(row.data.purchases[0].amount,30)
 assert.ok(Number.isFinite(row.data.purchases[0].at))
})
import {cleanup,prepareIntake} from '../netlify/functions/_hub/intake.mjs'
import {evaluate} from '../netlify/functions/_hub/review.mjs'
test('private intake is repeatable, redacted and cannot approve or dispatch',async()=>{
 const rows=new Map(),store={get:async k=>rows.get(k),setJSON:async(k,data,{onlyIfNew})=>{assert.ok(onlyIfNew);if(!rows.has(k))rows.set(k,data)}}
 const report=await evaluate(store,'1-3-30-50')
 await prepareIntake(store,report);await prepareIntake(store,report)
 const packets=[...rows].filter(([k])=>k.startsWith('neo-inbox/'))
 assert.equal(packets.length,1)
 assert.equal(packets[0][1].dispatch,false);assert.equal(packets[0][1].approval,false)
 assert.doesNotMatch(JSON.stringify(packets),/seeds|user|cookie|session|account/i)
 await assert.rejects(prepareIntake(store,{...report,trials:23}))
})
test('cleanup only removes expired sign-in records',async()=>{
 const erased=[]
 await cleanup({list:async({prefix})=>({blobs:[{key:prefix+'100000/old'},{key:prefix+'999999/new'}]}),delete:async k=>erased.push(k)},300000)
 assert.deepEqual(erased,['challenge/100000/old','session/100000/old'])
})
