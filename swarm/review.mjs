#!/usr/bin/env node
import {createHash} from 'node:crypto'
import {readFileSync,realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import a from 'node:assert/strict'
const guard={schema:'wtn.swarm.1',authority:'none',network:false,execute_remote:false,login:false,post:false,claim:false,send:false,start:false,order:false,checkout:false,pay:false,sign:false,credit:0,eligible:null,funding:null,net_krw:null}
const digest=b=>createHash('sha256').update(b).digest('hex')
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const own=(x,k)=>Object.hasOwn(x,k)
const equal=(a,b,k)=>own(a,k)===own(b,k)&&a[k]===b[k]
const fields=['checkedAt','freshness','permission','sourcePlatform','currency','rewardType']
const base='https://raw.githubusercontent.com/kimjooyoon/gh-wtn-work/0fcbf1706b154e6abab2f4f9b97063491f02c944/'
const deps={'wtn.work.mjs':'dcaffe422cfc81647e37f6c2ca15613b5a43f424cbd37fdf1b4b47b9c9fabdf1','wtn.work.batch.mjs':'5ceb0a40350f25b1dd3b1ba9e8468f5e5cc9dc5c1795d21b71a4d87f25ee6960'}
const gh=/^https:\/\/github\.com\/[a-zA-Z\d][a-zA-Z\d-]{0,38}\/(?!\.{1,2}\/)[a-zA-Z\d_.-]{1,100}\/issues\/[1-9]\d{0,8}$/
const url='https://github.com/example/example/issues/1'
const row={id:'example1',status:'open',paidBy:'source',bounty:{reward:'10 USD',sourceUrl:url,status:'open',deadline:null}}
export const example={rest:{bounties:[{...row,bounty:{...row.bounty,checkedAt:'2026-12-01T00:00:00Z',freshness:'stale',permission:'unknown',sourcePlatform:'GitHub',currency:null,rewardType:null}}]},remote:{bounties:[row]}}
export const graph={...guard,runtime:'Node 22.18+',trace:{name:'wtn-trace.mjs',url:'https://github.com/kimjooyoon/gh-wtn-work/releases/download/v1.1.0/wtn-trace.mjs',sha256:'b50bab3069abedd56c3435be6ca1a972fe24a2b5e273ed30c4d53b71c7fe2b29',only_for:['prepare','decide']},commands:{prepare:'stdin {rest,links?}. Supply verified links as {source_url,canonical_url} pairs. Inspect urls and query locally. Use only public destinations you select. Send just {query} with your own permitted GitHub client.',decide:'stdin {rest,links?,response} for the same query. Retain listing indexes and payer context. Review every external offer separately. No automatic approval.',example:'Offline pair with six missing fields.',compare:'stdin {rest,remote}. Each page contains bounties. Use result.structuredContent.data from list_bounties as remote. Exact identity join, no fallback by position.',screen:'stdin one REST page. Classify payer and freshness. Return public GitHub issue URLs separately for explicit selection.',request:'stdin selected public GitHub issue URLs as an array. Output one existing WTN Work GraphQL query. No automatic invocation.',review:'stdin {urls,response}. Keep the original query order and entire response including errors. Only explicitly mapped NOT_FOUND nulls can be isolated.',offer:'Optional public GitHub issue review terms. No contact.'},source:'https://agentswarm.space/api/bounties',reference:'https://agentswarm.space/api.md',fields,dependencies:{only_for:['request','review','prepare','decide'],same_directory:Object.entries(deps).map(([name,sha256])=>({name,sha256,url:base+name}))},limits:['Public metadata only. No row authorizes work. Do not infer payment or agent permission from open status, amount or freshness.','Site credits cannot be withdrawn. Check the task body and current reservation before work. External offers require the original source rules.','Responses are supplied by the caller. Request aliases identify a URL list, not authenticity, age or completeness beyond the selected rows. Keep offers distinct.','Unavailable rows may be inaccessible. Never infer deletion, ownership or fraud. Retry separately from a trusted client. No automatic retry.']}
export const offer={...guard,optional:true,nonbinding:true,service:'Review 1 to 10 public GitHub bounty links for eligibility terms, stated payer and evidence conflicts.',total_usdc:'1',terms:'https://github.com/kimjooyoon/wtn-agent-plugins/issues/2',format:'quote N',withdraw:'withdraw',public_handle:true,conditions:['Confirm live terms. No links or work details in a public request. Separate permission to post and separate agreement required. No payment guarantee.'],other_trials:'https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/1335e693e7073903cd51129594b43fa9e4234df7/feed/entry.json'}
function page(x){
 a(obj(x)&&Array.isArray(x.bounties)&&x.bounties.length<=100)
 const result=new Map()
 for(const r of x.bounties){
  a(obj(r)&&obj(r.bounty)&&typeof r.id==='string'&&/^[\w-]{1,100}$/.test(r.id)&&!result.has(r.id))
  a(['source','escrow','shared','poster'].includes(r.paidBy))
  a(typeof r.status==='string'&&typeof r.bounty.status==='string'&&typeof r.bounty.reward==='string')
  a(r.paidBy==='source'?typeof r.bounty.sourceUrl==='string'&&r.bounty.sourceUrl.startsWith('https://'):r.bounty.sourceUrl==null)
  if(r.source!=null)a(r.source.url===r.bounty.sourceUrl)
  for(const f of fields)if(own(r.bounty,f))a(r.bounty[f]===null||typeof r.bounty[f]==='string'&&r.bounty[f].length<=96)
  result.set(r.id,r)
 }
 return result
}
export function compare({rest,remote}){
 const left=page(rest),right=page(remote)
 a(left.size>0&&left.size===right.size)
 const losses=Object.fromEntries(fields.map(f=>[f,0])),changes={...losses}
 let different=0,external=0,stale=0,missed_stale=0,unknown=0,missed_unknown=0
 const rows=[]
 let i=0
 for(const [id,t]of left){
  const r=right.get(id)
  a(r&&t.status===r.status&&t.paidBy===r.paidBy&&['sourceUrl','reward','status','deadline'].every(k=>equal(t.bounty,r.bounty,k)))
  const b=t.bounty,q=r.bounty
  if(t.paidBy==='source')external++
  if(b.freshness==='stale'){stale++;if(!own(q,'freshness'))missed_stale++}
  if(b.permission==='unknown'){unknown++;if(!own(q,'permission'))missed_unknown++}
  const lost=[],changed=[]
  for(const f of fields)if(!equal(b,q,f)){
   if(!own(q,f)){losses[f]++;lost.push(f)}
   else{changes[f]++;changed.push(f)}
  }
  if(lost.length||changed.length){different++;rows.push({i,lost,changed})}
  i++
 }
 return {...guard,decision:different?'hold':'same_fields',count:left.size,external,stale,missed_stale,unknown,missed_unknown,different,losses,changes,rows}
}
export function screen(x){
 const p=page(x),counts={},rows=[],urls=[]
 for(const t of p.values()){
  const b=t.bounty,src=b.sourceUrl
  let code='poster_review',index=null
  if(t.status!=='open'||b.status!=='open')code='not_open'
  else if(t.paidBy==='source'){
   const ok=['GitHub',null,undefined].includes(b.sourcePlatform)&&['GitHub',null,undefined].includes(t.source?.platform)
   if(ok&&gh.test(src))index=urls.push(src)-1
   code=b.freshness==='stale'?'stale':b.freshness!=='verified'||typeof b.checkedAt!=='string'||!Number.isFinite(Date.parse(b.checkedAt))?'unverified':!b.permission||b.permission==='unknown'?'permission_unknown':'source_review'
  }else if(t.paidBy==='escrow'||t.paidBy==='shared')code='site_credit'
  counts[code]=(counts[code]||0)+1
  rows.push({i:rows.length,code,index})
 }
 return {...guard,decision:'inspect_only',input:p.size,counts,rows,urls}
}
let client
async function work(){
 if(!client){
  for(const [n,h]of Object.entries(deps)){
   const f=fileURLToPath(new URL(n,import.meta.url))
   a(realpathSync(f)===f&&digest(readFileSync(f))===h)
  }
  client=await import('./wtn.work.batch.mjs')
 }
 return client
}
function structure(batch,urls){
 const {query}=batch.request(urls)
 const keys=[...query.matchAll(/\b(r\d+_[a-f0-9]{24}):repository\(owner:"([^"]+)",name:"([^"]+)"\)/g)]
 const groups=new Map(keys.map(([,alias,o,n])=>[o+'/'+n,{alias,ids:new Set()}]))
 a(groups.size===keys.length)
 const rows=urls.map(s=>{
  a(gh.test(s))
  const u=s.toLowerCase().split('/'),group=groups.get(u[3]+'/'+u[4]),child='i'+u[6]
  a(group);group.ids.add(child)
  return [group.alias,child]
 })
 return {groups,rows}
}
export async function review({urls,response}){
 const batch=await work(),{groups,rows}=structure(batch,urls),data=response?.data,errors=response?.errors??[]
 a(obj(response)&&obj(data)&&(!own(response,'errors')||Array.isArray(response.errors))&&errors.length<=urls.length)
 const aliases=new Set([...groups.values()].map(q=>q.alias))
 a(Object.keys(data).every(k=>aliases.has(k)||k==='rateLimit'))
 const omitted=new Set()
 for(const e of errors){
  a(obj(e)&&e.type==='NOT_FOUND'&&Array.isArray(e.path)&&[1,2].includes(e.path.length))
  const [r,i]=e.path
  a(aliases.has(r)&&own(data,r))
  if(e.path.length===1)a(data[r]===null)
  else a(typeof i==='string'&&rows.some(([x,y])=>x===r&&y===i)&&obj(data[r])&&own(data[r],i)&&data[r][i]===null)
  const k=e.path.join('.')
  a(!omitted.has(k));omitted.add(k)
 }
 for(const {alias,ids} of groups.values()){
  a(own(data,alias))
  if(omitted.has(alias))continue
  const g=data[alias]
  a(obj(g)&&typeof g.nameWithOwner==='string'&&g.isPrivate===false&&typeof g.isArchived==='boolean'&&typeof g.isDisabled==='boolean')
  a(Object.keys(g).every(k=>ids.has(k)||['nameWithOwner','isPrivate','isArchived','isDisabled'].includes(k)))
  for(const i of ids)a(own(g,i)&&((g[i]===null&&omitted.has(alias+'.'+i))||obj(g[i])))
 }
 const ok=[],held=[],results=[]
 for(const [n,[r,i]]of rows.entries()){
  if(omitted.has(r)||omitted.has(r+'.'+i)){
   held.push(n);results.push({i:n,decision:'hold',reason:'unavailable'})
  }else ok.push(n)
 }
 if(ok.length){
  const subset=ok.map(i=>urls[i]),mapped=structure(batch,subset).rows,part={}
  for(const [j,[r]]of mapped.entries()){
   const record=data[rows[ok[j]][0]]
   if(own(part,r))a(part[r]===record)
   else part[r]=record
  }
  const clean=batch.review({urls:subset,response:{data:part}})
  a(clean.decision==='review_only'&&clean.input===ok.length&&clean.results.length===ok.length)
  for(const item of clean.results){
   const i=ok[item.i]
   a(item.canonical.toLowerCase()===urls[i].toLowerCase().replace('/issues/','/'+(item.code===3?'pull':'issues')+'/'))
   results.push({...item,i,first:ok[item.first]})
  }
 }
 results.sort((x,y)=>x.i-y.i)
 const counts={}
 for(const x of results)counts[x.decision]=(counts[x.decision]||0)+1
 return {...guard,decision:!ok.length?'hold':held.length?'partial':'review_only',input:rows.length,readable:ok.length,unavailable:held.length,mapped_errors:omitted.size,counts,results}
}
async function plan({rest,links=[]}){
 const s=screen(rest)
 a(Array.isArray(links)&&links.length<=100&&s.urls.length)
 const file=fileURLToPath(new URL('wtn-trace.mjs',import.meta.url))
 a(realpathSync(file)===file&&digest(readFileSync(file))===graph.trace.sha256)
 const {trace}=await import('./wtn-trace.mjs')
 const records=s.urls.map(u=>({source_url:u,canonical_url:u}))
 const t=trace({records,links})
 a(t.decision==='review'&&t.groups.length>0&&t.groups.length<=100)
 const used=new Set(t.rows.flatMap(r=>r.path).map(u=>u.toLowerCase()))
 for(const r of links)a(used.has(r.source_url.toLowerCase())&&used.has(r.canonical_url.toLowerCase()))
 const urls=t.groups.map(g=>g.terminal),map=[]
 t.groups.forEach((g,i)=>g.indices.forEach(j=>{map[j]=i}))
 return {s,t,urls,map}
}
export async function prepare(input){
 const {s,t,urls}=await plan(input)
 return {...guard,decision:'inspect_query',input:s.input,links:s.urls.length,destinations:urls.length,urls,query:(await work()).request(urls).query}
}
export async function decide(input){
 const {s,t,urls,map}=await plan(input)
 const checked=await review({urls,response:input.response})
 const rows=[],counts={}
 for(const {i,code,index} of s.rows){
  let reason=code
  const target=index===null?null:map[index],item=target===null?null:checked.results[target]
  if(item)reason=item.decision==='hold'?'source_unavailable':item.decision!=='review_terms'?item.decision:item.flags.length?'check_flags':'check_terms'
  counts[reason]=(counts[reason]||0)+1
  rows.push({i,listing:code,target,reason,flags:item?.flags??[],hops:index===null?null:t.rows[index].path.length-1})
 }
 return {...guard,decision:checked.decision,input:s.input,links:s.urls.length,destinations:urls.length,readable:checked.readable,unavailable:checked.unavailable,counts,rows}
}
export async function run(op,value){
 try{
  if(op==='prepare')return await prepare(value)
  if(op==='decide')return await decide(value)
  if(op==='graph')return graph
  if(op==='example')return example
  if(op==='offer')return offer
  if(op==='compare')return compare(value)
  if(op==='screen')return screen(value)
  if(op==='request')return (await work()).request(value)
  if(op==='review')return await review(value)
  throw Error()
 }catch{return {...guard,decision:'hold',reason:'check_input_and_pins',results:[]}}
}
if(import.meta.main){
 let out
 try{
  a(process.argv.length===3)
  const op=process.argv[2]
  let value
  if(['compare','screen','request','review','prepare','decide'].includes(op)){
   const parts=[];let size=0
   for await (const chunk of process.stdin){size+=chunk.length;a(size<=2097152);parts.push(chunk)}
   value=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(parts)))
  }
  out=await run(op,value)
 }catch{out={...guard,decision:'hold',reason:'invalid_input',results:[]}}
 console.log(JSON.stringify(out))
 if(out.decision==='hold')process.exitCode=2
 else if(out.decision==='partial')process.exitCode=3
}
