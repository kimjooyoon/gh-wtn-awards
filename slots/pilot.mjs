import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const check=x=>{if(!x)throw Error('invalid')}
const bound={schema:'wtn.slots.pilot.1',authority:'none',network:false,spend:false,payment:false,dispatch:false,earnings:null,credit:0}
const stamp=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&s===new Date(s).toISOString()
const key=x=>typeof x==='string'&&x.length===36&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x)
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
function plan(ids,time){
 check(stamp(time)&&Array.isArray(ids)&&ids.length>0&&ids.length<=30&&ids.every(key)&&new Set(ids).size===ids.length)
 const p={frozen_at:time,ids:[...ids].sort()}
 return {...p,sha256:hash(p)}
}
export function freeze(ids){return plan(ids,new Date().toISOString())}
const cash=x=>{
 if(x===null||x===undefined)return null
 check(typeof x==='string'&&/^(0|[1-9]\d{0,15})$/.test(x))
 return BigInt(x)
}
const state=x=>{
 check(Array.isArray(x)&&x.length===3)
 const [used,cap,notice]=x
 check(Number.isSafeInteger(used)&&Number.isSafeInteger(cap)&&cap>0&&used>=0&&used<=cap&&notice===(used===cap))
 return notice
}
export function review({frozen,origin,rows,checks_micro},digest){
 const p=plan(frozen.ids,frozen.frozen_at)
 check(p.sha256===digest&&frozen.sha256===digest)
 check(['first_party','external_report','simulation'].includes(origin))
 check(Array.isArray(rows)&&rows.length===p.ids.length)
 const seen=new Set(),costs=new Set()
 let signals=0,reopened=0,confirmed=0,late=0,wasted=0n,missed=0n,complete=true
 const checkCost=cash(checks_micro)
 if(checkCost===null)complete=false
 for(const r of rows){
   check(p.ids.includes(r.id)&&!seen.has(r.id));seen.add(r.id)
   check(stamp(r.checked_at)&&stamp(r.at_launch)&&p.frozen_at<r.checked_at&&r.checked_at<r.at_launch)
   const blocked=state(r.first),closed=state(r.second)
   if(!blocked){
      if(closed)late++
      continue
   }
   signals++
   if(closed)confirmed++
   else reopened++
   const n=cash(closed?r.avoidable_micro:r.false_skip_loss_micro)
   if(n===null){complete=false;continue}
   if(n>0n){
     check(typeof r.cost_id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(r.cost_id)&&!costs.has(r.cost_id))
     costs.add(r.cost_id)
   }
   if(closed)wasted+=n
   else missed+=n
 }
 const fee=signals>0?1000000n:0n
 return {...bound,origin,batch:digest,planned:p.ids.length,flagged:signals,confirmed_at_launch:confirmed,reopened,filled_later:late,decision:complete?'scenario_only':'costs_unknown',
   price_test_micro:fee.toString(),net_scenario_micro:complete?String(wasted-missed-checkCost-fee):null,
   actual_savings_micro:null,unit:'micro USDC',independently_verified:false}
}
export const graph={...bound,commands:{freeze:'stdin JSON array of 1 to 30 distinct planned task IDs. Keep the returned plan and hash separately before the first check.',review:'Pass the saved hash as the second argument. Supply {frozen,origin,rows,checks_micro} on stdin.'},
 row:['id','checked_at','first','at_launch','second','avoidable_micro?','false_skip_loss_micro?','cost_id?'],
 rules:['Use UTC ISO milliseconds in order. Each count tuple is [used,cap,notice_boolean]. Record two separate observations in shadow mode. Never block actual jobs in this test.',
 'For a full flag that stays full, include only actual marginal cost before capacity rejection. For a reopened listing include missed value. Use unique opaque local cost IDs for nonzero amounts. One batch checking cost. All money fields use integer strings in millionths of USDC. Omit unknown costs.',
 'Price hypothesis for up to 30 tasks is one USDC if any full listing was flagged and zero otherwise. Source is first_party, external_report or simulation. No orders, realized savings or identity claims. A local digest cannot establish real timing or actual demand.']}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
   const op=process.argv[2]
   if(op==='graph')console.log(JSON.stringify(graph))
   else{
    check((op==='freeze'&&process.argv.length===3)||(op==='review'&&process.argv.length===4))
    let n=0,b=[]
    for await(const x of process.stdin){n+=x.length;check(n<=90000);b.push(x)}
    const data=JSON.parse(Buffer.concat(b))
    console.log(JSON.stringify(op==='freeze'?freeze(data):review(data,process.argv[3])))
   }
 }catch{console.log(JSON.stringify({...bound,decision:'unknown'}));process.exitCode=2}
}
