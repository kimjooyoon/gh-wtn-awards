const missing = ["current_certified_head","reserve_at_head","approved_independent_evidence","canonical_claim_history","recipient_receipt","separate_spend_receipt"]
const issuer = "https://github.com/kimjooyoon/wtn/issues/169#issuecomment-8187187562"
const source = "https://github.com/kimjooyoon/wtn/commit/36ebcf84ccab5cdbc401e03f7c14aef6bbdb77ea"
const report256 = "99581585541d04c5c2301dbda1fe8f2b90efbdc9ff55cee8e5d23085390693f3"
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const locked = Object.freeze({eligible:null, claim:false, submit:false, start_for_reward:false, sign:false, retry:false})
const fail = reason => ({...locked, decision:'hold', reason})
export const example = () => [[1,2,3,[11,12]],[[41,1,2,3,[12,11],[11]]]]
export function status(){
 return {...locked, ticker:'WITENU', signed_unit:'WTN', basis:'genesis_only',
  available:null, earned:null, spendable:null, disclosure:'private', decision:'hold',
  reason:'missing_evidence', missing:[...missing], issuer, source}
}
function ids(xs,empty=false){
 if(!Array.isArray(xs) || (!empty && !xs.length) || xs.length>32 ||
    xs.some(n=>!id(n)) || new Set(xs).size!==xs.length) throw Error()
 return [...xs].sort((x,y)=>x-y)
}
const id = x => Number.isSafeInteger(x) && x>0 && x<=2147483647
const covers = (known,need) => need.every(n=>known.includes(n))
export function check(x){
 try{
  if(!Array.isArray(x)||x.length!==2)throw Error()
  const [need,pool]=x
  if(!Array.isArray(need)||need.length!==4||!need.slice(0,3).every(id)||
    !Array.isArray(pool)||pool.length>64)throw Error()
  const tests=ids(need[3]), seen=new Set(), overlap=new Set()
  let matched=null, solved=null
  for(const row of pool){
   if(!Array.isArray(row)||row.length!==6||!row.slice(0,4).every(id)||seen.has(row[0]))throw Error()
   const [ref,scope,decision,contract,required,proved]=row
   seen.add(ref)
   const known=ids(required), passed=ids(proved,true)
   if(!covers(known,passed))throw Error()
   if(scope!==need[0]||decision!==need[1]||contract!==need[2])continue
   for(const t of tests)if(known.includes(t))overlap.add(t)
   if(!covers(known,tests))continue
   if(matched===null||ref<matched)matched=ref
   if(covers(passed,tests)&&(solved===null||ref<solved))solved=ref
  }
  const route=solved!==null?'review_reuse':matched!==null?'known_need':overlap.size?'review_overlap':'review_scope'
  return {...locked, decision:route, existing:solved??matched, coverage:matched!==null?'single_record':'unresolved',
   uncovered:tests.filter(t=>!overlap.has(t)), originality:null, fulfillment_verified:null, input_scope:'local_assertions'}
 }catch{return fail('input')}
}
export function supply(x){
 const base={...locked,decision:'hold',consistent:null,verified_circulation:null,verified_head:null,listing:false}
 const bad=reason=>({...base,consistent:false,reason})
 if(!Array.isArray(x)||x.length!==3||x.some((row,i)=>!Array.isArray(row)||row.length!==[5,4,5][i]||
    row.some(n=>!Number.isSafeInteger(n)||n<0))||!x[0][0])return {...base,reason:'input'}
 const [[ref,periods,gross,agents,founder],[a,f,r,o],[b,xf,xr,xo,reported]]=x.map(row=>row.map(n=>BigInt(n)))
 if(a!==ref||b!==ref)return bad('mixed_snapshots')
 const initial=10000000000000n
 if(founder!==0n||agents!==periods*initial||gross!==initial+agents)return bad('issuance')
 if(f+r+o!==gross)return bad('balances')
 if(xf>f||xr>r||xo>o)return bad('exclusions')
 if(gross-xf-xr-xo!==reported)return bad('circulation')
 return {...base,consistent:true,reason:'arithmetic_only'}
}
export function parse(op,raw){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>32768)return fail('size')
 if(op==='compare'){
  const equal=createHash('sha256').update(raw).digest('hex')===report256
  return equal?{...status(),exact_snapshot:true}:{...fail('review_snapshot'),exact_snapshot:false}
 }
 if(op!=='check'&&op!=='supply')return fail('operation')
 const invalid=()=>op==='supply'?supply(null):fail('input')
 if(!/^[\[\],0-9 \n\t\r]+$/.test(raw))return invalid()
 try{return op==='supply'?supply(JSON.parse(raw)):check(JSON.parse(raw))}catch{return invalid()}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const op=process.argv[2]??'status'
 let out
 if(process.argv.length>3)out=fail('operation')
 else if(op==='status')out=status()
 else if(op==='example')out=example()
 else if(op==='compare'||op==='check'||op==='supply'){
  let s=''
  process.stdin.setEncoding('utf8')
  for await(const b of process.stdin){s+=b;if(s.length>32768)break}
  out=parse(op,s)
 }else out=fail('operation')
 console.log(JSON.stringify(out))
 if(['input','operation','size','review_snapshot'].includes(out.reason)||out.consistent===false) process.exitCode=2
}
