import {learn,lessons,guide,summary} from './lab-core.mjs'
import {decode,code} from './sensor.mjs'
import {prepare} from './community.mjs'
const a=(key,label,icon='models')=>`<a href="#${key}" class="outline" data-hue="${icon}">${glyph(icon)}${esc(label)}</a>`
const btn=(key,label,icon='play')=>`<button type="button" class="outline" data-do="${key}" data-hue="${icon}">${glyph(icon)}${esc(label)}</button>`
const actions=s=>'<div class="buttons">'+s+'</div>'
const box=(title,s)=>`<section class="panel"><h2>${title}</h2>${s}</section>`
const row=(label,val)=>`<span class="lab-metric"><small>${esc(label)}</small><strong>${esc(val)}</strong></span>`
const card=(title,body,links)=>`<article class="panel lab-card"><h3>${esc(title)}</h3><p>${esc(body)}</p>${actions(links)}</article>`
const nav={deepy:'Ask Deepy',sensors:'Sensor lab',studio:'Developer Studio',evidence:'Evidence',forum:'Forum',academy:'Academy',partners:'Partners'}
const labUrl=key=>'https://deepsynaps.ai/hub/#'+key
let complete=[false,false,false],step=0
try{let saved=JSON.parse(localStorage.getItem('ds-course-1'));if(Array.isArray(saved)&&saved.length===3)complete=saved.map(x=>x===true)}catch{}
function deepy(){
 return heading('Ask Deepy','Get help finding a tool, interpreting a benchmark or exploring a partnership.')+
 `<div class="lab-split">${box('What would you like to explore?',`<form id="ask"><div class="field"><label for="q">Ask about DeepSynaps</label><textarea id="q" required rows="3" maxlength="800" placeholder="How can I test memory retention?"></textarea></div>
 <label class="cm-check"><input type="checkbox" id="network-help">Use the existing Deepy service for this question. The service may use an external AI provider. Keep private and clinical information out.</label>
 <button class="primary">Ask Deepy</button></form><div id="reply" role="status"></div>`)}
 ${box('Quick questions', ['How does AWIM work?','How do I use the API?','How do I run a sensor test?','How do I sponsor a challenge?','How can I earn rewards?'].map(q=>`<button class="hit" data-ask="${q}">${q} ↗</button>`).join('')+'<p>Quick questions use the local Hub guide. No account required.</p>')}</div>`
}
function sensors(){
 return heading('Sensor lab','Move your finger across the pad. A small online learner predicts the height of your next touch.')+
 `<div class="lab-split">${box('Capture a signal',`<canvas width="720" height="360" id="pad" aria-label="Touch or drag across the pad, or choose the sample signal below"></canvas>
 <p id="count" role="status">Draw at least 10 points. Lift to compare predictions.</p>
 ${actions(btn('sample','Sample signal')+btn('clear','Clear','reset'))}
 <div class="field"><label for="media">Or choose a small photo or audio file</label><input type="file" id="media" accept="image/jpeg,image/png,image/webp,audio/wav,audio/mpeg,audio/mp4,audio/webm"></div>
 <p>Up to 4 MB and 30 seconds of audio. Use non-sensitive samples. The app extracts column brightness or sound levels locally, without uploading or saving the file.</p>`)}
 ${box('Prediction error',`<div class="field"><label for="gain">Learning rate <output id="ratio">20%</output></label><input type="range" min="1" max="100" value="20" id="gain"></div><div id="analysis" aria-live="polite"></div><p>The teal line is the forecast. Purple shows the observed samples. Lower RMSE is better. The baseline always predicts 0.5.</p>${actions(a('arena','Compare synthetic learners','playground'))}<p>This local exercise does not run AWIM.</p>`)}</div>`
}
async function extract(f){
 if(!f||!f.size||f.size>4194304)throw Error('Choose a file up to 4 MB.')
 if(/^image\/(png|jpeg|webp)$/.test(f.type)){
 const img=await createImageBitmap(f,{resizeWidth:180,resizeHeight:64})
 const canvas=document.createElement('canvas');canvas.width=180;canvas.height=64
 const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);img.close()
 const pixels=ctx.getImageData(0,0,180,64).data
 return Array.from({length:180},(_,x)=>{let total=0;for(let i=x*4;i<pixels.length;i+=720)total+=pixels[i]+pixels[i+1]+pixels[i+2];return total/(64*3*255)})
 }
 if(!f.type.startsWith('audio/'))throw Error('Choose JPEG, PNG, WebP or a supported audio clip.')
 const ctx=new OfflineAudioContext(1,8000,8000)
 const audio=await ctx.decodeAudioData(await f.arrayBuffer())
 if(audio.duration>30||audio.length<180)throw Error('Choose an audio clip between 0.1 and 30 seconds.')
 const x=audio.getChannelData(0)
 return Array.from({length:180},(_,i)=>{let sum=0,start=Math.floor(i*x.length/180),end=Math.floor((i+1)*x.length/180);for(let j=start;j<end;j++)sum+=x[j]**2;return Math.min(1,Math.sqrt(sum/(end-start)))})
}
function trace(root){
 const el=id=>root.querySelector('#'+id),pad=el('pad'),ctx=pad.getContext('2d')
 let values=[],type='touch',pen=null,id=0
 function plot(){
 ctx.clearRect(0,0,720,360)
 for(let j=0;j<=360;j+=60){ctx.fillStyle='#314767';ctx.fillRect(0,j,720,1)}
 function line(array,color){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=3;array.forEach((v,i)=>ctx.lineTo(i*719/Math.max(1,array.length-1),355-350*v));ctx.stroke()}
 line(values,'#bb91ff')
 el('ratio').textContent=el('gain').value+'%'
 if(values.length<10){el('analysis').textContent='Waiting for samples.';return}
 const result=learn(values,+el('gain').value/100)
 line(result.forecast,'#3bf5d6')
 el('analysis').innerHTML=`<div class="lab-grid">${row('Forecast RMSE',result.adaptive.toFixed(3))}${row('Fixed RMSE',result.fixed.toFixed(3))}</div><p>${values.length} samples · ${type}</p>${btn('exportSignal','Export numeric trace','download')}`
 el('analysis').querySelector('button').onclick=()=>download('sensor-trace.json',{type,...result})
 }
 const move=e=>{if(e.pointerId!==pen||values.length>=2000)return;values.push(Math.min(1,Math.max(0,1-(e.clientY-pad.getBoundingClientRect().top)/pad.clientHeight)));plot()}
 pad.onpointerdown=e=>{if(pen!==null)return;id++;pen=e.pointerId;pad.setPointerCapture(pen);values=[];type='touch';el('media').value='';move(e)}
 pad.onpointermove=move
 pad.onlostpointercapture=()=>{pen=null;el('count').textContent=values.length>=10?'Trace ready. Adjust the learning rate to compare.':'Draw a longer stroke.'}
 el('gain').oninput=plot
 el('media').onchange=async e=>{
 const now=++id
 try{const f=e.target.files[0];if(!f)return;const samples=await extract(f);if(now!==id)return;type=f.type.startsWith('audio')?'sound levels':'brightness';values=samples;plot();el('count').textContent='File processed on this device.'}
 catch{if(now===id)el('count').textContent='Use a supported image or short audio clip within the size limit.'}
 finally{if(now===id)e.target.value=''}
 }
 for(const action of ['sample','clear'])root.querySelector('[data-do='+action+']').onclick=()=>{id++;el('media').value='';type='synthetic';values=action==='clear'?[]:Array.from({length:180},(_,i)=>.5+.38*Math.sin(i/(i<90?8:3)));plot();el('count').textContent=values.length?'Synthetic trace ready.':'Draw a new signal.'}
 plot()
}
function studio(){
 return heading('Developer Studio','Inspect the live public catalogue and test your integration without credentials.')+
 box('Build a request',`<div class="field"><label for="filter-model">Model ID</label><select id="filter-model">${all.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('')}</select></div>
 <div class="field"><label for="runtime">Language</label><select id="runtime"><option>Python</option><option>JavaScript</option><option>cURL</option></select></div><pre class="output" id="source-code"></pre>${actions(btn('test','Run catalogue request')+btn('snippet','Save example','download')+btn('copyCode','Copy code','copy'))}
 <p role="status" id="timing">The test uses browser fetch. Examples run in your own environment.</p><pre class="output" id="response-studio" hidden></pre>`)+
 box('Run on your own machine',actions(a('clients','Signal API & SDKs','play')+a('developers','API reference')+a('account','API keys','pilots')+'<a class="outline" data-hue="download" href="sensor.mjs" download>Download benchmark module</a>')+'<p>Requests here read public metadata. Timing covers this tab only. Inference, billing and private keys remain disabled.</p>')
}
function studioEvents(root){
 const get=id=>root.querySelector('#'+id)
 let n=0,version=0,script,ext
 const endpoint='https://deepsynaps.ai/hub/catalogue.json'
 function change(){
 version++
 const key=JSON.stringify(get('filter-model').value)
 const examples=[
 ['py',`import json, urllib.request\nwith urllib.request.urlopen("${endpoint}", timeout=12) as res:\n    data = json.load(res)\nprint(next(x for x in data["entries"] if x["id"] == ${key}))`],
 ['mjs',`const response = await fetch("${endpoint}")\nif (!response.ok) throw Error(response.status)\nconst data = await response.json()\nconsole.log(data.entries.find(row => row.id === ${key}))`],
 ['sh',`curl -fsSL '${endpoint}' | jq '.entries[] | select(.id == ${key})'`]]
 ;[ext,script]=examples[get('runtime').selectedIndex];get('source-code').textContent=script
 get('response-studio').hidden=true;get('timing').textContent='Test uses browser fetch. cURL example requires jq.'
 }
 root.onchange=change;change()
 root.querySelector('[data-do=copyCode]').onclick=()=>copy(script)
 root.querySelector('[data-do=snippet]').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([script],{type:'text/plain'}));a.download='catalogue.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
 root.querySelector('[data-do=test]').onclick=async()=>{
 const now=++version,t=performance.now();n++;get('timing').textContent='Requesting…'
 try{const res=await fetch('catalogue.json',{cache:'no-store',signal:AbortSignal.timeout(12000)}),data=await res.json()
 if(now!==version)return
 const r=data.entries.find(x=>x.id===get('filter-model').value);if(!res.ok||!r)throw Error()
 get('timing').textContent=`${res.status} OK · ${Math.round(performance.now()-t)} ms · ${n} requests in this view`
 get('response-studio').hidden=false;get('response-studio').textContent=JSON.stringify(r,null,2)
 }catch{if(version===now)get('timing').textContent='Request failed. Check the connection and retry.'}
 }
}

function evidence(){
 return heading('Research dashboard','Track public benchmark activity alongside the evidence required for each research goal.')+
 `<div class="lab-grid">${row('Recorded events','349')}${row('Research targets','6')}${row('Public configurations','450 possible')}</div>
 <p>Replay uses a recorded synthetic run. Board counts are fetched from the shared Arena. A public score cannot establish a production or clinical claim.</p>
 ${actions(a('observatory/89','Inspect decision 89','observatory')+a('evaluation','Release criteria','evaluation')+a('papers','Research notes','research')+btn('refresh','Refresh board','reset'))}
 <div class="lab-tiles">${goals.map(([id,t,d],i)=>card(id+' · '+t,d,`<div class="board-data" data-task="${i}">Reading shared board…</div>${a('arena/'+i+'-3-30-50','Try benchmark','playground')}`)).join('')}</div>
 ${box('Independent acceptance','<p>This dashboard has no signed acceptance evidence for AWIM or ANN-X. All six goals remain unverified here. Activity counts describe public experiments only.</p>'+btn('report','Download snapshot','download'))}`
}
const discussion=['How quickly can a learner adapt to a new signal?','When does memory help after a reversal?','Does a larger update improve later predictions?','Can a learner recover without explicit task labels?','Do five noisy agents beat a single learner?','Is a small accuracy gain worth extra compute?']
function forum(){
 return heading('Research forum','Explore open questions from the lab. Share configurations publicly and submit written replies for moderation.')+
 `<div class="field"><label for="thread">Discussion topic</label><select id="thread">${discussion.map((s,i)=>`<option value="${i}">M${i+1} · ${s}</option>`).join('')}</select></div><div id="conversation"></div>`
}
async function entries(i){
 const r=await fetch('/.netlify/functions/arena?task='+i,{signal:AbortSignal.timeout(9000)})
 if(!r.ok)throw Error()
 const rows=(await r.json()).entries
 return rows.filter(x=>decode(code(x))?.task===i&&Number.isFinite(x.score))
}
async function thread(root){
 const i=+root.querySelector('#thread').value,area=root.querySelector('#conversation')
 area.innerHTML=box(discussion[i],`<p>${esc(goals[i][2])}</p><p>Start with three agents and a 30% learning rate. Change one setting, measure the difference and explain what you think caused it.</p>${actions(a('arena/'+i+'-3-30-50','Run this experiment','playground')+btn('reply','Send a reply for review','collaborate')+btn('shareThread','Copy topic link','copy'))}`)+box('Shared experiments','<div id="public-results">Reading the shared board…</div>')+box('Discussion notes','<p>Written replies go privately to the team. Only separately approved material may be published. A posted Arena configuration appears in the shared experiments above.</p><div id="approved"></div>')
 const target=area.querySelector('#public-results'),approved=area.querySelector('#approved')
 fetch('discussion.json').then(r=>r.json()).then(list=>{
 const matches=list.filter(r=>r.topic===i&&r.approved===true)
 approved.innerHTML=matches.map(r=>`<article><b>${esc(r.by)}</b><p>${esc(r.text)}</p></article>`).join('')||'<p>No approved replies yet.</p>'
 }).catch(()=>approved.textContent='Replies unavailable.')
 try{
 const rows=await entries(i)
 target.innerHTML=rows.slice(0,8).map(r=>`<a class="hit" href="#arena/${code(r)}"><span>${r.agents} agents · ${r.rate}% learning · ${r.memory}% recall</span><b>${r.score.toFixed(3)} ↗</b></a>`).join('')||'<p>No shared setups for this topic yet.</p>'
 }catch{target.textContent='Shared experiments unavailable.'}
}
function academy(){
 const l=lessons[step],n=complete.filter(Boolean).length
 return heading('DeepSynaps Academy','A three-part introduction to learning from signals. Your progress stays in this browser.')+
 `<div class="lab-grid">${lessons.map(([title],i)=>`<button data-step="${i}" class="lab-metric" aria-pressed="${i===step}"><small>Lesson ${i+1} · ${complete[i]?'Complete':'Practice'}</small><strong>${title}</strong></button>`).join('')}</div>`+
 box(l[0],`<p>${l[1]}</p>${a(l[4],'Try the exercise','playground')}<h3>${l[2]}</h3>${l[3].map((answer,i)=>`<button class="hit" data-choice="${i}">${answer}</button>`).join('')}<p role="status" id="feedback"></p>${step<2?btn('next','Next lesson'):''}`)+
 box('Course progress · '+n+'/3',n===3?`<div class="field"><label for="student">Name for the completion record</label><input id="student" autocomplete="off" maxlength="70"></div>${btn('print','Print practice certificate','download')}<p>Self-assessed, unaccredited learning record. No identity verification or professional qualification.</p>`:'<p>Answer each question correctly to unlock a printable practice certificate.</p>')+
 actions('<a class="outline" data-hue="models" href="https://deepsynapsacademy.com/" target="_blank" rel="noopener">Visit the full Academy ↗</a>'+btn('workshop','Request a team workshop','pilots'))
}
function partners(){
 return heading('Investor & partner briefing','DeepSynaps explores how systems can learn from changing sensor signals and retain useful experience.')+
 `<section class="panel cm-feature"><div class="eyebrow">Research programme · Public briefing</div><h2>From signals to decisions</h2><p>Follow one recorded decision, challenge a learner under changing conditions, then inspect what still needs independent verification.</p>${actions(a('observatory/89','Replay a decision','observatory')+a('evidence','Review evidence','evaluation')+btn('brief','Print briefing','download')+btn('shareBrief','Copy briefing link','copy'))}</section>
 <div class="lab-tiles">${card('Research','ANN-X explores individual learners, NERVE coordinates groups and AWIM investigates world models. ASLIM tracks research and evaluation.',a('architecture','Architecture'))}
 ${card('Products','Explore GPU efficiency, personal agents, clinical software and wearable research. Each product has its own access and validation requirements.',a('applications','Product directory','applications'))}
 ${card('Commercial path','Discuss a scoped £1,500 GPU assessment, a research partnership or challenge sponsorship. Prices are indicative. No guaranteed savings.',a('enterprise','Commercial options','pilots'))}
 ${card('Next milestones','Verify retention after restarts, outperform matched single learners and repeat results independently before considering deployment.',btn('partner','Request a conversation','collaborate'))}</div>
 <p>This public overview excludes confidential data, investment terms and financial projections.</p>`
}
function admin(){
 return heading('Review workspace','Work locally with a redacted queue. This page grants no access to production accounts, private forms or payment data.')+
 box('Team operations',`<p>Use authorised Netlify access to read incoming enquiries. Bring only case references and categories here. No names, messages or email addresses are needed.</p>${actions('<a class="outline" data-hue="models" href="https://app.netlify.com/projects/deepsynaps-web/forms" target="_blank" rel="noopener noreferrer">Open Netlify Forms ↗</a>'+a('evidence','Research activity','evaluation'))}`)+
 box('Review queue',`<form id="case-form"><div class="field"><label for="case-id">Case reference</label><input id="case-id" pattern="[A-Za-z0-9_]{2,40}" required maxlength="40" placeholder="LAB_001"></div><div class="field"><label for="case-kind">Category</label><select id="case-kind">${caseKinds.map(t=>`<option>${t}</option>`).join('')}</select></div><button class="primary">Add case</button></form>
 <div class="field"><label for="import">Restore a redacted queue JSON file</label><input id="import" type="file" accept=".json"></div><p>Temporary session. Export before leaving the page. Status changes are personal review notes. They cannot publish content, issue rewards or approve a release.</p>
 <div id="queue"></div><p id="admin-msg" role="status"></p>${actions(btn('exportCases','Export queue','download')+btn('handoff','Export research review tasks','research'))}`)+
 box('Review checklist','<p>Confirm contributor rights, check reproducibility, separate held-out tests, compare matched budgets and request independent review. Obtain publication permission separately. No automatic training or payouts.</p>')
}
const caseKinds=['Research','Discussion','Paper','Marketplace','Collaboration','Enterprise','Credit interest','Sponsorship','Bounty']
const stages=['New','Needs evidence','Accepted for review','Closed']
function queue(root){
 let rows=[]
 const get=id=>root.querySelector('#'+id),msg=get('admin-msg')
 function draw(){
 const stats=summary(rows)
 get('queue').innerHTML='<div class="lab-grid">'+row('Cases',stats.total)+row('Commercial leads',stats.leads)+row('For review',stats.review)+row('Closed',stats.closed)+'</div>'+rows.map((r,i)=>`<div class="field"><label for="stage${i}">${esc(r.id)} · ${esc(r.category)}</label><select data-index="${i}" id="stage${i}">${stages.map(s=>`<option ${s===r.stage?'selected':''}>${s}</option>`).join('')}</select></div>`).join('')
 }
 draw()
 get('case-form').onsubmit=e=>{e.preventDefault();const id=get('case-id').value;if(rows.length>=250||rows.some(r=>r.id===id)){msg.textContent='Duplicate reference or 250-case limit.';return}
 rows.push({id,category:get('case-kind').value,stage:stages[0]});draw();get('case-id').value='';msg.textContent='Added locally.'}
 get('queue').onchange=e=>{rows[Number(e.target.dataset.index)].stage=e.target.value;draw()}
 get('import').onchange=async e=>{
 try{const f=e.target.files[0];if(f.size>100000)throw Error()
 const list=JSON.parse(await f.text());if(!Array.isArray(list)||list.length>250||new Set(list.map(x=>x.id)).size!==list.length)throw Error()
 const clean=list.map(({id,category,stage})=>{if(typeof id!=='string'||!/^[A-Za-z0-9_]{2,40}$/.test(id)||!caseKinds.includes(category)||!stages.includes(stage))throw Error();return {id,category,stage}})
 if(rows.length&&!confirm('Replace this temporary queue with the imported list?'))return
 rows=clean;draw();msg.textContent='Queue loaded.'}catch{msg.textContent='Use a valid redacted queue export.'}
 }
 root.querySelector('[data-do=exportCases]').onclick=()=>download('review-queue.json',rows)
 root.querySelector('[data-do=handoff]').onclick=()=>{
 const pending=rows.filter(r=>['Research','Paper','Bounty'].includes(r.category)&&r.stage===stages[2])
 if(!pending.length){msg.textContent='Mark a research, paper or bounty case as accepted for review first.';return}
 download('research-review.json',{schema:'ds-review-v1',dispatch:false,approval:false,tasks:pending.map(r=>({reference:r.id,checks:['rights','reproduction','matched controls','retention','independent review']}))})
 }
}

function printView(title,content){
 const sheet=document.createElement('section')
 sheet.id='lab-print';sheet.innerHTML=`<h3>DeepSynaps · AI Lab</h3><h1>${title}</h1>${content}<p>${new Date().toISOString().slice(0,10)} · deepsynaps.ai/hub/</p>`
 document.body.append(sheet);try{window.print()}finally{sheet.remove()}
}
export function mount(root,page){
 if(!root.isConnected)return
 const body={deepy,sensors,studio,evidence,academy,partners,forum,admin}[page]()
 root.innerHTML=`<nav class="cm-tabs" aria-label="Lab tools">${Object.entries(nav).map(([k,v])=>`<a href="#${k}" ${page===k?'aria-current="page"':''}>${v}</a>`).join('')}</nav>${body}`
 const get=id=>root.querySelector('#'+id)
 if(page==='admin')queue(root)
 if(page==='sensors')trace(root)
 if(page==='studio')studioEvents(root)
 if(page==='forum'){
 const key=location.hash.split('/')[1]
 if(/^[0-5]$/.test(key))get('thread').value=key
 thread(root);get('thread').onchange=()=>go('forum/'+get('thread').value)
 }
 if(page==='deepy'){
 const ask=get('ask'),q=get('q'),reply=get('reply')
 let revision=0
 async function respond(remote){
 if(!q.value.trim())return
 const ticket=++revision,query=q.value.trim()
 let [answer,dest]=guide(query),method='Local guide'
 if(remote&&dest!=='clinical'){
 reply.textContent='Asking Deepy…'
 try{
 const res=await fetch('/.netlify/functions/deepy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({site:'web',page:'/hub/',question:query}),signal:AbortSignal.timeout(14000)})
 const data=await res.json()
 if(!res.ok||!data.answer)throw Error()
 answer=data.answer;method=data.source==='model'?'Deepy · AI response':'Deepy · site knowledge'
 }catch{method='Service unavailable · local guide'}
 }
 if(ticket===revision)reply.innerHTML=`<div class="notice"><b>${esc(method)}</b><p>${esc(answer)}</p>${a(dest,'Open related tool','play')}</div>`
 }
 ask.onsubmit=e=>{e.preventDefault();respond(get('network-help').checked)}
 root.querySelectorAll('[data-ask]').forEach(b=>b.onclick=()=>{q.value=b.dataset.ask;get('network-help').checked=false;respond(false)})
 }
 if(page==='evidence'){
 const snapshot=[],button=root.querySelector('[data-do=report]')
 button.disabled=true
 Promise.all(Array.from(root.querySelectorAll('[data-task]'),async el=>{
 const i=+el.dataset.task
 try{const list=await entries(i)
 snapshot[i]={target:goals[i][0],setups:list.length,topScore:list[0]?.score??null}
 el.textContent=list.length?list.length+' shared · Best '+list[0].score.toFixed(3)+'/100':'No shared runs yet'
 }catch{el.textContent='Board unavailable';snapshot[i]={target:goals[i][0],setups:null}}
 })).then(()=>button.disabled=false)
 button.onclick=()=>download('evidence-snapshot.json',{at:new Date().toISOString(),scope:'Public synthetic benchmark only',independentAcceptance:'not established',snapshot})
 }
 root.onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.step!==undefined){step=+b.dataset.step;mount(root,page);return}
 if(b.dataset.choice!==undefined){
 if(+b.dataset.choice!==lessons[step][4]){get('feedback').textContent='Try again. Review the lesson above.';return}
 complete[step]=true
 let stored=true;try{localStorage.setItem('ds-course-1',JSON.stringify(complete))}catch{stored=false}
 mount(root,page);get('feedback').textContent='Correct. '+(stored?'Progress saved.':'Progress stays in this tab.')
 }
 switch(b.dataset.do){
 case 'next':step=(step+1)%3;mount(root,page);break
 case 'refresh':mount(root,page);break
 case 'shareThread':copy(labUrl('forum/'+get('thread').value));break
 case 'reply':prepare('Discussion',discussion[+get('thread').value],'Configuration — \nComparison — \nFinding — \nLimitations — ');break
 case 'workshop':prepare('Enterprise','Team workshop');break
 case 'partner':prepare('Collaboration','Partner briefing request');break
 case 'print':if(complete.every(Boolean))printView('Certificate of practice',`<h2>${esc(get('student').value.trim()||'Learner')}</h2><p>Completed the three sensor learning knowledge checks in this browser.</p><p>Observation · Memory · Independent evaluation</p><p>Self-assessed practice only. No identity verification, accreditation or professional qualification.</p>`);break
 case 'shareBrief':copy(labUrl('partners'));break
 case 'brief':printView('Investor & partner briefing',Array.from(root.querySelectorAll('article,.cm-feature')).map(x=>`<h3>${esc(x.querySelector('h2,h3').textContent)}</h3><p>${esc(x.querySelector('p').textContent)}</p>`).join('')+'<p>Public research overview. No investment terms or performance guarantees.</p>');break
 }
 }
}
