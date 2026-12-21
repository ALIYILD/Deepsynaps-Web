// Passkeys are scoped to the current host. Sessions are HTTP-only.
window.memberView=async function(box){
 const base='/.netlify/functions/member?action='
 const call=async(action,data={})=>{
  const res=await fetch(base+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)})
  const result=await res.json().catch(()=>({}))
  if(!res.ok)throw Error(result.error||'Please try again later.')
  return result
 }
 box.innerHTML='<div id="member-content"></div><p id="member-message" role="status" aria-live="polite"></p>'
 const root=box.querySelector('#member-content'),notice=box.querySelector('#member-message')
 const info=msg=>notice.textContent=msg
 const button=(id,label,primary=false)=>`<button type="button" class="${primary?'primary':'outline'}" data-member="${id}">${label}</button>`
 const api=location.origin+base+'predict'
 const sample={release:'ds-signal-1.0',samples:[0,.2,.4,.6,.8,1,.8,.6,.4,.2]}
 let state,busy=false
 async function display(){
  state=await call('me')
  if(state.signedIn!==!!hubUser||state.signedIn&&state.scope!==hubUser.scope)return location.reload()
  if(state.signedIn)hubUser=state
  if(!state.signedIn){
   root.innerHTML=`<div class="eyebrow">Passkeys · No password</div><h2>Free workspace</h2><p>Use Touch ID, Face ID or your device PIN. Each new passkey creates a separate account. Keep it synced or backed up. There is no email recovery.</p>
   <p>The Hub stores your public credential, API key fingerprints saved Arena setups and verified practice results. Your biometrics stay on your device. Sessions expire after eight hours.</p>
   <div class="buttons">${button('login','Sign in',location.hash==='#login')}${button('register','Create account',location.hash!=='#login')}<a class="outline" href="/privacy">Privacy ↗</a></div><p>Use the free DS Signal predictor from your own code. No payment required.</p><a class="source" href="#arena">Try without signing in ↗</a>`
   return
  }
  const earned=Object.values(state.earned)
  root.innerHTML=`<div class="eyebrow">Signed in · ${esc(state.id)}</div><h2>Developer workspace</h2>
   <div class="buttons">${button('logout','Sign out')}<a class="outline" href="#arena">Open Arena ↗</a></div>
   <section class="panel"><h3>${esc(state.release)} · Free access</h3>
   <p>This adaptive numeric predictor runs on the server. Send 10–2,000 non-sensitive readings. Never send patient data.</p>
   <div class="buttons">${button('predict','Test prediction',true)}${button('issue','Create API key')}</div>
   <p id="member-result" role="status"></p><div id="member-secret"></div><div id="member-keys"></div>
   <p>Keys last 90 days and only allow prediction. Keep keys private and use them on your server.</p>
   <pre class="output" tabindex="0">POST ${esc(api)}
Authorization: Bearer YOUR_PRIVATE_KEY
Content-Type: application/json

${esc(JSON.stringify(sample))}</pre></section>
   <section class="panel"><h3>Verified practice · ${earned.length} / 6</h3>
   <p>Earn one badge per task by beating the public baseline. The server checks your setup and records a private synthetic evaluation. Badges have no cash value and never authorise model deployment.</p>
   <div id="earned-list"></div><div class="buttons">${button('award','Check saved setups')}<a class="outline" href="#rewards">Practice milestones ↗</a></div></section>
   <section class="panel"><h3>Billing</h3>${state.checkout?`<p>Sandbox balance · ${state.balance} test credits. No real charges or cash value.</p>${button('checkout','Test checkout · '+state.checkout.credits+' credits')}`:'<p>Paid access is off. You can use DS Signal for free.</p>'}</section>
   <details><summary>Manage account</summary><p>Deleting your account removes server credentials and practice results. Browser-only progress stays on this device.</p>${button('delete','Delete account')}</details>`
  root.querySelector('#earned-list').innerHTML=earned.map(r=>`<p>✓ Task ${Number(r.setup.split('-')[0])+1} · Score ${Number(r.points).toFixed(3)} · ${esc(r.setup)}</p>`).join('')
  root.querySelector('#member-keys').innerHTML=state.keys.map(k=>`<p>••••${esc(k.suffix)} · Expires ${new Date(k.expires).toLocaleDateString()} ${button('revoke-'+esc(k.id),'Revoke')}</p>`).join('')
 }
 async function act(op){
  if(op==='register'||op==='login'){
   const lib=window.SimpleWebAuthnBrowser
   if(!lib?.browserSupportsWebAuthn())throw Error('Open the site in a passkey-enabled browser.')
   const {options,challenge}=await call('begin',{mode:op})
   const response=await (op==='register'?lib.startRegistration:lib.startAuthentication)({optionsJSON:options})
   await call('finish',{challenge,response});switchMember(returnPage());return
  }
  if(op==='issue'){
   const {key}=await call('issue')
   const area=document.createElement('textarea')
   area.value=key;area.readOnly=true;area.autocomplete='off';area.setAttribute('aria-label','New key shown once')
   const target=root.querySelector('#member-secret')
   target.innerHTML='<p>Save this key in a password manager now. You cannot view it again.</p>'
   target.append(area);target.insertAdjacentHTML('beforeend',button('done','I saved the key'))
   area.focus();area.select();root.querySelector('[data-member=issue]').hidden=true
   return
  }
  if(op==='predict'){
   const result=await call('predict',sample)
   root.querySelector('#member-result').textContent='Next reading · '+result.next.toFixed(5)+' · '+result.count+' samples · 0 credits'
   return
  }
  if(op==='award'){
   const {decode}=await import('./sensor.mjs')
   const runs=state.setups.map(decode)
   const {code,valid,score}=await import('./sensor.mjs')
   const best=new Map()
   for(const c of runs.filter(valid)){
    if(!state.earned[c.task]&&score(c)>score({...c,agents:1,rate:15,memory:0})&&(!best.has(c.task)||score(best.get(c.task))<score(c)))best.set(c.task,c)
   }
   if(!best.size)return info('No new qualifying setups yet. Save a run that beats the public baseline in the Arena.')
   for(const c of best.values())await call('award',{setup:code(c)})
   await display();return info('Server verification complete.')
  }
  if(op==='checkout'){
   const {url}=await call(op);if(new URL(url).origin==='https://checkout.stripe.com')location.assign(url)
   return
  }
  if(op==='delete'){
   if(!confirm('Permanently delete this account, its keys and badges? Remove the passkey from your password manager separately.'))return
   await call('delete',{confirm:state.id})
  }else if(op==='logout')await call('logout')
  else if(op.startsWith('revoke-')){
   if(!confirm('Revoke this API key now?'))return
   await call('revoke',{id:op.slice(7)})
  }
  if(op==='delete'||op==='logout')return switchMember('overview')
  await display()
 }
 async function work(fn){
  if(busy)return
  busy=true;root.setAttribute('aria-busy','true');root.querySelectorAll('button').forEach(b=>b.disabled=true);info('Working…')
  try{await fn();if(notice.textContent==='Working…')info('')}
  catch(e){info(e.name==='NotAllowedError'?'Passkey request cancelled or unavailable.':e.message||'Try again.')
   if(!root.childElementCount)root.innerHTML=button('retry','Retry connection')
   notice.scrollIntoView({block:'nearest'})}
  finally{busy=false;root.removeAttribute('aria-busy');root.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 root.onclick=e=>{const b=e.target.closest('[data-member]');if(b)work(()=>act(b.dataset.member))}
 await work(display)
}