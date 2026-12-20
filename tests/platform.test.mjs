import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {sample,predict,parseTrace} from '../public/hub/signal.mjs'
import api from '../netlify/functions/signal.mjs'
import {evaluate} from '../netlify/functions/_hub/review.mjs'
test('Python and JS predict the same series without using the target',()=>{
 for(const type of ['shift','wave','pulse','noise']){
 const v=sample(type),r=predict(v)
 const py=JSON.parse(execFileSync('python3',['-B','-c','import sys,json;sys.path.insert(0,"public/hub");from ds_signal import predict;print(json.dumps(predict(json.load(sys.stdin))))'],{input:JSON.stringify(v)}))
 for(const k of ['next','baseline','rmse'])assert(Math.abs(py[k]-r[k])<1e-10)
 assert.deepEqual(r.points.map(p=>p.forecast),py.points.map(p=>p.forecast))
 assert.equal(predict(v.slice(0,60)).next,r.points[60].forecast)
 }
})
test('device formats and invalid inputs',()=>{
 const a=sample('wave',12)
 assert.deepEqual(parseTrace('time,value\n'+a.map((v,i)=>i+','+v).join('\n')),a)
 assert.deepEqual(parseTrace(JSON.stringify({values:a})),a)
 for(const s of ['0,\n'.repeat(12),'bad input', '2\n'.repeat(2001),'1\n'.repeat(9)])assert.throws(()=>parseTrace(s))
})
test('numeric endpoint rejects invalid requests and omits raw values',async()=>{
 const post=samples=>api(new Request('https://example.org/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({samples})}))
 assert.equal((await post([1])).status,400)
 assert.equal((await post(Array(30).fill('7'))).status,400)
 const result=await (await post(sample())).json()
 assert.equal(result.next,predict(sample()).next)
 assert(!result.points)
})
test('private trials use fixed held-out seeds, preserve duplicates and never approve',async()=>{
 const files=new Map(),store={get:async k=>files.get(k),setJSON:async(k,v)=>{if(!files.has(k))files.set(k,v)}}
 const [r,s]=await Promise.all([evaluate(store,'1-3-30-50'),evaluate(store,'1-1-15-0')])
 assert.equal(r.trials,24);assert.equal(s.meanDelta,0);assert.equal(r.independentAcceptance,false)
 assert.equal(new Set(files.get('seeds')).size,24)
 assert.deepEqual(r,await evaluate(store,'1-3-30-50'));assert.equal(files.size,3)
 assert.equal(r.dispatch,false);assert.equal(r.awards,false)
 await assert.rejects(()=>evaluate(store,'bad'))
})
