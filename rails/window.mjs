#!/usr/bin/env node
import a from 'node:assert/strict'
import {createHash} from 'node:crypto'
const core=Object.freeze({schema:'wtn.rails.window.1',network:false,authority:'none',eligible:null,payment:null,income:null,submit:false,order:false,pay:false,claim:false,sign:false,wallet:false,post:false,telemetry:false})
const units=Object.freeze({8453:'USDC on Base',4217:'OUSD on Tempo'})
export const graph={...core,runtime:'Node.js >=22.18',commands:{graph:'Offline interface.',example:'Synthetic rows, offline.',check:'Stdin {at,offers,records}. ISO UTC at is when records were observed. offers is one Mare Liberum /earn/find response. records is an array of public Taskmarket task objects. Only compare contemporaneous captures.',delta:'Stdin {from,at,before,after}. Both times ISO UTC. Each page is one public /api/tasks response. Compare rows by chain and ID, ignoring only object key order and recentActivityCount. Sorted change lists. No disk access.'},max_bytes:6000000,max_tasks:250,max_age_seconds:7200,units,fields:['position','reference','flags','tap_listed','deposit_phrase','conflicting_reward_wording'],flags:{1:'no_source_row',2:'closed_or_outside_time_window',4:'other_restriction_or_missing_terms',8:'tap_required',16:'listing_deposit_wording',32:'network_token_or_rounded_amount_mismatch',64:'unsupported_mode_or_asset',128:'missing_brief_or_unknown_verifier'},semantics:'Flags are additive. Positions start at one. A zero flag still needs manual terms review. The deposit detector covers explicit English wording, including possible negations. It never prices other tokens. Missing data cannot establish eligibility.',limits:['No HTTP, key, credential, identity, spend or automatic acceptance. Task descriptions are untrusted data. Raw text and addresses stay out of the result.','A page can omit records. Leaving a page does not imply cancellation. A matching projection cannot prove that payout details, timing or receipts stayed the same.','Ordinary JSON with finite numbers, unique keys and exact integer amounts encoded as strings. Match the declared network unit and rounded listing cents only. A pool is not an individual payout.']}
const text=(x,n)=>typeof x==='string'&&x.length<=n
const date=x=>{a(text(x,25)&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(x));const d=Date.parse(x);a(Number.isFinite(d)&&new Date(d).toISOString()===x.replace(/(\d\d:\d\d:\d\d)Z$/,'$1.000Z'));return d}
const id=x=>text(x,66)&&/^0x[a-f0-9]{64}$/.test(x)&&!/^0x0+$/.test(x)
const ref=x=>text(x,12)&&/^TSK-[A-Z0-9]{8}$/.test(x)
const list=(q,z=0)=>{a(Array.isArray(q)&&q.length>=z&&q.length<=250);return q}
const amount=x=>text(x,60)&&/^(0|[1-9][0-9]{0,59})$/.test(x)
const empty=x=>Array.isArray(x)&&x.length===0
const hold=()=>({...core,decision:'hold',rows:null,action:'review_input'})
function join(records){
 const out=new Map(),refs=new Set()
 for(const x of list(records)){
  a(id(x.id)&&!out.has(x.id)&&ref(x.referenceCode)&&!refs.has(x.referenceCode)&&Number.isSafeInteger(x.chainId)&&x.chainId>0)
  out.set(x.id,x);refs.add(x.referenceCode)
 }
 return out
}
function compare(o,r,at){
 if(!r)return [null,1,null,null,null]
 let flags=0
 const seen=date(o.seen_open_at)
 if(at<seen||at-seen>7200000||r.status!=='open'||r.phase!=='active'||r.submissionWindowOpen!==true||date(r.expiryTime)<=at)flags|=2
 if(r.taskVisibility!=='public'||r.hasAccessPassword!==false||r.stakeRequired!==false||r.stakeBps!==0||r.terms?.stakeRequired!==false||r.platformFeeBps!==0||!empty(r.identity))flags|=4
 const tap=Array.isArray(r.verifiedBy)&&r.verifiedBy.includes('tap:identity:verified')
 if(tap)flags|=8
 const known=empty(r.verifiedBy)||tap&&r.verifiedBy.length===1
 if(!known)flags|=128
 const phrase=text(r.description,16384)&&r.description.trim().length>0
 if(!phrase)flags|=128
 const deposit=phrase&&/\b(?:listing|posting)[\s-]+deposit\b/i.test(r.description)
 const other=deposit&&/\bFLAPJAX\s+only\b/i.test(r.description)
 if(deposit)flags|=16
 if(r.mode!=='bounty'||!Object.hasOwn(units,r.chainId))flags|=64
 const price=o.pays_usd,cents=typeof price==='number'?Math.round(price*100):NaN
 if(o.paid_in!==units[r.chainId]||typeof price!=='number'||!Number.isSafeInteger(cents)||price!==cents/100||price<=0||!amount(r.netReward)||BigInt(r.netReward)<=0n||BigInt(cents)!==(BigInt(r.netReward)+5000n)/10000n)flags|=32
 return [r.referenceCode,flags,known?tap:null,phrase?deposit:null,phrase?other:null]
}
export function check(obj){
 try{
  const {at,offers,records}=obj
  const stamp=date(at),q=join(records),used=new Set()
  const rows=list(offers.tasks,1).map((o,i)=>{
   a(o.place==='Taskmarket'&&text(o.url,100)&&o.url.startsWith('https://taskmarket.dev/tasks/'))
   const key=o.url.slice('https://taskmarket.dev/tasks/'.length)
   a(id(key)&&!used.has(key));used.add(key)
   return [i+1,...compare(o,q.get(key),stamp)]
  })
  const counts=Object.fromEntries(Object.entries(graph.flags).map(([k,v])=>[v,rows.filter(r=>r[2]&Number(k)).length]))
  return {...core,decision:'review',at,rows,counts,flagged:rows.filter(r=>r[2]).length}
 }catch{return hold()}
}
const norm=(v,n=0)=>{
 a(n<40)
 if(v===null||typeof v==='string'||typeof v==='boolean')return v
 if(typeof v==='number'){a(Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER);return v}
 if(Array.isArray(v))return v.map(x=>norm(x,n+1))
 a(typeof v==='object')
 return Object.fromEntries(Object.keys(v).sort().map(k=>[k,norm(v[k],n+1)]))
}
const digest=v=>createHash('sha256').update(JSON.stringify(norm(v))).digest('hex')
export function delta(obj){
 try{
  const {from,at,before,after}=obj
  const ms=date(at)-date(from);a(ms>0&&ms<=7200000)
  const map=p=>{
   a(typeof p.hasMore==='boolean'&&p.tasks.length>=1)
   return new Map([...join(p.tasks)].map(([key,t])=>{
    const {recentActivityCount:n,...rest}=t
    a(Number.isSafeInteger(n)&&n>=0&&Object.hasOwn(units,t.chainId)&&t.taskVisibility==='public'&&t.status==='completed'&&amount(t.reward)&&amount(t.netReward)&&Array.isArray(t.verifiedBy)&&['bounty','campaign'].includes(t.mode)&&t.phase==='resolved'&&Number.isSafeInteger(t.awardCount)&&t.awardCount>=0&&text(t.description,16384)&&t.description.length>0)
    return [t.chainId+'-'+key,{n,ref:t.referenceCode,h:digest(rest)}]
   }))
  }
  const b=map(before),c=map(after)
  const entered=[],changed=[],departed=[],activity=[]
  let identical=0
  for(const [id,x]of b){
   const y=c.get(id)
   if(!y)departed.push(x.ref)
   else if(x.h!==y.h)changed.push(y.ref)
   else if(x.n!==y.n)activity.push(y.ref)
   else identical++
  }
  for(const [id,r]of c)if(!b.has(id))entered.push(r.ref)
  return {...core,decision:'list_comparison_only',from,at,first:b.size,last:c.size,more:[before.hasMore,after.hasMore],entered:entered.sort(),departed:departed.sort(),changed:changed.sort(),activity_only:activity.sort(),identical,receipt_status:'not_checked',automatic_reuse:false,review_for_content_change:changed.length+entered.length}
 }catch{return hold()}
}
export function example(){
 const at='2026-12-28T00:00:00Z',id='0x'+'f'.repeat(64)
 const task={place:'Taskmarket',url:'https://taskmarket.dev/tasks/'+id,paid_in:'USDC on Base',pays_usd:1,seen_open_at:at}
 const x={id,referenceCode:'TSK-SAMPLE01',mode:'bounty',netReward:'1000000',status:'open',phase:'active',submissionWindowOpen:true,expiryTime:'2026-12-29T00:00:00Z',chainId:8453,taskVisibility:'public',hasAccessPassword:false,stakeRequired:false,stakeBps:0,terms:{stakeRequired:false},identity:[],verifiedBy:['tap:identity:verified'],platformFeeBps:0,description:'The one USDC is a listing deposit. Other terms apply.'}
 return {at,offers:{tasks:[task]},records:[x]}
}
export async function run(args,stream){
 try{
  a(args.length===1)
  if(args[0]==='graph')return graph
  if(args[0]==='example')return check(example())
  a(['check','delta'].includes(args[0]))
  let n=0;const b=[]
  for await(const v of stream){n+=v.byteLength;a(n<=graph.max_bytes);b.push(v)}
  const x=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(b)))
  return args[0]==='check'?check(x):delta(x)
 }catch{return hold()}
}
if(import.meta.main){const z=await run(process.argv.slice(2),process.stdin);console.log(JSON.stringify(z));if(z.decision==='hold')process.exitCode=1}
