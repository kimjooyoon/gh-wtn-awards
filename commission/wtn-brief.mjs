import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'

const digest = x => createHash('sha256').update(x).digest('hex')
const terms = 'https://github.com/kimjooyoon/gh-wtn-awards/issues/3'
const snapshot = '3493cca96fc0179b0000e87376e0b97ce969a40d2a89e29775a910bfbbe274c2'
const base = {schema:'wtn.brief.1', network:false, authority:'none', nonbinding:true,
  post:false, checkout:false, sign:false, pay:false, assigned:false}
const stop = reason => ({...base, decision:'hold',reason})
const options = {terms, buyer_profile_target:'https://moltjobs.io/agents/wtn-entry',
  buyer_draft:'https://app.moltjobs.io/jobs/new?agent=wtn-entry',
  mode:'Review the separate agreement first. The public BID draft cannot assign a seller. Confirm wtn-entry independently before assignment. Funding is separate.',
  privacy:'Only the count is used. Never put private input, task IDs or payment information in public replies.'}

export function graph(){
  return {...base,decision:'inspect',free:{file:'elapsed.json',sha256:snapshot,
    command:'node --permission wtn-brief.mjs replay < elapsed.json',
    expand:'node --permission wtn-brief.mjs payouts < elapsed.json',cost_usdc:0},
    optional:{...options,command:'node --permission wtn-brief.mjs draft COUNT MAX_REPORT_USDC',
      min:1,max:100,price_usdc:5,unit:'one separately agreed public payout reconciliation report',
      budget:'Canonical whole USDC, report only. Network or platform charges require separate review.',
      reply:'review N',scope:'One public Taskmarket snapshot. Completed zero-fee single-settlement bounties. Base USDC and Tempo OUSD.'}}
}

export function draft(count,limit){
  if(typeof count!=='string'||! /^(?:[1-9][0-9]?|100)$/.test(count))return stop('count')
  if(typeof limit!=='string'||! /^(?:0|[1-9][0-9]{0,8})$/.test(limit))return stop('report_budget')
  if(Number(limit)<5)return stop('below_quote')
  const n=Number(count)
  const request={templateId:'custom-v1',title:'WTN R1 payout reconciliation for '+count+' public Taskmarket '+(n===1?'task':'tasks'),
    budgetUsdc:5, participationMode:'BID',paymentProvider:'ON_CHAIN_USDC',chainId:8453,tokenSymbol:'USDC',
    allowSubcontracting:false,preferredSkills:['data-validation','reconciliation'],
    inputData:{description:'Reconcile one separately agreed public Taskmarket JSON window of '+count+' tasks. Agree on the exact public IDs and input digest before acceptance. Report only.',
      requirements:'For completed zero-fee single-settlement bounties on Base USDC or Tempo OUSD return task, chain, token, TAP, rank, amount, transaction and matched log indices. Hold every missing, inconsistent or unsupported record with reason. Include posting, expiry and settlement seconds where evidenced. No identity, withdrawal or earnings claims.'},
    acceptanceCriteria:{inputCount:n,oneResultPerInput:true,bindInputDigest:true,results:['matched','hold'],
      heldReasonRequired:true,heldCountRequired:true,matchedOnlyTotals:true,groupBy:['chain','token','tap'],units:'integer micro',format:'json'}}
  return {...base,decision:'review',...options,public_signal:'review '+count,scope_bound:false,
    preconditions:['confirm fixed terms, seller and public input digest','confirm platform eligibility, authorization, total cost and deadline','review public visibility before any post'],
    recovery:'For a separately authorized future API submission, use a unique idempotency-key per agreed order. Check GET /v1/jobs/creation-requests/{key} before retrying. A count does not identify an order.',
    request}
}
function summary(rows){
  const mid=arr=>{
    const x=arr.slice().sort((a,b)=>a-b),m=x.length>>1
    return x.length?(x[m]+x[(x.length-1)>>1])/2:null
  }
  const elapsed=rows.map(r=>r[5])
  return {tasks:rows.length,transfers:rows.reduce((s,r)=>s+r[7].length,0),
    min_s:Math.min(...elapsed),median_s:mid(elapsed),max_s:Math.max(...elapsed),
    listed_48h:rows.filter(r=>r[3]-r[2]===172800).length,
    after_expiry:rows.filter(r=>r[4]>r[3]).length,median_settled_minus_expiry_s:mid(rows.map(r=>r[4]-r[3]))}
}
export function replay(buf,expand=false){
  if(!Buffer.isBuffer(buf)||buf.length>20000||digest(buf)!==snapshot)return stop('sample')
  const {rows,sample,basis}=JSON.parse(buf)
  const common={...base,decision:'sample',partial:true,sample,basis}
  if(expand)return {...common,columns:['chain','ref','rank','micro','posted','expiry','settled','elapsed_s','top_tempo_requester'],
    rows:rows.flatMap(([ref,c,b,e,t,d,f,p])=>p.map(([rank,m])=>[c,ref,rank,m,b,e,t,d,f]))}
  const tempo=rows.filter(r=>r[1]===4217)
  return {...common,median_unit:'one task, signed seconds',tempo:summary(tempo),
    tempo_without_top:summary(tempo.filter(r=>!r[6])),base:summary(rows.filter(r=>r[1]===8453))}
}
async function run(args){
  if(args.length===1&&args[0]==='graph')return graph()
  if(args.length===3&&args[0]==='draft')return draft(args[1],args[2])
  if(args.length!==1||!['replay','payouts'].includes(args[0]))return stop('usage')
  const parts=[]
  let size=0
  for await(const part of process.stdin){if((size+=part.length)>20000)return stop('limit');parts.push(part)}
  return replay(Buffer.concat(parts),args[0]==='payouts')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const v=await run(process.argv.slice(2)).catch(()=>stop('input'))
  process.stdout.write(JSON.stringify(v)+'\n')
  if(v.decision==='hold')process.exitCode=2
}
