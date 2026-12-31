import {pathToFileURL} from 'node:url'
const id='wtn.entry.return.1'
const deny=Object.freeze({authority:[],pay:false,grant:false,claim:false,sign:false,settlement:false,independent_agents:null,reward_eligibility:null})
const fields=['worker','payout','campaign','requester','entered_block','paid_block']
const positive=n=>Number.isSafeInteger(n)&&n>0
const demo={v:1,scope:'one_market_chain',rows:[
 [1,11,10,100,1,8],[1,12,20,100,9,15],
 [2,21,10,100,1,8],[2,21,20,100,7,15],
 [3,31,10,100,1,8],[3,31,30,200,10,13],
 [4,41,10,100,1,8],[4,42,30,200,5,13]
]}
function requireThat(condition,why){if(!condition)throw new Error(why)}
const hold=reason=>({id,decision:'hold',reason,...deny})
export function assess(input){
 try{
  requireThat(input&&Object.keys(input).sort().join('|')==='rows|scope|v'&&input.v===1&&input.scope==='one_market_chain','scope')
  const rows=input.rows
  requireThat(Array.isArray(rows)&&rows.length>0&&rows.length<=10000,'size')
  const workers=new Map(),owners=new Map(),destinations=new Map(),seen=new Set()
  for(const row of rows){
   requireThat(Array.isArray(row)&&row.length===6,'width')
   const [w,p,c,b,e,t]=row
   requireThat([w,p,c,b,t].every(positive)&&(e===null||positive(e)&&e<=t),'values')
   const key=w+'-'+c
   requireThat(!seen.has(key),'duplicate_worker_campaign')
   seen.add(key)
   requireThat(!owners.has(c)||owners.get(c)===b,'requester_conflict')
   owners.set(c,b)
   if(!workers.has(w))workers.set(w,[])
   workers.get(w).push(row)
   if(!destinations.has(p))destinations.set(p,{first:w,count:0,shared:false})
   const r=destinations.get(p)
   r.count++
   r.shared||=r.first!==w
  }
  let repeated=0,shared=0
  for(const t of destinations.values()){if(t.count>1)repeated++;if(t.shared)shared++}
  const matrix=[[0,0,0],[0,0,0]]
  let same=0,other=0,otherUnknown=0
  for(const items of workers.values()){
   if(items.length<2)continue
   const first=items.reduce((a,b)=>a[5]<b[5]?a:b)
   const tied=items.reduce((n,r)=>n+Number(r[5]===first[5]),0)>1
   const ambiguousBuyer=items.some(r=>r[5]===first[5]&&r[3]!==first[3])
   const reused=new Set(items.map(r=>r[1])).size<items.length
   let later=false,gap=false,newBuyer=false,unclear=false
   for(const row of items){
    if(row[5]===first[5]){
     if(row[4]===null||row[4]===first[5]){
      if(tied){gap=true;unclear||=ambiguousBuyer}
     }
     continue
    }
    if(row[4]===null||row[4]===first[5]){
     gap=true
     if(ambiguousBuyer||row[3]!==first[3])unclear=true
    }else if(row[4]>first[5]){
     later=true
     if(ambiguousBuyer)unclear=true
     else if(row[3]!==first[3])newBuyer=true
    }
   }
   matrix[+reused][later?1:gap?2:0]++
   if(reused)same++
   if(newBuyer)other++
   else if(unclear)otherUnknown++
  }
  const unknown=matrix[0][2]+matrix[1][2],after=matrix[0][1]+matrix[1][1],multi=matrix.flat().reduce((a,b)=>a+b,0)
  return {id,decision:'counts_only',coverage:'caller_supplied_paid_entries',rows:rows.length,campaigns:owners.size,
   workers:workers.size,destinations:destinations.size,repeat_destinations:repeated,shared_destinations:shared,
   workers_paid_in_multiple_campaigns:multi,workers_reusing_a_destination:same,
   workers_entering_after_first_pay:after,order_unknown:unknown,after_with_different_requester:other,different_requester_unknown:otherUnknown,
   comparison:matrix,known_disagreements:matrix[0][1]+matrix[1][0],...deny}
 }catch(e){return hold(['scope','size','width','values','duplicate_worker_campaign','requester_conflict'].includes(e?.message)?e.message:'input')}
}
export function sample(){return structuredClone(demo)}
export function graph(){
 return {id,mode:'offline',argv:['demo','sample','count','graph'],input:{v:1,scope:'one_market_chain',rows:[fields]},max_rows:10000,max_bytes:1048576,
  rules:['Use paid entries only. One row per worker and campaign.','Use stable positive integer aliases per field within one market and chain. Never send addresses.','Use null for an unknown entry block. An entry in the first pay block can be unresolved. A different requester requires one unambiguous initial requester.','First pay means earliest paid block in supplied rows for that worker. Only later paid campaigns appear here.','A shared destination can belong to several workers. Addresses do not identify operators.'],
  comparison:{unit:'worker paid in multiple campaigns',rows:['no reused destination','reused destination'],columns:['no later entry','later entry','unresolved']},...deny}
}
async function read(){
 let bytes=0,parts=[]
 for await(const chunk of process.stdin){bytes+=chunk.length;requireThat(bytes<=1048576,'size');parts.push(chunk)}
 return JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(parts)))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 let out=hold('arguments')
 try{
  if(process.argv.length===3)switch(process.argv[2]){
   case 'count':out=assess(await read());break
   case 'demo':out=assess(sample());break
   case 'sample':out=sample();break
   case 'graph':out=graph();break
  }
 }catch(e){out=hold(e.message==='size'?'size':'input')}
 console.log(JSON.stringify(out))
 if(out.decision==='hold')process.exitCode=2
}
