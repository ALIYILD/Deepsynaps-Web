// Operator only. Reads authenticated exports, never invokes a model or dispatches a job.
import {readFileSync} from 'node:fs'
import {decode,score} from '../public/hub/sensor.mjs'
import {version} from '../netlify/functions/_hub/review.mjs'
const reports=process.argv.slice(2).map(path=>JSON.parse(readFileSync(path,'utf8')))
if(!reports.length)throw Error('Pass exported Netlify report JSON files from ds-blind-1 / reports')
const tasks=reports.map(r=>{
 const c=decode(r.configuration)
 if(!c||r.version!==version||r.trials!==24||r.publicScore!==score(c)||![r.mean,r.meanDelta,r.wins].every(Number.isFinite))throw Error('Unexpected report')
 return {reference:version+'-'+r.configuration,configuration:c,publicScore:r.publicScore,pairedTrials:r.trials,meanScore:r.mean,delta:r.meanDelta,wins:r.wins,checks:['confirm source','holdout replication','matched compute','retention','independent approval']}
})
console.log(JSON.stringify({schema:'ds-review-v1',dispatch:false,approval:false,tasks},null,2))
