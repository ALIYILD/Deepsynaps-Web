import test from 'node:test'
import assert from 'node:assert/strict'
import {tasks,groups,rates,memories,simulate,score,code,decode,rank} from '../public/hub/sensor.mjs'
test('Reproducible six-task board with bounded inputs',()=>{
 const ids=new Set()
 tasks.forEach((_,task)=>{
  const list=[]
  for(const agents of groups)for(const rate of rates)for(const memory of memories){
   const c={task,agents,rate,memory}
   ids.add(code(c));list.push(c)
   assert.deepEqual(decode(code(c)),c)
   assert.equal(simulate(c).rows.length,180)
   assert.equal(score(c),score(c))
   assert.ok(score(c)>0&&score(c)<=100)
  }
  const board=rank(list)
  assert.equal(board.length,75)
  assert.ok(board[0].score>board.at(-1).score)
 })
 assert.equal(ids.size,450)
 for(const s of ['','2-1-5-0-0','3-0-1-1','4-5-30-1000','8-3-5-25','3-3-5-25\n'])assert.equal(decode(s),null)
})
test('All participants and baselines receive identical target signals',()=>{
 tasks.forEach((_,task)=>{
  const signals=agents=>simulate({task,agents,rate:30,memory:50}).rows.map(r=>[r.x,r.target])
  assert.deepEqual(signals(1),signals(3))
  assert.deepEqual(signals(1),signals(5))
 })
})
