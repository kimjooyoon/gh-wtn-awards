#!/usr/bin/env node
import {realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root='https://api.basedagents.ai/v1/tasks'
const base={id:'wtn.buyers.1',authority:'none',pay:false,checkout:false,claim:false,post:false,order:false,sign:false,credit:0,verified_income:null}
const markers=['BasedAgents commissioned and is paying for this task','BasedAgents is commissioning a scoped compatibility audit OF ITSELF','BasedAgents Testing commissions a scoped']
const label=x=>typeof x==='string'?markers.findIndex(m=>x.startsWith(m)&&[' ', ','].includes(x[m.length])):-1
const net='eip155:8453',max=18000000
const taskId=x=>typeof x==='string'&&/^task_[A-Za-z0-9_-]{21}$/.test(x)
const utc=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d\d\dZ$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x
const must=ok=>{if(!ok)throw Error('hold')}
function atomic(v){
 must(typeof v==='string'&&/^(0|[1-9][0-9]{0,19})(\.[0-9]{1,6})?$/.test(v))
 const [w,f='']=v.split('.')
 return BigInt(w)*1000000n+BigInt(f.padEnd(6,'0'))
}
function value(b){
 must(b.token==='USDC'&&b.network===net)
 const n=atomic(b.amount_display);must(n>0n);return n
}
function quoteAmount(t){
 const n=value(t.bounty)
 must(t.bounty_token==='USDC'&&t.bounty_network===net&&t.bounty_amount===String(n)&&t.bounty.amount_atomic===String(n))
 return n
}
const equal=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i])
const hold=reason=>({...base,decision:'hold',reason})
const summarize=rows=>({rows:rows.length,micro_usdc:String(rows.reduce((n,r)=>n+r.units,0n))})
function summaryOf(group){
 const ids=new Set(group.map(x=>x.creator).filter(Boolean))
 return {...summarize(group),visible_creator_ids:ids.size,creator_id_missing:group.filter(x=>!x.creator).length}
}
const assetScan=x=>[x.task_id,x.status,x.payment_status,x.bounty_amount,x.bounty_network,x.bounty_token,x.claimable,x.escrow?.status??null,x.expires_at].join('|')
export function check(x){
 let reason='snapshot'
 try{
  const {all,settled,open,stats,latest_id}=x
  must(Array.isArray(all)&&all.length>0&&all.length<=1200&&Array.isArray(open)&&open.length<=100)
  must(Array.isArray(settled)&&settled.length<=500&&x.all_complete===true&&x.settled_complete===true)
  must(utc(stats.computed_at)&&stats.window_days===30&&stats.tasks_paid_all_time===settled.length&&all[0].task_id===latest_id)
  const at=Date.parse(stats.computed_at),index=new Map(),seen=new Set(),txs=new Set(),paid=[],posted=[]
  for(const row of all){
   must(taskId(row.task_id)&&!index.has(row.task_id)&&typeof row.status==='string'&&typeof row.payment_status==='string')
   index.set(row.task_id,row)
  }
  reason='open_window'
  const current=all.filter(t=>t.status==='open')
  must(equal(current.map(assetScan).sort(),open.map(assetScan).sort()))
  for(const t of current){
   must(typeof t.claimable==='boolean'&&utc(t.expires_at))
   if(t.bounty===null){must(t.bounty_amount===null);continue}
   const units=quoteAmount(t)
   must(t.payment_status!=='settled')
   posted.push({units,claimable:t.claimable&&at<Date.parse(t.expires_at),funded:t.escrow?.status==='funded'})
  }
  reason='ledger_join'
  must(all.filter(t=>t.payment_status==='settled').length===settled.length)
  for(const row of settled){
   const t=index.get(row.task_id)
   must(t&&t.payment_status==='settled'&&t.payment_settled===1&&t.payment_verified===1)
   must(!seen.has(row.task_id)&&!txs.has(row.tx_hash)&&typeof row.tx_hash==='string'&&/^0x[a-f0-9]{64}$/.test(row.tx_hash))
   must(t.payment_tx_hash===row.tx_hash&&t.settled_at===row.settled_at&&utc(row.settled_at)&&Date.parse(row.settled_at)<=at)
   must(t.created_at===row.created_at&&utc(t.created_at)&&Date.parse(t.created_at)<=Date.parse(t.settled_at))
   must(typeof row.sponsored==='boolean'&&typeof t.description==='string')
   const units=quoteAmount(t)
   must(units===value(row.bounty))
   seen.add(row.task_id);txs.add(row.tx_hash)
   const creator=t.creator?.id??null
   must(creator===null||(typeof creator==='string'&&creator.length>0&&creator.length<=128))
   if(t.creator_kind==='agent')must(creator!==null&&t.creator_agent_id===creator)
   paid.push({units,creator,flag:row.sponsored,kind:label(t.description),date:row.settled_at})
  }
  reason='aggregate_mismatch'
  const total=summarize(paid),recent=paid.filter(r=>Date.parse(r.date)>=at-30*86400000)
  must(total.micro_usdc===String(atomic(stats.usdc_paid_all_time))&&recent.length===stats.n)
  const unmarked=paid.filter(r=>!r.flag),phrases=unmarked.filter(r=>r.kind>=0)
  const primary=phrases.filter(r=>r.kind<2)
  const other=unmarked.filter(r=>r.kind<0)
  const available=posted.filter(t=>t.claimable),escrow=available.filter(t=>t.funded)
  return {...base,decision:'observed',as_of:stats.computed_at,source:root,network:net,token:'USDC',all_tasks:all.length,
   history:{...total,distinct_tx_hashes:txs.size,latest:paid.map(r=>r.date).sort().at(-1)??null,recent_30d:summarize(recent),
    sponsored:summarize(paid.filter(r=>r.flag)),unmarked:summaryOf(unmarked),
    unmarked_disclosures:summaryOf(phrases),explicit_payer:summaryOf(primary.filter(r=>r.kind===0)),
    self_audit:summaryOf(primary.filter(r=>r.kind===1)),other_client:summaryOf(phrases.filter(r=>r.kind===2)),
    remaining:summaryOf(other),independent_buyers:null,independent_volume:null},
   open:{rows:current.length,no_amount:current.length-posted.length,priced:summarize(posted),claimable:summarize(available),
    escrow_funded:summarize(escrow),escrow_not_confirmed:summarize(available.filter(t=>!t.funded)),eligibility:null},
   interpretation:'source_claims_only',ownership_verified:false,chain_verified:false,independence_verified:false,auto_start:false}
 }catch{return hold(reason)}
}
function pathFor(mode,k){
 if(mode==='all'&&Number.isInteger(k)&&k>=0&&k<=12)return '?status=all&limit=100&offset='+100*k
 if(mode==='latest')return '?status=all&limit=1&offset=0'
 if(mode==='open')return '?status=open&limit=100'
 must(mode==='paid'&&(k===null||typeof k==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d\d\dZ\|task_[\w-]{21}$/.test(k)))
 return '/settled?limit=50'+(k?'&cursor='+encodeURIComponent(k):'')
}
export async function collect(load){
 let calls=0
 const one=async(m,k)=>{
  const path=pathFor(m,k);calls++
  const v=await load(root+path)
  must(v.ok===true&&Array.isArray(v.tasks));return v
 }
 const all=[],settled=[],seen=new Set()
 let cursor=null,stats,complete=false,allComplete=false
 for(let i=0;i<=10;i++){
  const p=await one('paid',cursor)
  must(p.tasks.length<=50)
  if(i===0)stats=p.stats
  else for(const k of ['window_days','n','tasks_paid_all_time','usdc_paid_all_time'])must(stats[k]===p.stats[k])
  settled.push(...p.tasks);cursor=p.next_cursor
  if(cursor===null){complete=true;break}
  must(!seen.has(cursor)&&p.tasks.length===50);seen.add(cursor)
 }
 must(complete&&settled.length<=500)
 for(let i=0;i<=12;i++){
  const p=await one('all',i)
  must(p.tasks.length<=100)
  all.push(...p.tasks)
  if(p.tasks.length<100){allComplete=true;break}
 }
 must(allComplete&&all.length<=1200)
 const open=(await one('open')).tasks,latest=(await one('latest')).tasks
 must(latest.length===1)
 return {calls,all,settled,open,stats,latest_id:latest[0].task_id,settled_complete:complete,all_complete:allComplete}
}
export async function read(){
 let n=0
 try{
  const packet=await collect(async url=>{
   const r=await fetch(url,{method:'GET',credentials:'omit',redirect:'error',headers:{accept:'application/json','user-agent':'WTN-Buyers/1'},signal:AbortSignal.timeout(12000)})
   must(r.status===200&&r.url===url&&r.headers.get('content-type')?.includes('application/json'))
   const chunks=[];let bytes=0
   for await(const b of r.body){n+=b.length;bytes+=b.length;must(bytes<=3000000&&n<=max);chunks.push(b)}
   return JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(chunks)))
  })
  const res=check(packet)
  if(res.decision!=='observed')return res
  const age=Date.now()-Date.parse(res.as_of)
  if(age>900000||age< -60000)return hold('time')
  return {...res,calls:packet.calls,bytes:n}
 }catch{return hold('unavailable_or_partial')}
}
export const graph={...base,node:22,network_default:false,root,commands:{graph:'Local metadata',read:'Read public BasedAgents pages and return aggregate counts. No authorization or submission.',check:'Evaluate an offline snapshot on stdin.'},input:['stats','settled','all','open','latest_id','settled_complete','all_complete'],units:'micro_usdc',markers,
 partitions:{history:['sponsored','unmarked'],unmarked:['explicit_payer','self_audit','other_client','remaining']},
 limits:['two_feeds_one_provider','no_chain_check','repeated_transfer_hash_holds','exact_prefixes_only','no_proof_of_independent_demand','time_check_on_read_only','open_escrow_is_a_source_claim','no_task_text_or_actor_ids_returned']}
async function main(){
 const [mode='graph',...rest]=process.argv.slice(2)
 let v=hold('usage')
 if(!rest.length&&mode==='graph')v=graph
 if(!rest.length&&mode==='read')v=await read()
 if(!rest.length&&mode==='check'){
  try{
   let size=0;const b=[]
   for await(const chunk of process.stdin){size+=chunk.length;must(size<=max);b.push(chunk)}
   v=check(JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(b))))
  }catch{v=hold('input')}
 }
 console.log(JSON.stringify(v))
 if(v.decision==='hold')process.exitCode=2
}
if(process.argv[1]&&realpathSync(process.argv[1])===fileURLToPath(import.meta.url))await main()
