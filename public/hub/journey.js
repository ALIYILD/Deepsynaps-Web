// Only anonymous practice milestones are recorded. No signal values or contact information.
const journeyKey='ds-journey-v1'
const journeyRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
const journeyTransient=new Set()
function journeyMark(key){
 const flags=journeyRead(journeyKey,{})
 if(flags[key]===true||journeyTransient.has(key))return
 try{localStorage.setItem(journeyKey,JSON.stringify({...flags,[key]:true}))}
 catch{journeyTransient.add(key)}
}
function journeySteps(){
 const f=journeyRead(journeyKey,{}),has=k=>f[k]===true||journeyTransient.has(k)
 const lessons=journeyRead('ds-course-1',[]),runs=(hubUser?.setups||[]).map(x=>({task:Number(x[0])}))
 const count=Array.isArray(lessons)?lessons.slice(0,3).filter(x=>x===true).length:0
 const tasks=new Set((Array.isArray(runs)?runs:[]).map(r=>r?.task).filter(i=>Number.isInteger(i)&&i>=0&&i<6))
 const next=[0,1,2,3,4,5].find(i=>!tasks.has(i))??0
 return [
 ['Signal reader','Predict the next reading in the exercise below.','Try the exercise','start',has('forecast'),'signal'],
 ['Observer','Advance the chart with Step or Play and compare the forecast with the reading.','Open Signal Studio','signal',has('step'),'play'],
 ['Analyst','Answer a practice question correctly in the Academy. '+count+' of 3 lessons complete.','Take a lesson','academy',count>0,'evaluation'],
 ['Experimenter','Choose a configuration and select Run & save in the Arena.','Run a challenge','arena',tasks.size>0,'arena'],
 ['Research contributor','Save a setup on each of the six synthetic tasks. '+tasks.size+' of 6 complete.','Open task '+(next+1),'arena/'+next+'-3-30-50',tasks.size===6,'community']
 ]
}
function journeyIntro(){
 const rows=journeySteps(),done=rows.filter(r=>r[4]).length
 return `<section class="path-intro"><div><div class="eyebrow">Guided practice · ${done} / 5</div><h2>${done===5?'Your practice record':done?'Continue your experiments':'Predict your first signal'}</h2></div><a class="primary" href="#start">${done?'View progress':'Start here'} ↗</a></section>`
}
function journeyPage(){
 return heading('Start here','Make a prediction, test it against a reading and work through six community challenges. No account needed.')+`
 <div class="path-grid">
 <section class="panel path-practice">
 <div class="eyebrow">01 / Synthetic sensor · 20 seconds</div>
 <h2>What comes next?</h2>
 <p>Imagine a sensor that rises by two units every second. Choose the next reading.</p>
 <div class="path-bars" aria-label="Readings over time" role="group">${[2,4,6,8,'?'].map((x,i)=>`<span style="--level:${(i+1)*18}%">${x}</span>`).join('')}</div>
 <div class="buttons" role="group" aria-label="Predicted reading">${[8,10,12].map(v=>`<button type="button" class="outline" data-guess="${v}" aria-pressed="false">${v}</button>`).join('')}</div>
 <p role="status" id="path-feedback">The last observed reading was 8.</p>
 <a href="#signal" class="primary">Try Signal Studio ↗</a>
 </section>
 <section class="panel"><div class="eyebrow">Your milestones</div><h2 id="path-score"></h2>
 <progress id="path-meter" aria-label="Practice milestones" max="5"></progress>
 <div id="path-rows"></div>
 <p id="path-local">Progress is local to this browser. Milestones carry no cash value and do not certify model performance.</p>
 <div class="buttons"><button class="outline" id="path-save">Export progress</button><a class="outline" href="#portfolio">My profile ↗</a><a class="outline" href="#bounties">Explore bounties ↗</a></div>
 </section></div>`
}
function setupJourney(){
 function refresh(){
  const rows=journeySteps(),done=rows.filter(r=>r[4]).length
  $('#path-score').textContent=done+' of 5 earned'
  $('#path-meter').value=done
  if(journeyTransient.size)$('#path-local').textContent='Browser storage is unavailable. Export progress before leaving. No credits or payouts.'
  $('#path-rows').innerHTML=rows.map(([name,desc,label,to,earned,icon],i)=>`<div class="path-row">
   <span class="path-stamp" data-earned="${earned}" aria-hidden="true">${earned?'✓':i+1}</span>
   <div><h3>${name}${earned?' · Earned':''}</h3><p>${desc}</p>${i?`<a href="#${to}" class="source">${label} ↗</a>`:'<button class="source" id="path-focus">Try the exercise</button>'}</div></div>`).join('')
  $('#path-focus').onclick=()=>document.querySelector('[data-guess]').focus()
 }
 refresh()
 document.querySelectorAll('[data-guess]').forEach(b=>b.onclick=()=>{
  const correct=b.dataset.guess==='10'
  document.querySelectorAll('[data-guess]').forEach(x=>x.setAttribute('aria-pressed',String(b===x)))
  $('#path-feedback').textContent=correct?'Correct. The reading is 10. In Signal Studio, try the sudden shift to see what happens when the pattern changes.':'Try adding 2 to the last reading. The previous increase was from 6 to 8.'
  if(correct){journeyMark('forecast');refresh()}
 })
 $('#path-save').onclick=()=>download('deepsynaps-progress.json',{verified:false,practice:journeySteps().map(([name,,,,earned])=>({name,earned}))})
}
