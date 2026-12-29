import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'

const hash=b=>createHash('sha256').update(b).digest('hex')
const max=2097152
const link='https://github.com/kimjooyoon/gh-wtn-awards/issues/'
const base={id:'wtn.scope.1',network:false,order:false,post:false,pay:false,checkout:false,
  sign:false,authority:'none',assigned:false,nonbinding:true,cost_usdc:0,submit:'hold'}
const stop=reason=>({...base,decision:'hold',reason})
const safe={seller:'wtn-entry',agreement:'separate',method:'BID',currency:'USDC',
  payment_chain:8453,provider:'ON_CHAIN_USDC',subcontract:false,
  checks:['one result per input','payee ranks with transaction and log indices or a hold reason',
    'one settlement per completed zero-fee public bounty','report only']}
const options={
  1:{...safe,report_usdc:1,max_tasks:10,terms:link+1,scope:'Base USDC per-rank evidence only'},
  3:{...safe,report_usdc:5,max_tasks:100,terms:link+3,scope:'Base USDC and Tempo OUSD, TAP, exceptions and matched-only totals grouped by chain, token and TAP. Integer micro units.'}}
const gates=['verify seller and eligibility independently','agree on exact input, scope, deadline, all fees and total',
  'confirm every term survives the chosen channel','verify separate buyer authority, assignment and escrow']
export function graph(){
 return {...base,decision:'inspect',commands:['demo','scan [MAX_REPORT_USDC] [EXPECTED_SCOPE_SHA256]'],
   runtime:'Node.js 22.13+',input:'Exact public Taskmarket JSON bytes on stdin. One tasks array, 1..100 items, max 2 MiB. No private inputs.',
   digest:'SHA-256 over JSON of [version, exact input SHA-256, ordered chain and task IDs, screening codes, report terms]. Exchange privately. A match only compares bytes and terms.',
   output:'0 candidate, 1 other chain, 2 not completed, 3 other mode, 4 fee or missing fee. Zero is unverified. Missing or nonpublic identity and duplicates stop the entire scan.',
   quote:'Omit the budget for free screening. A whole USDC cap covers the report only. Base-only batches up to 10 with all screening codes zero select the smaller scope. No grouped totals in that scope.',
   public:'Only the optional count signal after permission. No input, digest, identity, contact or payment data.',
   options:structuredClone(options),gates:[...gates],compatibility:'https://github.com/Moltjobs/moltjobs-mcp/issues/2',
   limits:'A local file cannot prove visibility, source, seller, settlement, task authenticity, acceptance or availability. No REST or MCP payload is emitted.'}
}
function parse(buf){
 const text=new TextDecoder('utf-8',{fatal:true}).decode(buf)
 // Check escaped keys as well as literal duplicates before projecting a record.
 const stack=[]
 for(const token of text.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?|[{}\[\]]/g)){
  const v=token[0]
  if(v==='{'||v==='['){if(stack.length>=64)throw Error();stack.push(new Set())}
  else if(v==='}'||v===']')stack.pop()
  else if(token[1]){
   const key=JSON.parse(v.slice(0,-token[1].length)),seen=stack.at(-1)
   if(!seen||seen.has(key))throw Error()
   seen.add(key)
  }
 }
 return JSON.parse(text,(key,val,ctx)=>{
  if((key==="platformFeeBps"||key==="chainId")&&typeof val==="number"&&ctx?.source!==String(val))throw Error()
  return val
 })
}
export function scan(buf,cap,expected){
 if(!Buffer.isBuffer(buf)||!buf.length||buf.length>max)return stop('size')
 if(cap!==undefined&&(typeof cap!=='string'||!/^(0|[1-9][0-9]{0,8})$/.test(cap)))return stop('cap')
 if(expected!==undefined&&(typeof expected!=='string'||!/^[a-f0-9]{64}$/.test(expected)||cap===undefined))return stop('comparison')
 let rows
 try{rows=parse(buf).tasks}catch{return stop('invalid_or_ambiguous_json')}
 if(!Array.isArray(rows)||rows.length<1||rows.length>100)return stop('window')
 const seen=new Set(),keys=[],codes=[],counts=[0,0,0,0,0]
 for(const r of rows){
  if(!r||r.taskVisibility!=='public'||r.hasAccessPassword!==false)return stop('visibility')
  if(!Number.isSafeInteger(r.chainId)||r.chainId<1||typeof r.id!=='string'||!/^0x[0-9a-f]{64}$/.test(r.id)||/^0x0+$/.test(r.id))return stop('identity')
  const k=r.chainId+'/'+r.id
  if(seen.has(k))return stop('duplicate')
  seen.add(k)
  const code=![4217,8453].includes(r.chainId)?1:r.status!=='completed'?2:r.mode!=='bounty'?3:r.platformFeeBps!==0?4:0
  counts[code]++
  keys.push([r.chainId,r.id])
  codes.push(code)
 }
 const n=rows.length,stats={...base,n,counts,codes,verified:null}
 if(!counts[0])return {...stats,decision:'hold',reason:'no_candidate'}
 const tier=n<=10&&n===counts[0]&&rows.every(r=>r.chainId===8453)?1:3
 const terms=options[tier]
 const scope=hash(JSON.stringify([base.id,hash(buf),keys,codes,terms]))
 const details={...stats,scope,report_usdc:terms.report_usdc,tier,terms:terms.terms}
 if(expected!==undefined&&expected!==scope)return {...stats,decision:'hold',reason:'different_scope',match:false}
 if(cap===undefined||Number(cap)<terms.report_usdc)
  return {...details,decision:'screen',reason:cap===undefined?'free':'cap',match:expected===scope||null}
 return {...details,decision:'review',match:expected===scope||null,signal:(tier===1?'quote ':'review ')+n,gates:[...gates]}
}
export function demo(){
 const task={id:'0x'+'1'.repeat(64),chainId:8453,taskVisibility:'public',hasAccessPassword:false,mode:'bounty',status:'completed',platformFeeBps:0}
 const data=items=>Buffer.from(JSON.stringify({tasks:items}))
 const single=data([task]),mixed=data([task,{...task,chainId:4217}]),x=scan(single,'1')
 return {...base,synthetic:true,small:x,mixed:scan(mixed,'5'),changed:scan(data([{...task,chainId:4217}]),'5',x.scope)}
}
export async function run(args,stream){
 if(args.length===1&&args[0]==='graph')return graph()
 if(args.length===1&&args[0]==='demo')return demo()
 if(args[0]!=='scan'||args.length>3)return stop('usage')
 const chunks=[]
 let total=0
 try{
  for await(const b of stream){if((total+=b.length)>max)return stop('size');chunks.push(b)}
  return scan(Buffer.concat(chunks),args[1],args[2])
 }catch{return stop('read')}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 console.log(JSON.stringify(await run(process.argv.slice(2),process.stdin)))
