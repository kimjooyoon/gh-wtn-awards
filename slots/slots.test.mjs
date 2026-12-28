import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {capacity,checked,graph} from './slots.mjs'
import {freeze,review} from './pilot.mjs'
const {vault,asset,transfer,pool}=graph.base
const uuid=i=>'11111111-1234-4123-b123-'+String(i).padStart(12,'0')
const id=uuid(1),word=n=>'0x'+BigInt(n).toString(16).padStart(64,'0')
const tx=word(101),bh=word(9),h='0x3',amt=word(10000000)
function fixture(used=100){
 const body=['<link rel="canonical" href="https://www.finchtech.ai/en/market/tasks/'+id+'"/>','Reward recipients 10 Total Rewards 10.00 USDC Submitted '+used,
  used===100?'Submission Limit Reached':'Ready',
  'Submitting accounts: '+used+' / 100. Chain Base Mainnet Vault X Protocol evidence Pool 11111111 Create tx X',
  'Rewards paid 0 / 10 End','<a href="https://basescan.org/tx/'+tx+'">tx</a>',
  '<a href="https://basescan.org/address/'+vault+'">vault</a>'].join(' ')
 const block={number:h,hash:bh},finalized={number:'0x9',hash:word(11)}
 const log={transactionHash:tx,blockNumber:h,blockHash:bh,removed:false}
 const logs=[{...log,address:asset,topics:[transfer,word(42),word(vault)],data:amt,logIndex:'0x1'},
 {...log,address:vault,topics:[pool,word('0x'+id.replaceAll('-','')),word(42)],data:word(asset)+amt.slice(2)+'0'.repeat(256),logIndex:'0x2'}]
 return {id,html:body,observed_at:'2026-12-28T01:00:00.000Z',proof:{id,chain:'0x2105',block,finalized,receipt:{...log,status:'0x1',logs}}}
}
let checks=0
function ok(a,b){assert.deepEqual(a,b);checks++}
function reject(f){assert.throws(f);checks++}
const first=fixture(),row=checked(first)
ok(row.decision,'skip_full')
ok(row.available_now,null)
ok(row.credit,0)
ok(row.initial,'same_amount_transfer')
ok(checked(fixture(99)).decision,'review_terms')
ok(checked({...first,proof:undefined}).initial,'unchecked')
for(const [from,to] of [
 ['Protocol evidence Pool 11111111','Protocol evidence Pool 99999111'],
 ['accounts: 100','accounts: 10'],['100 / 100','100 / 0'],['100 / 100','100 / 99'],['100 / 100','100 / 1,00'],
 ['paid 0','paid 11'],['10 End','12 End'],['10.00','10.0000001'],['Limit Reached','Limit'],['Base Mainnet','Unknown'],
 ['USDC','USD'],['/tx/','/x/'],['Submitted 100','Submitted 1'],[vault,asset]]){
 const x=fixture();x.html=x.html.replace(from,to);reject(()=>checked(x))
}
reject(()=>capacity({...first,html:first.html+first.html}))
reject(()=>capacity({...first,observed_at:'now'}))
reject(()=>capacity({...first,id:'not-uuid'}))
reject(()=>capacity({...first,id:uuid(2)}))
reject(()=>capacity({...first,html:first.html.replace('canonical','other')}))
for(const fn of [p=>p.chain='0x1',p=>p.id=uuid(2),p=>p.block.hash=word(3),p=>p.finalized.number='0x2',p=>p.receipt.status='0x0',p=>p.receipt.transactionHash=bh,p=>p.receipt.logs[0].removed=true,p=>p.receipt.logs[0].logIndex='0x2',p=>p.receipt.logs[1].topics[1]=word(80),p=>p.receipt.logs[1].data=amt,p=>p.receipt.logs[1].address=asset,p=>p.receipt.logs[1].data=word(1)+amt.slice(2)+'0'.repeat(256)]){
 const x=fixture();fn(x.proof);reject(()=>checked(x))
}
for(const update of [r=>r.logs.shift(),r=>r.logs[0].data=word(3),r=>r.logs[0].topics[1]=word(87),r=>r.logs[0].logIndex='0x4',r=>r.logs.push({...r.logs[0],logIndex:'0x6'})]){
 const x=fixture();update(x.proof.receipt);ok(checked(x).initial,'pool_event_only')
}
const frozen=freeze([id,uuid(2)])
const t=Date.parse(frozen.frozen_at),at=n=>new Date(t+n).toISOString()
const full=[10,10,true],partial=[9,10,false]
const done=n=>({id:uuid(n),checked_at:at(10),first:full,at_launch:at(20),second:full,avoidable_micro:'600000',cost_id:'op'+n})
const demo={frozen,origin:'simulation',checks_micro:'100000',rows:[done(1),done(2)]}
const simulate=fn=>{const x=structuredClone(demo);fn(x);return review(x,frozen.sha256)}
const yes=review(demo,frozen.sha256)
ok(yes.net_scenario_micro,'100000')
ok(yes.actual_savings_micro,null)
ok(yes.dispatch,false)
ok(yes.payment,false)
ok(simulate(x=>x.checks_micro=undefined).net_scenario_micro,null)
ok(simulate(x=>x.rows[0].avoidable_micro=null).decision,'costs_unknown')
ok(simulate(x=>x.rows[0].second=partial).reopened,1)
ok(simulate(x=>x.rows[0].second=partial).net_scenario_micro,null)
ok(simulate(x=>Object.assign(x.rows[0],{second:partial,false_skip_loss_micro:'200000'})).net_scenario_micro,'-700000')
ok(simulate(x=>x.rows[1].first=partial).filled_later,1)
ok(simulate(x=>x.rows.forEach(r=>r.first=partial)).price_test_micro,'0')
for(const mut of [x=>x.rows.pop(),x=>x.rows[0].id=uuid(7),x=>x.rows[0].cost_id=x.rows[1].cost_id,x=>x.rows[0].checked_at=at(-1),x=>x.rows[0].at_launch=at(0),x=>x.rows[0].first=[4,9,true],x=>x.frozen.ids[0]=uuid(3),x=>x.checks_micro='-1',x=>x.origin='verified']){
 reject(()=>simulate(mut))
}
reject(()=>freeze([id,id]));reject(()=>freeze([]));reject(()=>review(demo,'bad'))
const sample=JSON.parse(readFileSync(new URL('./sample.json',import.meta.url)))
const r=sample.rows
ok(r.length,new Set(r.map(q=>q.id)).size)
ok(r.length,29)
ok(new Set(r.filter(q=>q.tx).map(q=>q.tx)).size,21)
ok(r.filter(q=>q.used===q.slots).length,9)
ok(r.filter(q=>q.initial==='same_amount_transfer').length,17)
ok(r.filter(q=>q.initial==='same_amount_transfer'&&q.used===q.slots).reduce((s,q)=>s+BigInt(q.amount_micro),0n),560000000n)
console.log(JSON.stringify({ok:true,checks,rows:r.length}))
