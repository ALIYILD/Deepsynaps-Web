(() => {
 const base='/.netlify/functions/hub-api?action='
 let session='',email='',state
 async function json(url,options){
  const response=await fetch(url,{cache:'no-store',...options})
  const value=await response.json()
  if(!response.ok)throw Error(value.error_description||value.msg||value.error||'Request failed')
  return value
 }
 const post=(url,headers,data)=>json(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)})
 const auth=(action,data)=>post(state.auth+'/auth/v1/'+action,{apikey:state.pub,...(session?{Authorization:'Bearer '+session}:{})},data)
 const api=(action,data={})=>post(base+action,{Authorization:'Bearer '+session},data)
 const link='<a class="outline" href="#developers">Developer tools</a>'
 const announce=(box,t)=>{box.querySelector('[role=status]').textContent=t}
 function view(box){
  box.innerHTML='<div role="status" aria-live="polite"></div><div class="hub-body"></div>'
  const content=box.querySelector('.hub-body')
  if(!state.accounts){
   content.innerHTML='<h2>Account access is closed</h2><p>The catalogue and local experiments remain free. Sign-in, API keys and credit purchases are unavailable.</p><div class="buttons"><a href="#collaborate" class="primary">Request access</a><a href="#teams" class="outline">Plan a credit budget</a><a href="#clients" class="outline">Free Signal API</a></div>'
   return
  }
  if(!session){
   content.innerHTML='<h2>Sign in or create an account</h2><p>Use your email to receive a one-time code. Signing in creates your Hub account on first use. Your session stays in this tab until refresh or expiry.</p><form><div class="field"><label for="hub-email">Email</label><input id="hub-email" type="email" required autocomplete="email"></div><button class="primary">Email a code</button></form>'
   const form=content.querySelector('form')
   form.onsubmit=ev=>{
    ev.preventDefault()
    work(box,async()=>{
     const input=form.querySelector('input')
     if(input.type==='email'){
      email=input.value.trim()
      await auth('otp',{email,create_user:true})
      form.innerHTML='<div class="field"><label for="hub-code">Email code</label><input id="hub-code" required inputmode="numeric" pattern="[0-9]{6,10}" autocomplete="one-time-code"></div><div class="buttons"><button class="primary">Verify code</button><button type="button" class="outline">Start over</button></div>'
      form.querySelector('[type=button]').onclick=()=>view(box)
      announce(box,'Check your inbox for a code.')
      form.querySelector('input').focus()
     }else{
      const result=await auth('verify',{email,token:input.value.trim(),type:'email'})
      if(!result.access_token)throw Error('Verification failed')
      session=result.access_token
      view(box)
     }
    })
   }
   return
  }
  content.innerHTML='<div class="buttons"><button class="outline" id="hub-out">Sign out</button><button class="outline" id="hub-refresh">Refresh balance</button></div><div id="hub-info"></div>'
  content.querySelector('#hub-out').onclick=async()=>{
   const pending=fetch(state.auth+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:state.pub,Authorization:'Bearer '+session}})
   session=email=''
   view(box)
   try{if(!(await pending).ok)throw Error()}catch{announce(box,'Signed out in this tab. Server logout could not be confirmed.')}
  }
  content.querySelector('#hub-refresh').onclick=()=>view(box)
  work(box,async()=>{
   const {balance,keys}=await api('account')
   const panel=content.querySelector('#hub-info')
   panel.innerHTML='<h2></h2><p class="hub-credits"></p><div class="buttons"></div><h3>Prediction API keys</h3><p>Keys expire after 90 days. Save new keys securely when shown. Never paste a key into chat.</p><button id="hub-issue" class="primary">Create key</button><div class="hub-keys"></div>'
   panel.querySelector('h2').textContent=email
   panel.querySelector('.hub-credits').textContent=balance+' credits'
   if(state.checkout){
    const buy=document.createElement('button')
    buy.className='primary'
    buy.textContent=(state.checkout.live?'Review price on Stripe':'Test checkout')+' · '+state.checkout.credits+' credits'
    buy.onclick=()=>work(box,async()=>{const r=await api('checkout');location.assign(r.url)})
    panel.querySelector('.buttons').append(buy)
   }
   for(const k of keys){
    const row=document.createElement('p'),button=document.createElement('button')
    row.textContent='••••'+k.suffix+' · expires '+new Date(k.expires).toLocaleDateString()+' '
    button.textContent='Revoke';button.className='outline'
    button.onclick=()=>{if(confirm('Revoke key ending '+k.suffix+'?'))work(box,async()=>{await api('revoke',{id:k.id});view(box)})}
    row.append(button);panel.querySelector('.hub-keys').append(row)
   }
   const issue=panel.querySelector('#hub-issue')
   issue.disabled=!state.model
   if(!state.model){issue.replaceWith('Key creation and payments await an approved model release.');return}
   issue.onclick=()=>work(box,async()=>{
    const {key}=await api('issue')
    const area=document.createElement('textarea'),hide=document.createElement('button')
    area.readOnly=true;area.value=key;area.setAttribute('aria-label','New private API key')
    hide.textContent='I saved the key';hide.className='outline';hide.onclick=()=>view(box)
    issue.replaceWith(area,hide);area.select()
   })
   const label=document.createElement('h3'),example=document.createElement('pre')
   label.textContent=state.model.release+' · '+state.model.cost+' credits per successful prediction'
   example.className='output'
   example.textContent='POST '+location.origin+base+'predict\nAuthorization: Bearer <API key>\nContent-Type: application/json\n\n'+JSON.stringify({release:state.model.release,requestId:crypto.randomUUID(),samples:[0.3,0.1,-0.2]},null,2)
   panel.append(label,'Send only synthetic, non-personal sensor samples. Use a new request ID for each new prediction.',example)
   const run=document.createElement('button')
   run.className='primary';run.textContent='Run sample · '+state.model.cost+' credits'
   run.onclick=()=>work(box,async()=>{
    const result=await api('predict',{release:state.model.release,requestId:crypto.randomUUID(),samples:[0.3,0.1,-0.2]})
    panel.querySelector('.hub-credits').textContent=(await api('account')).balance+' credits'
    announce(box,'Prediction '+result.prediction+' · '+result.charged+' credits used')
   })
   panel.append(run)
  })
 }
 async function work(box,fn){
  const buttons=[...box.querySelectorAll('button:enabled')]
  buttons.forEach(b=>b.disabled=true)
  announce(box,'Working…')
  try{await fn();if(box.querySelector('[role=status]')?.textContent==='Working…')announce(box,'')}
  catch(err){announce(box,err.message||'Please try again.')}
  finally{buttons.forEach(b=>b.disabled=false)}
 }
 window.hubAccount=async box=>{
  try{state=await json(base+'status');if(box.isConnected)view(box)}
  catch{box.innerHTML='<p>Account services are unavailable. Please try again later.</p>'+link}
 }
})()
