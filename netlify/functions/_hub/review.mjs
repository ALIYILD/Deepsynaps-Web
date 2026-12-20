import {randomInt} from 'node:crypto'
import {decode,simulate,score} from '../../../public/hub/sensor.mjs'
export const version='ds-blind-1'
export async function evaluate(store,key){
 const c=decode(key)
 if(!c)throw Error('Invalid configuration')
 const file='reports/'+key,read=k=>store.get(k,{type:'json',consistency:'strong'})
 let report=await read(file)
 if(report)return report
 let seeds=await read('seeds')
 if(!seeds){
 const proposed=new Set()
 while(proposed.size<24)proposed.add(randomInt(100000,2147483000))
 await store.setJSON('seeds',[...proposed],{onlyIfNew:true})
 seeds=await read('seeds')
 }
 if(!Array.isArray(seeds)||seeds.length!==24)throw Error('No holdout available')
 const control={task:c.task,agents:1,rate:15,memory:0}
 const pairs=seeds.map(seed=>[simulate(c,seed).score,simulate(control,seed).score])
 const differences=pairs.map(([a,b])=>a-b)
 const mean=x=>x.reduce((a,b)=>a+b,0)/x.length
 report={version,configuration:key,publicScore:score(c),reference:'1 agent, 15% learning, 0% recall',trials:pairs.length,mean:mean(pairs.map(p=>p[0])),meanDelta:mean(differences),wins:differences.filter(v=>v>0).length,independentAcceptance:false,dispatch:false,awards:false,checks:['review provenance','evaluate against matched resources','repeat on independent data','obtain human sign-off']}
 await store.setJSON(file,report,{onlyIfNew:true})
 return read(file)
}