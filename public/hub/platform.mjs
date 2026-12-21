import {release,predict,sample,parseTrace} from './signal.mjs'
import {score,decode,code,tasks} from './sensor.mjs'
import {prepare} from './community.mjs'
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{toast('Storage unavailable. Export to keep your work.');return false}}
let tr=read('ds-lang','en')==='tr'
const T=(en,turkish)=>tr?turkish:en
const tabs={signal:['Signal Studio','Sinyal stüdyosu'],clients:['SDKs','Yazılım kitleri'],versions:['Releases','Sürümler'],portfolio:['Contributor','Katılımcı'],teams:['Teams','Ekipler'],papers:['Research','Araştırma']}
const link=(k,t,h='playground')=>`<a class="outline" data-hue="${h}" href="#${k}">${esc(t)} ↗</a>`
const button=(k,t,h='models')=>`<button type="button" data-cmd="${k}" class="outline" data-hue="${h}">${glyph(h)}${esc(t)}</button>`
const actions=s=>'<div class="buttons">'+s+'</div>'
const panel=(h,b)=>`<section class="panel"><h2>${h}</h2>${b}</section>`
const field=(id,t,v)=>`<div class="field"><label for="${id}">${t}</label>${v}</div>`
const opts=(values,selected)=>values.map(([key,name])=>`<option value="${esc(key)}" ${key===selected?'selected':''}>${esc(name)}</option>`).join('')
const metric=(label,v)=>`<div class="lab-metric"><small>${label}</small><strong>${esc(String(v))}</strong></div>`
const title=(key,s)=>heading(T(...tabs[key]),s)
const demo=[0,.2,.4,.6,.8,1,.8,.6,.4,.2]
function signal(){
 return title('signal',T('Make a prediction, observe the next reading and watch the weights change.','Tahmini, yeni ölçümü ve değişen ağırlıkları adım adım izleyin.'))+
 `<div class="ds-signal"><section class="panel">
 <div class="eyebrow">DS Signal · 1.0</div>
 ${field('mode',T('Input','Girdi'),`<select id="mode">${opts([['shift',T('Sudden shift','Ani değişim')],['wave',T('Wave','Dalga')],['pulse',T('Pulse','Darbe')],['noise',T('Irregular','Düzensiz')],['pad',T('Gamepad · horizontal axis','Oyun kolu · yatay eksen')],['file',T('Device recording','Cihaz kaydı')]])}</select>`)}
 ${field('speed',T('Learning rate','Öğrenme oranı')+' <output id="rate">25%</output>','<input type="range" id="speed" min="1" max="100" value="25">')}
 ${field('data',T('Local CSV or JSON · 100 KB max','Yerel CSV veya JSON · En fazla 100 KB'),'<input id="data" type="file" accept=".csv,.json,.txt">')}
 <p>${T('Use 10–2,000 readings in a value or time,value file, a JSON array or a Sensor Lab trace. Files and gamepad readings stay on this device.','10–2.000 ölçüm kullanın. Tek sütunlu veya time,value CSV, JSON dizisi ya da Sensör Laboratuvarı kaydı seçin. Veriler cihazınızda kalır.')}</p>
 ${actions(link('sensors',T('Touch, photos & audio','Dokunma, fotoğraf ve ses')))}
 </section><section class="panel signal-live"><div class="eyebrow">${T('Next-sample prediction','Sonraki örnek tahmini')}</div>
 <div class="ds-number" id="nextValue">—</div><canvas width="880" height="300" id="signalChart" aria-label="${T('Observed and predicted values','Ölçüm ve tahmin')}"></canvas>
 <p><b style="color:#5bf9d8">● ${T('Forecast','Tahmin')}</b> &nbsp; <b style="color:#ba9fff">● ${T('Observed','Ölçüm')}</b> · <span id="progress"></span></p>
 ${actions(button('start',T('Play','Başlat'),'play')+button('step',T('Step','Bir adım'),'evaluation')+button('restart',T('Restart','Sıfırla'),'reset')+button('trace',T('Export','Dışa aktar'),'download'))}
 <p id="signalStatus" role="status"></p>
 <div id="figures" class="lab-grid"></div></section></div>
 ${panel(T('How to read this run','Sonuçları yorumlama'),T('This educational predictor uses normalized least mean squares. Each forecast is made before updating a bounded weight on the last change. Compare root mean squared error against repeating the last observation. Lower is better. This exercise does not validate AWIM.','Bu eğitim modeli normalleştirilmiş en küçük ortalama kareler yöntemini kullanır. Her tahmin son değişimin ağırlığı güncellenmeden önce yapılır. Düşük hata daha iyidir. Bu deney AWIM doğrulaması değildir.')+actions(link('start',T('My progress','İlerlemem'))+link('clients',T('Test the API','API’yi dene'))+link('papers',T('Methods','Yöntemler'),'research')))}`
}
function setupSignal(root){
 const $=id=>root.querySelector('#'+id),cmd=k=>root.querySelector('[data-cmd='+k+']')
 const ctx=$('signalChart').getContext('2d')
 let input=sample(),count=40,timer=null,latest=null,serial=0
 function stop(){
 clearInterval(timer);timer=null;cmd('start').lastChild.textContent=T('Play','Başlat')
 }
 function show(){
 const y=input.slice(0,count),rate=+$('speed').value/100
 $('rate').textContent=$('speed').value+'%'
 $('progress').textContent=count+' / '+($('mode').value==='pad'?2000:input.length)
 ctx.clearRect(0,0,880,300);ctx.lineWidth=1;ctx.strokeStyle='#254064'
 for(let i=0;i<300;i+=50){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(880,i);ctx.stroke()}
 latest=y.length>=10?predict(y,rate):null
 const pad=$('mode').value==='pad',limit=pad?2000:input.length
 const complete=count>=limit&&limit>0
 cmd('start').disabled=limit===10||(pad&&complete)
 cmd('restart').disabled=!count||limit===10
 cmd('step').disabled=complete||limit===0
 cmd('trace').disabled=!latest
 root.dataset.recorded=String((pad||$('mode').value==='file')&&count>0)
 if(complete)$('signalStatus').textContent=limit===10?T('All 10 readings are shown. Export or choose a longer recording.','10 ölçüm gösteriliyor. Sonucu indirin veya daha uzun bir kayıt seçin.'):T('Run complete. Export or restart to replay.','Deney bitti. Sonuçları indirin veya yeniden başlatın.')
 $('nextValue').textContent=latest?latest.next.toFixed(4):'—'
 if(!latest){$('figures').replaceChildren();return}
 const f=latest.points.map(p=>p.forecast),tail=latest.points.at(-1)
 const lo=Math.min(...y,...f),hi=Math.max(...y,...f)
 function line(v,color){ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();v.forEach((x,i)=>ctx.lineTo(i*879/(v.length-1),hi===lo?150:285-(x-lo)*270/(hi-lo)));ctx.stroke()}
 line(y,'#ba9fff');line(f,'#43f4d2')
 $('figures').innerHTML=metric('RMSE',latest.rmse.toFixed(4))+metric(T('Baseline RMSE','Referans RMSE'),latest.baseline.toFixed(4))+metric(T('Weight','Ağırlık'),tail.weight.toFixed(4))+metric(T('Last change','Son fark'),tail.delta.toFixed(4))
 }
 function init(){
 stop();serial++;const mode=$('mode').value
 input=['file','pad'].includes(mode)?[]:sample(mode)
 count=Math.min(10,input.length)
 $('signalStatus').textContent=mode==='pad'?T('Connect a gamepad and press a button before Play.','Oyun kolunu bağlayın ve önce bir tuşa basın.'):mode==='file'?T('Choose a file.','Dosya seçin.'):''
 show()
 }
 function advance(){
 if(!ctx.canvas.isConnected)return stop()
 if($('mode').value==='pad'&&input.length<2000){
 try{const v=Array.from(navigator.getGamepads()).find(p=>p?.axes.length)?.axes[0]
 if(!Number.isFinite(v))throw Error()
 input.push(v);$('signalStatus').textContent=T('Live gamepad','Canlı oyun kolu')}
 catch{stop();$('signalStatus').textContent=T('No accessible gamepad. Try a recording or the touch lab.','Oyun kolu bulunamadı. Kayıt veya dokunma deneyini seçin.');return}
 }
 if(count>=input.length)return stop()
 count++;if(count===11||count===41)journeyMark('step');show()
 if(count>=($('mode').value==='pad'?2000:input.length))stop()
 }
 $('mode').onchange=init
 $('speed').oninput=show
 $('data').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 $('mode').value='file';init();const check=serial;e.target.value=''
 try{if(f.size>100000)throw Error()
 const values=parseTrace(await f.text());if(check!==serial)return
 input=values;count=10;$('signalStatus').textContent=T('Ready. Press Play.','Hazır. Başlat düğmesine basın.');show()}
 catch{if(check===serial)$('signalStatus').textContent=T('Check file format, reading count and size.','Dosya biçimini, boyutu ve ölçüm sayısını kontrol edin.')}
 }
 cmd('start').onclick=()=>{
 if(timer)return stop()
 if($('mode').value==='file'&&!input.length)return $('data').click()
 if($('mode').value==='pad'&&count===2000)return
 if($('mode').value!=='pad'&&count===input.length){count=9;$('signalStatus').textContent=''}
 cmd('start').lastChild.textContent=T('Pause','Duraklat')
 timer=setInterval(advance,50)
 }
 cmd('step').onclick=()=>{stop();advance()}
 cmd('restart').onclick=()=>{if($('mode').value==='pad'){
 stop()
 if(!count||confirm(T('Clear the current controller recording? Export first to keep it.','Oyun kolu kaydı silinsin mi? Saklamak için önce indirin.')))init()
 return
 };stop();count=Math.min(10,input.length);$('signalStatus').textContent='';show()}
 cmd('trace').onclick=()=>{if(latest)download('signal-run.json',{...latest,values:latest.points.map(p=>p.actual)})}
 show()
}
function clients(){
 return title('clients',T('Use DS Signal locally or call the public educational endpoint. No API key required.','DS Signal modelini yerel olarak veya açık eğitim API’si ile kullanın. Anahtar gerekmez.'))+
 `<div class="lab-split">${panel('JavaScript · ES module',`<pre class="output">import { predict } from './signal.mjs'\nconsole.log(predict(${JSON.stringify(demo)}).next)</pre><a class="primary" href="signal.mjs" download>${T('Download','İndir')} · signal.mjs</a>`)}
 ${panel('Python 3',`<pre class="output">from ds_signal import predict\nprint(predict(${JSON.stringify(demo)})["next"])</pre><a class="primary" href="ds_signal.py" download>${T('Download','İndir')} · ds_signal.py</a>`)}</div>
 ${panel(T('Check server parity','Sunucu karşılaştırması'),`<p>${T('This test sends only the ten synthetic readings shown here. Both clients also support remote(samples). Never send personal or medical signals.','Test yalnızca gösterilen on yapay ölçümü gönderir. Her iki istemci remote(samples) işlevini destekler. Kişisel veya tıbbi veri göndermeyin.')}</p><pre class="output">curl -fsS https://deepsynaps.ai/.netlify/functions/signal \\\n  -H 'Content-Type: application/json' \\\n  -d '{"samples":${JSON.stringify(demo)},"rate":0.25}'</pre>${actions(button('parity',T('Compare predictions','Tahminleri karşılaştır'),'play')+link('studio',T('Catalogue tools','Katalog araçları')))}<pre class="output" role="status" id="parity">${T('Local result','Yerel sonuç')} · ${predict(demo).next}</pre>`)}`
}
const milestones=[
 ['15','Guided practice','A first prediction and five local milestones.','İlk tahmin ve beş yerel hedef.'],
 ['14','Mobile tools','Improved navigation, playback and saved team plans.','Gezinme, oynatma ve kayıtlı ekip planları.'],
 ['13','DS Signal 1.0','Local and hosted numeric predictor, private benchmark and SDKs.','Yerel tahmin modeli, API, özel test ve yazılım kitleri.'],
 ['12','Sensor Lab','Local signal experiments, guided lessons and evidence dashboard.','Yerel sinyal deneyleri, dersler ve araştırma paneli.'],
 ['11','Arena v2','Matched synthetic targets across 450 configurations.','450 yapılandırmada aynı yapay hedeflerle karşılaştırma.'],
 ['10','Hub API','Account and payment adapters. Provider activation pending.','Hesap ve ödeme altyapısı. Hizmet bağlantıları bekleniyor.'],
 ['9','Catalogue','Public metadata and product discovery.','Açık model bilgileri ve ürünler.']]
function versions(){
 return title('versions',T('Hub changes and model availability. Release numbers describe the website.','Site değişiklikleri ve model erişimi. Sürüm numaraları siteye aittir.'))+
 panel('DS Signal · 1.0',T('Public educational release. One scalar sequence per call, one adaptive weight, no pretrained weights. Offline and hosted calls start from zero. No clinical, control or safety use. Redistribution rights have not been specified.','Açık eğitim modeli. Her çağrı sıfırdan başlar ve tek bir diziden bir katsayı öğrenir. Klinik veya güvenlik amaçlı kullanılamaz. Dağıtım hakları belirtilmemiştir.')+actions(link('signal',T('Try now','Dene'),'play')+link('clients','SDKs')))+
 panel(T('Research models','Araştırma modelleri'),T('AWIM, NERVE, ANN-X and DeepMed remain research entries. No downloadable weights or production approval is implied.','AWIM, NERVE, ANN-X ve DeepMed araştırma aşamasındadır. Model ağırlıkları ve üretim izni sağlanmaz.')+actions(link('models',T('Model cards','Model kartları'))+link('evidence',T('Evidence','Kanıtlar'))))+
 milestones.map(([n,h,en,t])=>panel('v'+n+' · '+h,T(en,t))).join('')
}

function portfolio(){
 const runs=hubUser.setups.map(decode),records=read(memberKey('receipts'),{}),name=String(read(memberKey('name'),'')||'')
 const valid=(Array.isArray(runs)?runs:[]).filter(c=>c&&decode(code(c)))
 const medals=read('ds-course-1',[])
 return title('portfolio',T('Saved account setups with a browser-only alias and receipts. No financial rewards or identity checks.','Deneyler hesabınızda, takma ad ve makbuzlar bu tarayıcıda saklanır. Ödeme veya kimlik doğrulaması içermez.'))+
 panel(T('Contributor profile','Katılımcı profili'),field('handle',T('Alias','Takma ad'),`<input id="handle" maxlength="36" value="${esc(name)}">`)+actions(button('alias',T('Save','Kaydet'),'play')+button('public',T('Export summary','Özeti indir'),'download'))+`<p id="profileStatus" role="status"></p><div class="lab-grid">${metric(T('Setups','Deneyler'),valid.length)}${metric(T('Lessons','Dersler'),(Array.isArray(medals)?medals:[]).filter(Boolean).length+'/3')}${metric(T('Local receipts','Yerel fişler'),Object.keys(records||{}).length)}</div>`)+
 panel(T('Best public-seed runs','En iyi yerel sonuçlar'),tasks.map((name,i)=>{
 const best=valid.filter(c=>c.task===i).map(c=>[c,score(c)]).sort((a,b)=>b[1]-a[1])[0]
 return `<a class="hit" href="#arena/${best?code(best[0]):i+'-3-30-50'}"><span>M${i+1} · ${T(name,['Öğrenme','Bellek','Gelişim','Uyum','İş birliği','Bütünleşme'][i])}</span><strong>${best?best[1].toFixed(3):T('Try','Dene')} ↗</strong></a>`
 }).join('')+actions(link('start',T('My progress','İlerlemem'))+link('rewards',T('Milestones','Başarılar'))+link('bounties',T('Bounties','Araştırma çağrıları'))+link('teams',T('Credit planning','Kredi planlama'))))
}
function teams(){
 return title('teams',T('Share selected Arena setups on a team board. The separate budget planner stays on your device and makes no charges.','Bütçe planı bu tarayıcıda saklanır. Yalnızca takma ad kullanın. Davet, yetki, kredi veya ödeme oluşturulmaz.'))+
 panel(T('Team & usage','Ekip ve kullanım'),`<form id="addTeam"><div class="lab-tiles">${field('aliasTeam',T('Team alias','Ekip kısa adı'),'<input id="aliasTeam" required maxlength="30" placeholder="Lab 1">')}
 ${field('roleTeam',T('Planned role','Planlanan rol'),`<select id="roleTeam">${opts([['owner',T('Owner','Yönetici')],['builder',T('Developer','Geliştirici')],['reviewer',T('Reviewer','İncelemeci')]])}</select>`)}
 ${field('calls',T('Monthly requests','Aylık istek'),'<input type="number" id="calls" min="0" max="1000000" value="500" required>')}
 ${field('units',T('Assumed credits per request','İstek başına tahmini kredi'),'<input type="number" id="units" min="1" max="1000" value="2" required>')}</div>
 <button class="primary">${T('Add allocation','Dağılım ekle')}</button></form><div id="allocations"></div><p role="status" id="planStatus"></p>${button('reloadPlan',T('Load saved plan','Kayıtlı planı yükle'))}`)+
 panel(T('Credit wallet · planning mode','Kredi cüzdanı · planlama'),field('budget',T('Target monthly credits','Aylık kredi hedefi'),'<input type="number" id="budget" min="0" max="1000000000" value="5000" required>')+
 `<div id="usage" aria-live="polite"></div><p>${T('The public Signal endpoint is free. These assumptions apply only to possible future paid workloads. Account balances and payments are disconnected.','Signal API ücretsizdir. Bu varsayımlar gelecekteki ücretli işler içindir. Hesap bakiyesi ve ödemeler bağlı değildir.')}</p>${actions(button('clearPlan',T('Clear plan','Planı sil'))+button('exportPlan',T('Export plan','Planı indir'),'download')+button('scope',T('Request proposal','Teklif iste'),'pilots')+link('account',T('Account status','Hesap durumu')))}`)
}
const planKey=memberKey('team-plan')
let pendingPlan=null
function plan(root){
 const get=k=>root.querySelector('#'+k)
 let base=pendingPlan?pendingPlan.base:read(planKey,null)
 const previous=structuredClone(pendingPlan?.value??base??{})
 const feedback=get('planStatus')
 const reload=root.querySelector('[data-cmd=reloadPlan]')
 reload.onclick=()=>{
 if(!confirm(T('Replace this draft with the saved version?','Bu taslak kayıtlı sürümle değiştirilsin mi?')))return
 pendingPlan=null;mount(root,'teams')
 }
 const budget=get('budget'),role=get('roleTeam')
 const items=(Array.isArray(previous.items)?previous.items:[]).slice(0,40).filter(x=>typeof x?.alias==='string'&&x.alias.length<=30&&['owner','builder','reviewer'].includes(x.role)&&Number.isInteger(x.calls)&&x.calls>=0&&x.calls<=1000000&&Number.isInteger(x.units)&&x.units>=1&&x.units<=1000)
 for(const item of items)item.label=Array.from(role.options).find(opt=>opt.value===item.role).textContent
 let draft
 if(Number.isInteger(previous.budget)&&previous.budget>=0&&previous.budget<=1e9)budget.value=previous.budget
 root.querySelector('[data-cmd=clearPlan]').onclick=()=>{
 if(!confirm(T('Clear the saved plan on this device?','Bu cihazdaki plan silinsin mi?')))return
 items.length=0;budget.value=5000;get('addTeam').reset();refresh()
 }
 function refresh(write=true){
 if(budget.validity.valid)previous.budget=budget.valueAsNumber
 if(write){
 const value={items:items.map(({alias,role,calls,units})=>({alias,role,calls,units})),budget:previous.budget}
 const current=read(planKey,null)
 if(JSON.stringify(current)!==JSON.stringify(base)||!save(planKey,value)){
 pendingPlan={base,value}
 }else{base=value;pendingPlan=null}
 }
 const changed=JSON.stringify(read(planKey,null))!==JSON.stringify(base)
 feedback.textContent=changed?T('Saved plan changed elsewhere. Export this draft before loading the saved plan.','Kayıtlı plan başka bir sekmede değişti. Önce bu taslağı indirin.'):pendingPlan?T('Storage unavailable. Export before closing this tab.','Kayıt yapılamadı. Sekmeyi kapatmadan önce indirin.'):''
 reload.hidden=!changed
 reload.style.display=changed?'':'none'
 const calls=items.reduce((n,x)=>n+x.calls,0),units=items.reduce((n,x)=>n+x.calls*x.units,0)
 get('allocations').innerHTML=items.map((x,i)=>`<div class="hit"><span>${esc(x.alias)} · ${esc(x.label)} · ${x.calls} × ${x.units}</span><button class="outline" data-remove="${i}">${T('Remove','Sil')}</button></div>`).join('')
 draft=null
 if(!budget.validity.valid){get('usage').textContent=T('Enter a valid whole number.','Geçerli bir tam sayı girin.');return}
 const remaining=budget.valueAsNumber-units
 draft={type:'planning-only',budget:budget.valueAsNumber,requests:calls,estimatedCredits:units,remaining,items}
 get('usage').innerHTML=`<div class="lab-grid">${metric(T('Calls','İstekler'),calls)}${metric(T('Estimated credits','Tahmini kredi'),units)}${metric(remaining<0?T('Shortfall','Eksik'):T('Unallocated','Kalan'),Math.abs(remaining))}</div>`
 }
 get('addTeam').onsubmit=e=>{
 e.preventDefault()
 const alias=get('aliasTeam').value.trim(),s=get('roleTeam')
 if(!alias||items.length>=40||items.some(i=>i.alias===alias))return toast(T('Use distinct aliases. Limit 40.','Farklı adlar seçin. Sınır 40.'))
 items.push({alias,role:s.value,label:s.selectedOptions[0].textContent,calls:get('calls').valueAsNumber,units:get('units').valueAsNumber})
 get('aliasTeam').value='';refresh()
 }
 get('allocations').onclick=e=>{if(e.target.hasAttribute('data-remove')){items.splice(+e.target.dataset.remove,1);refresh()}}
 budget.oninput=()=>refresh();refresh(false)
 root.querySelector('[data-cmd=exportPlan]').onclick=()=>draft?download('team-plan.json',draft):budget.reportValidity()
 root.querySelector('[data-cmd=scope]').onclick=()=>{
 if(!draft)return budget.reportValidity()
 prepare('Enterprise','Team API plan',draft.requests+' monthly requests, '+draft.estimatedCredits+' estimated credits. Please confirm capacity, pricing and support.')
 }
}
function papers(){
 return title('papers',T('Reproducible technical notes · educational demonstrations, without peer review.','Tekrarlanabilir teknik notlar · hakem değerlendirmesi yapılmamış eğitim örnekleri.'))+
 panel(T('01 · Can the next sample be estimated?','01 · Bir sonraki değer tahmin edilebilir mi?'),T('Run each 180-point sequence with learning rate 0.25. The reference predicts the last observed value. Errors are calculated before each update. Lower RMSE wins.','Her 180 örnekli diziyi 0,25 öğrenme oranıyla çalıştırın. Referans son gözlemi kullanır. Hatalar güncelleme öncesi hesaplanır. Düşük hata daha iyidir.')+
 `<div class="tablewrap" role="region" tabindex="0" aria-label="${T('Forecast errors','Tahmin hataları')}"><table class="table"><thead><tr><th>${T('Trace','Sinyal')}</th><th>Signal RMSE</th><th>${T('Reference','Referans')}</th></tr></thead><tbody>${['shift','wave','pulse','noise'].map((k,i)=>{const r=predict(sample(k));return `<tr><td>${T(k,['Değişim','Dalga','Darbe','Düzensiz'][i])}</td><td>${r.rmse.toFixed(4)}</td><td>${r.baseline.toFixed(4)}</td></tr>`}).join('')}</tbody></table></div>`+
 actions(button('reproduce',T('Export results','Sonuçları indir'),'download')+link('signal',T('Repeat experiment','Deneyi tekrarla'))))+
 panel(T('02 · Memory after a reversal','02 · Değişim sonrası bellek'),T('Vary only recall. Match the agent count, learning rate and seeds. Public challenge scores describe synthetic signals. Private trials use a separate seed set and remain subject to review.','Yalnızca bellek oranını değiştirin. Ajan sayısı, öğrenme oranı ve başlangıç değerlerini sabit tutun. Özel testler ayrı diziler kullanır ve inceleme gerektirir.')+
 actions(link('arena/1-3-30-50',T('Run M2','M2 deneyi'))+link('forum/1',T('Discuss','Tartış'))+button('paper',T('Propose paper','Makale öner'),'research')))
}
export function mount(root,key){
 if(!root.isConnected)return
 root.lang=tr?'tr':'en'
 root.innerHTML=`<nav class="cm-tabs" aria-label="${T('Platform tools','Platform araçları')}">${Object.entries(tabs).map(([k,pair])=>`<a href="#${k}" ${k===key?'aria-current="page"':''}>${T(...pair)}</a>`).join('')}${button('lang',tr?'English':'Türkçe','collaborate')}</nav>`+({signal,teams,clients,versions,portfolio,papers})[key]()
 if(key==='signal')setupSignal(root)
 if(key==='teams'){plan(root);teamBoard(root)}
 root.onclick=async e=>{
 const b=e.target.closest('[data-cmd]');if(!b)return
 const get=k=>root.querySelector('#'+k)
 switch(b.dataset.cmd){
 case 'lang':
 if(key==='signal'&&root.dataset.recorded==='true'&&!confirm(T('Changing language clears this recording. Continue?','Dil değişikliği kaydı temizler. Devam edilsin mi?')))return

 tr=!tr;save('ds-lang',tr?'tr':'en');mount(root,key);break
 case 'reproduce':download('signal-study.json',['shift','wave','pulse','noise'].map(type=>({type,...predict(sample(type))})));break
 case 'paper':prepare('Paper','Research submission','Study question — \nReproduction steps — \nLicence — \nLimitations — ');break
 case 'alias':if(save(memberKey('name'),get('handle').value.trim())){get('profileStatus').textContent=T('Saved on this browser.','Bu tarayıcıya kaydedildi.');window.dispatchEvent(new Event('ds-profile'))}break
 case 'public':download('contributor.json',{alias:get('handle').value.trim(),summary:Array.from(root.querySelectorAll('.hit')).map(x=>x.innerText),verified:false});break
 case 'parity':{
 b.disabled=true;const output=get('parity')
 output.textContent=T('Running…','İşleniyor…')
 try{
 const result=await fetch('/.netlify/functions/signal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({samples:demo}),signal:AbortSignal.timeout(12000)})
 const answer=await result.json(),local=predict(demo)
 if(!result.ok||answer.release!==release||!['next','rmse','baseline'].every(k=>Number.isFinite(answer[k])&&Math.abs(answer[k]-local[k])<1e-10))throw Error()
 output.textContent=T('Server and browser match','Sunucu ve tarayıcı eşleşti')+' · '+result.status+'\n'+JSON.stringify(answer,null,2)
 }catch{output.textContent=T('No verified match. Retry later.','Eşleşme doğrulanamadı. Tekrar deneyin.')}finally{b.disabled=false}
 }
 }
}
}
function teamBoard(root){
 const box=document.createElement('section')
 box.className='panel'
 box.lang='en'
 root.querySelector('.section-intro')?.after(box)
 if(!box.isConnected)root.append(box)
 const controls=(op,label)=>`<button type="button" class="outline" data-board="${op}">${label}</button>`
 const links=list=>list?.map(k=>`<a class="outline" href="#arena/${esc(k)}">${esc(k)} ↗</a>`).join('')||'No setups shared yet.'
 async function run(op){
  if(box.getAttribute('aria-busy')==='true')return
  if(op==='stop'&&!confirm('Close this board and revoke all access?'))return
  if(op==='invite'&&box.querySelector('[data-board=stop]')&&!confirm('A new code will revoke all previous access. Continue?'))return
  box.setAttribute('aria-busy','true')
  try{
   const data=await workspaceCall('board',{op,setup:box.querySelector('select')?.value,code:box.querySelector('#join-code')?.value.trim()})
   box.innerHTML=`<h2>Shared experiments</h2>
    <p>Send the invitation code privately. Anyone with the code and a Hub account can join for 24 hours. They can read only the settings you publish here. Access continues until you replace the code or close the board.</p>
    <div class="buttons">${controls('invite',data.own?'Replace invitation':'Create invitation')}${data.own?controls('stop','Close board'):''}</div>
    ${data.invite?`<div class="field"><label for="board-code">Invitation code · copy now</label><input id="board-code" readonly value="${esc(data.invite)}"></div>`:''}
    ${data.own?`<h3>My board</h3><div class="buttons">${links(data.own)}</div>${hubUser.setups.length?`<div class="field"><label for="share-setup">Saved setup</label><select id="share-setup">${hubUser.setups.map(k=>'<option>'+esc(k)+'</option>').join('')}</select></div>${controls('share','Share setup')}`:'<a class="source" href="#arena">Save an Arena setup first ↗</a>'}`:''}
    <h3>Join a colleague’s board</h3>
    ${data.linked?`<div class="buttons">${data.joined?links(data.joined):'Access ended.'}${controls('leave','Leave board')}${controls('read','Refresh')}</div>`:`<div class="field"><label for="join-code">Invitation code</label><input id="join-code" autocomplete="off" maxlength="108"></div>${controls('join','Join board')}`}
    <p role="status"></p>`
  }catch(e){
   const msg=box.querySelector('[role=status]')
   if(msg)msg.textContent=e.message
   else box.innerHTML='Board unavailable. '+controls('read','Retry')
  }finally{box.removeAttribute('aria-busy')}
 }
 box.onclick=e=>{const op=e.target.closest('[data-board]')?.dataset.board;if(op)run(op)}
 run('read')
}

