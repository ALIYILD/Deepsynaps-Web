import {getStore} from '@netlify/blobs'
import {member} from './_hub/membership.mjs'
import {version} from './_hub/review.mjs'
import {sandbox} from './_hub/sandbox.mjs'
export const config={rateLimit:{windowLimit:40,windowSize:60,aggregateBy:['ip','domain']}}
export default async function(req){
 const url=new URL(req.url)
 const production=url.origin==='https://deepsynaps.ai'
 const preview=/^https:\/\/[a-z0-9-]+--deepsynaps-web\.netlify\.app$/.test(url.origin)
 if(!production&&!preview)return new Response(null,{status:403})
 try{
  const store=getStore({name:production?'hub-members-1':'hub-members-1-preview',consistency:'strong'})
  const reports=getStore({name:production?version:version+'-preview',consistency:'strong'})
  const billing=sandbox(process.env,store,url.origin)
  if(url.searchParams.get('action')==='stripe')return await billing.webhook(req)
  return await member(req,store,reports,billing)
 }catch{return Response.json({error:'Account service unavailable. Retry shortly.'},{status:503,headers:{'Cache-Control':'no-store'}})}
}