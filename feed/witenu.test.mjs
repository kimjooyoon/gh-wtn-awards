import a from 'node:assert/strict'
import {check,example,parse,status} from './witenu.mjs'
const assertLocked = out => {
 a.equal(out.claim,false)
 a.equal(out.submit,false)
 a.equal(out.start_for_reward,false)
 a.equal(out.eligible,null)
 a.equal(out.sign,false)
 a.equal(out.retry,false)
}
const state=status()
assertLocked(state)
a.equal(state.available,null)
a.equal(state.missing.length,6)
a.equal(state.ticker,'WITENU')
a.equal(state.signed_unit,'WTN')
a.equal(check(example()).decision,'known_need')
const [need,rows]=example(),[first]=rows
const proven=[42,1,2,3,[11,12,13],[12,11]]
a.equal(check([need,[first,proven]]).existing,42)
a.deepEqual(check([need,[first,proven]]),check([[1,2,3,[12,11]],[proven,first]]))
a.equal(check([need,[proven,[7,...proven.slice(1)]]]).existing,7)
const fragments=check([need,[[5,1,2,3,[11],[11]],[6,1,2,3,[12],[12]]]])
a.equal(fragments.decision,'review_overlap')
a.equal(fragments.existing,null)
a.equal(fragments.coverage,'unresolved')
const extra=check([[1,2,3,[11,12,13]],rows])
a.equal(extra.decision,'review_overlap')
a.deepEqual(extra.uncovered,[13])
for(let i=0;i<3;i++){
 const q=structuredClone(need)
 q[i]++
 a.equal(check([q,[proven]]).decision,'review_scope')
}
const rejected=['','null','"test"','[]','1'.repeat(32769),'{"need":1}','[0.1,[]]','[[1e0,2,3,[7]],[]]',
 ...[[need,[first,first]],[need,[first,[9,1,2,3,[1],[2]]]],[need,[proven,[0,...first.slice(1)]]],
 [[1,2,3,[]],[]],[[1,2,3,[11,11]],[]],[[1,2,3,[11,0]],[]],[[1,2,3,[2147483648]],[]],
 [[1,2,3,[null]],[]],[need,[[1,1,2,3,[9],[9,9]]]],[need,[],'raw'],[need,Array.from({length:65},(_,i)=>[i+1,...first.slice(1)])],
 [[1,2,3,Array.from({length:33},(_,i)=>i+1)],[]]].map(x=>JSON.stringify(x))]
for(const raw of rejected){
 const out=parse('check',raw)
 assertLocked(out)
 a.equal(out.decision,'hold')
 a(!JSON.stringify(out).includes('raw'))
}
a.equal(parse('compare','{}').exact_snapshot,false)
a.equal(parse('claim','').decision,'hold')
const ids=mask=>[1,2,3,4,5].filter(i=>mask&(1<<(i-1)))
let cases=0
for(let q=1;q<32;q++)for(let h=1;h<32;h++)for(let p=h;;p=(p-1)&h){
 const out=check([[1,2,3,ids(q)],[[1,1,2,3,ids(h),ids(p)]]])
 assertLocked(out)
 a.equal(out.decision,(q&p)===q?'review_reuse':(q&h)===q?'known_need':(q&h)?'review_overlap':'review_scope')
 a.deepEqual(out.uncovered,ids(q&~h))
 cases++
 if(!p)break
}
let supply_cases=0
for(const y of [0,1,4,899]){
 const u=10000000000000, t=u*(y+1)
 const input=[[8,y,t,u*y,0],[8,u/2,t-u/2-3,3],[8,0,t-u/2-3,0,u/2+3]]
 for(const [i,j,delta,outcome] of [[0,1,0,'arithmetic_only'],[0,4,1,'issuance'],[0,3,1,'issuance'],[0,2,-1,'issuance'],[1,1,1,'balances'],[2,2,1,'exclusions'],[2,4,-1,'circulation'],[2,0,1,'mixed_snapshots'],[1,0,-1,'mixed_snapshots'],[0,1,1,'issuance'],[2,1,-1,'input']]){
  const x=structuredClone(input)
  x[i][j]+=delta
  const z=parse('supply',JSON.stringify(x))
  assertLocked(z)
  a.equal(z.reason,outcome)
  a.equal(z.consistent,outcome==='input'?null:outcome==='arithmetic_only')
  a.equal(z.verified_circulation,null)
  a.equal(z.listing,false)
  supply_cases++
 }
}
console.log(JSON.stringify({ok:true,cases,supply_cases,rejected:rejected.length,claim:false,network:false}))
