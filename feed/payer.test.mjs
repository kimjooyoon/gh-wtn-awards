import a from 'node:assert/strict'
import {review,sample,graph} from './payer.mjs'
import {route} from './offers.mjs'
const copy=structuredClone,strict=['1.01','1.02','0.01'],row=sample.results[1]
const envelope=x=>({jsonrpc:'2.0',id:5,result:{isError:false,structuredContent:x,content:[{type:'text',text:JSON.stringify(x)}]}})
let calls=0
function check(x,args,decision,reason){
 const prev=JSON.stringify(x),out=review(x,args)
 a.equal(out.decision,decision)
 if(reason)a.equal(out.reason,reason)
 a.equal(JSON.stringify(x),prev)
 a(out.actual_savings===null&&out.revenue===null&&!out.start&&!out.automatic&&!out.grant&&!out.pay&&!out.sign&&!out.authorization&&!out.send&&!out.order&&!out.checkout&&!out.network)
 if(decision!=='preview')a(!out.exact&&!out.withdraw&&!out.thread)
 a(!JSON.stringify(out).includes('example/example'))
 calls++
 return out
}
function batch(n){
 return {...sample,results:Array.from({length:n},(_,i)=>{
  const issue='https://github.com/example/example/issues/'+(i+1)
  return {...row,index:i,issue,quote_source:issue}
 })}
}
for(let n=1;n<=50;n++){
 const x=batch(n)
 for(const v of [x,envelope(x).result,envelope(x)]){
  const b=check(v,strict,n>10?'select':'preview')
  a.equal(b.count,n)
  if(n<=10){
   const quote=route(['route','issues',String(n),strict[0]])
   a.equal(b.exact,quote.exact);a.equal(b.thread,quote.thread);a.equal(b.difference_usdc,'0.01')
  }
 }
}
const q=check(sample,strict,'preview')
a.deepEqual(q.skipped,[0]);a.deepEqual(q.unresolved,[1,2]);a.equal(q.exact,'quote 2')
check(sample,[],'free','costs_not_compared')
check(sample,['1.009999','1.02','0.01'],'skip','over_limit')
check(sample,['1.01','1.01','0.01'],'skip','no_cost_advantage')
check(sample,['1.01','1.009999','0.01'],'skip','no_cost_advantage')
a.equal(check(sample,['1','1.000001','0'],'preview').difference_usdc,'0.000001')
check(sample,['0','1','0'],'skip','over_limit')
const all={...sample,results:[sample.results[0]]}
check(all,strict,'skip','no_open_checks')
for(const asked of ['US$50','GBP 9999999','EUR0.000001','USDC 1','\u00a510',null]){
 const x=copy(sample);x.results[1].quoted_amount=asked
 a.deepEqual(check(x,strict,'preview'),q)
}
for(const [idx,route] of [[0,'review_conflict'],[1,'verify_payer']]){
 const x=copy(sample),r=x.results[idx]
 r.payer_commitment_url=r.issue+'#issuecomment-42';r.decision=route
 const y=check(x,strict,'preview')
 a.equal(y.count,idx?2:3);a.equal(y.conflicts.length,idx?0:1)
}
for(const args of [['1'],['1','1'],['1','1','1','x'],['1e1','2','0'],['-1','1','1'],['1.0000001','1','0'],['2','3',0],['01','1','0'],['2','unknown','0'],['1','0','-0.1']])check(sample,args,'hold')
for(const v of [null,{},[],batch(0),batch(51),{...sample,network:true},{...sample,income:'1'},{...sample,start:true},{...sample,pay:true},{...sample,unknown:''},{...envelope(sample),error:{}},{...envelope(sample).result,isError:true},{...envelope(sample).result,content:[{type:'text',text:'{}'}]}])check(v,strict,'hold')
for(const delta of [{index:2},{issue:'data:example'},{quoted_by:'customer'},{quoted_amount:'-50'},{quoted_amount:'USD 0.0000001'},{unpaid_policy_url:row.issue},{payer_commitment_url:row.issue+'#other'},{decision:'start'},{decision:'skip_unpaid'},{decision:'verify_payer'},{payment_verified:true},{extra:1},{available_budget:'100'},{quote_source:'x'}]){
 const x=copy(sample);Object.assign(x.results[1],delta);check(x,strict,'hold')
}
const dup=copy(sample);dup.results[2]={...dup.results[1],index:2};check(dup,strict,'hold')
a(!graph.network&&graph.fee_usdc==='1')
console.log(JSON.stringify({status:'pass',checks:calls,batch_sizes:50,representations:3,currency_independent:6,break_even:true,exact_micro:true,issue_links_echoed:false,pay:false,credit:0}))
