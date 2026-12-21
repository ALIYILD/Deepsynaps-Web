// Dedicated Stripe sandbox only. No live charges, no client-provided prices.
import {signed} from '../hub-api.mjs'
export function sandbox(env,store,origin,send=fetch){
 const {HUB_TEST_PRICE:price,HUB_TEST_SECRET:key,HUB_TEST_SIGNING_SECRET:secret,HUB_TEST_CREDITS:credits}=env
 const enabled=key?.startsWith('sk_test_')&&secret?.startsWith('whsec_')&&/^price_\w+$/.test(price)&&/^[1-9]\d{0,5}$/.test(credits)
 const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 async function stripe(path,data){
  const r=await send('https://api.stripe.com/v1/'+path,{headers:{Authorization:'Bearer '+key},method:data?'POST':'GET',body:data?new URLSearchParams(data):undefined,redirect:'error',signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error()
  return r.json()
 }
 return {
  offer:enabled?{credits:+credits,live:false}:null,
  async start(id,account){
   if(!enabled)return reply({error:'Test billing is off.'},403)
   const back=origin+'/hub/#account'
   const s=await stripe('checkout/sessions',{mode:'payment','line_items[0][price]':price,'line_items[0][quantity]':'1',client_reference_id:id,'metadata[hub]':'passkey-1','metadata[origin]':origin,'metadata[account]':account,'metadata[units]':credits,success_url:back,cancel_url:back})
   if(s.livemode!==false||new URL(s.url).origin!=='https://checkout.stripe.com')throw Error()
   return reply({url:s.url})
  },
  async webhook(req){
   if(!enabled||req.method!=='POST')return reply({error:'Test billing disabled.'},403)
   const text=await req.text()
   if(text.length>256000||!signed(text,req.headers.get('stripe-signature')||'',secret))return reply({error:'Invalid event.'},400)
   const event=JSON.parse(text),id=event.data?.object?.id
   if(!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)||event.livemode!==false||!/^cs_test_\w+$/.test(id))return reply({ignored:true})
   const s=await stripe('checkout/sessions/'+id+'?expand[]=line_items')
   const m=s.metadata,lines=s.line_items
   if(m?.hub!=='passkey-1'||m.origin!==origin||s.payment_status!=='paid')return reply({ignored:true})
   if(s.id!==id||s.livemode!==false||s.mode!=='payment'||!(s.amount_total>0)||lines?.has_more||lines.data.length!==1||lines.data[0].quantity!==1||lines.data[0].price.id!==price||m.units!==credits||!/^account\/[a-f0-9]{64}$/.test(m.account))return reply({error:'Check payment details.'},409)
   const row=await store.getWithMetadata(m.account,{type:'json',consistency:'strong'})
   if(!row?.etag||row.data.id!==s.client_reference_id)return reply({error:'Unknown account.'},409)
   if(row.data.purchases.some(p=>p.id===id))return reply({duplicate:true})
   row.data.purchases.push({id,amount:+credits,at:Date.now()})
   return (await store.setJSON(m.account,row.data,{onlyIfMatch:row.etag})).modified?reply({ok:true}):reply({retry:true},409)
  }
 }
}