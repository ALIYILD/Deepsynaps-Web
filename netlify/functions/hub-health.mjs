import {getStore} from '@netlify/blobs'
export default async function(req){
 if(req.method!=='GET')return new Response(null,{status:405})
 const headers={'Cache-Control':'public, max-age=60'}
 try{
  const store=getStore({name:'hub-service-health-1',consistency:'strong'})
  const history=await store.get('hourly',{type:'json'})||[]
  return Response.json({history:history.filter(d=>d.at>Date.now()-86400000).slice(0,24)},{headers})
 }catch{return Response.json({error:'History unavailable'},{status:503,headers})}
}
