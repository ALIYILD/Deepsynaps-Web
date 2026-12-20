import {getStore} from '@netlify/blobs'
import {decode,rank,score,code} from '../../public/hub/sensor.mjs'
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export default async function arena(req){
 const url=new URL(req.url)
 const live=url.origin==='https://deepsynaps.ai'
 const store=getStore({name:live?'hub-arena-v1':'hub-arena-preview-v1',consistency:'strong'})
 try{
  if(req.method==='GET'){
   const task=url.searchParams.get('task')
   if(!/^[0-5]$/.test(task))return reply({error:'Invalid task'},400)
   const {blobs}=await store.list({prefix:'m'+task+'-'})
   return reply({entries:rank(blobs.map(b=>decode(b.key.slice(1))).filter(Boolean))})
  }
  if(req.method!=='POST'||req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Invalid submission'},403)
  const key=await req.text()
  const c=key.length<30&&decode(key)
  if(!c)return reply({error:'Invalid configuration'},400)
  const result=score(c)
  await store.setJSON('m'+code(c),{score:result},{onlyIfNew:true})
  return reply({score:result})
 }catch{return reply({error:'Board temporarily unavailable'},503)}
}
