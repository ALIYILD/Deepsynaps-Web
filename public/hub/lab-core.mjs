export function learn(values, rate=.2){
 if(!Array.isArray(values)||values.length<10||values.length>2000||!values.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||!(rate>0&&rate<=1))throw Error('Use 10 to 2,000 samples between 0 and 1.')
 let level=.5,adaptive=0,fixed=0
 const forecast=values.map(v=>{
  const old=level
  adaptive+=(v-old)**2
  fixed+=(v-.5)**2
  level+=rate*(v-old)
  return old
 })
 return {values,forecast,rate,adaptive:Math.sqrt(adaptive/values.length),fixed:Math.sqrt(fixed/values.length)}
}
export function summary(rows){
 return rows.reduce((a,r)=>{
  a.total++
  if(['Enterprise','Credit interest','Sponsorship'].includes(r.category))a.leads++
  if(r.stage==='Accepted for review')a.review++
  if(r.stage==='Closed')a.closed++
  return a
 },{total:0,leads:0,review:0,closed:0})
}
export const lessons=[
 ['Observe','A sensor produces a sequence. The learner estimates the next value using only earlier samples. Lower root mean squared error (RMSE) means smaller prediction errors.','Which value is available before sample 20?', ['The true value of sample 20','A forecast based on samples 1–19'],1,'sensors'],
 ['Remember','In the Arena, a learner saves a weight before the signal reverses. Recall blends this saved weight back when the original signal returns.','How do you isolate the effect of recall?', ['Keep the signal, learning rate and agent count fixed','Change the signal and learning rate too'],0,'arena/1-3-30-50'],
 ['Evaluate','Scoring on public seeds supports reproducibility. A credible improvement also needs independent testing on unseen signals at matched cost.','What should follow a high score?', ['Deploy immediately','Repeat on unseen signals with a matched baseline'],1,'evidence']
]
export const guides=[
 [/sensor|touch|camera|microphone|sound|movement/i,'Draw a signal or choose a photo or audio clip. Compare a moving estimate against a fixed prediction. The samples stay on this device.','sensors'],
 [/awim|nerve|ann.?x|aslim|replay|living/i,'AWIM is a sensor-driven world-model research programme. In the recorded run you can follow a signal through NERVE recall and an ANN-X decision.','observatory/89'],
 [/api|key|code|json|developer/i,'Use the catalogue without a key. Developer Studio can request a record and generate a code sample. Production inference remains gated.','studio'],
 [/pric|cost|buy|pilot|sponsor|enterprise|gpu/i,'Compare indicative credit bundles or ask for a scoped GPU review, workshop or sponsorship. No checkout is open.','enterprise'],
 [/credit|reward|bount/i,'Local milestones recognise practice. Bounty values are proposals. No cash or transferable credits are issued.','rewards'],
 [/challeng|compet|arena|memory/i,'Try the memory challenge. Run the baseline, change the recall blend, then compare scores on matched signals.','arena/1-3-30-50'],
 [/evidence|test|verif|proof/i,'The evidence dashboard separates community experiments from independent verification of the six targets.','evidence'],
 [/course|learn|certificate/i,'Take three short lessons and complete the quiz to print your own practice record.','academy'],
 [/discuss|forum|contribut|collaborat/i,'Explore a research question, run a comparison and send your observations to the moderation queue.','forum'],
 [/invest|partnership/i,'Explore the research, commercial options and product demonstrations in the partner briefing.','partners']
]
export function guide(q){
 if(/diagnos|clinical|symptom|treat|patient|medicat|injury|concussion/i.test(q))return ['This Hub cannot provide medical advice. Keep patient information out of it. Clinical products have separate access controls.','clinical']
 return guides.find(([re])=>re.test(q))?.slice(1)||['Try asking about sensor experiments, AWIM, API access, pilot pricing or competitions.','community']
}