import {decode,score} from '../../../public/hub/sensor.mjs'
import {version} from './review.mjs'
// Private, deterministic review packets. No member records, hidden seeds or automatic promotion.
export async function prepareIntake(store,report){
 const c=typeof report?.configuration==='string'&&decode(report.configuration)
 if(!c||report.version!==version||report.trials!==24||report.publicScore!==score(c)||
   ![report.mean,report.meanDelta,report.wins].every(Number.isFinite))throw Error('Unexpected report')
 const reference=version+'-'+report.configuration
 const task={reference,configuration:c,publicScore:report.publicScore,pairedTrials:report.trials,meanScore:report.mean,delta:report.meanDelta,wins:report.wins,checks:['confirm source','holdout replication','matched compute','retention','independent approval']}
 return store.setJSON('neo-inbox/'+reference,{schema:'ds-review-v1',dispatch:false,approval:false,tasks:[task]},{onlyIfNew:true})
}
export async function cleanup(store,now){
 for(const prefix of ['challenge/','session/']){
  const {blobs}=await store.list({prefix})
  // These records are immutable except when a challenge is consumed.
  const expired=blobs.filter(b=>Number(b.key.split('/')[1])<now-60000)
  for(let i=0;i<Math.min(100,expired.length);i+=10)
   await Promise.all(expired.slice(i,i+10).map(b=>store.delete(b.key)))
 }
}
