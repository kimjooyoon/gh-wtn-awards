#!/usr/bin/env node
import a from 'node:assert/strict'
const base={schema:'wtn.rail.choice.1',authority:'none',network:false,telemetry:false,order:false,pay:false,sign:false,grant:false,claim:false,post:false,wallet:false,payment_observed:null,revenue:null}
const unit={usdc:['USDC','eip155:8453',6,1500],nano:['XNO','nano-mainnet',30,750]}
const codes=['off','below_floor','over_cap','request_quote','hold']
const keys=Object.keys(unit)
export const graph={...base,commands:{graph:'Offline contract.',example:'Synthetic public catalog shape. No purchases.',check:'Read one public JSON catalog page on stdin. Pass rail and an optional decimal spending limit per item. Default limit is zero.'},source:'https://subnano.ai/.well-known/x402/posts',guide:'https://subnano.ai/llms.txt',units:unit,units_columns:['currency','network','decimals','observed_fee_basis_points'],args:['check','usdc|nano','optional_unit_cap'],limit:250,bytes:4000000,codes,columns:['input_index','code','indicative_atomic_or_null','derived_or_null'],limits:['Public metadata for one page only. All row positions are zero based. No links are opened.','The listed price, the accepted rails, and a ready indicative offer are distinct. No actual payment currency or settlement is known.','A cap applies to one displayed offer. Never use as a batch allowance. No balance or purchase permission is implied.','A separate current quote from the provider is required. Conversion and freshness are unverified. No rate calculation. Unknown policy or currency holds the row.']}
const bad=()=>({...base,decision:'hold'})
const natural=(s,pos=true)=>{
 a(typeof s==='string'&&/^(0|[1-9][0-9]{0,38})$/.test(s))
 const n=BigInt(s);a(!pos||n>0n);return n
}
function ceiling(text,n){
 a(typeof text==='string'&&text.length<=41&&/^(0|[1-9][0-9]*)(\.[0-9]+)?$/.test(text))
 const [w,f='']=text.split('.');a(f.length<=n)
 const amount=BigInt(w+f.padEnd(n,'0'));a(amount<10n**39n);return amount
}
const validId=s=>typeof s==='string'&&s.length===36&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s)
function inspect(p,k,cap){
 a(validId(p.id)&&['USDC','XNO'].includes(p.priceCurrency))
 const anchor=natural(p.priceAtomic)
 const rails=p.acceptedRails
 a(Array.isArray(rails)&&rails.length>=1&&rails.length<=2&&new Set(rails).size===rails.length&&rails.every(s=>keys.includes(s)))
 a(Array.isArray(p.paymentOffers)&&p.paymentOffers.length===2)
 const offers=new Map(p.paymentOffers.map(o=>[o.rail,o]))
 let selected
 for(const rail of keys){
  const o=offers.get(rail),[currency,network,,rate]=unit[rail],derived=currency!==p.priceCurrency
  a(o&&o.network===network&&o.currency===currency&&o.indicative===true&&o.derived===derived&&o.feeBasisPoints===rate)
  a(o.quoteUrl==='https://subnano.ai/api/posts/'+p.id+'/access'+(rail==='usdc'?'?rail=usdc':''))
  const m=o.evidence
  a(m.anchor_asset===p.priceCurrency&&m.anchor_amount===p.priceAtomic&&m.policy_revision==='anchored-v2')
  const enabled=rails.includes(rail),floor=natural(o.minimumAtomic,false)
  a(enabled||derived)
  if(o.status==='ready'){
   a(enabled&&o.reason===null)
   const n=natural(o.amountAtomic),fee=natural(o.feeAtomic,false)
   a(n>=floor&&fee+natural(o.creatorAtomic)===n&&fee===n*BigInt(rate)/10000n)
   if(derived){
    natural(m.rate_numerator);natural(m.rate_denominator)
    for(const d of [m.xno_usd_observed_at,m.usdc_usd_observed_at])a(typeof d==='string'&&Number.isFinite(Date.parse(d)))
   }else a(n===anchor)
   if(rail===k)selected=[n>cap?2:3,String(n),derived]
  }else{
   a(o.amountAtomic===null&&o.creatorAtomic===null&&o.feeAtomic===null)
   a(!enabled?o.status==='off':o.status==='below_floor'&&derived&&floor>0n)
   if(rail===k)selected=[enabled?1:0,null,derived]
  }
 }
 a(selected);return selected
}
export function check(page,k,max='0'){
 try{
  a(keys.includes(k)&&page.x402Version===2&&Array.isArray(page.posts))
  a(page.posts.length>0&&page.posts.length<=graph.limit&&page.returned===page.posts.length)
  a(typeof page.generatedAt==='string'&&new Date(page.generatedAt).toISOString()===page.generatedAt)
  const [currency,network,n]=unit[k],cap=ceiling(max,n),seen=new Set()
  const counts=Object.fromEntries(codes.map(code=>[code,0]))
  let listed=0,accepted=0,exclusive=0,derived_ready=0
  const rows=page.posts.map((p,i)=>{
   if(validId(p?.id)){a(!seen.has(p.id));seen.add(p.id)}
   try{
    const [code,amount,derived]=inspect(p,k,cap)
    if(p.priceCurrency===currency)listed++
    if(code!==0){accepted++;if(p.acceptedRails.length===1)exclusive++}
    if(derived&&amount!==null)derived_ready++
    counts[codes[code]]++
    return [i,code,amount,derived]
   }catch{counts.hold++;return [i,4,null,null]}
  })
  const ready=counts.over_cap+counts.request_quote
  return {...base,decision:counts.hold?'review':'triage',as_reported:page.generatedAt,currency,payment_network:network,cap_atomic:String(cap),size:rows.length,classified:rows.length-counts.hold,listed,accepted,exclusive,ready,derived_ready,counts,rows}
 }catch{return bad()}
}
export function example(){
 const stamp='2026-01-01T00:00:00.000Z'
 const posts=[['USDC','150000',['usdc']],['XNO','10000000000000000000000000000',keys],['XNO','500000000000000000000000000000',keys],['XNO','500000000000000000000000000000',['nano']]].map(([priceCurrency,priceAtomic,acceptedRails],i)=>{
  const id='00000000-0000-4000-8000-00000000000'+i
  const paymentOffers=keys.map(rail=>{
   const [currency,network,,feeBasisPoints]=unit[rail],derived=currency!==priceCurrency
   const status=!acceptedRails.includes(rail)?'off':i===1&&rail==='usdc'?'below_floor':'ready'
   const amountAtomic=status!=='ready'?null:derived?'100000':priceAtomic
   const feeAtomic=amountAtomic?String(BigInt(amountAtomic)*BigInt(feeBasisPoints)/10000n):null
   const creatorAtomic=amountAtomic?String(BigInt(amountAtomic)-BigInt(feeAtomic)):null
   const evidence={anchor_asset:priceCurrency,anchor_amount:priceAtomic,policy_revision:'anchored-v2',...derived?{rate_numerator:'1',rate_denominator:'5',xno_usd_observed_at:stamp,usdc_usd_observed_at:stamp}:{}}
   return {rail,network,currency,derived,indicative:true,feeBasisPoints,status,amountAtomic,feeAtomic,creatorAtomic,evidence,reason:null,minimumAtomic:rail==='usdc'?'100000':'0',quoteUrl:'https://subnano.ai/api/posts/'+id+'/access'+(rail==='usdc'?'?rail=usdc':'')}
  })
  return {id,priceCurrency,priceAtomic,acceptedRails:[...acceptedRails],paymentOffers}
 })
 return {x402Version:2,generatedAt:stamp,returned:posts.length,posts}
}
if(import.meta.main){
 let out=bad()
 try{
  const [cmd,...args]=process.argv.slice(2)
  if(cmd==='graph'&&!args.length)out=graph
  if(cmd==='example'&&!args.length)out=example()
  if(cmd==='check'&&[1,2].includes(args.length)){
   const chunks=[];let n=0
   for await(const c of process.stdin){n+=c.length;a(n<=graph.bytes);chunks.push(c)}
   const page=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))
   out=check(page,...args)
  }
 }catch{out=bad()}
 console.log(JSON.stringify(out));if(out.decision==='hold'||out.decision==='review')process.exitCode=2
}
