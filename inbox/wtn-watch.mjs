#!/usr/bin/env node
// WTN Entry v1.2.0, d32bd5d8b35d5552c1d81873652300e85c9e7ad2.
// Shared quote, policy and budget functions below.
import a from 'node:assert/strict'
import {readSync} from 'node:fs'
import {createHash} from 'node:crypto'
const shape=(props,required=Object.keys(props))=>({type:'object',properties:props,required,additionalProperties:false})
const issuePattern='^https://github[.]com/[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}/issues/[1-9][0-9]{0,11}$'
const pricePattern='^(?:US\\$|\\$|\\u00a5|USD|CNY|JPY|USDC|EUR|GBP|INR) ?(?:0|[1-9][0-9]{0,11})(?:\\.[0-9]{1,6})?$'
const who=['contributor','project','third_party','unknown']
const maybe=(description,maxLength)=>({type:['string','null'],maxLength,description})
const fields={issue:{type:'string',pattern:issuePattern,maxLength:192},quoted_amount:maybe('Exact price token, with original prefix. Keep ambiguous currency symbols. Use null for a range or an unknown amount.',27),quoted_by:{enum:who},payer_commitment_url:maybe('Exact issue or same-issue comment with task-specific payer terms. Null if missing or unchecked.',240),unpaid_policy_url:maybe('Explicit nonpayment statement in CONTRIBUTING.md at a commit and line in this repository.',320)}
const priceTool={name:'wtn_budget',description:'Before work on a GitHub issue, distinguish the price a contributor requests from a payer commitment. Local routing on supplied evidence only. A link never proves budget or payment. No assignment or payment actions.',inputSchema:shape({tasks:{type:'array',minItems:1,maxItems:50,items:shape(fields,['issue','quoted_amount','quoted_by'])}}),annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}}
const publicIssue=new RegExp(issuePattern),priceToken=new RegExp(pricePattern)
const budgetScope={v:1,network:false,authority:'none',pay:false,sign:false,order:false,grant:false,start:false,apply:false,assigned:null,eligible:null,paid:null,income:null}
export function budget(x){
 keys(x,['tasks'])
 need(Array.isArray(x.tasks)&&x.tasks.length>=1&&x.tasks.length<=50)
 const seen=new Set()
 const results=x.tasks.map((r,index)=>{
  keys(r,Object.keys(fields))
  const {issue,quoted_amount:q,quoted_by,payer_commitment_url:p=null,unpaid_policy_url:u=null}=r
  need(typeof issue==='string'&&issue.length<=192&&publicIssue.test(issue)&&!seen.has(issue.toLowerCase()))
  seen.add(issue.toLowerCase())
  need(who.includes(quoted_by)&&(q===null||typeof q==='string'&&q.length<=27&&priceToken.test(q)))
  const prefix=issue.split('/issues/')[0]+'/blob/'
  need(u===null||typeof u==='string'&&u.startsWith(prefix)&&/^[0-9a-f]{40}\/(?:\.github\/)?CONTRIBUTING\.md#L[1-9][0-9]{0,6}$/.test(u.slice(prefix.length)))
  need(p===null||typeof p==='string'&&(p===issue||p.startsWith(issue+'#')&&/^#issuecomment-[1-9][0-9]{0,19}$/.test(p.slice(issue.length))))
  const decision=u?(p?'review_conflict':'skip_unpaid'):p?(p===issue&&quoted_by!=='project'?'review_conflict':'verify_payer'):'hold_no_commitment'
  return {index,issue,quoted_amount:q,quoted_by,quote_source:issue,payer_commitment_url:p,unpaid_policy_url:u,available_budget:null,payment_verified:false,decision}
 })
 return {...budgetScope,results}
}
function need(ok){if(!ok)throw Error('input')}
function keys(x,allowed){need(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>allowed.includes(k)))}
export function quote(title,role){
 need(typeof title==='string'&&title.length<=512)
 const hits=title.match(/(?:US\$|\$|\u00a5|USD|CNY|JPY|USDC|EUR|GBP|INR) ?[0-9][0-9,.]*/g)||[]
 const quoted_by=/\bproposal\b/i.test(title)&&['NONE','CONTRIBUTOR','FIRST_TIMER','FIRST_TIME_CONTRIBUTOR'].includes(role)?'contributor':'unknown'
 let quoted_amount=null
 if(hits.length===1){
  const t=hits[0],i=title.indexOf(t),s=title.slice(i+t.length)
  if(!/[A-Za-z0-9_]$/.test(title.slice(0,i))&&!/^[A-Za-z0-9_/%]/.test(s)&&!/^\s*(?:[-\u2013\u2014~+]|to\b|or\b|\/)/i.test(s)&&!/^(?:.*\b(?:from|to|up to|between)\s*|.*[0-9]\s*[-\u2013\u2014~+]\s*)$/i.test(title.slice(0,i))&&/^(?:US\$|\$|\u00a5|USD|CNY|JPY|USDC|EUR|GBP|INR) ?(?:0|[1-9][0-9]{0,11})(?:\.[0-9]{1,6})?$/.test(t))quoted_amount=t
 }
 return {quoted_by,quoted_amount}
}
export function policy(body){
 let fenced=false
 for(const [i,l] of body.split(/\r?\n/).entries()){
  if(/^ {0,3}(?:~{3,}|\x60{3,})/.test(l)){fenced=!fenced;continue}
  if(!fenced&&/^We do not pay for contributions(?: and have no bounty program)?\.(?: Please do not open paid proposals\.)?\s*$/i.test(l))return i+1
 }
 return null
}

const safe={v:1,id:'wtn.issue.watch.1',network:false,credentials:false,pay:false,start:false,claim:false,grant:false,post:false,order:false,sign:false,authority:'none',available_budget:null,payment_verified:false}
const cap=2097152
const sum=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const oid=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x)
const ok=x=>typeof x==='string'&&x.length>0&&x.length<=256
const role=x=>['OWNER','MEMBER','COLLABORATOR','CONTRIBUTOR','FIRST_TIMER','FIRST_TIME_CONTRIBUTOR','MANNEQUIN','NONE'].includes(x)
const when=x=>ok(x)&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x)&&new Date(x).toISOString()===x.slice(0,-1)+'.000Z'
const http='https://github.com/'
const choices=['.github/CONTRIBUTING.md','CONTRIBUTING.md']
const names=['title','assignment','labels','status','comments','issue_updated','policy']
export const graph={...safe,runtime:'Node.js 22.18+ with import.meta.main',scope:'One public GitHub repository. One to ten issue URLs. Never fetch comment bodies or infer funding from labels, roles or assignments.',
 commands:{graph:'Offline interface.',request:'Input an array of public issue URLs. Emit one read-only GitHub GraphQL request for an authorized client.',review:'Input {issues,response} for a baseline. Then {checkpoint,response} using the earlier result and a fresh response. Write a checkpoint only after processing all changes.',example:'Offline, synthetic replay of an assignment and same-issue comment.'},
 client:['gh','api','--hostname','github.com','graphql','--input','-'],max_bytes:cap,changes:names,states:['baseline','same','review','hold'],limits:['Only known public issue URLs. Your client sends the repository and issue numbers to GitHub. Keep the raw response local.','All issue signals are metadata. Check exact terms and the issuer separately before deciding. A policy is checked for narrow English wording only.','Five most recent comments per issue. Up to 20 assignees and 30 labels. Earlier edits and changes between observations may be missed. No atomic snapshot or proof of freshness.','A hold has no replacement checkpoint. Keep the prior one. Never start work or pay on these signals.']}
function scope(issues){
 a(Array.isArray(issues)&&issues.length>=1&&issues.length<=10)
 budget({tasks:issues.map(issue=>({issue,quoted_by:'unknown',quoted_amount:null}))})
 const repos=issues.map(s=>s.slice(http.length).split('/issues/'))
 a(repos.every(v=>v[0]===repos[0][0]&&Number(v[1])<=2147483647))
 const [owner,name]=repos[0][0].split('/')
 return {owner,name,slug:repos[0][0],numbers:repos.map(v=>Number(v[1]))}
}
export function request(issues){
 const {owner,name,numbers}=scope(issues)
 const vars=numbers.map((_,i)=>'$n'+i+':Int!')
 const rows=numbers.map((_,i)=>'i'+i+':issue(number:$n'+i+'){id url number state locked updatedAt authorAssociation title assignees(first:20){totalCount nodes{id}} labels(first:30){totalCount nodes{name}} comments(last:5){totalCount nodes{id url updatedAt authorAssociation}}}')
 const paths=choices.map((x,i)=>'p'+i+':object(expression:"HEAD:'+x+'"){__typename ... on Blob{oid byteSize isBinary isTruncated text}}')
 return {query:'query WtnWatch($owner:String!,$name:String!,'+vars.join(',')+'){repository(owner:$owner,name:$name){id nameWithOwner visibility isPrivate isArchived isDisabled defaultBranchRef{target{oid}} '+paths.join(' ')+' '+rows.join(' ')+'}}',variables:{owner,name,...Object.fromEntries(numbers.map((n,i)=>['n'+i,n]))}}
}
function guide(repo,slug){
 const head=repo.defaultBranchRef.target.oid
 a(oid(head))
 for(const [i,f] of choices.entries()){
  const x=repo['p'+i]
  if(x===null)continue
  a(x.__typename==='Blob'&&oid(x.oid)&&x.isBinary===false&&x.isTruncated===false&&typeof x.text==='string'&&x.byteSize<=500000&&Buffer.byteLength(x.text)===x.byteSize)
  const line=policy(x.text)
  return {key:sum([f,x.oid,sum(x.text),line]),path:f,line,source:http+slug+'/blob/'+head+'/'+f+(line?'#L'+line:'')}
 }
 return {key:sum(null),path:null,line:null,source:null}
}
function values(group,cut,pick){
 const {nodes,totalCount}=group
 a(Number.isSafeInteger(totalCount)&&totalCount>=0&&totalCount<=cut&&nodes.length===totalCount)
 const xs=nodes.map(pick);a(xs.every(ok)&&new Set(xs).size===xs.length)
 return xs.sort()
}
function snapshot(response,issues){
 const {slug,numbers}=scope(issues)
 a(response&&typeof response==='object'&&!Object.hasOwn(response,'errors'))
 const repo=response.data.repository
 a(repo.nameWithOwner===slug&&ok(repo.id)&&!repo.isPrivate&&repo.isPrivate===false&&repo.visibility==='PUBLIC'&&repo.isArchived===false&&repo.isDisabled===false)
 const doc=guide(repo,slug),tasks=[],ids=[],facts=[],records=[]
 for(const [k,u]of issues.entries()){
  const x=repo['i'+k]
  a(x.url===u&&x.number===numbers[k]&&ok(x.id)&&when(x.updatedAt)&&['OPEN','CLOSED'].includes(x.state)&&typeof x.locked==='boolean'&&role(x.authorAssociation))
  ids.push(x.id)
  const q=quote(x.title,x.authorAssociation)
  const assignees=values(x.assignees,20,v=>v.id),labels=values(x.labels,30,v=>v.name)
  const n=x.comments.totalCount,rows=x.comments.nodes
  a(Number.isSafeInteger(n)&&n>=0&&Array.isArray(rows)&&rows.length===Math.min(n,5))
  const urls=new Set(),meta=rows.map(v=>{
   a(ok(v.id)&&ok(v.url)&&v.url.startsWith(u+'#')&&/^#issuecomment-[1-9][0-9]{0,19}$/.test(v.url.slice(u.length)))
   a(when(v.updatedAt)&&role(v.authorAssociation)&&!urls.has(v.url));urls.add(v.url)
   return [v.id,v.updatedAt,v.authorAssociation,v.url]
  })
  a.equal(new Set(meta.map(y=>y[0])).size,meta.length)
  const review_links=meta.filter(y=>['OWNER','MEMBER','COLLABORATOR'].includes(y[2])).map(y=>y[3])
  tasks.push({issue:u,...q,payer_commitment_url:null,unpaid_policy_url:doc.line?doc.source:null})
  facts.push([[x.title,x.authorAssociation],assignees,labels,[x.state,x.locked],[n,meta],x.updatedAt,doc.key].map(sum))
  records.push({issue:u,...q,state:x.state,locked:x.locked,assigned:assignees.length,labels:labels.length,comments:n,review_links,older_comments:n>5})
 }
 const result=budget({tasks}).results
 const rows=records.map((v,i)=>({...v,policy_route:result[i].decision,review:v.state==='CLOSED'?'closed':v.locked?'locked':v.assigned?'assignment':v.review_links.length?'check_issuer':v.comments?'check_discussion':'no_discussion',available_budget:null,payment_verified:false}))
 return {rows,policy:doc,checkpoint:{v:1,issues,identities:sum([repo.id,ids]),facts}}
}
export function review(x){
 const warm=Object.hasOwn(x,'checkpoint')
 a.deepEqual(Object.keys(x).sort(),warm?['checkpoint','response']:['issues','response'])
 const prev=x.checkpoint,issues=warm?prev.issues:x.issues
 const {rows,policy,checkpoint}=snapshot(x.response,issues)
 if(warm){
  a.deepEqual(Object.keys(prev).sort(),['facts','identities','issues','v'])
  a(prev.v===1&&prev.identities===checkpoint.identities&&Array.isArray(prev.facts)&&prev.facts.length===rows.length)
  a(prev.facts.every(v=>Array.isArray(v)&&v.length===names.length&&v.every(digest)))
 }
 const changes=[]
 if(warm)for(const [i,record]of checkpoint.facts.entries()){
  const fields=names.filter((_,n)=>record[n]!==prev.facts[i][n])
  if(fields.length)changes.push({index:i,fields})
 }
 const state=!warm?'baseline':changes.length?'review':'same'
 return {...safe,state,policy,changes,items:warm?changes.map(c=>rows[c.index]):rows,checkpoint}
}
export function example(){
 const issue='https://github.com/example/example/issues/10',repo={id:'R1',nameWithOwner:'example/example',visibility:'PUBLIC',isPrivate:false,isArchived:false,isDisabled:false,defaultBranchRef:{target:{oid:'a'.repeat(40)}},p0:null,p1:null}
 const at='2026-12-01T00:00:00Z',empty={totalCount:0,nodes:[]}
 repo.i0={id:'I1',url:issue,number:10,state:'OPEN',locked:false,updatedAt:at,title:'US$50 proposal',authorAssociation:'NONE',assignees:empty,labels:empty,comments:empty}
 const response={data:{repository:repo}}
 const prior=review({issues:[issue],response})
 repo.i0.assignees={totalCount:1,nodes:[{id:'U1'}]}
 repo.i0.comments={totalCount:1,nodes:[{id:'C1',url:issue+'#issuecomment-42',updatedAt:at,authorAssociation:'OWNER'}]}
 const next=review({checkpoint:prior.checkpoint,response})
 return {...safe,synthetic:true,first:prior.items,change:next.changes,recheck:next.items,again:review({checkpoint:next.checkpoint,response}).state}
}
function input(){
 const b=Buffer.alloc(cap+1);let n=0
 while(n<b.length){const k=readSync(0,b,n,b.length-n,null);if(!k)break;n+=k}
 a(n<=cap)
 const s=new TextDecoder('utf8',{fatal:true}).decode(b.subarray(0,n))
 return JSON.parse(s)
}
if(import.meta.main===undefined)throw Error('Requires import.meta.main')
if(import.meta.main)try{
 const [cmd,...args]=process.argv.slice(2);a(!args.length)
 const x=cmd==='graph'?graph:cmd==='example'?example():cmd==='request'?request(input()):cmd==='review'?review(input()):null
 a(x);console.log(JSON.stringify(x))
}catch{console.log(JSON.stringify({...safe,state:'hold',checkpoint:null,changes:null,reason:'incomplete_input_or_scope'}));process.exitCode=2}
