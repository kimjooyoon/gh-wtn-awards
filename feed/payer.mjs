#!/usr/bin/env node
import a from 'node:assert/strict'
import {route} from './offers.mjs'
const safe={id:'wtn.entry.review.1',schema:1,network:false,authority:'none',start:false,send:false,order:false,automatic:false,authorization:false,pay:false,sign:false,checkout:false,grant:false,nonbinding:true,actual_savings:null,revenue:null,available_budget:null}
const unit='USDC',choice=route(['list']).choices[0],offer=choice.quote
a(choice.id===1&&offer.min===1&&offer.max===10&&offer.total==='1'&&offer.terms==='https://github.com/kimjooyoon/wtn-agent-plugins/issues/2')
const micro=x=>{
 a(typeof x==='string'&&/^(0|[1-9][0-9]{0,10})(\.[0-9]{1,6})?$/.test(x))
 const [n,d='']=x.split('.')
 return BigInt(n)*1000000n+BigInt(d.padEnd(6,'0'))
}
const fmt=n=>{const s=String(n%1000000n).padStart(6,'0').replace(/0+$/,'');return String(n/1000000n)+(s?'.'+s:'')}
const hold={...safe,decision:'hold',reason:'unknown_input'}
export const graph={...safe,commands:['graph','check','example'],stdin:'Use the full wtn_budget JSON result, its MCP tool result, or a successful JSON-RPC response. No remote calls. Row indices only in output.',args:['check','check CAP_USDC OWN_EQUIVALENT_USDC EXTRA_USDC'],columns:['All values are for one entire set of remaining issues. Use the free check to see the set first. Do not supply a price for a different set.','CAP_USDC is the maximum total review cost including overhead. OWN_EQUIVALENT_USDC is your cost to do the same evidence check locally. EXTRA_USDC includes time, verification, payment and retry costs you would bear beyond the fee. Never use the bounty value.','Omit all three if scope, quality, costs or the currency are uncertain. Decimal USDC strings with up to six places. No currency conversion.'],terms:offer.terms,fee_usdc:offer.total,limits:['Proposal prices have no effect on review cost. Rows with explicit nonpayment and no commitment stay skipped. Review any conflict independently. No identity, scope, assignment or funding is proven.','If over ten issues remain, select a new subset before comparing. No automatic splitting, posting, data sharing or execution. A preview requires separate permission to use.']}
const pricePattern='^(?:US\\$|\\$|\\u00a5|USD|CNY|JPY|USDC|EUR|GBP|INR) ?(?:0|[1-9][0-9]{0,11})(?:\\.[0-9]{1,6})?$'
const amount=new RegExp(pricePattern)
const url=/^https:\/\/github[.]com\/[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}\/issues\/[1-9][0-9]{0,11}$/
const isRecord=o=>o&&typeof o==='object'&&!Array.isArray(o)
function unwrap(x){
 a(isRecord(x))
 if(Object.hasOwn(x,'jsonrpc')){
  a(x.jsonrpc==='2.0'&&Object.keys(x).length===3&&Object.hasOwn(x,'id')&&Object.hasOwn(x,'result')&&(Number.isSafeInteger(x.id)||typeof x.id==='string'))
  x=x.result
 }
 a(isRecord(x))
 if(Object.hasOwn(x,'structuredContent')){
  a(x.isError===false&&Array.isArray(x.content)&&x.content.length===1&&x.content[0].type==='text'&&typeof x.content[0].text==='string')
  a.deepEqual(JSON.parse(x.content[0].text),x.structuredContent)
  x=x.structuredContent
 }
 a(isRecord(x))
 const {results,...scope}=x
 a.deepEqual(scope,{v:1,network:false,authority:'none',pay:false,sign:false,order:false,grant:false,start:false,apply:false,assigned:null,eligible:null,paid:null,income:null})
 a(Array.isArray(results)&&results.length>=1&&results.length<=50)
 return results
}
function eligible(x){
 const rows=unwrap(x),seen=new Set(),skip=[],check=[],conflict=[]
 for(const [i,r]of rows.entries()){
  a(isRecord(r)&&Object.keys(r).length===10&&r.index===i&&typeof r.issue==='string'&&url.test(r.issue)&&r.issue===r.quote_source&&r.available_budget===null&&r.payment_verified===false)
  a(!seen.has(r.issue.toLowerCase()));seen.add(r.issue.toLowerCase())
  const {quoted_by:by,quoted_amount:q,payer_commitment_url:p,unpaid_policy_url:u}=r
  a(['project','contributor','unknown','third_party'].includes(by))
  a(q===null||(typeof q==='string'&&q.length<=27&&amount.test(q)))
  const prefix=r.issue.split('/issues/')[0]+'/blob/'
  a(u===null||(typeof u==='string'&&u.length<=320&&u.startsWith(prefix)&&/^[0-9a-f]{40}\/(?:[.]github\/)?CONTRIBUTING[.]md#L[1-9][0-9]{0,6}$/.test(u.slice(prefix.length))))
  a(p===null||(typeof p==='string'&&p.length<=240&&p.startsWith(r.issue)&&(p===r.issue||/^#issuecomment-[1-9][0-9]{0,19}$/.test(p.slice(r.issue.length)))))
  if(r.decision==='skip_unpaid'){a(u!==null&&p===null);skip.push(i);continue}
  if(r.decision==='review_conflict'){a(p!==null&&(u!==null||(p===r.issue&&by!=='project')));conflict.push(i)}
  else if(r.decision==='hold_no_commitment')a(u===null&&p===null)
  else a(r.decision==='verify_payer'&&u===null&&p!==null&&(p!==r.issue||by==='project'))
  check.push(i)
 }
 return {input_count:rows.length,skipped:skip,unresolved:check,conflicts:conflict,count:check.length}
}
export function review(x,args=[]){
 try{
  a(Array.isArray(args)&&(args.length===0||args.length===3))
  const [cap,own,extra]=args.map(micro)
  const selection=eligible(x),n=selection.count
  const base={...safe,...selection,unit}
  if(!n)return {...base,decision:'skip',reason:'no_open_checks',review_cost:null}
  if(n>offer.max)return {...base,decision:'select',reason:'more_than_ten',review_cost:null}
  const free=route(['route','issues',String(n)])
  a(free.decision==='free'&&free.total_usdc===offer.total&&free.count===n)
  const fee={...base,public_terms:free.terms,fee_usdc:free.total_usdc}
  if(!args.length)return {...fee,decision:'free',reason:'costs_not_compared'}
  const total=micro(free.total_usdc)+extra
  const priced={...fee,including_overhead_usdc:fmt(total)}
  if(total>cap)return {...priced,decision:'skip',reason:'over_limit'}
  if(total>=own)return {...priced,decision:'skip',reason:'no_cost_advantage'}
  const quote=route(['route','issues',String(n),args[0]])
  a(quote.decision==='preview'&&quote.thread===offer.terms&&quote.exact==='quote '+n&&quote.total_usdc===offer.total&&!quote.send&&!quote.pay)
  return {...priced,decision:'preview',difference_usdc:fmt(own-total),thread:quote.thread,exact:quote.exact,withdraw:quote.withdraw,check:quote.check}
 }catch{return hold}
}
export const sample={v:1,network:false,authority:'none',pay:false,sign:false,order:false,grant:false,start:false,apply:false,assigned:null,eligible:null,paid:null,income:null,results:[0,1,2].map(index=>{
 const issue='https://github.com/example/example/issues/'+(index+1)
 return {index,issue,quote_source:issue,quoted_amount:null,quoted_by:'unknown',available_budget:null,payment_verified:false,payer_commitment_url:null,unpaid_policy_url:index?null:'https://github.com/example/example/blob/'+('a'.repeat(40))+'/CONTRIBUTING.md#L3',decision:index?'hold_no_commitment':'skip_unpaid'}
})}
async function stdin(){
 const chunks=[];let total=0
 for await(const b of process.stdin){total+=b.length;a(total<=150000);chunks.push(b)}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))
}
if(import.meta.main){
 let result=hold
 try{
  const [op,...args]=process.argv.slice(2)
  if(op==='check')result=review(await stdin(),args)
  else if(!args.length&&op==='graph')result=graph
  else if(!args.length&&op==='example')result=sample
 }catch{}
 console.log(JSON.stringify(result))
 if(result.decision==='hold')process.exitCode=2
}
