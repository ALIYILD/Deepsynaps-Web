import {predict,release} from '../../public/hub/signal.mjs'
export const config={rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}}
const out=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
export default async function(req){
 if(req.method==='GET')return out({release,method:'POST',example:{samples:[0,.2,.4,.6,.8,1,.8,.6,.4,.2],rate:.25},scope:'Educational numeric prediction only. Do not send sensitive data.'})
 if(req.method!=='POST')return out({error:'Use POST'},405)
 if(!req.headers.get('content-type')?.startsWith('application/json'))return out({error:'JSON required'},415)
 if(+req.headers.get('content-length')>65536)return out({error:'Too large'},413)
 try{
 const raw=await req.text()
 if(raw.length>65536)return out({error:'Too large'},413)
 const {samples,rate}=JSON.parse(raw)
 const {points,...result}=predict(samples,rate)
 return out(result)
 }catch{return out({error:'Provide 10–2,000 finite numbers within ±1000000 and a rate from 0.01 to 1.'},400)}
}