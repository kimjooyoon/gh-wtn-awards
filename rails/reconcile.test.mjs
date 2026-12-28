import a from 'node:assert/strict'
import {reconcile,processBytes,example,graph} from './reconcile.mjs'
const tx='0x'+'a'.repeat(64),tx2='0x'+'b'.repeat(64)
const due=[8453,'TSK-EXAMPLE1',1,'60'],pending=[0,1,0,'60',null,null],fail=[0,1,1,'60',null,null],pay=[0,1,2,'60',tx,0]
const part=[0,4,2,'25',tx,1],rest=[0,5,2,'35',tx,2],other=[0,6,0,'40',null,null]
const batch=(events,d=[due])=>[d,events]
let cases=0,reordered=0,held=0
function check(e,s,n=0,m='0'){
 const x=reconcile(batch(e))
 a.equal(x.decision,s===4?'all_exact':'review')
 a.deepEqual(x.result[0].slice(0,2),[s,m])
 a.equal(x.counts[s],1);a.equal(x.movements.length,n);a.equal(x.totals[0].observed_micro,m)
 a(!x.pay&&!x.sign&&!x.order&&!x.approval&&!x.chain_checked&&x.income===null)
 a.deepEqual(x,processBytes('check',Buffer.from(JSON.stringify(batch(e)))))
 for(let k=0;k<=e.length;k++){
  const mix=[...e.slice(k),...e.slice(0,k),...e.slice().reverse()]
  a.deepEqual(reconcile(batch(mix)),x);reordered++
 }
 cases++
}
check([],0);check([pending],1);check([fail,pending],2);check([pending,fail,other],1)
check([pay],4,1,'60');check([pay,pay,pending],4,1,'60');check([part],3,1,'25')
check([part,other],3,1,'25');check([part,rest],4,2,'60');check([part,rest,fail],4,2,'60')
check([pay,other],5,1,'60');check([pay,rest],5,2,'95');check([pay,[0,2,2,'60',tx2,0]],5,2,'120')
check([pay,[0,2,2,'60',tx,0]],4,1,'60');check([fail,[0,2,2,'60',tx,0]],4,1,'60')
const ex=example(),exact=reconcile(ex)
a.equal(exact.counts[4],2);a.equal(exact.movements.length,2);a.equal(exact.totals[0].observed_micro,'60000')
const independent=batch([pay,[1,2,2,'60',tx,0]],[due,[4217,'TSK-EXAMPLE1',1,'60']])
a.deepEqual(reconcile(independent).totals.map(g=>g.token),['OUSD','USDC'])
const amt='9900000000000000000000000'
a.equal(reconcile(batch([[0,2,2,amt,tx,0]],[[8453,'TSK-EXAMPLE2',1,amt]])).result[0][1],amt)
function hold(r,why){a(r.decision==='hold'&&!r.totals&&!r.movements&&!r.approval);if(why)a.equal(r.reason,why);held++}
function reject(e,why){hold(reconcile(e),why)}
reject(batch([pay,fail]),'terminal_conflict')
reject(batch([pay,[0,1,2,'60',tx,2]]),'terminal_conflict')
reject(batch([pay,[0,2,2,'25',tx,0]]),'movement_conflict')
reject(batch([pay,[0,1,0,'12',null,null]]),'attempt_binding')
reject(batch([pay,[1,2,2,'60',tx,0]],[due,[8453,'TSK-EXAMPLE1',2,'60']]),'movement_conflict')
reject(batch([pay,[1,1,2,'60',tx,1]],[due,[8453,'TSK-EXAMPLE1',2,'60']]),'attempt_binding')
reject(batch([pay],[due,due]),'duplicate_due')
for(const bad of [0,3.5,'1e3','+10','0','001','6.0','-1','5'.repeat(26),' 12','1\n'])reject(batch([[0,1,2,bad,tx,0]]),'amount')
for(const [i,v]of [[0,1],[1,-1],[1,1.5],[1,Number.MAX_SAFE_INTEGER+1],[2,3],[3,60],[4,null],[4,tx.toUpperCase()],[4,'0x'+'0'.repeat(64)],[5,null],[5,-1],[5,0.1]])reject(batch([pay.with(i,v)]))
for(const [i,v]of [[0,1],[1,'ABC'],[2,0],[2,129],[3,'00']])reject(batch([pay],[due.with(i,v)]))
reject(batch([[0,2,0,'60',tx,null]]));reject(batch([pending.slice(0,5)]));reject(batch(Array(8193).fill(pay)));reject(batch([] ,[]));reject({});reject([])
for(const bad of ['[[]','[[],[]]','{}','[[[[1]]],[]]','{"e":0,"e":1}',JSON.stringify(ex).replace('4217','4217.000000000000001'),JSON.stringify(ex).replace('11,2','1.1e1,2')])hold(processBytes('check',Buffer.from(bad)))
hold(processBytes('replay',Buffer.from('untrusted')),'digest');hold(processBytes('check',Buffer.alloc(graph.limits.bytes+1)),'size')
const full=[Array.from({length:2048},(_,i)=>[4217,'TSK-'+String(i).padStart(8,'0'),1,'60']),Array.from({length:8192},(_,i)=>[i%2048,i%2048,2,'60',tx,i%2048])]
const big=processBytes('check',Buffer.from(JSON.stringify(full)))
a.equal(big.counts[4],2048);a.equal(big.movements.length,2048);a.equal(big.totals[0].observed_micro,'122880')
console.log(JSON.stringify({status:'pass',cases,reordered,held,states:graph.status.length,capacity:{dues:2048,observations:8192,distinct_movements:2048},network_calls:0}))
