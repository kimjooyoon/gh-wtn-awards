import a from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readSync} from 'node:fs'
const safe={id:'wtn.settled.1',network:false,authority:'none',pay:false,order:false,sign:false,apply:false,attribution:null,independent_parties:null,net_earnings:null}
const source={"origin":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/9600565182bd7d498994e7584666d039ebe518dc/rails/rails.json","sha256":"3c6758f83e333c2e06e7c53720f709d6cf3da07bfd462d3b5500f9012fbfd00a","observed":"2026-12-28T06:03:50.463Z","closed_at":"2026-12-28T06:08:13.046Z","projected_sha256":"25f1227db708a1b8d9da308216764cdba8dadc815808a537fb624c54fd5e7f7e","from_s":1797872787,"until_s":1798477587}
const labels=[[1798408484,1,[2]],[1798372929,3,[4]],[1798178081,5,[6]],[1798421995,7,[8]],[1798251676,9,[10,11,12]],[1798251558,9,[13,10,14]],[1798251481,9,[10,14,13]],[1798251389,9,[10,13,15]],[1798251270,9,[10,13,11]],[1798251224,9,[10,15,16]],[1798251168,9,[10,15,13]],[1798251095,9,[11,13,15]],[1798250977,9,[15,10,14]],[1798250827,9,[10,15,17]],[1798250705,9,[15,10,18]],[1798250599,9,[19,10,15]],[1798250489,9,[10,15,20]],[1798250329,9,[13,10,15]],[1798250241,9,[10,13,15]],[1798250158,9,[10,15,13]],[1798250033,9,[10,13,15]],[1798249875,9,[11,15,12]],[1798249723,9,[15,13,10]],[1798249662,9,[10,15,13]],[1798249581,9,[19,10,15]],[1798249416,9,[13,12,11]],[1798249296,9,[11,12,10]],[1798249234,9,[10,11,21]],[1798249179,9,[10,13,11]],[1798249138,9,[11,10,13]],[1798249086,9,[10,22,13]],[1798249047,9,[10,13,11]],[1798248985,9,[11,13,12]],[1798248912,9,[18,10,15]],[1798248825,9,[10,13,15]],[1798248719,9,[11,12,22]],[1798248596,9,[10,20,13]],[1798248561,9,[10,11,12]],[1798248510,9,[10,11,13]],[1798248454,9,[19,13,10]],[1798248416,9,[15,10,13]],[1798248357,9,[15,11,10]],[1798248276,9,[11,10,13]],[1798248203,9,[10,11,12]],[1798248147,9,[15,10,11]],[1798248105,9,[15,19,10]],[1798248031,9,[15,10,11]],[1798247984,9,[15,10,12]],[1798247930,9,[15,23,10]],[1798247878,9,[15,10,23]],[1798247771,9,[15,10,23]],[1798247677,9,[15,13,10]],[1798247621,9,[15,13,16]],[1798247543,9,[15,10,11]],[1798247443,9,[15,10,23]],[1798247379,9,[15,10,23]],[1798247331,9,[15,11,12]],[1798247242,9,[15,11,10]],[1798247098,9,[13,11,15]],[1798247008,9,[11,15,10]],[1798246940,9,[11,15,12]],[1798246870,9,[10,15,11]],[1798246781,9,[11,12,22]],[1798246735,9,[15,23,13]],[1798246680,9,[15,10,11]],[1798246614,9,[13,11,10]],[1798246531,9,[11,13,12]],[1798246465,9,[15,10,13]],[1798246395,9,[15,10,13]],[1798246358,9,[10,15,13]],[1798246315,9,[10,15,13]],[1798246284,9,[13,11,15]],[1798246238,9,[10,13,11]],[1798246188,9,[10,22,13]],[1798246152,9,[11,12,22]],[1798246098,9,[15,13,10]],[1798246037,9,[10,11,12]],[1798245943,9,[13,10,11]],[1798245864,9,[15,10,11]],[1798245812,9,[11,15,12]],[1798245759,9,[15,10,14]],[1798245700,9,[15,14,13]],[1798245611,9,[11,15,12]],[1798245552,9,[11,15,12]],[1798245505,9,[11,15,12]],[1798245450,9,[15,10,11]],[1798245402,9,[18,15,10]],[1798245318,9,[10,15,6]],[1798245224,9,[15,11,10]],[1798245171,9,[15,11,14]],[1798245123,9,[15,11,12]],[1798245068,9,[10,15,11]],[1798244986,9,[15,10,11]],[1798244842,9,[15,18,17]],[1798244539,9,[10,14,24]],[1798244449,9,[13,10,14]],[1798244342,9,[15,6,10]],[1798244244,9,[10,15,13]]]
const hash=x=>createHash('sha256').update(x).digest('hex')
export const graph={...safe,node:'22.23.1',commands:{graph:'Offline interface.',replay:'Exact pinned rails.json on stdin. Recompute the historical subset.',check:'Normalized JSON on stdin. Arithmetic only. Supply independently matched records.'},source,
input:['from_s','until_s','rows'],columns:['chain','task_id','tx_hash','block_time_s','requester_group','transfers'],transfer:['worker_group','log_index','amount_micro_text'],
limits:{bytes:2000000,tasks:500,transfers_per_task:128,window_days:31},groups:'Use the same positive integer for the same address in both roles on one chain. Keep addresses local. One transaction per task. No duplicate tasks or transfer log indices.',
method:'Half-open UTC interval. Amounts and medians in millionths of each token. One worker transfer is one observation. Exclude exact self transfers. HHI fraction is the sum of squared requester totals over the squared total. Largest by amount, lowest group breaks ties.',
limits_of_inference:['A public completed-page sample omits lost, failed or unpaid work. Volume per award says nothing about an entrant chance or profit.','Distinct addresses may have common control. The requester can differ from the funder. A transfer does not prove cash-out.','Replay uses source block seconds and local address group labels captured with the original receipts. Verify the underlying transactions independently. The tool calculates distributions only.']}
const unit={4217:'OUSD',8453:'USDC'}
const positive=n=>Number.isSafeInteger(n)&&n>0
const key=x=>typeof x==='string'&&/^0x[0-9a-f]{64}$/.test(x)&&!/^0x0+$/.test(x)
const total=xs=>xs.reduce((p,x)=>p+x,0n)
function middle(values){
 if(!values.length)return null
 const xs=values.slice().sort((x,y)=>x<y?-1:x>y?1:0),i=xs.length>>1,sum=xs[i]+xs[(xs.length-1)>>1]
 return String(sum/2n)+(sum%2n?'.5':'')
}
const grouped=(rows,k)=>{
 const map=new Map()
 for(const r of rows)map.set(r[k],(map.get(r[k])??0n)+r.amount)
 return map
}
function summary(p){
 const amounts=p.map(x=>x.amount),tasks=grouped(p,'task'),requesters=grouped(p,'by'),workers=grouped(p,'to')
 const at=p.map(r=>r.time)
 return {tasks:tasks.size,transfers:p.length,requester_addresses:requesters.size,recipient_addresses:workers.size,total_micro:String(total(amounts)),median_transfer_micro:middle(amounts),median_task_micro:middle([...tasks.values()]),median_recipient_total_micro:middle([...workers.values()]),first_s:p.length?Math.min(...at):null,last_s:p.length?Math.max(...at):null}
}
function market(chain,rows){
 const p=rows.filter(r=>r.by!==r.to),s=summary(p),x=grouped(p,'by'),n=BigInt(s.total_micro)
 const top=[...x].sort(([i,v],[j,w])=>v>w?-1:v<w?1:i-j)[0]
 const leader=top?p.filter(r=>r.by===top[0]):[]
 return {chain,unit:unit[chain],excluded_same_address:rows.length-p.length,...s,requester_hhi:n?[String(total([...x.values()].map(v=>v*v))),String(n*n)]:null,
 largest:top?{tasks:new Set(leader.map(r=>r.task)).size,transfers:leader.length,total_micro:String(top[1]),share:[String(top[1]),String(n)],tied:[...x.values()].filter(v=>v===top[1]).length}:null,
 without_largest:top?summary(p.filter(r=>r.by!==top[0])):null}
}
export function check(x){
 const {from_s:from,until_s:end,rows}=x
 a(positive(from)&&positive(end)&&end>from&&end-from<=2678400&&end<=4102444800)
 a(Array.isArray(rows)&&rows.length>0&&rows.length<=graph.limits.tasks)
 const ids=new Set(),txs=new Set(),seen=new Set(),all=new Map()
 let outside=0
 for(const r of rows){
  a(Array.isArray(r)&&r.length===6)
  const [chain,task,tx,time,by,awards]=r
  a([4217,8453].includes(chain)&&key(task)&&key(tx)&&positive(time)&&time<=4102444800&&positive(by))
  a(!ids.has(chain+task)&&!txs.has(chain+tx))
  ids.add(chain+task);txs.add(chain+tx)
  a(Array.isArray(awards)&&awards.length>0&&awards.length<=graph.limits.transfers_per_task)
  const paid=new Set(),inside=time>=from&&time<end
  if(!inside)outside++
  for(const rec of awards){
   a(Array.isArray(rec)&&rec.length===3)
   const [to,index,amount]=rec,k=chain+tx+'/'+index
   a(positive(to)&&!paid.has(to)&&Number.isSafeInteger(index)&&index>=0&&!seen.has(k)&&typeof amount==='string'&&/^[1-9][0-9]{0,76}$/.test(amount))
   paid.add(to);seen.add(k)
   if(!inside)continue
   if(!all.has(chain))all.set(chain,[])
   all.get(chain).push({task,time,by,to,amount:BigInt(amount)})
  }
 }
 return {...safe,from_s:from,until_s:end,input_tasks:rows.length,outside_tasks:outside,chains:[...all.keys()].sort().map(c=>market(c,all.get(c))),verified_input:false}
}
export function replay(bytes){
 a(hash(bytes)===source.sha256&&hash(JSON.stringify(labels))===source.projected_sha256)
 const d=JSON.parse(bytes)
 a(d.schema==='wtn.rails.1'&&d.rows.length===labels.length&&labels.length===98)
 const rows=d.rows.map((v,i)=>{
  const [time,by,to]=labels[i]
  a(v[9].length===to.length&&total(v[9].map(z=>BigInt(z[1])))===BigInt(v[5]))
  return [v[0],v[2],v[6],time,by,v[9].map(([rank,value,,transfer])=>[to[rank-1],transfer,value])]
 })
 return {...check({...source,rows}),pinned_bytes:true,source,coverage:'First 100 completed tasks captured before the report. Excludes two campaigns. The seven days end at report publication. Exact editor cut-off unknown.',whole_market:false,verified_ownership:false}
}
function read(){
 const b=Buffer.alloc(graph.limits.bytes+1)
 let n=0
 while(n<b.length){const z=readSync(0,b,n,b.length-n,null);if(!z)break;n+=z}
 a(n>0&&n<b.length);return b.subarray(0,n)
}
if(import.meta.main)try{
 a(process.argv.length===3)
 const op=process.argv[2];a(Object.hasOwn(graph.commands,op))
 const x=op==='graph'?graph:op==='replay'?replay(read()):check(JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(read())))
 console.log(JSON.stringify(x))
}catch{console.log(JSON.stringify({...safe,decision:'hold'}));process.exitCode=2}
