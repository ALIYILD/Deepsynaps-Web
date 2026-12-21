import {snapshot} from './_hub/checks.mjs'
import {getStore} from '@netlify/blobs'
import {cleanup,prepareIntake} from './_hub/intake.mjs'
import {version} from './_hub/review.mjs'
export const config={schedule:'17 * * * *'}
export default async function(){
 const get=name=>getStore({name,consistency:'strong'})
 const check=snapshot(get('hub-service-health-1')).catch(()=>console.warn('Failed to record service checks'))
 const reports=get(version)
 const [ready,all]=await Promise.all(['neo-inbox/','reports/'].map(prefix=>reports.list({prefix})))
 const done=new Set(ready.blobs.map(b=>b.key))
 const next=all.blobs.filter(b=>!done.has('neo-inbox/'+version+'-'+b.key.slice(8))).slice(0,12)
 await Promise.all([check,
  ...['hub-members-1','hub-members-1-preview'].map(k=>cleanup(get(k),Date.now())),
  ...next.map(async b=>prepareIntake(reports,await reports.get(b.key,{type:'json'})))
 ])
}
