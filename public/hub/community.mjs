import {tasks,groups,rates,memories,simulate,score,rank,code,decode} from './sensor.mjs'
const objectives=['Learn an unfamiliar sensor gain from a cold start.','Recall the first signal after a conflicting one.','Reduce late prediction errors across three phases.','Recover quickly when the sensor reverses direction.','Combine noisy sensors to reduce prediction error.','Balance accuracy against the number of agents.']
const metrics=['First 60 samples','First 20 samples after recall','Sum of the three final 20-sample windows','First 20 samples after reversal','All 180 noisy samples','All 180 noisy samples + 0.005 per agent']
const topics=['Bug report','Evaluation','Sensor simulation','Synthetic dataset','Algorithm improvement','Independent breakthrough']
const amounts=[100,250,500,1000,2500,10000]
const prompts=['Report a reproducible problem in a Hub experiment.','Compare a configuration with a baseline using new seeds.','Describe a new type of drift, noise or sensor dropout.','Document a synthetic dataset and how to reproduce it.','Propose an improvement and describe where it fails.','Provide independent evidence across unseen tasks and controls.']
const offers=[
 ['GPU efficiency review','£1,500 pilot estimate','Assess one workload, its baseline spend and a measurable trial.'],
 ['Sponsor a challenge','£5,000–£50,000','Define a problem, evaluation criteria and a separately agreed prize fund.'],
 ['Enterprise API','From £1,000/month','Discuss future volume, latency, support and acceptance testing.'],
 ['Private deployment','£10,000–£100,000+','Scope a private evaluation, deployment constraints and support.'],
 ['PerfFlux shared savings','15–25% of verified savings','Agree a baseline and quality checks before considering a performance fee.'],
 ['Academy workshop','Request a quote','Plan a hands-on sensor intelligence workshop for your team.'],
 ['Sensor feasibility study','Request a quote','Assess a non-clinical use case and design a reproducible benchmark.'],
 ['Founding research partner','Request a proposal','Plan joint research, milestones, ownership and publication rights.']]
const plans=[['Developer',10,1000],['Researcher',45,5000],['Professional',80,10000],['Business',350,50000]]
const rooms=[['community','Community'],['forum','Forum'],['arena','Arena'],['leaderboard','Leaderboard'],['bounties','Bounties'],['rewards','Rewards'],['contribute','Contribute'],['marketplace','Marketplace'],['enterprise','Enterprise']]
const palettes=['#36f3c4','#63bcff','#bb9aff','#ff9962','#ff8ecc','#f4d167']
const icons=['play','nerve','check','evaluation','models','architecture']
const service='/.netlify/functions/arena'
let sessionOnly=false,opponent=null
function read(k,d){try{return JSON.parse(localStorage.getItem(memberKey(k)))??d}catch{return d}}
function save(k,v){try{localStorage.setItem(memberKey(k),JSON.stringify(v))}catch{sessionOnly=true;toast('Storage unavailable. This change lasts only in this tab.')}}
let runs=(hubUser?.setups||[]).map(decode).filter(validRun),profile=read('name',''),current=runs[0]||{task:1,agents:3,rate:30,memory:50},subject='Evaluation',notes='',kind='Research'
function validRun(c){return c&&decode(code(c))}
const act=(id,label,icon='play',primary=false)=>`<button class="${primary?'primary':'outline'}" data-hue="${icon}" data-op="${id}">${glyph(icon)}${esc(label)}</button>`
const link=(route,label,icon='models')=>`<a class="outline" data-hue="${icon}" href="#${route}">${glyph(icon)}${esc(label)}</a>`
const opts=(list,v)=>list.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')
const taskPick=()=>`<div class="field"><label for="mission">Challenge</label><select id="mission">${tasks.map((x,i)=>`<option value="${i}" ${current.task===i?'selected':''}>M${i+1} · ${x}</option>`).join('')}</select></div>`
const block=(title,sub,inner)=>heading(title,sub)+inner
const buttons=x=>'<div class="buttons">'+x+'</div>'
const tag=t=>'<div class="eyebrow">'+esc(t)+'</div>'
const card=(i,small,title,desc,actions)=>`<article class="panel cm-card" style="--accent:${palettes[i%6]}"><div class="cm-icon">${glyph(icons[i%6])}</div>${tag(small)}<h3>${esc(title)}</h3><p>${esc(desc)}</p>${buttons(actions)}</article>`
const lesson=`<details class="panel"><summary>How the benchmark works</summary><p>Three 60-sample phases change the target gain from 0.85 to −0.65 and back. Each agent updates a linear weight after predicting. Recall blends a saved weight into the third phase. The ensemble averages predictions.</p><p>Each seed scores 100 ÷ (1 + loss). Loss uses mean squared error over the indicated windows. The board averages seeds 71, 191, 277 and 991. Ties use configuration ID. These are public synthetic exercises. Model qualification requires separate, unseen tests.</p></details>`
function home(){
 return block('Community lab','Build a sensor experiment, compare your result and share what you learned.',`
 <section class="panel cm-feature">${tag('Featured challenge  /  M2')}<h2>Can a learner adapt<br>without forgetting?</h2><p>Reverse the signal, restore it and measure what the learner remembers. Start free in your browser.</p>${buttons(act('task1','Enter the Arena','play',true)+link('leaderboard','View rankings','playground')+link('enterprise','Sponsor a challenge','pilots'))}</section>
 <div class="heading"><h2>Six intelligence challenges</h2></div><div class="grid">${tasks.map((t,i)=>card(i,'M'+(i+1),t,objectives[i],act('task'+i,'Try challenge',icons[i]))).join('')}</div>
 <div class="heading"><h2>Work together</h2></div><div class="grid">${card(2,'Discussion','How much memory is enough?','Send a question or a finding for moderator review. Include a configuration ID so others can reproduce it.',link('forum/1','Join discussion','collaborate'))}${card(1,'Research papers','Publish a method','Read the lab library or propose a paper with a public link, a method and its limitations.',link('research','Library')+act('paper','Propose paper','research'))}${card(3,'Collaboration','Find a research partner','Tell us which challenge you work on and what expertise would help.',act('partner','Find collaborators','applications'))}</div>
 <div class="heading"><h2>Contributor profile</h2></div><section class="panel"><p>Your alias stays on this browser. Setups sync with your account. Public rankings identify configurations, never your name.</p><form id="profile" class="buttons"><input class="search" name="alias" maxlength="36" required aria-label="Contributor alias" placeholder="Choose an alias" value="${esc(profile)}"><button class="primary">Save alias</button></form><p>${runs.length} saved runs · ${new Set(runs.map(c=>c.task)).size} of 6 challenges tried</p>${buttons(link('rewards','My progress','pilots')+link('account','Account access','collaborate')+act('forget','Clear alias and account setups','reset'))}</section>`)}
function arena(){
 return block('Intelligence Arena','Sensor lab and model factory · Configure a small online learner. No account or real-world data required.',`
 <div class="columns"><section class="panel">${tag('01 / Sensor lab')}${taskPick()}<p>${objectives[current.task]}</p>${tag('02 / Model factory')}
 ${[['agents','Agents',groups],['rate','Learning rate (%)',rates],['memory','Recall blend (%)',memories]].map(([key,label,values])=>`<div class="field"><label for="cm-${key}">${label}</label><select data-param="${key}" id="cm-${key}">${opts(values,current[key])}</select></div>`).join('')}
 ${buttons(act('run',hubUser?'Run & save':'Sign up to save','play',true)+act('reset','Baseline','reset'))}</section><section class="panel" id="cm-result"></section></div>${lesson}
 <div class="heading"><h2>Recent experiments</h2></div><div id="cm-history"></div>`)}
function plot(c){
 const {rows}=simulate(c),path=k=>rows.map((r,i)=>(i?'L':'M')+(i*3)+' '+(98-r[k]*76).toFixed(1)).join('')
 return `<svg class="cm-plot" viewBox="0 0 540 206" role="img" aria-label="Seed 71, teal predictions against purple targets across three signal phases"><path d="M180 0V185M360 0V185M0 98H540" stroke="#395176" stroke-dasharray="4 5"/><path d="${path('target')}" stroke="#be9bff" stroke-width="2" fill="none"/><path d="${path('prediction')}" stroke="#2df3cc" stroke-width="1.7" fill="none"/><g fill="#c0cee8" font-size="15" text-anchor="middle"><text x="90" y="201">Learn</text><text x="270" y="201">Reverse</text><text x="450" y="201">Recall</text></g></svg>`
}
const baseline=()=>({task:current.task,agents:1,rate:15,memory:0})
const record=c=>({benchmark:'DS-sensor-v2',configuration:code(c),settings:c,task:tasks[c.task],score:score(c),seeds:[71,191,277,991]})
function results(root){
 const saved=runs.some(r=>code(r)===code(current))
 const rival=opponent?.task===current.task?opponent:null
 const delta=score(current)-score(rival||baseline())
 const against=rival?'setup '+code(rival):'baseline'
 const same=rival&&code(rival)===code(current)
 root.querySelector('#cm-result').innerHTML=tag('M'+(current.task+1)+' · '+(saved?'Saved run':'Preview'))+`<div class="cm-figure">${score(current).toFixed(3)}<small> / 100</small></div><p>${delta>=0?'+':''}${delta.toFixed(3)} vs ${against} · ${metrics[current.task]}</p>${rival?'<p>'+ (same?'Change one setting to challenge this score.':'Your score '+(delta>0?'beats':delta<0?'trails':'ties')+' the selected setup.')+'</p>'+buttons(act('leave','End comparison','reset')):''}${plot(current)}<p><b style="color:#37edcf">Prediction</b> · <b style="color:#c6aaff">Target</b> · seed 71</p>
 ${buttons(act('data','Sensor JSON','download')+act('share','Copy setup','copy')+(saved?act('publish','Post score','evaluation')+act('blind','Private evaluation','nerve')+act('review','Submit evidence','collaborate'):''))}
 <p role="status" id="cm-status">${saved?'Posting shares only the four settings and score. Identical setups share one board entry. Private evaluation sends settings only and returns a receipt for 24 hidden trials. No credit or model approval.':'Run to save your setup and unlock score posting.'}</p>`
 root.querySelector('#cm-history').innerHTML=runs.length?historyRows(runs.slice(0,6)):'<p>Saved results will appear here.</p>'
}
function historyRows(list,shared=false){return list.map((c,i)=>`<button class="hit" data-op="${shared?'face':'load'}${code(c)}"><span>${shared?'#'+(i+1)+' · ':''}${tasks[c.task]} · ${c.agents} agents · ${c.rate}% learning · ${c.memory}% recall</span><b>${score(c).toFixed(3)} ↗</b></button>`).join('')}
function board(){
 const local=rank(runs.filter(c=>c.task===current.task))
 return block('Leaderboard','A public ranking of settings, independent of contributor identity. Higher scores are better.',taskPick()+'<section class="panel"><h2>Shared configurations</h2><p>Select a setup to reproduce it. Change one setting, compare the scores and post your own result.</p><div id="cm-board" role="status">Loading scores…</div>'+buttons(act('reload','Refresh','reset')+link('arena','Open Arena','play'))+'</section><div class="heading"><h2>Personal bests in your account</h2></div>'+(local.length?historyRows(local.slice(0,10)):'<p>No saved runs for this challenge yet.</p>')+lesson)
}
function bounties(){
 return block('Bounties','Open research briefs · Proposed awards only. No funded prizes or payment commitments.',`<div class="grid">${topics.map((t,i)=>card(i,amounts[i].toLocaleString('en-GB')+' proposed credits',t,prompts[i],act('apply'+i,'Prepare submission',icons[i]))).join('')}</div><div class="panel"><h2>How review works</h2><p>Reviewers check originality, rights and reproducibility. A candidate improvement needs independent testing on unseen examples, retention checks and human approval. Nothing is automatically trained or deployed.</p>${buttons(link('enterprise','Sponsor a bounty','pilots')+link('rewards','Reward policy'))}</div>`)
}
function rewards(){
 const done=new Set(runs.map(c=>c.task)),better=runs.some(c=>score(c)>score({...c,agents:1,rate:15,memory:0}))
 return block('Rewards','Practice milestones reflect saved account setups. They carry no cash value and never change a billing balance.',`<section class="panel cm-feature">${tag('Practice progress')}<div class="cm-figure">${done.size} / 6</div><progress max="6" value="${done.size}"></progress><p>${esc(profile||'Explorer')} · ${runs.length} distinct saved setups</p>${buttons(link('account','Verify practice','check')+link('start','My progress')+link('arena','Try another challenge','play')+act('portfolio','Export portfolio','download'))}</section><div class="grid">${[['First signal',runs.length>0,'Save an experiment.'],['Baseline breaker',better,'Beat the default single learner.'],['All six',done.size===6,'Save a run in each challenge.']].map(([title,on,d],i)=>card(i,on?'Completed':'Locked',title,d,link('arena','Explore'))).join('')}</div><div class="panel"><h2>Contribution credits</h2><p>Future credits would be non-transferable and subject to review, eligibility and monthly limits. No credits are being issued. Practice scores are separate from verified research contributions.</p>${buttons(link('bounties','See proposed awards','pilots')+link('account','Account & credits')+link('portfolio','Contributor profile')+link('teams','Plan credits','pilots'))}</div>`)
}
function market(){
 return block('Marketplace','Explore free research tools or propose a community resource for review.',`<div class="grid">${card(0,'Free · Dataset','Synthetic signal generator','Download 180 labelled samples with predictions and reproducible settings.',act('data','Download JSON','download'))}${card(2,'Free · Template','Multi-agent learner','Experiment with five local learners and memory recovery.',act('template','Load template','playground'))}${card(1,'Free · Developer','Model catalogue','Use machine-readable research metadata in your own tools.',link('developers','Open API'))}</div><section class="panel"><h2>Propose a listing</h2><p>Submit a public link and licensing information for a tool, dataset or simulator. No paid listings, file uploads or automatic publication.</p>${buttons(act('listing','Submit resource','applications'))}</section>`)
}
function enterprise(){
 return block('Enterprise & sponsorship','Scope a pilot or back a public research challenge. All prices are indicative and subject to a written agreement.',`
 <section class="panel cm-feature">${tag('Challenge sponsorship')}<h2>Fund a better benchmark.</h2><p>Choose a sensor problem, define a measurable target and invite reproducible solutions.</p>${buttons(act('offer1','Discuss sponsorship','pilots',true)+link('bounties','Research briefs','research'))}</section>
 <div class="grid">${offers.map(([t,p,d],i)=>card(i,p,t,d,act('offer'+i,'Request proposal',icons[i]))).join('')}</div>
 <section class="panel">${tag('Indicative · No checkout')}<h2>Estimate a credit budget</h2><p>Credits per request depend on the future release. Adjust these assumptions to compare bundles.</p><div class="columns"><div class="field"><label for="cm-volume">Monthly requests</label><input id="cm-volume" type="number" value="1500" min="1" max="10000000" required></div><div class="field"><label for="cm-cost">Credits per request</label><input id="cm-cost" type="number" value="2" min="1" max="10000" required></div></div><div id="cm-plans" aria-live="polite"></div></section>
 ${buttons(link('pilots','Pilot payback','pilots')+link('applications','GPU calculator','applications'))}`)
}
function estimate(root){
 const inputs=[...root.querySelectorAll('input')],target=root.querySelector('#cm-plans')
 if(!inputs.every(i=>i.validity.valid)){target.textContent='Enter whole requests (1–10 million) and credits (1–10,000).';return}
 const total=inputs[0].valueAsNumber*inputs[1].valueAsNumber
 target.innerHTML='<p>'+total.toLocaleString('en-GB')+' credits needed · single bundle types only</p><div class="grid">'+plans.map(([name,price,size],i)=>{
 const count=Math.ceil(total/size)
 return card(i,'£'+price+' / '+size.toLocaleString('en-GB')+' credits',name,'£'+(price*count).toLocaleString('en-GB')+' for '+count+(count===1?' pack':' packs')+' · '+(size*count-total).toLocaleString('en-GB')+' unused credits',act('plan'+i,'Register interest','pilots'))
 }).join('')+'</div>'
}
function form(){
 return block('Contribute & enquire','Send a research contribution or commercial brief to the DeepSynaps team.',`
 <form class="panel" id="cm-form" method="post" action="/hub/intake.html">
 <input type="hidden" name="form-name" value="hub-community">
 <label hidden>Do not fill this in<input name="trap" tabindex="-1" autocomplete="off"></label>
 <div class="columns"><div class="field"><label for="cm-kind">Category</label><select id="cm-kind" name="category">${opts(['Research','Discussion','Collaboration','Paper','Marketplace','Sponsorship','Enterprise','Credit interest'],kind)}</select></div>
 <div class="field"><label for="cm-topic">Subject</label><input id="cm-topic" name="subject" required maxlength="110" value="${esc(subject)}"></div></div>
 <div class="columns"><div class="field"><label for="cm-alias">Name or alias</label><input id="cm-alias" name="alias" required maxlength="60" value="${esc(profile)}"></div>
 <div class="field"><label for="cm-email">Reply email</label><input id="cm-email" name="email" type="email" autocomplete="email" required maxlength="200"></div></div>
 <div class="field"><label for="cm-note">Method, discussion or project brief</label><textarea id="cm-note" name="message" required minlength="25" maxlength="4000" rows="7" placeholder="Describe your goal, evidence, limitations or sponsorship budget.">${esc(notes)}</textarea></div>
 <div class="field"><label for="cm-ref">Public reference link (optional, HTTPS)</label><input id="cm-ref" type="url" name="reference" pattern="https://.+" maxlength="500"></div>
 <p>No patient data, secrets or confidential material. Netlify stores this submission for the DeepSynaps team to review and reply. It will not appear publicly. <a class="source" href="/privacy" target="_blank" rel="noopener">Privacy</a></p>
 <label class="cm-check"><input type="checkbox" name="permission" value="review" required> I can share this material for review and agree to be contacted about it. Any publication, commercial use or award requires separate agreement.</label>
 <div class="buttons"><button class="primary" type="submit">Send to DeepSynaps</button>${act('save','Download draft','download').replace('<button ','<button type="button" ')}</div><p role="status" id="cm-confirm"></p></form>`)
}
export function prepare(category,title,message=''){
 kind=category;subject=title;notes=message;go('contribute')
}
async function sendForm(ev){
 ev.preventDefault()
 const form=ev.target,button=form.querySelector('[type=submit]'),msg=form.querySelector('[role=status]')
 if(button.disabled)return
 const fields=new FormData(form)
 if(fields.get('message').trim().length<25||!fields.get('alias').trim()||!fields.get('subject').trim()){msg.textContent='Provide a name, subject and at least 25 characters of detail.';return}
 button.disabled=true;msg.textContent='Sending…'
 try{
  const res=await fetch('/hub/intake.html',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(fields),signal:AbortSignal.timeout(16000)})
  const html=await res.text()
  if(!res.ok||/hub-intake-skeleton|id="root"|id="app"/.test(html))throw Error()
  form.innerHTML='<div role="status"><h2>Submission received</h2><p>Thank you. The team can review your submission. No award, purchase or publication has been confirmed.</p></div>'+buttons(link('community','Community')+act('again','Another enquiry','collaborate'))
  subject='Evaluation';notes='';kind='Research'
 }catch{button.disabled=false;msg.textContent='Receipt could not be confirmed. Keep your draft or contact the team at ali.yildirim@deepsynaps.com.'}
}
async function shared(root){
 const el=root.querySelector('#cm-board')
 try{
 const res=await fetch(service+'?task='+current.task,{signal:AbortSignal.timeout(9000)})
 if(!res.ok)throw Error()
 const data=await res.json()
 el.innerHTML=data.entries.length?historyRows(data.entries,true):'<p>No published setups yet. Run a challenge and post the first score.</p>'
 }catch{el.textContent='The shared board is unavailable. Local experiments and rankings still work.'}
}
window.addEventListener('ds-profile',()=>{profile=read('name','')})
const sections={community:home,arena,leaderboard:board,bounties,rewards,contribute:form,enterprise,marketplace:market}
export function mount(root,page){
 if(!root.isConnected)return
 root.innerHTML='<nav class="cm-tabs" aria-label="Community sections">'+rooms.map(([k,label])=>`<a href="#${k}" ${k===page?'aria-current="page"':''}>${label}</a>`).join('')+'</nav>'+sections[page]()
 if(page==='arena')results(root)
 if(page==='leaderboard')shared(root)
 if(page==='enterprise'){estimate(root);root.oninput=()=>estimate(root)}
 if(page==='contribute')root.querySelector('form').onsubmit=sendForm
 if(page==='community'&&!hubUser)root.querySelector('#profile').parentElement.innerHTML='<p>Create a free workspace to keep your setups and earn practice badges.</p><a class="primary" href="#join">Get started free</a>'
 if(page==='community'&&hubUser)root.querySelector('form').onsubmit=e=>{e.preventDefault();profile=e.target.elements.alias.value.trim();save('name',profile);if(!sessionOnly)toast('Alias saved on this device')}
 root.onchange=e=>{
 const el=e.target
 if(el.id==='mission'){opponent=null;current={...current,task:el.selectedIndex};mount(root,page)}
 if(el.dataset.param){current={...current,[el.dataset.param]:+el.value};results(root)}
 }
 root.onclick=async e=>{
 const b=e.target.closest('[data-op]');if(!b)return
 const op=b.dataset.op,i=Number(op.slice(-1))
 if(op.startsWith('task')){opponent=null;current={...current,task:i};go('arena')}
 if(op==='reset'){opponent=null;current=baseline();mount(root,page)}
 if(op==='template'){opponent=null;current={task:4,agents:5,rate:30,memory:75};go('arena')}
 if(op==='run'){
 if(!hubUser){
  try{sessionStorage.setItem('arena-return',code(current))}catch{}
  go('join');return
 }
 b.disabled=true
 try{
  const saved=await workspaceCall('save',{setup:code(current)})
  hubUser.setups=saved.setups
  runs=saved.setups.map(decode)
  if(root.isConnected){results(root);toast('Experiment saved to your account')}
 }catch{toast('Could not save. Refresh and try again.')}
 finally{b.disabled=false}
 }
 if(op==='leave'){opponent=null;results(root)}
 if(op.startsWith('load')||op.startsWith('face')){
 current=decode(op.slice(4));opponent=op.startsWith('face')?{...current}:null;go('arena')
 }
 if(op==='data')download('sensor-'+code(current)+'.json',{...record(current),seed:71,samples:simulate(current).rows})
 if(op==='share')copy(location.origin+location.pathname+'#arena/'+code(current))
 if(op==='portfolio')download('hub-portfolio.json',{alias:profile,results:runs.map(record)})
 if(op==='reload')shared(root)
 if(op==='blind'){
 const c={...current},key=code(c),status=root.querySelector('#cm-status')
 b.disabled=true;status.textContent='Evaluating against a private synthetic test set…'
 try{
 const res=await fetch('/.netlify/functions/blind',{method:'POST',headers:{'Content-Type':'text/plain'},body:key,signal:AbortSignal.timeout(14000)})
 const value=await res.json()
 if(!res.ok||value.configuration!==key||value.trials!==24||value.publicScore!==score(c))throw Error()
 const receipts=read('receipts',{})
 receipts[key]=value;save('receipts',receipts)
 status.innerHTML='24 trials complete · '+esc(value.receipt)+' · Results held for operator review. '+act('receipt','Download receipt','download')
 }catch{b.disabled=false;status.textContent='Evaluation could not be confirmed. Retry this setup later.'}
 }
 if(op==='receipt')download('evaluation-receipt.json',read('receipts',{})[code(current)]||{reference:'ds-blind-1-'+code(current)})
 if(op==='publish'){
 const el=root.querySelector('#cm-status'),c={...current}
 b.disabled=true;el.textContent='Recalculating on the server…'
 try{
 const res=await fetch(service,{method:'POST',headers:{'Content-Type':'application/json'},body:code(c),signal:AbortSignal.timeout(10000)})
 if(!res.ok||(await res.json()).score!==score(c))throw Error()
 el.innerHTML='Configuration ranked. <a class="source" href="#leaderboard">See leaderboard →</a>'
 }catch{el.textContent='Score posting could not be confirmed. Your saved run is unchanged.';b.disabled=false}
 }
 if(op==='review')prepare('Research',tasks[current.task]+' · '+code(current),JSON.stringify({...record(current),receipt:read('receipts',{})[code(current)]?.receipt,comparedWith:opponent?record(opponent):undefined},null,2)+'\n\nWhat I observed — \nLimitations — ')
 if(op.startsWith('apply'))prepare('Research',topics[i],prompts[i]+'\n\nMethod — \nResults — \nLimitations — ')
 if(op==='discuss')prepare('Discussion','How much memory is enough?')
 if(op==='paper')prepare('Paper','Research paper proposal')
 if(op==='partner')prepare('Collaboration','Research collaboration')
 if(op==='listing')prepare('Marketplace','Resource proposal','Resource — \nLicence — \nHow to reproduce — ')
 if(op.startsWith('offer'))prepare(i===1?'Sponsorship':'Enterprise',offers[i][0],offers[i][1]+' · indicative\n\nWorkload or problem — \nBudget — \nSuccess measure — \nTiming — ')
 if(op.startsWith('plan'))prepare('Credit interest',plans[i][0]+' credit pack',root.querySelector('#cm-volume').value+' monthly requests × '+root.querySelector('#cm-cost').value+' credits per request. Please advise on availability.')
 if(op==='save')download('deepsynaps-brief.json',Object.fromEntries(new FormData(b.form)))
 if(op==='again')mount(root,page)
 if(op==='forget'&&confirm('Clear this browser’s alias and all Arena setups from your account? Shared public scores are unaffected.')){try{await workspaceCall('clear')}catch{return toast('Unable to clear. Please retry.')}hubUser.setups=[];runs=[];profile='';journeyTransient.clear();try{localStorage.removeItem(journeyKey)}catch{}save('name','');save('receipts',{});mount(root,page)}
 }
}
export function fromLink(k){const c=decode(k);if(c){opponent=null;current=c}}
