import {randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto'
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
const fail=(status,message)=>{throw Object.assign(new Error(message),{status})}
const hash=s=>createHash('sha256').update(s).digest('hex')
const validId=s=>typeof s==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s)
const positive=s=>/^[1-9]\d{0,5}$/.test(s)
export function signed(body,signature,secret,now=Date.now()){
 const parts=signature.split(','),t=parts.find(x=>x.startsWith('t='))?.slice(2)
 if(!/^\d+$/.test(t)||Math.abs(now/1000-Number(t))>300)return false
 const mac=createHmac('sha256',secret).update(t+'.'+body).digest()
 return parts.some(s=>/^v1=[a-f0-9]{64}$/.test(s)&&timingSafeEqual(mac,Buffer.from(s.slice(3),'hex')))
}
async function route(req,e,send=fetch){
 const url=new URL(req.url),action=url.searchParams.get('action')||'status'
 const {HUB_AUTH_URL:auth,HUB_PUBLIC_KEY:pub,HUB_SERVICE_KEY:service,HUB_STRIPE_KEY:stripe,HUB_WEBHOOK_SECRET:secret,HUB_PRICE:price,HUB_CREDITS:units,HUB_MODEL_URL:endpoint,HUB_MODEL_TOKEN:token,HUB_RELEASE:release,HUB_COST:cost}=e
 const accounts=!!(/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(auth)&&pub?.startsWith('sb_publishable_')&&service?.startsWith('sb_secret_')&&pub!==service)
 const live=e.CONTEXT==='production'&&e.HUB_PAYMENTS==='live'&&url.origin==='https://deepsynaps.ai'
 const model=!!(accounts&&token&&/^https:\/\//.test(endpoint)&&positive(cost)&&/^[a-zA-Z0-9._-]{1,80}$/.test(release||'')&&e.HUB_APPROVED_RELEASE===release)
 const payments=!!(model&&secret&&positive(units)&&/^price_\w+$/.test(price)&&stripe?.startsWith(live?'sk_live_':'sk_test_')&&(live||e.HUB_PAYMENTS==='test'))
 if(e.CONTEXT==='deploy-preview'&&e.HUB_PREVIEW!=='isolated-test')return reply({accounts:false,model:null,checkout:null},action==='status'?200:503)
 if(action==='status')return reply({accounts,...(accounts?{auth,pub}:{}),model:model?{release,cost:+cost}:null,checkout:payments?{live,credits:+units}:null})
 if(!accounts)return reply({error:'Accounts are not configured.'},503)
 if(req.method!=='POST')return reply({error:'POST required'},405)
 const raw=await req.text()
 if(raw.length>(action==='stripe'?256000:8192))fail(413,'Request too large')
 if(action==='stripe'&&(!payments||!signed(raw,req.headers.get('stripe-signature')||'',secret)))fail(400,'Invalid webhook')
 let data
 try{data=JSON.parse(raw)}catch{fail(400,'Invalid JSON')}
 if(!data||typeof data!=='object')fail(400,'Invalid request')
 const request=async (target,options)=>{
  const res=await send(target,{redirect:'error',signal:AbortSignal.timeout(9000),...options})
  if(!res.ok)fail(502,'Service unavailable')
  return res.status===204?null:res.json()
 }
 const db=(path,method='GET',body)=>request(auth+'/rest/v1/'+path,{method,headers:{apikey:service,...(service.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+service}),'Content-Type':'application/json'},body:JSON.stringify(body)})
 const post=(who,operation,ref,n)=>db('rpc/hub_post','POST',{who,operation,ref,units:n})
 const pay=(path,fields)=>request('https://api.stripe.com/v1/'+path,{method:fields?'POST':'GET',headers:{Authorization:'Bearer '+stripe},body:fields&&new URLSearchParams(fields)})
 if(action==='stripe'){
  if(!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(data.type))return reply({ignored:true})
  const id=data.data?.object?.id
  if(!/^cs_(test|live)_\w+$/.test(id))fail(400,'Invalid session')
  const session=await pay('checkout/sessions/'+id+'?expand[]=line_items')
  const lines=session.line_items,who=session.client_reference_id
  if(session.metadata?.app!=='ds-hub'||session.payment_status!=='paid')return reply({ignored:true})
  if(session.livemode!==live||!validId(who)||session.mode!=='payment'||session.amount_total<=0||
    lines?.data?.length!==1||lines.has_more||lines.data[0].quantity!==1||lines.data[0].price.id!==price||
    session.metadata.credits!==units)fail(409,'Checkout needs reconciliation')
  return reply({result:await post(who,'checkout',id,+units)})
 }
 const bearer=req.headers.get('authorization')?.match(/^Bearer ([^ ]+)$/)?.[1]
 if(!bearer)fail(401,'Sign in required')
 let who
 if(bearer.startsWith('dsh_')){
  if(action!=='predict')fail(403,'Account login required')
  const [key]=await db('hub_keys?select=owner&digest=eq.'+hash(bearer)+'&revoked=is.null&expires=gt.'+encodeURIComponent(new Date().toISOString()))
  who=key?.owner
 }else{
  const result=await send(auth+'/auth/v1/user',{headers:{apikey:pub,Authorization:'Bearer '+bearer},redirect:'error',signal:AbortSignal.timeout(6000)})
  if(result.ok){const user=await result.json();if(user.email_confirmed_at&&!user.is_anonymous)who=user.id}
 }
 if(!validId(who))fail(401,'Verified sign-in or valid key required')
 const keys='hub_keys?owner=eq.'+who+'&revoked=is.null'
 if(action==='account')return reply({balance:await db('rpc/hub_balance','POST',{who}),keys:await db(keys+'&select=id,suffix,expires&order=created.desc')})
 if(action==='issue'&&model){
  if((await db(keys+'&select=id&limit=10')).length>=10)fail(409,'Revoke an old key first')
  const key='dsh_'+randomBytes(32).toString('hex')
  await db('hub_keys','POST',{owner:who,digest:hash(key),suffix:key.slice(-6)})
  return reply({key})
 }
 if(action==='revoke'&&validId(data.id)){
  await db(keys+'&id=eq.'+data.id,'PATCH',{revoked:new Date().toISOString()})
  return reply({ok:true})
 }
 if(action==='checkout'&&payments){
  const base=url.origin+'/hub/'
  const s=await pay('checkout/sessions',{mode:'payment','line_items[0][price]':price,'line_items[0][quantity]':'1',client_reference_id:who,'metadata[app]':'ds-hub','metadata[credits]':units,success_url:base+'#account',cancel_url:base+'#account'})
  if(new URL(s.url).origin!=='https://checkout.stripe.com')fail(502,'Checkout unavailable')
  return reply({url:s.url})
 }
 if(action==='predict'&&model){
  const {samples,requestId}=data
  if(data.release!==release||!validId(requestId)||!Array.isArray(samples)||samples.length<2||samples.length>256||!samples.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6))fail(400,'Expected release, UUID and 2–256 numeric samples')
  const ref=who+'-'+requestId
  const state=await post(who,'reserve',ref,+cost)
  if(state!=='posted')fail(state==='insufficient'?402:409,state)
  let prediction
  try{
   const output=await request(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','Idempotency-Key':ref},body:JSON.stringify({samples,release,requestId})})
   if(output.release!==release||!Number.isFinite(output.prediction))throw Error()
   prediction=output.prediction
  }catch{
   await post(who,'refund',ref,+cost)
   fail(502,'Prediction unavailable. Credits restored.')
  }
  return reply({requestId,release,prediction,charged:+cost})
 }
 fail(404,'Operation unavailable')
}
export async function handle(req,env,send){
 try{return await route(req,env,send)}catch(err){return reply({error:Number.isInteger(err.status)?err.message:'Service unavailable'},err.status||503)}
}
export default req=>handle(req,process.env)
