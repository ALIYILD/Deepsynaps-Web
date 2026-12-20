export const tasks=['Self-learning','Long-term memory','Self-improvement','Adaptation','Collective intelligence','Integrated intelligence']
export const groups=[1,3,5],rates=[5,15,30,50,80],memories=[0,25,50,75,100]
export function valid(c){
 return !!c&&[0,1,2,3,4,5].includes(c.task)&&groups.includes(c.agents)&&rates.includes(c.rate)&&memories.includes(c.memory)
}
export function code(c){return [c.task,c.agents,c.rate,c.memory].join('-')}
export function decode(k){
 const [task,agents,rate,memory]=k.split('-').map(Number),c={task,agents,rate,memory}
 return valid(c)&&code(c)===k?c:null
}
export function simulate(c,seed=71){
 if(!valid(c))throw Error('Choose a valid setup')
 let v=seed+c.task*101,random=()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296-.5)
 const rows=[],w=Array(c.agents).fill(0),saved=[],m=c.memory/100
 for(let i=0;i<180;i++){
  const stage=Math.floor(i/60),x=random()*2,target=[.85,-.65,.85][stage]*x
  if(i===60)saved.push(...w)
  if(i===120)w.forEach((a,j)=>w[j]=a*(1-m)+saved[j]*m)
  const sample=Array.from({length:5},(a,j)=>x+random()*(c.task===4||c.task===5?.9:.2)*(1+j*.12))
  const y=w.reduce((sum,a,j)=>sum+a*sample[j],0)/w.length
  rows.push({i,stage,x,target,prediction:y,error:(target-y)**2})
  w.forEach((a,j)=>w[j]+=c.rate/100*(1-j*.09)*(target-a*sample[j])*sample[j])
 }
 const mean=(a,b)=>rows.slice(a,b).reduce((s,r)=>s+r.error,0)/(b-a)
 const loss=[mean(0,60),mean(120,140),mean(40,60)+mean(100,120)+mean(160,180),mean(60,80),mean(0,180),mean(0,180)+.005*c.agents][c.task]
 return {rows,loss,score:100/(1+loss)}
}
export function score(c){return +([71,191,277,991].reduce((s,n)=>s+simulate(c,n).score,0)/4).toFixed(3)}
export function rank(list){return list.map(c=>({...c,score:score(c)})).sort((a,b)=>b.score-a.score||code(a).localeCompare(code(b)))}
