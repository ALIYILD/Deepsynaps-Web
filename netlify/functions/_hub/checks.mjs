// One snapshot per hour. No member cookies, API keys or stored input traces.
const origin='https://deepsynaps.ai'
export async function snapshot(store,send=fetch,at=Date.now()){
 const checks=[
  ['/hub/catalogue.json',d=>d.entries?.length>0],
  ['/.netlify/functions/arena?task=1',d=>Array.isArray(d.entries)],
  ['/.netlify/functions/member?action=me',d=>d.signedIn===false,{}],
  ['/.netlify/functions/signal',d=>Number.isFinite(d.next),{samples:[1,2,3,4,5,4,3,2,1,0]}]
 ]
 const results=await Promise.all(checks.map(async ([path,valid,body])=>{
  const start=Date.now()
  try{
   const r=await send(origin+path,{redirect:'error',signal:AbortSignal.timeout(6500),...(body?{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
   return {ok:r.ok&&valid(await r.json()),ms:Date.now()-start}
  }catch{return {ok:false,ms:Date.now()-start}}
 }))
 const row=await store.getWithMetadata('hourly',{type:'json',consistency:'strong'})
 const history=(row?.data||[]).filter(d=>d.at>at-86400000&&Math.floor(d.at/3600000)!==Math.floor(at/3600000))
 const update=await store.setJSON('hourly',[{at,results},...history].slice(0,24),row?.etag?{onlyIfMatch:row.etag}:{onlyIfNew:true})
 if(!update.modified)throw Error('Health snapshot conflict')
 if(results.some(x=>!x.ok))console.warn('Hub service check failed',results.map(x=>x.ok))
}
