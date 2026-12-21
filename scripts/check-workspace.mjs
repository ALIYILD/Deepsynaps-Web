// Run after installing the Netlify function dependencies.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {member,activeSession} from '../netlify/functions/_hub/membership.mjs'

test('Arena saves require a current session and are private to its owner',async()=>{
 const origin='https://deepsynaps.ai'
 const rows=new Map()
 const store={
  get:async k=>structuredClone(rows.get(k)),
  getWithMetadata:async k=>({data:await store.get(k),etag:'1'}),
  setJSON:async(k,v,condition)=>{
   assert.equal(condition.onlyIfMatch,'1')
   rows.set(k,v)
   return {modified:true}
  }
 }
 function identity(char,expiry=Date.now()+30000){
  const token=expiry+'.'+char.repeat(43)
  rows.set('session/'+expiry+'/'+createHash('sha256').update(token).digest('hex'),{account:char,expires:expiry})
  rows.set(char,{id:char,keys:[],earned:{},purchases:[]})
  return '__Host-dsm='+token
 }
 const a=identity('a'),b=identity('b'),expired=identity('c',Date.now()-500)
 const request=(cookie,action='me',setup)=>new Request(origin+'/?action='+action,{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify({setup})})
 const call=(...args)=>member(request(...args),store)
 for(const cookie of ['',expired]){
  assert.equal(await activeSession(request(cookie),store),false)
  assert.equal((await call(cookie,'save','1-3-30-50')).status,401)
 }
 assert.equal(await activeSession(request(a),store),true)
 for(const invalid of [null,42,'1-3-30-050','6-3-30-50'])assert.equal((await call(a,'save',invalid)).status,400)
 for(let i=0;i<2;i++)assert.equal((await call(a,'save','1-3-30-50')).status,200)
 const list=async cookie=>(await (await call(cookie)).json()).setups
 assert.deepEqual(await list(a),['1-3-30-50'])
 assert.deepEqual(await list(b),[])
 await call(a,'clear')
 assert.deepEqual(await list(a),[])
 rows.get('a').deleted=true
 assert.equal(await activeSession(request(a),store),false)
})
