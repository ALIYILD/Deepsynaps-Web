import {createHash} from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import {member,activeSession} from '../netlify/functions/_hub/membership.mjs'

const origin='https://deepsynaps.ai'
const hash=s=>createHash('sha256').update(s).digest('hex')
function fixture(){
 const records=new Map()
 const store={
  get:async k=>structuredClone(records.get(k)?.data),
  getWithMetadata:async k=>structuredClone(records.get(k)),
  delete:async k=>records.delete(k),
  setJSON:async(k,data,{onlyIfMatch,onlyIfNew}={})=>{
   const old=records.get(k)
   if((onlyIfMatch&&old?.etag!==onlyIfMatch)||(onlyIfNew&&old))return {modified:false}
   records.set(k,{data:structuredClone(data),etag:String(Number(old?.etag||0)+1)})
   return {modified:true}
  }
 }
 async function user(name){
  const account='account/'+hash(name)
  const key='dsm_'+hash(name)+'_'+'X'.repeat(43)
  if(!records.has(account))await store.setJSON(account,{id:name,keys:[{digest:hash(key),expires:Date.now()+100000}],purchases:[],earned:{}})
  const expires=Date.now()+360000
  const token=expires+'.'+(name+Math.random()).replace('.','').padEnd(43,'x')
  await store.setJSON('session/'+expires+'/'+hash(token),{account,expires,epoch:0,started:Date.now()})
  const req=(action,data={},api=false)=>new Request(origin+'/?action='+action,{method:'POST',headers:{origin,'Content-Type':'application/json',...(api?{Authorization:'Bearer '+key}:{cookie:'__Host-dsm='+token})},body:JSON.stringify(data)})
  const call=async(...args)=>{
   const r=await member(req(...args),store,store)
   return {status:r.status,...await r.json()}
  }
  call.valid=()=>activeSession(req('me'),store)
  call.row=()=>records.get(account).data
  return call
 }
 return user
}
test('Personal limits apply to API and browser combined. No signal values are stored.',async()=>{
 const a=await fixture()('alice')
 const input={samples:[0,1,2,3,4,5,4,3,2,1]}
 assert.equal((await a('limit',{limit:-1})).status,400)
 assert.equal((await a('limit',{limit:2})).status,200)
 assert.equal((await a('predict',input,true)).remaining,1)
 assert.equal((await a('predict',input)).remaining,0)
 assert.equal((await a('predict',input,true)).status,429)
 assert.equal((await a('limit',{limit:0},true)).status,403)
 assert.equal((await a('me')).usage[0].samples,20)
 assert(!JSON.stringify(a.row()).includes(JSON.stringify(input.samples)))
 assert.equal((await a('limit',{limit:0})).status,200)
 assert.equal((await a('predict',input)).charged,0)
})
test('Board is read-only for invited members and never shares personal runs or keys',async()=>{
 const user=fixture(),a=await user('alice'),b=await user('bob')
 const setup='1-3-30-50'
 await a('save',{setup})
 await a('save',{setup:'2-3-30-50'})
 const board=(x,op,data)=>x('board',{op,...data})
 const {invite:code}=await board(a,'invite')
 assert.equal((await board(b,'join',{code:code+'x'})).status,400)
 assert.deepEqual((await board(b,'join',{code})).joined,[])
 assert.equal((await board(b,'share',{setup})).status,400)
 await board(a,'share',{setup})
 assert.deepEqual((await board(b,'read')).joined,[setup])
 assert.deepEqual((await b('me')).setups,[])
 assert(!JSON.stringify(a.row()).includes(code))
 const newer=await board(a,'invite')
 assert.equal((await board(b,'read')).joined,null)
 assert.equal((await board(b,'join',{code})).status,403)
 assert.equal((await board(b,'join',{code:newer.invite})).status,200)
 await board(a,'stop')
 assert.equal((await board(b,'read')).joined,null)
})
test('All-device logout invalidates both sessions. Restore accepts settings only.',async()=>{
 const user=fixture(),a=await user('alice'),b=await user('alice')
 const k='1-3-30-50'
 assert.equal((await a('restore',{setups:['garbage']})).status,400)
 await a('restore',{setups:[k,k],earned:{1:true},balance:55})
 const view=await b('me')
 assert.deepEqual(view.setups,[k]);assert.deepEqual(view.earned,{});assert.equal(view.balance,0)
 assert(await b.valid())
 await a('signoutAll')
 assert(!await b.valid())
 assert.equal((await b('me')).signedIn,false)
 assert.equal((await b('save',{setup:k})).status,401)
})


test('Monitoring keeps at most one sample per hour and stores no payloads',async()=>{
 const {snapshot}=await import('../netlify/functions/_hub/checks.mjs')
 let row
 const store={getWithMetadata:async()=>row,setJSON:async(k,data)=>{row={data,etag:'1'};return {modified:true}}}
 const send=async (url,options)=>{
  assert(!options.headers?.Cookie)
  return Response.json({signedIn:false,next:1,entries:[{private:'ignored'}]})
 }
 for(let i=0;i<26;i++)await snapshot(store,send,Date.now()+i*3600000)
 assert.equal(row.data.length,24)
 assert(row.data.every(s=>s.results.length===4&&s.results.every(r=>r.ok)))
 assert(!JSON.stringify(row).includes('ignored'))
})
