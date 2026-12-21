let hubUser=null,sessionReady=false
// Only standalone public pages may render before authentication.
const visitorPages=new Set(['login','join','models','compare','research','papers','architecture','evaluation','versions','applications','clinical','partners','collaborate','pilots','enterprise','community','arena','bounties','leaderboard','marketplace','playground','signal','observatory','developers','clients','contribute'])
const lockedPages=new Set(['workspace','account','portfolio','teams','studio','rewards','admin'])
const memberKey=key=>'ds-hub-v2-'+(hubUser?.scope||'visitor')+'-'+key
async function workspaceCall(action,body={}){
 const res=await fetch('/.netlify/functions/member?action='+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(12000)})
 if(res.status===401)resetSession()
 if(!res.ok)throw Error('Account unavailable')
 return res.json()
}
function switchMember(dest){
 concealHub()
 history.replaceState(null,'','#'+dest)
 try{localStorage.setItem('ds-auth-event',Date.now().toString())}catch{}
 location.reload()
}
function returnPage(){
 const page=location.hash.slice(1)
 if(lockedPages.has(page))return page
 try{
  const setup=sessionStorage.getItem('arena-return')
  sessionStorage.removeItem('arena-return')
  if(page==='join'&&setup&&/^[0-5]-[135]-(5|15|30|50|80)-(0|25|50|75|100)$/.test(setup))return 'arena/'+setup
 }catch{}
 return 'workspace'
}
function accessPage(){
 return heading(location.hash==='#join'?'Create your workspace':'Sign in to the AI Hub','Save Arena experiments across devices, enter the leaderboard and manage API keys.')+
 '<section class="panel" id="hub-access" style="max-width:720px">Checking account…</section>'
}
function workspacePage(){
 const {id,setups,keys,earned,balance}=hubUser
 const cards=[
 ['arena','Intelligence Arena',setups.length+' saved setups','play'],
 ['portfolio','Contributor profile','View results and export a summary','models'],
 ['rewards','Practice rewards',Object.keys(earned).length+' verified badges','check'],
 ['account','API keys & credits',keys.length+' active keys · '+balance+' test credits','pilots'],
 ['studio','Developer Studio','Build a request','architecture'],
 ['teams','Team planner','Plan a shared budget on this device','nerve']
 ]
 const latest=setups.slice(0,5).map(x=>{
  const [task,agents,rate,memory]=x.split('-')
  return `<a class="outline" href="#arena/${esc(x)}">M${Number(task)+1} · ${esc(agents)} agents · ${esc(rate)}% rate · ${esc(memory)}% memory ↗</a>`
 }).join('')
 return heading('My workspace','Member '+esc(id)+' · Free access')+
 `<section class="panel cm-feature"><div class="eyebrow">${latest?'Recent experiments':'Your first experiment'}</div>
 <h2>${latest?'Resume an Arena setup':'Can a learner adapt without forgetting?'}</h2>
 <p>${latest?'Your settings are saved to this account.':'Try a signal reversal, adjust memory and save your first result.'}</p>
 <div class="buttons">${latest||'<a class="primary" href="#arena/1-3-30-50">Start challenge →</a>'}</div></section>
 <div class="buttons"><a class="outline" href="#models">Models</a><a class="outline" href="#playground">Playground</a><a class="outline" href="#bounties">Bounties</a><a class="outline" href="#account">Account & sign out</a></div>
 <div class="grid workspace-grid">${cards.map(([route,label,info,icon])=>`<a class="panel" data-hue="${icon}" href="#${route}">${glyph(icon)}<h3>${label} ↗</h3><p>${info}</p></a>`).join('')}</div>`
}
function concealHub(){
 sessionReady=false
 document.body.dataset.mode='pending'
 document.querySelectorAll('dialog[open]').forEach(el=>el.close())
}
function resetSession(){
 concealHub()
 location.reload()
}
async function initHub(){
 const started=Date.now()
 try{
  const user=await workspaceCall('me')
  if(user.signedIn===true&&user.scope&&user.remainingMs>0){
   hubUser=user
   setTimeout(resetSession,Math.max(0,user.remainingMs-(Date.now()-started)))
  }
 }catch{}
 sessionReady=true
 render()
 if(hubUser)setInterval(checkSession,300000)
}
async function checkSession(){
 if(!hubUser||!sessionReady)return
 try{
  const user=await workspaceCall('me')
  if(!user.signedIn||user.scope!==hubUser.scope)resetSession()
 }catch{resetSession()}
}
addEventListener('storage',e=>{if(e.key==='ds-auth-event')resetSession()})
addEventListener('pagehide',concealHub)
addEventListener('pageshow',e=>{if(e.persisted)resetSession()})
document.addEventListener('visibilitychange',()=>{
 if(!hubUser||!sessionReady)return
 if(document.hidden)document.body.dataset.mode='pending'
 else checkSession().then(()=>{if(sessionReady&&!document.hidden)document.body.dataset.mode='member'})
})
