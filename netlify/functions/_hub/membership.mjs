import {randomBytes,createHash,randomUUID} from 'node:crypto'
import {generateRegistrationOptions,generateAuthenticationOptions,verifyRegistrationResponse,verifyAuthenticationResponse} from '@simplewebauthn/server'
import {predict,release} from '../../../public/hub/signal.mjs'
import {decode,score} from '../../../public/hub/sensor.mjs'
import {evaluate} from './review.mjs'
const id=()=>randomBytes(32).toString('base64url')
const hash=s=>createHash('sha256').update(s).digest('hex')
const ticket=ttl=>(Date.now()+ttl)+'.'+id()
const valid=s=>typeof s==='string'&&/^[0-9]{13}[.][A-Za-z0-9_-]{43}$/.test(s)
const ticketKey=s=>s.slice(0,13)+'/'+hash(s)
const cookie=(v,age=28800)=>'__Host-dsm='+v+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age
const reply=(obj,status=200,session)=>Response.json(obj,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...(session?{'Set-Cookie':session}:{})}})
const error=(message,status=400)=>reply({error:message},status)
const json={type:'json',consistency:'strong'}
const now=()=>Date.now()
const fresh=x=>x.expires>now()
const nameFor=c=>'account/'+hash(c)
const sessionKey=s=>'session/'+ticketKey(s)
export async function activeSession(req,store){
 const token=req.headers.get('cookie')?.split(/;\s*/).find(x=>x.startsWith('__Host-dsm='))?.slice(11)
 if(!valid(token))return false
 const session=await store.get(sessionKey(token),json)
 if(!session||!fresh(session))return false
 const owner=await store.get(session.account,json)
 return !!owner&&!owner.deleted
}
export async function member(req,store,reviews,billing){
 const url=new URL(req.url),action=url.searchParams.get('action'),rpID=url.hostname
 if(req.method!=='POST'||req.headers.get('content-type')?.split(';')[0]!=='application/json')return error('Use POST and JSON.',405)
 const auth=req.headers.get('authorization')
 if(auth&&action!=='predict')return error('Use a passkey.',403)
 if(!auth&&req.headers.get('origin')!==url.origin)return error('Open the Hub to continue.',403)
 const body=await req.text()
 if(body.length>65536)return error('Request too large.',413)
 let data
 try{data=JSON.parse(body)}catch{return error('Send valid JSON.')}
 if(!data||typeof data!=='object')return error('Invalid request.')
 const token=req.headers.get('cookie')?.split(/;\s*/).find(x=>x.startsWith('__Host-dsm='))?.slice(11)
 const get=k=>store.get(k,json)
 const create=(k,value)=>store.setJSON(k,value,{onlyIfNew:true})
 const retry=()=>error('Your account changed. Reload and retry.',409)
 if(action==='begin'){
  const register=data.mode==='register'
  if(!register&&data.mode!=='login')return error('Choose login or registration.')
  const challenge=ticket(180000)
  const options=register?await generateRegistrationOptions({rpID,rpName:'DeepSynaps AI Hub',userName:'Hub '+randomUUID().slice(0,8),authenticatorSelection:{residentKey:'required',userVerification:'required'},attestationType:'none'}):await generateAuthenticationOptions({rpID,userVerification:'required'})
  const saved=await create('challenge/'+ticketKey(challenge),{register,expected:options.challenge,expires:now()+180000})
  if(!saved.modified)return retry()
  return reply({options,challenge})
 }
 if(action==='finish'){
  if(!valid(data.challenge)||!data.response?.id||typeof data.response.id!=='string')return error('Invalid sign-in.')
  const key='challenge/'+ticketKey(data.challenge),pending=await store.getWithMetadata(key,json)
  if(!pending||!fresh(pending.data)||!pending.etag)return error('Sign-in expired. Start again.',401)
  if(!(await store.setJSON(key,{expires:0},{onlyIfMatch:pending.etag})).modified)return retry()
  await store.delete(key)
  const {register,expected}=pending.data
  const opts={response:data.response,expectedChallenge:expected,expectedOrigin:url.origin,expectedRPID:rpID,requireUserVerification:true}
  const account=nameFor(data.response.id)
  try{
   if(register){
    const result=await verifyRegistrationResponse(opts)
    const c=result.registrationInfo?.credential
    if(!result.verified||!c||c.id!==data.response.id)return error('Could not register.',401)
    const saved=await create(account,{id:randomUUID(),credential:{id:c.id,publicKey:Buffer.from(c.publicKey).toString('base64url'),counter:c.counter},keys:[],earned:{},created:now(),purchases:[]})
    if(!saved.modified)return retry()
   }else{
    const row=await store.getWithMetadata(account,json)
    if(!row?.etag)return error('Passkey not recognised.',401)
    const c=row.data.credential
    const result=await verifyAuthenticationResponse({...opts,credential:{...c,publicKey:Buffer.from(c.publicKey,'base64url')}})
    if(!result.verified)return error('Passkey not verified.',401)
    if(result.authenticationInfo.newCounter!==c.counter){
     c.counter=result.authenticationInfo.newCounter
     if(!(await store.setJSON(account,row.data,{onlyIfMatch:row.etag})).modified)return retry()
    }
   }
  }catch{return error('Unable to verify the passkey. Please retry.',401)}
  const session=ticket(28800000)
  if(!(await create(sessionKey(session),{account,expires:now()+28800000})).modified)return retry()
  if(valid(token))await store.delete(sessionKey(token))
  return reply({ok:true},200,cookie(session))
 }
 if(action==='logout'){
  if(valid(token))await store.delete(sessionKey(token))
  return reply({ok:true},200,cookie('',0))
 }
 let account,keyDigest,expires
 if(auth){
  const m=/^Bearer (dsm_([a-f0-9]{64})_[A-Za-z0-9_-]{43})$/.exec(auth)
  if(!m)return error('Invalid API key.',401)
  account='account/'+m[2];keyDigest=hash(m[1])
 }else if(valid(token)){
  const session=await get(sessionKey(token))
  if(session&&fresh(session)){account=session.account;expires=session.expires}
 }
 const row=account&&await store.getWithMetadata(account,json)
 if(!row?.etag||row.data.deleted)return action==='me'?reply({signedIn:false}):error('Sign in first.',401)
 const a=row.data
 a.keys=a.keys.filter(fresh)
 if(keyDigest&&!a.keys.some(k=>k.digest===keyDigest))return error('Key expired or revoked.',401)
 const save=async()=> (await store.setJSON(account,a,{onlyIfMatch:row.etag})).modified
 if(action==='me')return reply({signedIn:true,remainingMs:expires-now(),setups:a.setups||[],scope:hash(a.id),id:a.id.slice(0,8),release,keys:a.keys.map(({id,suffix,expires})=>({id,suffix,expires})),earned:a.earned,checkout:billing?.offer||null,balance:a.purchases.reduce((n,p)=>n+p.amount,0)})
 if(action==='save'||action==='clear'){
  if(action==='save'){
   const k=data.setup
   if(typeof k!=='string'||k.length>24||!decode(k))return error('Invalid Arena configuration.')
   a.setups=[k,...(a.setups||[]).filter(item=>item!==k)].slice(0,450)
  }else a.setups=[]
  return await save()?reply({setups:a.setups}):retry()
 }
 if(action==='issue'){
  if(a.keys.length>=5)return error('Revoke an existing key first.',409)
  const key='dsm_'+account.slice(8)+'_'+id()
  a.keys.push({id:randomUUID(),digest:hash(key),suffix:key.slice(-6),expires:now()+90*86400000})
  return await save()?reply({key}):retry()
 }
 if(action==='revoke'){
  const old=a.keys.length
  a.keys=a.keys.filter(k=>k.id!==data.id)
  if(old===a.keys.length)return error('Key not found.',404)
  return await save()?reply({ok:true}):retry()
 }
 if(action==='predict'){
  if(data.release&&data.release!==release)return error('Unsupported release.')
  try{
   const {points,...output}=predict(data.samples,data.rate)
   return reply({...output,charged:0})
  }catch{return error('Provide 10–2,000 finite numeric samples and a valid rate.')}
 }
 if(action==='award'){
  const c=typeof data.setup==='string'&&data.setup.length<25&&decode(data.setup)
  if(!c)return error('Choose a saved Arena setup.')
  if(a.earned[c.task])return reply({already:true})
  const points=score(c),control=score({...c,agents:1,rate:15,memory:0})
  if(points<=control)return error('Try a setup that beats the public single-agent baseline.',422)
  const report=await evaluate(reviews,data.setup)
  if(report?.trials!==24||report.configuration!==data.setup)return error('Review unavailable.',503)
  a.earned[c.task]={setup:data.setup,points,date:now()}
  return await save()?reply({earned:true}):retry()
 }
 if(action==='checkout'&&billing?.offer)return billing.start(a.id,account)
 if(action==='delete'&&data.confirm===a.id.slice(0,8)){
  if(a.purchases.length)return error('Contact support to reconcile your payment records first.',409)
  if(!(await store.setJSON(account,{deleted:true},{onlyIfMatch:row.etag})).modified)return retry()
  await store.delete(account);await store.delete(sessionKey(token))
  return reply({ok:true},200,cookie('',0))
 }
 return error('Unavailable action.',404)
}
