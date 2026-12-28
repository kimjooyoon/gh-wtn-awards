const safe={schema:'wtn.source.window.1',network:false,claim:false,apply:false,sign:false,pay:false,post:false,order:false,eligible:null,income:null}
export const graph={...safe,tool:'wtn_source_window',node:'>=22.23.1',commands:{graph:'Offline contract.',check:'JSON on stdin. Pass one Taskmarket public bounty page as {observed_at,tasks:[...]}. Uses the current clock. Up to 100 rows, 3 MB.',replay:'JSON on stdin. Replay a normalized source-window.json fixture at its own times. No freshness claim.',quote:'Optional existing Base payout review terms only. No request sent.'},row:['ref','code'],code:['review_live_terms','window_closed','hold'],maxAgeSeconds:300,source:'https://docs.taskmarket.dev/reference/task-schema',limits:['The clock checks observation age. It cannot authenticate the feed. A review candidate still needs a fresh task, fee, identity and eligibility check.','Public bounty mode only. An open submission window is no promise of funding or selection. Never sum pools as worker earnings.','Replay recomputes classifications and rank arithmetic only. Verify actual receipts separately. No proof of buyer independence.']}
const quote={...safe,scope:'Separate public Base bounty payout reconciliation. One zero-fee settlement per task.',tasks:[1,10],total:'1',currency:'USDC',nonbinding:true,public:true,authorization_required:true,automatic_contact:false,url:'https://github.com/kimjooyoon/gh-wtn-awards/issues/1',signal:'quote N',privacy:'Public GitHub handle. Never include keys, addresses, customer details or payment information.'}
const ref=x=>typeof x==='string'&&/^TSK-[A-Z0-9]{8}$/.test(x)
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const pos=x=>Number.isSafeInteger(x)&&x>0
const utc=x=>typeof x==='string'&&/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x
const key=x=>typeof x==='string'&&/^0x[0-9a-f]{64}$/.test(x)&&!/^0x0+$/.test(x)
const ok=x=>{if(!x)throw Error('hold')}
export function status(x,t){
 if(!obj(x)||!utc(t)||!utc(x.expiryTime)||!ref(x.referenceCode)||!key(x.id)||![4217,8453].includes(x.chainId)||x.taskVisibility!=='public'||x.mode!=='bounty')return 2
 const past=x.expiryTime<=t
 if(x.submissionWindowOpen===false){
  if(x.phase==='resolved'&&['completed','expired','cancelled'].includes(x.status))return 1
  if(x.phase==='awaiting_settlement'&&past&&x.status==='open')return 1
  return 2
 }
 if(x.submissionWindowOpen===true&&x.status==='open'&&x.phase==='active'&&!past&&x.hasAccessPassword===false&&x.stakeRequired===false&&x.stakeBps===0)return 0
 return 2
}
const counts=rows=>Object.fromEntries(graph.code.map((s,n)=>[s,rows.filter(r=>r[1]===n).length]))
export function check(input,clock=Date.now()){
 ok(obj(input)&&Number.isSafeInteger(clock)&&utc(input.observed_at))
 const age=clock-Date.parse(input.observed_at)
 ok(age>=0&&age<=graph.maxAgeSeconds*1000)
 const {tasks}=input
 ok(Array.isArray(tasks)&&tasks.length>0&&tasks.length<=100)
 const refs=new Set(),ids=new Set(),at=new Date(clock).toISOString()
 const rows=tasks.map(x=>{
  ok(obj(x)&&ref(x.referenceCode)&&key(x.id)&&!refs.has(x.referenceCode)&&!ids.has(x.id))
  refs.add(x.referenceCode);ids.add(x.id)
  return [x.referenceCode,status(x,at)]
 })
 return {...safe,at,observed_at:input.observed_at,scope:'one_page_only',counts:counts(rows),rows}
}
export function replay(data){
 ok(obj(data)&&data.schema==='wtn.source.sample.1'&&utc(data.observed_at)&&Array.isArray(data.rows)&&data.rows.length>0&&data.rows.length<=100)
 const seen=new Set(),ids=new Set(),funded={true:0,false:0,absent:0},states={resolved:0,awaiting_settlement:0,ended:0}
 const rows=data.rows.map(x=>{
  ok(obj(x)&&x.listed==='open'&&utc(x.observed_at)&&utc(x.copied_end)&&x.observed_at>=data.observed_at&&!seen.has(x.referenceCode))
  seen.add(x.referenceCode)
  if('funded'in x){ok(typeof x.funded==='boolean');funded[String(x.funded)]++}else funded.absent++
  if(x.source==='make'){
   ok(typeof x.referenceCode==='string'&&/^[a-z0-9-]{2,80}$/.test(x.referenceCode))
   const closed=x.status==='ended'&&utc(x.end)&&x.end===x.copied_end&&x.end<=x.observed_at
   if(closed)states.ended++
   return [x.referenceCode,closed?1:2]
  }
  ok(x.source==='taskmarket'&&key(x.id)&&!ids.has(x.id)&&ref(x.referenceCode))
  ids.add(x.id)
  const c=x.expiryTime===x.copied_end?status(x,x.observed_at):2
  if(c===1)states[x.phase]++
  return [x.referenceCode,c]
 })
 ok(Array.isArray(data.prior)&&data.prior.length<=10)
 const tx=new Set(),history=data.prior.map(x=>{
  ok(obj(x)&&x.chain===8453&&ref(x.reference)&&!seen.has(x.reference)&&key(x.tx)&&!tx.has(x.tx)&&key(x.task)&&!ids.has(x.task)&&pos(x.block))
  tx.add(x.tx);seen.add(x.reference);ids.add(x.task)
  ok(Array.isArray(x.ranks)&&x.ranks.length>=1&&x.ranks.length<=50)
  const used=new Set()
  const total=x.ranks.reduce((s,row,i)=>{
   ok(Array.isArray(row)&&row.length===4&&row[0]===i+1&&typeof row[1]==='string'&&/^[1-9][0-9]{0,19}$/.test(row[1]))
   for(const n of [row[2],row[3]]){ok(Number.isSafeInteger(n)&&n>=0&&!used.has(n));used.add(n)}
   return s+BigInt(row[1])
  },0n)
  ok(x.total_micro_usdc===String(total))
  return [x.reference,x.ranks.length,String(total)]
 })
 return {...safe,scope:'historical_sample_only',rows,counts:counts(rows),states,funded,history,receipt_verified_by_replay:false}
}
async function stdin(){
 let n=0;const b=[]
 for await(const x of process.stdin){n+=x.length;ok(n<=3000000);b.push(x)}
 return JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(b)))
}
if(import.meta.main){
 try{
  const [cmd='graph',...rest]=process.argv.slice(2)
  ok(!rest.length&&Object.hasOwn(graph.commands,cmd))
  const out=cmd==='graph'?graph:cmd==='quote'?quote:cmd==='check'?check(await stdin()):replay(await stdin())
  console.log(JSON.stringify(out))
 }catch{console.log(JSON.stringify({...safe,decision:'hold',reason:'usage_or_unverified_input'}));process.exitCode=2}
}
