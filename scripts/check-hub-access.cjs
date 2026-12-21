// Run after the Netlify build with Playwright and Chromium available. All requests are intercepted locally.
const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
const {member}=await import(process.cwd()+'/netlify/functions/_hub/membership.mjs')
const db=new Map(),store={get:async k=>structuredClone(db.get(k)?.data),getWithMetadata:async k=>structuredClone(db.get(k)),delete:async k=>db.delete(k),setJSON:async(k,v,o={})=>{
 if(o.onlyIfNew&&db.has(k)||o.onlyIfMatch&&db.get(k)?.etag!==o.onlyIfMatch)return {modified:false}
 db.set(k,{etag:Math.random()+'',data:structuredClone(v)});return {modified:true}
}}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
const c=await p.context().newCDPSession(p)
await c.send('WebAuthn.enable');const {authenticatorId}=await c.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}})
p.setDefaultTimeout(5000)
p.on('pageerror',e=>{console.log('ERROR',e.message);process.exitCode=1})
const origin='https://hub.example.test'
await p.route('**/*',async r=>{
const q=r.request(),u=new URL(q.url())
if(u.origin!==origin)return r.abort()
if(u.pathname.endsWith('/member')){
 const a=await member(new Request(q.url(),{method:'POST',headers:await q.allHeaders(),body:q.postData()}),store,store)
 if(!a.ok)console.log('failed',u.search,a.status,await a.clone().text())
 return r.fulfill({status:a.status,headers:Object.fromEntries(a.headers),body:await a.text()})
}
if(u.pathname.includes('/.netlify/'))return r.fulfill({json:{entries:[]}})
let path='dist'+u.pathname
if(path.endsWith('/'))path+='index.html'
else if(fs.existsSync(path+'.html'))path+='.html'
if(!fs.existsSync(path))return r.fulfill({status:404,body:'missing'})
return r.fulfill({path,...(path.endsWith('.mjs')?{contentType:'application/javascript'}:{})})
})
const wait=x=>p.locator(x).first().waitFor(),click=x=>p.locator(x).first().click(),nav=async hash=>{await p.evaluate(h=>location.hash=h,hash);await p.waitForTimeout(55)}
const check=async()=>{if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Horizontal overflow '+p.url())}
try{
 const assert=require('node:assert/strict')
 const guest=async()=>{
  for(const selector of ['#sidebar','#menu','#finder','main>footer','.workspace-grid','#network'])assert.equal(await p.locator(selector).isVisible(),false,p.url()+selector)
 }
 for(const page of ['terms','refunds','acceptable','processing','support','status']){
  await p.goto(origin+'/'+page);await wait('.customer-page h1');await check()
  if(page==='support'){await click('.customer-page button');await wait('[lang=tr]')}
 }
 await p.goto(origin)
 await wait('.guide-experiment input:enabled')
 const entries=new Map()
 for(const tab of await p.locator('.guide-switch button').all()){
  await tab.click()
  if(await tab.innerText()==='Model variants')await wait('.guide-variants a')
  await check()
  const links=await p.locator('.guide-grid a,.guide-variants a').evaluateAll(as=>as.map(a=>[a.href,a.querySelector('h3,strong').textContent]))
  for(const [url,name] of links)entries.set(url,name)
 }
 assert.equal(entries.size,JSON.parse(fs.readFileSync('dist/hub/catalogue.json','utf8')).entries.length+4)
 await p.locator('#memory-demo').press('End')
 const expected=await p.locator('.guide-metric output').innerText()
 await click('.guide-experiment a')
 await wait('[data-op=run]')
 assert(p.url().endsWith('#arena/1-3-30-100'))
 assert.equal(await p.locator('.cm-figure').first().innerText(),expected)
 for(const [url,name] of entries){
  await p.goto(url)
  await wait('#dialogTitle')
  assert.equal(await p.locator('#dialogTitle').innerText(),name)
  await guest()
 }
 console.log('landing page preview and catalogue passed')
 for(const width of [390,1440]){
  await p.setViewportSize({width,height:844});await p.goto(origin)
  if(width===390)await click('.mobile-toggle')
  await click((width===390?'.mobile-nav':'.desktop-nav')+' a[href^="/hub/"]')
  await wait('[data-member=login]');await guest()
  await p.keyboard.press('Control+k');await guest()
  await p.goto(origin+'/hub/',{waitUntil:'load'});await wait('[data-member=login]');await guest()
  for(const route of await p.evaluate(()=>Object.keys(pages).concat(['invalid','overview','workspace','arena/1-3-30-50']))){
   await nav(route);await guest();await check()
   if(['overview','workspace','start','teams','rewards','account','portfolio','studio','admin','invalid','evidence','deepy','sensors','academy','forum'].includes(route))await wait('[data-member=login]')
  }
  console.log('guest passed',width)
 }
 await nav('pilots')
 await click('[data-brief="PerfFlux GPU review"]')
 await p.getByRole('button',{name:'Continue to enquiry form'}).click()
 await wait('#cm-note')
 assert.match(await p.inputValue('#cm-note'),/PerfFlux GPU review/)
 await nav('arena/1-3-30-50');await wait('[data-op=run]');await check()
 await click('[data-op=run]');await click('[data-member=register]')
 await wait('[data-op=run]');console.log('returned',p.url())
 await click('[data-op=run]');await wait('[data-op=publish]');await p.reload();await wait('[data-op=publish]')
 await nav('workspace');await wait('.workspace-grid')
 for(const width of [390,1440]){
 await p.setViewportSize({width,height:844})
 for(const route of await p.evaluate(()=>Object.keys(pages))){await nav(route);await check();if(await p.locator('#app').innerText().then(t=>/unable to load|could not load/i.test(t)))assert.fail(route)}
 console.log('routes',width,await p.evaluate(()=>Object.keys(pages).length))}
 await nav('teams');await click('[data-board=invite]');await wait('#board-code');await check()
 await click('[data-board=share]');await wait('[data-board=stop]');await p.waitForSelector('#board-code',{state:'detached'})
 await nav('account');await wait('[data-member=backup]')
 const original=(await c.send('WebAuthn.getCredentials',{authenticatorId})).credentials[0]
 p.once('dialog',d=>d.accept())
 await click('[data-member=backup]')
 await p.getByText('Backup passkey registered.',{exact:false}).waitFor()
 await c.send('WebAuthn.removeCredential',{authenticatorId,credentialId:original.credentialId})
 await p.fill('#daily-limit','3');await click('[data-member=limit]')
 await p.getByText('Daily limit saved.',{exact:true}).waitFor()
 await click('[data-member=predict]')
 await p.getByText('Next reading ·',{exact:false}).first().waitFor()
 console.log('team board, backup passkey and request limit passed')
 await click('[data-member=logout]');await p.waitForURL('**/#login');await wait('[data-member=login]');await guest();await p.goBack();await p.waitForTimeout(200);await guest();await nav('login');await click('[data-member=login]');await wait('.workspace-grid');await wait('#app a[href="#arena/1-3-30-50"]');console.log('login restored')
 await p.context().clearCookies();await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await wait('[data-member=login]');await guest();console.log('expired session blocked')
}catch(e){console.log(e.message,p.url(),(await p.locator('body').innerText()).slice(-440));process.exitCode=1}
finally{await browser.close()}
})()