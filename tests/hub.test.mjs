import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,randomUUID} from 'node:crypto'
import handler,{handle,signed} from '../netlify/functions/hub-api.mjs'
const uid=randomUUID(),reqId=randomUUID()
const env={HUB_AUTH_URL:'https://example.supabase.co',HUB_PUBLIC_KEY:'sb_publishable_mock',HUB_SERVICE_KEY:'sb_secret_mock',HUB_MODEL_TOKEN:'mock',HUB_MODEL_URL:'https://example.invalid/test',HUB_RELEASE:'demo',HUB_APPROVED_RELEASE:'demo',HUB_COST:'4',HUB_PRICE:'price_demo',HUB_CREDITS:'200',HUB_PAYMENTS:'test',HUB_WEBHOOK_SECRET:'mock',HUB_STRIPE_KEY:'sk_test_mock'}
const req=(action,data={},key='mock',headers={})=>new Request('https://deepsynaps.ai/.netlify/functions/hub-api?action='+action,{method:'POST',body:JSON.stringify(data),headers:{authorization:'Bearer '+key,...headers}})
const json=x=>Response.json(x)
const none=()=>new Response(null,{status:204})
const fake=async url=>{if(url.endsWith('auth/v1/user'))return json({email_confirmed_at:'test',id:uid});throw Error('Unexpected request')}
test('missing provider configuration never activates downstream services',async()=>{
 const status=await handle(req('status'),{},fake)
 assert.deepEqual(await status.json(),{accounts:false,model:null,checkout:null})
 assert.equal((await handle(req('predict'),{},fake)).status,503)
 assert.equal((await (await handle(req('status'),{...env,HUB_APPROVED_RELEASE:''},fake)).json()).checkout,null)
 assert.equal((await (await handle(req('status'),{...env,HUB_PAYMENTS:'live'},fake)).json()).checkout,null)
 assert.equal((await handle(req('issue'),{...env,CONTEXT:'deploy-preview'},fake)).status,503)
})
test('sign-in verified by provider, no raw key stored, revoke scoped to owner',async()=>{
 let row,revoked
 const mock=async (url,opts)=>{
  if(url.includes('hub_keys?')&&opts.method==='GET')return json([])
  if(url.endsWith('hub_keys')){row=JSON.parse(opts.body);return none()}
  if(opts.method==='PATCH'){revoked=url;return none()}
  return fake(url)
 }
 const {key}=await (await handle(req('issue'),env,mock)).json()
 assert.equal(row.owner,uid);assert.equal(row.digest.length,64);assert(!JSON.stringify(row).includes(key))
 assert.equal((await handle(req('issue',{},key),env,mock)).status,403)
 await handle(req('revoke',{id:reqId}),env,mock)
 assert(revoked.includes('owner=eq.'+uid)&&revoked.includes('id=eq.'+reqId))
 assert.equal((await handle(req('predict',{},key),env,mock)).status,401)
})
test('inference rejects unsupported input and insufficient credit, refunds a failed request',async()=>{
 const log=[]
 let state='insufficient',success=false
 const mock=async(url,o)=>{
  if(url.endsWith('hub_post')){log.push(JSON.parse(o.body).operation);return json(state)}
  if(url===env.HUB_MODEL_URL)return success?json({release:'demo',prediction:0.23}):new Response(null,{status:503})
  return fake(url)
 }
 const predict=(samples)=>handle(req('predict',{samples,release:'demo',requestId:reqId}),env,mock)
 assert.equal((await predict(['text',1])).status,400);assert.equal(log.length,0)
 assert.equal((await predict([1,2])).status,402)
 state='posted'
 assert.equal((await predict([1,2])).status,502)
 assert.deepEqual(log,['reserve','reserve','refund'])
 success=true
 assert.equal((await (await predict([1,2])).json()).charged,4)
 state='duplicate';assert.equal((await predict([1,2])).status,409)
})
test('Checkout ignores client-supplied price, credit amount and identity',async()=>{
 const res=await handle(req('checkout',{credits:99999,price:'free'}),env,async(url,o)=>{
 if(!url.startsWith('https://api.stripe.com'))return fake(url)
 assert.equal(o.body.get('line_items[0][price]'),env.HUB_PRICE)
 assert.equal(o.body.get('metadata[credits]'),'200')
 assert.equal(o.body.get('client_reference_id'),uid)
 return json({url:'https://checkout.stripe.com/example'})
 })
 assert.equal(res.status,200)
})
test('signed events recheck payment status, original price and unique session reference',async()=>{
 const event={type:'checkout.session.completed',data:{object:{id:'cs_test_demo'}}}
 const time=Math.floor(Date.now()/1000)
 const signature='t='+time+',v1='+createHmac('sha256','mock').update(time+'.'+JSON.stringify(event)).digest('hex')
 assert.equal(signed(JSON.stringify(event),signature,'mock',(time+310)*1000),false)
 assert.equal((await handle(req('stripe',event),env,fake)).status,400)
 const session={payment_status:'unpaid',metadata:{app:'ds-hub',credits:'200'},mode:'payment',livemode:false,amount_total:100,client_reference_id:uid,line_items:{data:[{price:{id:'wrong'},quantity:1}]}}
 const seen=new Set()
 const post=()=>handle(req('stripe',event,'',{'stripe-signature':signature}),env,async(url,o)=>{
 if(url.startsWith('https://api.stripe.com/'))return json(session)
 const v=JSON.parse(o.body);assert.deepEqual(v,{operation:'checkout',units:200,who:uid,ref:'cs_test_demo'})
 if(seen.has(v.ref))return json('duplicate')
 seen.add(v.ref);return json('posted')
 })
 await post();assert.equal(seen.size,0)
 session.payment_status='paid';assert.equal((await post()).status,409)
 session.line_items.data[0].price.id=env.HUB_PRICE
 assert.equal((await (await post()).json()).result,'posted')
 assert.equal((await (await post()).json()).result,'duplicate')
})
