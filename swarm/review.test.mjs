import a from 'node:assert/strict'
import {example,compare,screen,prepare,decide,review,graph,run} from './review.mjs'
const clone=structuredClone,model=example.rest.bounties[0]
const url=(repo,n=1)=>'https://github.com/demo/'+repo+'/issues/'+n
const row=(id,u)=>({...clone(model),id,bounty:{...model.bounty,sourceUrl:u}})
const rows=(...bounties)=>({bounties})
const safety=r=>a(!r.start&&!r.sign&&!r.order&&!r.pay&&!r.network&&!r.claim&&!r.credit&&!r.send&&r.eligible===null&&r.funding===null)
let guards=0,combos=0,joins=0,checks=0
const stop=async(op,x)=>{const r=await run(op,x);safety(r);a.equal(r.decision,'hold');a.equal(r.results.length,0);guards++}
const r=compare(example);safety(r);a.equal(r.decision,'hold');a.deepEqual(r.rows[0].lost,graph.fields)
a.equal(compare({rest:example.rest,remote:example.rest}).decision,'same_fields')
for(const k of graph.fields){
 const pair={rest:clone(example.rest),remote:clone(example.rest)}
 delete pair.remote.bounties[0].bounty[k]
 a.deepEqual(compare(pair).rows[0].lost,[k])
 pair.remote.bounties[0].bounty[k]='different'
 a.deepEqual(compare(pair).rows[0].changed,[k])
 checks+=2
}
const u1=url('a'),u2=url('a',2),u3=url('b'),u4=url('c'),u5=url('mirror')
const rest=rows(row('a',u1),row('b',u2),row('c',u3),row('d',u4))
a.equal(compare({rest,remote:rows(...rest.bounties.toReversed())}).decision,'same_fields')
for(const edit of [x=>x.remote.bounties.push(model),x=>x.rest.bounties.pop(),x=>x.remote.bounties[0].id='other',x=>x.remote.bounties[0].bounty.reward='100',x=>x.rest.bounties[0].bounty.sourceUrl=u1,x=>x.rest.bounties[0].bounty.permission={},x=>x.rest.bounties[0].bounty.status='closed']){
 const x=clone(example);edit(x);await stop('compare',x)
}
const credit={id:'credit',paidBy:'shared',status:'open',bounty:{reward:'$1',sourceUrl:null,status:'open'}}
for(const who of ['shared','escrow','poster']){
 const s=screen(rows({...credit,paidBy:who}))
 a.equal(s.rows[0].code,who==='poster'?'poster_review':'site_credit');a(!s.urls.length);checks++
}
const missing=clone(model);delete missing.bounty.sourcePlatform
a.equal(screen(rows(missing)).urls.length,1)
for(const u of ['https://example.com/user/project/issues/2',u2+'?q=x',u1+'/extra',u3+'#a',u3.replace('/issues/','/pull/')]){a.equal(screen(rows(row('a',u))).urls.length,0);checks++}
async function response(urls){
 const {query}=await run('request',urls)
 const keys=[...query.matchAll(/(r[0-9]+_[a-f0-9]{24}):repository/g)].map(m=>m[1])
 const data={},repositories=[...new Set(urls.map(u=>u.split('/')[4]))]
 for(const u of urls){
  const repo=u.split('/')[4],k=keys[repositories.indexOf(repo)],n=Number(u.split('/')[6])
  data[k]??={isPrivate:false,nameWithOwner:'demo/'+repo,isArchived:false,isDisabled:false}
  data[k]['i'+n]={__typename:'Issue',number:n,state:'OPEN',locked:false,url:u,assignees:{totalCount:0},labels:{nodes:[],totalCount:0}}
 }
 return {data,errors:[]}
}
const urls=[u1,u2,u3,u4,u2],normal=await response(urls),[x,y,z]=Object.keys(normal.data)
const gap=(res,p)=>{const last=p.at(-1),container=p.slice(0,-1).reduce((o,k)=>o[k],res.data);container[last]=null;res.errors.push({path:p,type:'NOT_FOUND'})}
for(const kind of [0,1,2,3,4])for(const b of [0,1,2])for(const c of [0,1,2]){
 const q=clone(normal),held=[]
 if(kind===1||kind===3){gap(q,[x,'i1']);held.push(0)}
 if(kind===2||kind===3){gap(q,[x,'i2']);held.push(1,4)}
 if(kind===4){gap(q,[x]);held.push(0,1,4)}
 if(b){gap(q,b===1?[y]:[y,'i1']);held.push(2)}
 if(c){gap(q,c===1?[z]:[z,'i1']);held.push(3)}
 const got=await review({urls,response:q})
 safety(got);a.equal(got.unavailable,held.length);a.equal(got.readable,5-held.length)
 a.equal(got.decision,held.length===5?'hold':held.length?'partial':'review_only')
 a.deepEqual(got.results.filter(t=>t.decision==='hold').map(t=>t.i),held.toSorted())
 if(!held.includes(4))a.equal(got.results[4].first,1)
 q.errors.reverse()
 a.deepEqual(await review({urls,response:q}),got);combos++
}
const partial=clone(normal);gap(partial,[y])
for(const edit of [q=>q.errors[0].type='FORBIDDEN',q=>q.errors[0].path=['other'],q=>q.errors[0].path=[x],q=>q.errors[0].path=[y,'i1'],q=>q.errors.push(q.errors[0]),q=>delete q.data[z],q=>q.data[z].isPrivate=true,q=>q.data[z].i1=null,q=>q.data[z].i1.url=u1,q=>q.data.extra=null,q=>q.data[z].i1.labels.nodes=null,q=>q.errors=null,q=>q.errors=[],q=>q.data[z].i1.number=99]){
 const q=clone(partial);edit(q);await stop('review',{urls,response:q})
}
await stop('review',{urls:urls.toReversed(),response:normal})
await stop('review',{urls, response:{errors:[{message:'bad'}]}})
const input={rest:rows(row('m',u5),row('b',u2),row('a',u1),credit),links:[{source_url:u5,canonical_url:u1}]}
const plan=await prepare(input);a.deepEqual(plan.urls,[u1,u2])
const resp=await response(plan.urls),key=Object.keys(resp.data)[0]
for(const [change,kind]of [[x=>x.state='CLOSED','skip_closed'],[x=>x.locked=true,'check_flags'],[x=>x.assignees.totalCount=1,'check_flags'],[x=>x.labels={totalCount:1,nodes:[{name:'rewarded'}]},'check_flags'],[()=>{},'check_terms']]){
 const q=clone(resp);change(q.data[key].i1)
 const v=await decide({...input,response:q})
 safety(v);a.deepEqual(v.rows.map(r=>r.reason),[kind,'check_terms',kind,'site_credit']);a.deepEqual(v.rows.map(r=>r.hops),[1,0,0,null]);joins++
}
for(const pair of [[u1,u5],[u5,u3],[u4,u3]])await stop('prepare',{...input,links:[...input.links,{source_url:pair[0],canonical_url:pair[1]}]})
await stop('prepare',{rest:rows(credit)})
await stop('screen',rows(...Array.from({length:101},(_,i)=>row('r'+i,u1))))
await stop('decide',{...input,response:partial})
await stop('pay',{})
console.log(JSON.stringify({status:'pass',network:false,partial_patterns:combos,reversed_errors:combos,joins,guards,field_checks:checks,sign:false,pay:false,claim:false}))
