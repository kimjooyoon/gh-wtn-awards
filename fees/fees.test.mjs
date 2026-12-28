import a from 'node:assert/strict'
import {inspect,compare,graph} from './fees.mjs'
const ids=['1','2','3','4','5','8'],prices=['1','0.05','1','1','5','5']
let checks=0,failures_held=0
const test=(v,decision,reason)=>{
 a.equal(v.decision,decision)
 if(reason)a.equal(v.reason,reason)
 for(const p of ['post','order','pay','claim','checkout','network','grant','sign'])a.equal(v[p],false)
 a.equal(v.authority,'none');a.equal(v.earned,null);a.equal(v.claimable_reward,null)
 if(decision==='hold'){a(v.worker_reward===null&&!v.payer&&!v.payee);failures_held++}
 else a(v.worker_reward===false&&v.payment_due===false&&v.payment_timing===null&&!v.bounty_offered&&v.payer==='requester'&&v.payee==='wtn'&&v.nonbinding)
 checks++
}
a.deepEqual(graph.table.map(x=>String(x.id)),ids)
a.equal(new Set(graph.table.map(x=>x.record)).size,6)
a.equal(new Set(graph.table.map(x=>x.body_sha256)).size,6)
a.equal(new Set(graph.table.map(x=>x.thread)).size,5)
a.equal(new Set(graph.table.map(x=>x.terms)).size,6)
for(const [i,id] of ids.entries()){
 const p=prices[i],more=(Number(p)+0.000001).toFixed(6)
 const f=compare([id]);test(f,'free');a.equal(f.fee_usdc,p)
 test(compare([id,p,p,'0']),'free','no_positive_margin')
 test(compare([id,p,more,'0']),'review','check_scope')
 test(compare([id,p,'1000','0.000001']),'free','over_cap')
 test(compare([id,more,more,'0.000001']),'free','no_positive_margin')
 test(compare([id,'0','1000000','0']),'free','over_cap')
 test(compare([id,'8','9','1']),'review','check_scope')
 test(compare([id,p,more]),'hold')
 test(compare([id,p,more,'0','0']),'hold')
 for(const z of ['1e2','0x11','-1','-0.1','NaN','1.0000000','1 0','01','5.','1\n','1000000000','',1,{},null]){
  for(let k=1;k<=3;k++){const r=[id,p,'10','0'];r[k]=z;test(compare(r),'hold')}
 }
}
for(const x of ['0','6','7','9','10','11','1.0','01','arbitrary',null,1])test(compare([x]),'hold')
for(const x of [null,{},[],Buffer.alloc(65537),Buffer.from([254,255]),'','{}','[{}]','{"fee_usdc":"10","worker_reward":false}','{"body":"offer","user":{"id":0}}',JSON.stringify(graph),JSON.stringify({labels:graph.labels})])test(inspect(x),'hold')
console.log(JSON.stringify({passed:true,network:false,checks,failures_held,ids:ids.length,threads:5,orders:0,posts:0}))
