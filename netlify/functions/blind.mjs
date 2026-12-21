import {activeSession} from './_hub/membership.mjs'
import {getStore} from '@netlify/blobs'
import {decode} from '../../public/hub/sensor.mjs'
import {version,evaluate} from './_hub/review.mjs'
export const config={rateLimit:{windowLimit:10,windowSize:60,aggregateBy:['ip','domain']}}
const out=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
export default async function(req){
 const url=new URL(req.url)
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('text/plain'))return out({error:'Submit from the Arena'},403)
 const k=await req.text()
 if(k.length>24||!decode(k))return out({error:'Invalid configuration'},400)
 try{
 const members=getStore({name:url.origin==='https://deepsynaps.ai'?'hub-members-1':'hub-members-1-preview',consistency:'strong'})
 if(!await activeSession(req,members))return out({error:'Sign in first.'},401)
 const store=getStore({name:url.origin==='https://deepsynaps.ai'?version:version+'-preview',consistency:'strong'})
 const report=await evaluate(store,k)
 if(!report||report.configuration!==k)throw Error()
 return out({receipt:version+'-'+k,configuration:k,trials:report.trials,publicScore:report.publicScore})
 }catch{return out({error:'Review service unavailable'},503)}
}