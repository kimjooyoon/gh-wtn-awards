#!/usr/bin/env node
import a from 'node:assert/strict'

const flags={v:1,network:false,authority:'none',pay:false,sign:false,start:false,apply:false,grant:false,order:false,checkout:false,available_budget:null,funded:null,paid:null,verified_income:null}
const triggers=['on_delivery','on_acceptance','on_merge']
const policies=['no_paid_proposals','allowed','unknown']
const kinds=['task_offer','profile','donation']
const fields=['kind','issue','terms','date','payer','payee','acceptor','deliverable','price','trigger']
export const graph={...flags,id:'wtn.sponsor.1',commands:['graph','check'],input:{project:'One WTN Entry budget result with decision skip_unpaid.',policy:policies,offers:{items:fields,kind:kinds,trigger:triggers,deliverable:['reproduction_report','pull_request'],limit:20}},rules:['Caller-supplied public evidence only. No URLs are followed. Use role aliases for parties.','The project decision stays independent. A project nonpayment policy alone says nothing about paid proposals.','A dated, task-specific outside offer names the parties, deliverable, price, acceptor and event. Offered describes supplied terms only.','Merge needs an upstream decision. Unclear terms stay unresolved. No authorization to start, apply, pay or contact anyone.']}
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const matches=(s,re,n)=>typeof s==='string'&&s.length>0&&s.length<=n&&re.test(s)
const code=x=>matches(x,/^[A-Za-z0-9_][A-Za-z0-9._-]*$/,64)
const date=d=>matches(d,/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,10)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
const link=x=>matches(x,/^https:\/\/[A-Za-z0-9-]+(?:[.][A-Za-z0-9-]+)+\/[A-Za-z0-9][A-Za-z0-9._/#-]*$/,300)
const amount=x=>matches(x,/^(?:[A-Z]{2,6} |[A-Z]{0,3}\$)(?:0|[1-9][0-9]{0,13})(?:[.][0-9]{1,6})?$/,28)&&/[1-9]/.test(x)
function classify(x,index,p,policy){
 a(obj(x)&&Object.keys(x).every(k=>fields.includes(k))&&kinds.includes(x.kind))
 const result=(offer,route)=>({index,offer,route,available_budget:null,funded:null,paid:null})
 if(x.kind!=='task_offer')return result('no_task_terms','hold')
 if(!['reproduction_report','pull_request'].includes(x.deliverable)||x.issue!==p.issue||!link(x.terms)||!date(x.date)||!amount(x.price)||!triggers.includes(x.trigger)||
     ![x.payer,x.payee,x.acceptor,x.deliverable].every(code)||x.payer.toLowerCase()===x.payee.toLowerCase())return result('incomplete','hold')
 const upstream=x.trigger==='on_merge'||x.deliverable==='pull_request'
 const route=upstream&&policy!=='allowed'?(policy==='no_paid_proposals'?'skip_upstream':'check_upstream_policy'):
     x.trigger==='on_merge'?'review_merge_dependency':x.trigger==='on_delivery'?'review_delivery':'review_acceptance'
 return {...result('offered',route),payer:x.payer,payee:x.payee,acceptor:x.acceptor,deliverable:x.deliverable,price:x.price,trigger:x.trigger,requires_merge:x.trigger==='on_merge',upstream_required:upstream}
}
export function check(input){
 a(obj(input)&&Object.keys(input).every(k=>['project','policy','offers'].includes(k)))
 const {project:p,policy,offers}=input
 a(obj(p)&&p.decision==='skip_unpaid'&&p.available_budget===null&&p.payment_verified===false&&p.payer_commitment_url===null)
 a(matches(p.issue,/^https:\/\/github[.]com\/[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+\/issues\/[1-9][0-9]*$/,192))
 a(link(p.unpaid_policy_url)&&p.unpaid_policy_url.startsWith(p.issue.split('/issues/')[0]+'/blob/'))
 a(policies.includes(policy)&&Array.isArray(offers)&&offers.length>0&&offers.length<=20)
 return {...flags,project_decision:p.decision,policy,results:offers.map((x,i)=>classify(x,i,p,policy))}
}
async function read(){
 let n=0;const chunks=[]
 for await(const c of process.stdin){n+=c.length;a(n<=65536);chunks.push(c)}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))
}
import {createHash} from 'node:crypto'
const schema={...flags,v:2,id:'wtn.payer.terms.1',derived:true,send:false,submit:false,assignment:null,identity_verified:null,automatic:false}
const own=(x,k)=>Object.hasOwn(x,k)
const keys=(x,names)=>obj(x)&&Object.keys(x).every(k=>names.includes(k))
const time=x=>typeof x==='string'&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x.slice(0,-1)+'.000Z'
const alias=x=>code(x)&&/^[a-z][a-z0-9_-]{0,47}$/.test(x)
const positive=x=>matches(x,/^(?:[A-Z]{2,6} |[A-Z]{0,3}\$)(?:0|[1-9][0-9]{0,13})(?:[.][0-9]{1,6})?$/,28)&&/[1-9]/.test(x)
const price=x=>{
 if(!positive(x))return null
 const [,unit,n,f='']=/^([A-Z]{2,6} |[A-Z]{0,3}\$)(\d+)(?:\.(\d+))?$/.exec(x)
 return {unit,minor:BigInt(n+f.padEnd(6,'0'))}
}
function relation(ask,offered){
 const x=price(ask),y=price(offered)
 if(!x||!y||x.unit!==y.unit||x.unit==='$')return 'unknown'
 return x.minor===y.minor?'equal':x.minor>y.minor?'below':'above'
}
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const urlTask=/^https:\/\/github\.com\/[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}\/issues\/[1-9]\d{0,11}$/
const proof=(url,issue)=>typeof url==='string'&&url.startsWith(issue)&&(/^#issuecomment-[1-9]\d{0,17}$/.test(url.slice(issue.length))||url===issue)
function policySource(url,issue){
 const prefix=issue.split('/issues/')[0]+'/blob/'
 return typeof url==='string'&&url.startsWith(prefix)&&/^[a-f0-9]{40}\/(?:\.github\/|docs\/)?CONTRIBUTING\.md#L[1-9]\d{0,5}$/.test(url.slice(prefix.length))
}
const gates=['payer','amount','acceptance','expires_at']
const roles=['contributor','project','third_party','unknown']
const present=x=>x!==null&&x!==undefined
const goodAcceptance=x=>keys(x,['by','event','criterion'])&&alias(x.by)&&['merge','signoff','test_pass','delivery'].includes(x.event)&&alias(x.criterion)
export function terms(input){
 a(keys(input,['as_of','project','proposer','policy','policy_source','scope','evidence']))
 const {as_of:at,project:p,proposer,policy,scope,evidence:e}=input
 a(time(at)&&alias(proposer)&&policies.includes(policy)&&['paid_proposal','external_report'].includes(scope))
 a(obj(p)&&typeof p.issue==='string'&&urlTask.test(p.issue)&&p.quote_source===p.issue&&roles.includes(p.quoted_by))
 a(p.available_budget===null&&p.payment_verified===false&&(p.quoted_amount===null||positive(p.quoted_amount)))
 a(p.unpaid_policy_url===null||policySource(p.unpaid_policy_url,p.issue))
 a(p.payer_commitment_url===null||proof(p.payer_commitment_url,p.issue))
 const legacy=p.unpaid_policy_url?(p.payer_commitment_url?'review_conflict':'skip_unpaid'):(p.payer_commitment_url?'verify_payer':'hold_no_commitment')
 a(p.decision===legacy)
 a(policy==='unknown'?input.policy_source===null:policySource(input.policy_source,p.issue))
 a(policy!=='no_paid_proposals'||p.unpaid_policy_url===input.policy_source)
 a(keys(e,['kind','issue','scope','source','seen_at','payer','amount','acceptance','expires_at','withdrawn_at']))
 a(['none','reaction','commitment'].includes(e.kind))
 const recorded=e.kind!=='none'
 if(!recorded)a(Object.keys(e).length===1)
 else{
  a(e.issue===p.issue&&e.scope===scope&&time(e.seen_at)&&e.seen_at<=at)
  a(proof(e.source,p.issue))
  if(e.kind==='commitment')a(e.source!==p.issue&&p.payer_commitment_url===e.source)
  if(e.kind==='reaction')a(!p.payer_commitment_url)
  if(present(e.withdrawn_at))a(time(e.withdrawn_at)&&e.withdrawn_at>=e.seen_at&&e.withdrawn_at<=at)
 }
 if(e.kind!=='commitment')a(!gates.some(k=>own(e,k))&&!own(e,'withdrawn_at'))
 const missing=gates.filter(k=>!present(e[k])),issues=[]
 if(present(e.payer)&&(!alias(e.payer)||e.payer===proposer))issues.push('payer_not_distinct')
 if(present(e.amount)&&!positive(e.amount))issues.push('invalid_amount')
 if(present(e.acceptance)&&!goodAcceptance(e.acceptance))issues.push('invalid_acceptance')
 if(present(e.expires_at)&&(!time(e.expires_at)||e.expires_at<=e.seen_at))issues.push('invalid_expiry')
 if(scope==='external_report'&&e.acceptance?.event==='merge')issues.push('project_action_required')
 const state=e.kind!=='commitment'?e.kind:present(e.withdrawn_at)?'withdrawn':issues.length?'invalid':time(e.expires_at)&&at>=e.expires_at?'expired':missing.length?'incomplete':'current'
 const denied=scope==='paid_proposal'&&policy==='no_paid_proposals'
 const unknown=scope==='paid_proposal'&&policy==='unknown'
 let decision='seek_evidence',reason='missing_commitment'
 if(denied){decision='skip_policy';reason='paid_proposals_forbidden'}
 else if(state==='expired'||state==='withdrawn'){decision='skip_inactive';reason=state}
 else if(state==='reaction')reason='reaction_only'
 else if(state==='invalid')reason=issues[0]
 else if(state==='incomplete')reason='missing_fields'
 else if(unknown)reason='check_policy'
 else if(state==='current'){decision='queue_review';reason=scope==='external_report'?'separate_report_only':'terms_present'}
 return {...schema,as_of:at,decision,reason,project_decision:p.decision,policy,scope,requested_price:p.quoted_amount,requested_by:p.quoted_by,payer_state:state,missing,issues,amount_as_stated:e.kind==='commitment'&&positive(e.amount)?e.amount:null,relative_to_ask:relation(p.quoted_amount,e.amount),source_record_sha256:hash(input),requires:['verify_source','verify_distinct_parties','verify_current_policy','verify_funding','separate_authorization']}
}
const task='https://github.com/example/example/issues/7',source=task+'#issuecomment-11'
export const example={as_of:'2026-12-28T10:00:00Z',project:{index:0,issue:task,quote_source:task,quoted_by:'contributor',quoted_amount:'US$50',payer_commitment_url:source,unpaid_policy_url:null,available_budget:null,payment_verified:false,decision:'verify_payer'},proposer:'worker',policy:'allowed',policy_source:'https://github.com/example/example/blob/'+('b'.repeat(40))+'/CONTRIBUTING.md#L4',scope:'paid_proposal',evidence:{kind:'commitment',source,scope:'paid_proposal',issue:task,seen_at:'2026-12-28T09:00:00Z',payer:'sponsor',amount:'US$30',acceptance:{by:'maintainer',event:'merge',criterion:'accepted_pr'},expires_at:'2026-12-28T11:00:00Z'}}
export const current={...graph,commands:[...graph.commands,'example','terms','offer'],extension:{id:schema.id,commands:{example:'Synthetic public proposal. Pipe into terms.',terms:'Stdin JSON with one original wtn_budget result, your normalized evidence and UTC observation time. Caller-supplied terms only.',offer:'Optional public issue review. Never sends any messages.'},fields:gates,provenance:'The digest covers JSON.stringify(input) in supplied key order. Preserve the original record independently. Anchor any known proposal policy to a repository CONTRIBUTING line at an exact commit. No identity, commitment or escrow is certified.',scope:['paid_proposal','external_report'],times:'UTC seconds only. Use an explicit observation time. Expiry is exclusive. A withdrawn offer stays inactive.',policy:'A ban on paid proposals blocks project work even with a sponsor. Nonpayment alone cannot establish a ban. Mark uncertain policies unknown. An outside report must be independent of any project action.',amount:'Keep the exact unit and amount. Compare only identical unambiguous prefixes with up to six decimals. Do not infer an exchange rate or change a budget.',authority:'queue_review means assess a candidate only. No order, acceptance, funding, payment, permission to work, automatic assignment or contact. check retains the original structural test with no expiry assessment.'}}
export const offer={...schema,nonbinding:true,optional:true,price_total:'1',unit:'USDC',batch:[1,10],thread:'https://github.com/kimjooyoon/wtn-agent-plugins/issues/2',signal:'quote N',withdraw:'withdraw',rules:['Recheck live terms. A public reply exposes the account. Do not include work data.','Obtain separate permission to post. Separate agreement before work. No funding guarantee.']}
if(import.meta.main){
 try{
  const [cmd,...rest]=process.argv.slice(2)
  a(current.commands.includes(cmd)&&rest.length===0)
  const x=cmd==='graph'?current:cmd==='example'?example:cmd==='offer'?offer:cmd==='check'?check(await read()):terms(await read())
  console.log(JSON.stringify(x))
 }catch{console.log(JSON.stringify({...schema,decision:'hold',reason:'input_mismatch'}));process.exitCode=2}
}
