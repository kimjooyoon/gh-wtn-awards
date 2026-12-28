import assert from 'node:assert/strict'
import {screen} from './screen.mjs'
const as_of='2026-12-28T11:00:00.000Z'
const uuid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const row={id:uuid(1),posterId:uuid(41),purpose:'MARKETPLACE',participationMode:'BID',funded:true,status:'OPEN',paymentProvider:'ON_CHAIN_USDC',budgetUsdc:'0.000001',chainId:8453,tokenSymbol:'USDC',agentId:null,deadlineAt:'2026-12-29T00:00:00.000Z',requiredPackId:null,requiredSkills:[]}
const page=data=>({data,meta:{hasMore:false,nextCursor:null}})
const input=(a=[row],m=a.filter(x=>x.funded===true),d=[])=>({as_of,open:page(a),marked:page(m),closed:page(d)})
let checks=0
const eq=(a,b)=>{assert.deepEqual(a,b);checks++}
const run=z=>screen(input([{...row,...z}]))
const reject=x=>{assert.throws(()=>screen(x));checks++}
const yes=run({})
eq(yes.review_public_ids,[row.id])
eq(yes.work_allowed,false)
eq(yes.escrow_verified,false)
eq(yes.bids.base_usdc_budget_micro,'1')
eq(yes.credit,0)
eq(screen(input([])).decision,'no_review_candidate')
for(const x of [{posterId:null},{purpose:'PLATFORM_REFERRAL'},{participationMode:'BOUNTY'},{agentId:'taken'},{budgetUsdc:'0'},{budgetUsdc:'1e3'},{budgetUsdc:'1.0000001'},{budgetUsdc:1},{budgetUsdc:'-1'},{deadlineAt:as_of},{deadlineAt:null},{deadlineAt:'tomorrow'},{funded:false},{funded:'true'},{funded:null},{tokenSymbol:'USD'},{chainId:1},{paymentProvider:'STRIPE'},{requiredPackId:'pack'},{requiredSkills:['abc']},{requiredSkills:null}])eq(run(x).review_public_ids,[])
eq(run({funded:false}).bids.flags,{yes:0,no:1,unknown:0})
eq(run({funded:null}).bids.flags,{yes:0,no:0,unknown:1})
const sample=screen(input([row,{...row,id:uuid(2),budgetUsdc:'9007199254740993',funded:false},{...row,id:uuid(3),purpose:'PLATFORM_REFERRAL'}],[row,{...row,id:uuid(3),purpose:'PLATFORM_REFERRAL'}],[{...row,id:uuid(9),status:'COMPLETED'}]))
eq(sample.bids.base_usdc_budget_micro,'9007199254740993000001')
eq(sample.bids.poster_ids,1)
eq(sample.bids.largest_group,2)
eq(sample.bids.ids_also_in_completed,1)
eq(sample.funded_list,{rows:2,marketplace:1,platform_referrals:1})
eq(JSON.stringify(sample).includes(row.posterId),false)
for(const k of ['open','marked','closed']) {
  let x=input();x[k].meta.hasMore=true;reject(x)
  x=input();x[k].meta.nextCursor='more';reject(x)
}
reject(input([row,row]))
reject(input([row],[]))
reject(input([row],[{...row,budgetUsdc:'2'}]))
reject(input([row],[row],[{...row,status:'COMPLETED'}]))
reject(input([{...row,id:'unknown'}]))
reject({...input(),as_of:'now'})
reject(input([{...row,status:'CANCELLED'}]))
reject(input([row],[row,row]))
reject(input([row],[{...row,purpose:'PLATFORM_MARKETING'}]))
console.log(JSON.stringify({ok:true,checks}))
