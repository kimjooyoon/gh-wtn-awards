import a from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {draft,graph,replay} from './wtn-brief.mjs'
const buf=readFileSync(new URL('elapsed.json',import.meta.url))
const safe=x=>{
  for(const k of ['network','post','checkout','sign','pay','assigned'])a.equal(x[k],false)
  a(x.nonbinding&&x.authority==='none')
}
const g=graph()
safe(g)
for(let i=1;i<=100;i++){
  const r=draft(String(i),'5')
  safe(r)
  a.equal(r.public_signal,'review '+i)
  a.equal(r.decision,'review')
  a.equal(r.scope_bound,false)
  a.equal(r.request.acceptanceCriteria.inputCount,i)
  a.equal(r.request.budgetUsdc,5)
  a.equal(r.request.participationMode,'BID')
  a.equal(r.request.allowSubcontracting,false)
  a(!('agentId' in r.request))
  a.deepEqual(draft(String(i),'99'),r)
  a.equal(draft(String(i),'4').reason,'below_quote')
}
const invalid=[null,{},[],false,true,0,5,Infinity,'',' ',' 5','5 ','05','-5','+5','5.0','5e0','5\n','5\r','0x5','5/5','1234567890']
for(const x of [...invalid,'0','101','1000'])a.equal(draft(x,'5').reason,'count')
for(const x of invalid)a.equal(draft('1',x).reason,'report_budget')
const s=replay(buf),d=replay(buf,true)
safe(s);safe(d)
a.equal(d.rows.length,286)
a.equal(new Set(d.rows.map(r=>r.slice(0,3).join('/'))).size,286)
a(d.rows.every(([c,r,n,m,b,e,t,v,p])=>Number.isSafeInteger(b)&&b<=e&&t-b===v&&v>=0&&BigInt(m)>0n))
a.deepEqual(s.tempo,{tasks:97,transfers:285,min_s:783,median_s:182757,max_s:345867,listed_48h:95,after_expiry:95,median_settled_minus_expiry_s:9957})
a.equal(s.tempo_without_top.median_s,180806)
a.equal(s.base.median_s,104132)
a.equal(d.rows.filter(r=>r[8]).length,282)
for(const [chain,value]of [[4217,57470000n],[8453,250000n]])a.equal(d.rows.reduce((n,r)=>n+(r[0]===chain?BigInt(r[3]):0n),0n),value)
for(const x of [buf.subarray(1),Buffer.concat([buf,buf]),Buffer.alloc(0),null,Buffer.from('{}')])a.equal(replay(x).reason,'sample')
console.log(JSON.stringify({ok:true,counts:100,below_budget:100,invalid:invalid.length*2+3,transfers:286,tamper:5}))
