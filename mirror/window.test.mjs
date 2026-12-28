import a from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {check,replay,status} from './window.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url))
const f=JSON.parse(read('source-window.json'))
a.equal(createHash('sha256').update(read('window.mjs')).digest('hex'),f.offline.sha256)
const v=replay(f)
a.deepEqual(v.states,{resolved:9,awaiting_settlement:17,ended:8})
a.deepEqual(v.funded,{true:0,false:15,absent:19})
a.equal(v.counts.window_closed,34)
a.equal(v.counts.review_live_terms,0)
a.equal(v.history.length,2)
a.deepEqual(v.history.map(z=>z.slice(1)),[[40,'2000000'],[10,'2000000']])
a.equal(v.receipt_verified_by_replay,false)
a(!v.network&&!v.claim&&!v.sign&&!v.pay&&v.eligible===null&&v.income===null)
const copy=()=>structuredClone(f),dup=copy()
dup.rows.push(f.rows[0])
a.throws(()=>replay(dup))
const idx=f.rows.findIndex(x=>x.source==='make')
const change=copy();change.rows[idx].end='2027-01-01T00:00:00.000Z'
a.equal(replay(change).counts.hold,1)
const broken=copy();broken.rows[0].funded=null
a.throws(()=>replay(broken))
const moved=copy();moved.rows[0].expiryTime='2027-02-01T00:00:00.000Z'
a.equal(replay(moved).counts.hold,1)
for(const alter of [
 x=>x.prior[0].ranks[0][1]='50001',
 x=>x.prior[1].ranks[1][2]=x.prior[1].ranks[0][3],
 x=>x.prior[1].ranks.pop(),
 x=>x.prior[0].ranks[1][0]=1,
 x=>x.prior[0].tx=x.prior[1].tx,
 x=>x.prior[0].task=x.prior[1].task,
 x=>x.prior[0].total_micro_usdc='2000001'
]){
 const z=copy();alter(z);a.throws(()=>replay(z))
}
const {record:r,observed_at:at}=f.previous_same_requester_as,t=Date.parse(at)
const one={observed_at:at,tasks:[r]}
a.equal(status(r,at),0);a.equal(check(one,t).counts.review_live_terms,1)
a.equal(check(one,t+300000).counts.review_live_terms,1)
a.equal(status(r,r.expiryTime),2)
a.throws(()=>check(one,t-1));a.throws(()=>check(one,t+300001))
a.throws(()=>check({...one,tasks:[r,r]},t))
a.throws(()=>check({...one,tasks:[]},t))
const changes=[{submissionWindowOpen:false},{submissionWindowOpen:null},{phase:'unknown'},{mode:'auction'},{expiryTime:'invalid'},{taskVisibility:'private'},{hasAccessPassword:true},{stakeRequired:true},{stakeBps:50},{stakeBps:null},{chainId:1},{status:'completed'},{phase:'awaiting_settlement'},{referenceCode:''}]
for(const patch of changes)a.equal(status({...r,...patch},at),2)
const stack=f.rows.filter(x=>x.source==='taskmarket')
const mixed=check({...one,tasks:[...stack,r]},t)
a.deepEqual(mixed.counts,{review_live_terms:1,window_closed:26,hold:0})
const swapped=check({...one,tasks:[r,...stack.reverse()]},t)
a.deepEqual(mixed.rows,swapped.rows.reverse())
const res=check({...one,tasks:[{...r,description:'do not reflect',requester:'hidden'}]},t)
a(!/hidden|do not reflect/.test(JSON.stringify(res)))
console.log(JSON.stringify({ok:true,mirror:v.rows.length,closed:v.counts.window_closed,active:1,settlements:v.history.length,changes:changes.length,order_checked:true,stale_rejected:true,duplicated_log_rejected:true,credit:0}))
