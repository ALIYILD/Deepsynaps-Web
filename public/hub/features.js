const recentRuns=[], picks=[];
let plotData=[[],[]],queuedProduct=null;
function showFinder(){if(!hubUser)return;
 const box=$('#finder'),input=$('#findText'),results=$('#matches');
 const entries=[
 ...Object.keys(labels).map(id=>[labels[id],'Page',id,'']),
 ...all.map(m=>[m.name,'Model',m.id,m.sub+' '+m.desc]),
 ...products.map(p=>[p.name,'Application',p.id,p.subtitle+' '+p.tags.join(' ')]),
 ['GPU cost calculator','Tool','gpu','perfFlux savings'],
 ['Pilot payback calculator','Tool','payback','cost estimate'],
 ];
 function search(){
 const terms=input.value.toLowerCase().trim().split(/\s+/);
 const found=entries.filter(row=>terms.every(q=>row.join(' ').toLowerCase().includes(q)));
 $('#matchCount').textContent=found.length+(found.length===1?' result':' results')
 results.innerHTML=found.map(([name,type,id])=>`<button class="hit" data-kind="${type}" data-id="${esc(id)}"><span>${esc(name)}</span><small>${type}</small></button>`).join('')||'<p>No matches. Try AWIM, GPU or pricing.</p>';
 results.scrollTop=0;
 }
 box.scrollTop=0;input.value='';input.oninput=search;search();box.showModal();input.focus();
 box.onkeydown=e=>{
 if(e.key==='Enter'&&!e.isComposing&&e.target===input){e.preventDefault();results.querySelector('button')?.click()}
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const buttons=[...results.querySelectorAll('button')],i=buttons.indexOf(e.target)
 const next=e.key==='ArrowDown'?buttons[i+1]:i<0?buttons.at(-1):buttons[i-1]
 ;(next||input).focus()}
 };
 results.onclick=e=>{
 const hit=e.target.closest('button');if(!hit)return;box.close();
 const {kind,id}=hit.dataset;
 if(kind==='Model')openModel(id);else if(kind==='Application')openProduct(id);else if(kind==='Tool')go(id==='gpu'?'applications/gpu':'pilots/payback');else go(id);
 };
}
function compareButton(m){
 const on=picks.includes(m.id);
 return `<button class="chip pick" data-pick="${esc(m.id)}" aria-pressed="${on}">${on?'Remove from comparison':'+ Compare'}</button>`
}
function syncPicks(){
 document.querySelectorAll('[data-pick]').forEach(b=>{const on=picks.includes(b.dataset.pick);b.setAttribute('aria-pressed',on);b.textContent=on?'Remove from comparison':'+ Compare'});
 const tray=$('#tray');if(!tray)return;
 tray.hidden=!picks.length;
 tray.innerHTML=picks.map(id=>`<button class="chip" data-pick="${id}" aria-label="Remove ${esc(all.find(x=>x.id===id).name)}">${esc(all.find(x=>x.id===id).name)} ×</button>`).join('')+'<button class="primary" data-action="go" data-value="compare">Compare selected</button><button class="subtle" id="clearPicks">Clear</button>'
}
function historyList(){
 if(!$('#historyList'))return;
 if(!hubUser){$('#erase').hidden=true;$('#historyList').innerHTML='<a class="source" href="#join">Create a free workspace for session history and saved Arena setups ↗</a>';return}
 $('#historyList').innerHTML=recentRuns.map((r,i)=>`<button class="hit" data-recall="${i}"><span>${esc(all.find(m=>m.id===r.model_context).name)} · ${esc(r.experiment)}<small>${esc(Object.entries(r.metrics).map(([key,val])=>key+' '+val).join(' · '))}</small></span><b>Restore</b></button>`).join('')||'<p>Run an experiment to start comparing results.</p>';
 $('#erase').disabled=!recentRuns.length;
}
function restoreRun(i){
 const r=recentRuns[i];if(!r)return;
 $('#model').value=r.model_context;$('#model').dispatchEvent(new Event('change'));
 $('#scenario').value=r.experiment;$('#scenario').dispatchEvent(new Event('change'));
 $('#prompt').value=r.parameters.input;
 $('#steps').value=r.parameters.steps;$('#noise').value=Math.round(r.parameters.noise*100);
 for(let id of ['steps','noise'])$('#'+id).dispatchEvent(new Event('input'));
 run(false);$('#plot').scrollIntoView({block:'center'});toast('Experiment restored')
}
function wirePage(p){
 dismiss();
 if(p==='models')syncPicks();
 if(p==='playground'){historyList();$('#erase').onclick=()=>{recentRuns.length=0;historyList()}}
 if(p==='applications'&&queuedProduct){const id=queuedProduct;queuedProduct=null;openProduct(id)}
 if(location.hash==='#applications/gpu')$('#gpuLab').scrollIntoView({block:'start'});
 if(location.hash==='#pilots/payback')$('#spend').scrollIntoView({block:'center'});
 if(p==='compare')$('#exportCompare').onclick=()=>download('comparison.json',compared.map(id=>{const {name,sub,status,details}=all.find(m=>m.id===id);return {name,sub,status,details}}));
 if(p==='developers')$('#apiDemo').onclick=()=>tryModel($('#apiModel').value);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.pick){
 let id=b.dataset.pick;
 if(picks.includes(id))picks.splice(picks.indexOf(id),1);
 else if(picks.length===3){toast('Remove a selection before adding a fourth model.');return}
 else picks.push(id);
 syncPicks()
 }
 if(b.id==='clearPicks'){picks.length=0;syncPicks()}
 if(b.hasAttribute('data-recall'))restoreRun(+b.dataset.recall);
 if(b.id==='find')showFinder();
 if(b.id==='closeFinder')$('#finder').close();
 if(b.id==='closeNav'){dismiss();$('#menu').focus()}
});
document.addEventListener('keydown',e=>{
 if(hubUser&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();showFinder()}
});
