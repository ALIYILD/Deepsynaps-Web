// Standalone ES module. Local inference never calls a network service.
export const release='ds-signal-1.0'
export function check(samples){
 if(!Array.isArray(samples)||samples.length<10||samples.length>2000||!samples.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6))throw Error('Expected 10–2,000 finite numbers in the range ±1,000,000.')
 return samples
}
export function parseTrace(text){
 const s=text.trim()
 if(s.startsWith('[')||s.startsWith('{')){
 const value=JSON.parse(s)
 return check(Array.isArray(value)?value:value.values??value.samples)
 }
 const rows=s.split(/\r?\n/).map(r=>r.trim().split(/[,;\t]/).map(x=>x.trim()))
 if(/^(value|sample|signal|reading)$/i.test(rows[0].at(-1)))rows.shift()
 const width=rows[0]?.length
 if(width>2||rows.some(r=>r.length!==width||!r.at(-1)||!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(r.at(-1))))throw Error('Use one numeric column or time,value.')
 return check(rows.map(r=>Number(r.at(-1))))
}
export function sample(type='shift',n=180){
 return Array.from({length:n},(_,i)=>type==='noise'?((Math.imul(2654435761,i+123)>>>0)%101)/50-1:type==='pulse'?((i%32)<9?.9:.1):type==='wave'?Math.sin(i*.22):Math.sin(i*.16)*(i<n/2?.8:-.5)+(i<n/2?0:.8))
}
export function predict(samples,rate=.25){
 check(samples)
 if(!Number.isFinite(rate)||rate<.01||rate>1)throw Error('Use a learning rate between 0.01 and 1.')
 let delta=0,weight=0,prev=0,mse=0,naive=0
 const points=samples.map((actual,i)=>{
  const forecast=prev+weight*delta,err=actual-forecast
  const step=rate*err*delta/(.0001+delta*delta)
  weight=Math.max(0,Math.min(1,weight+step))
  mse+=err*err;naive+=(actual-prev)**2;delta=actual-prev;prev=actual
  return {i,actual,forecast,weight,delta}
 })
 return {release,rate,count:samples.length,next:prev+weight*delta,rmse:Math.sqrt(mse/samples.length),baseline:Math.sqrt(naive/samples.length),points}
}
export async function remote(samples,rate=.25){
 check(samples)
 const r=await fetch('https://deepsynaps.ai/.netlify/functions/signal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({samples,rate}),signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error('Signal request failed: '+r.status)
 return r.json()
}
