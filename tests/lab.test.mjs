import {guide,learn,summary,lessons} from '../public/hub/lab-core.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('prediction uses only observations available before the target',()=>{
 const stable=learn(Array(20).fill(.9))
 assert.equal(stable.forecast[0],.5)
 assert(stable.adaptive<stable.fixed)
 const shift=learn(Array(10).fill(.9).concat(Array(10).fill(0)))
 assert.equal(shift.forecast[10],stable.forecast[10])
 assert(shift.forecast[11]<shift.forecast[10])
 for(const invalid of [[],Array(20).fill(NaN),Array(20).fill(-1),Array(2001).fill(.1)])assert.throws(()=>learn(invalid))
})
test('guide routes sensitive health topics locally before generic answers',()=>{
 assert.equal(guide('clinical API')[1],'clinical')
 assert.equal(guide('sponsor a challenge')[1],'enterprise')
 assert.equal(guide('How does AWIM work?')[1],'observatory/89')
})
test('counts queue entries without assigning rewards',()=>{
 assert.deepEqual(summary([{category:'Credit interest',stage:'Closed'},{category:'Bounty',stage:'Accepted for review'}]),{total:2,leads:1,closed:1,review:1})
})
test('lesson answers map to valid choices and app routes',()=>{
 const src=fs.readFileSync('public/hub/app.js','utf8')
 for(const [,,,choices,i,href] of lessons){assert(choices[i]);assert(src.includes(href.split('/')[0]+':'))}
})
