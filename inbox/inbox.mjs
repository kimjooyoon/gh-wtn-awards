#!/usr/bin/env node
import a from 'node:assert/strict'
import {readSync} from 'node:fs'
import {request as one,review as inspect,graph as base} from './wtn-watch.mjs'
const envelope={id:'wtn.issue.inbox.1',v:1,network:false,authority:'none',post:false,start:false,pay:false,credentials:false,payment_verified:false,available_budget:null}
const max=4194304
export const graph={...envelope,runtime:base.runtime,client:base.client,changes:base.changes,states:base.states,max_bytes:max,
 commands:{request:'Provide an array of 1 to 64 known public GitHub issue URLs. Only send the returned query with your own authorized client. Reject client errors.',
 review:'Provide {issues,response} initially. Then provide {issues,response,checkpoint} with the same URL set and the prior checkpoint. Commit the new checkpoint only after handling all changes. A hold never advances it.'},
 limits:['Up to 10 distinct issues in up to 4 repos. Exact duplicate URLs collapse. Reject case aliases. Request order is canonical. The query cost field is for measurement only.','No network in this tool. Only use repositories you know are public. Do not upload the raw response. A changed URL set requires a new baseline. An unchanged result is not proof a reply was never edited or deleted.',...base.limits]}
function groups(issues){
 a(Array.isArray(issues)&&issues.length>0&&issues.length<=64)
 const all=[...new Set(issues)]
 a(all.length<=10&&all.every(s=>typeof s==='string'&&s.length<=192&&!/[\x00-\x20\x7f]/.test(s)))
 const m=new Map(),seen=new Set()
 for(const url of all.sort()){
  const {owner,name}=one([url]).variables
  const key=owner+'/'+name
  if(!m.has(key)){
   a(m.size<4&&!seen.has(key.toLowerCase()))
   seen.add(key.toLowerCase());m.set(key,[])
  }
  m.get(key).push(url)
 }
 return [...m.values()]
}
export function request(issues){
 const vars=[],fields=[],variables={}
 for(const [i,urls] of groups(issues).entries()){
  const {query,variables:input}=one(urls),prefix='r'+i
  const m=/^query WtnWatch\(([^()]*)\)\{(repository\(.*\})\}$/.exec(query)
  a(m)
  const rename=txt=>txt.replace(/\$(owner|name|n[0-9]+)\b/g,(_,name)=>'$'+prefix+'_'+name)
  vars.push(rename(m[1]));fields.push(prefix+':'+rename(m[2]))
  for(const [name,value]of Object.entries(input))variables[prefix+'_'+name]=value
 }
 return {query:'query WtnInbox('+vars.join(',')+'){rateLimit{cost} '+fields.join(' ')+'}',variables}
}
export function review(x){
 const warm=Object.hasOwn(x,'checkpoint')
 a.deepEqual(Object.keys(x).sort(),warm?['checkpoint','issues','response']:['issues','response'])
 const {issues,response,checkpoint:old}=x,sets=groups(issues)
 a(response&&typeof response==='object'&&!Object.hasOwn(response,'errors'))
 const data=response.data
 a.deepEqual(Object.keys(data).sort(),[...sets.map((_,i)=>'r'+i),'rateLimit'])
 a(Number.isSafeInteger(data.rateLimit.cost)&&data.rateLimit.cost>=0)
 if(warm){
  a.deepEqual(Object.keys(old).sort(),['repos','v'])
  a(old.v===1&&Array.isArray(old.repos)&&old.repos.length===sets.length)
  a.deepEqual(old.repos.map(r=>r.issues),sets)
 }
 const repos=[],items=[],changes=[],policies=[]
 for(const [i,urls]of sets.entries()){
  const repo=data['r'+i]
  const r=inspect({...warm?{checkpoint:old.repos[i]}:{issues:urls},response:{data:{repository:repo}}})
  for(const c of r.changes)changes.push({issue:urls[c.index],fields:c.fields})
  items.push(...r.items)
  repos.push(r.checkpoint)
  policies.push({repository:repo.nameWithOwner,...r.policy})
 }
 const state=!warm?'baseline':changes.length?'review':'same'
 return {...envelope,state,distinct:sets.flat().length,repo_count:sets.length,query_cost:data.rateLimit.cost,items,changes,policies,checkpoint:{v:1,repos}}
}
function input(){
 const buf=Buffer.alloc(max+1)
 let n=0
 while(n<buf.length){const k=readSync(0,buf,n,buf.length-n,null);if(!k)break;n+=k}
 a(n<=max)
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf.subarray(0,n)))
}
if(import.meta.main===undefined)throw Error('Requires import.meta.main')
if(import.meta.main)try{
 const [op,...args]=process.argv.slice(2)
 a(!args.length)
 const result=op==='graph'?graph:op==='request'?request(input()):op==='review'?review(input()):null
 a(result);console.log(JSON.stringify(result))
}catch{
 console.log(JSON.stringify({...envelope,state:'hold',checkpoint:null,changes:null,reason:'incomplete_or_out_of_scope'}))
 process.exitCode=2
}
