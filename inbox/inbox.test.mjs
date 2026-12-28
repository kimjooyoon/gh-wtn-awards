import a from 'node:assert/strict'
import {review,request,graph} from './inbox.mjs'
const examples=['one','two','three','four','five'].map(n=>'https://github.com/example/'+n+'/issues/9')
const [x,y,t,w,z]=examples
const empty={nodes:[],totalCount:0},stamp='2026-01-02T00:00:00Z'
function repo(issue,id){
 const item={url:issue,id:'I'+id,number:9,title:'Proposal USD 25',authorAssociation:'NONE',state:'OPEN',locked:false,updatedAt:stamp,assignees:structuredClone(empty),labels:structuredClone(empty),comments:structuredClone(empty)}
 return {id:'R'+id,nameWithOwner:issue.slice(19,-9),visibility:'PUBLIC',isDisabled:false,isArchived:false,isPrivate:false,defaultBranchRef:{target:{oid:'0'.repeat(40)}},p0:null,p1:null,i0:item}
}
const response={data:{r0:repo(x,1),r1:repo(y,2),rateLimit:{cost:1}}}
const issues=[y,x,y,x],fresh=()=>structuredClone(response),baseline=review({issues,response}),checkpoint=baseline.checkpoint
let checks=0
const ok=v=>{a(v);checks++},eq=(l,r)=>{a.deepEqual(l,r);checks++},reject=f=>{a.throws(f);checks++}
ok(!graph.network&&!graph.start&&!graph.pay&&!graph.credentials)
eq(baseline.state,'baseline');eq(baseline.distinct,2)
eq(baseline.items.map(r=>r.issue),[x,y]);eq(baseline.items.map(r=>r.quoted_amount),['USD 25','USD 25'])
eq(request(issues),request([x,y]))
ok(!/(mutation|body\b|token|email)/i.test(request(issues).query))
eq(Object.keys(request([x,y,t,w]).variables).length,12)
eq(request(Array(64).fill(x)),request([x]))
eq(request([x,y]).variables,{r0_owner:'example',r0_name:'one',r0_n0:9,r1_owner:'example',r1_name:'two',r1_n0:9})
const check=r=>review({issues:[x,y],checkpoint,response:r})
eq(check(fresh()).state,'same')
eq(check(fresh()).items,[])
const old=structuredClone(checkpoint)
const b=fresh()
b.data.r1.i0.comments={totalCount:1,nodes:[{id:'IC2',url:y+'#issuecomment-10',updatedAt:stamp,authorAssociation:'MEMBER'}]}
b.data.r0.i0.assignees={totalCount:1,nodes:[{id:'U9'}]}
const examined=check(b)
eq(examined.state,'review')
eq(examined.changes,[{issue:x,fields:['assignment']},{issue:y,fields:['comments']}])
eq(examined.items[1].review_links,[y+'#issuecomment-10'])
ok(examined.items.every(r=>r.available_budget===null&&!r.payment_verified))
eq(review({issues,response:b,checkpoint:examined.checkpoint}).state,'same')
const errors=[
 r=>r.errors=[],r=>r.errors=[{message:'partial'}],r=>r.data.r0=null,r=>r.data.r1.id='R3',
 r=>r.data.r1.i0.id='I8',r=>r.data.r1.visibility='PRIVATE',r=>r.data.r1.isPrivate=true,
 r=>r.data.r1.isDisabled=true,r=>r.data.r0.isArchived=true,r=>r.data.r0.i0.url=y,
 r=>r.data.r1.i0.comments.totalCount=1,r=>r.data.r0.i0.assignees={totalCount:21,nodes:[]},
 r=>r.data.r1.p0={isTruncated:true},r=>r.data.r1.i0.updatedAt=null,r=>delete r.data.r1,
 r=>r.data.r0.i0.number=10,r=>r.data.r2=r.data.r0,r=>r.data.rateLimit.cost=-1,r=>delete r.data.rateLimit,
 r=>r.data.r1.i0.labels={totalCount:2,nodes:[{name:'a'},{name:'a'}]},
 r=>r.data.r1.i0.comments={totalCount:1,nodes:[{id:'C1',url:x+'#issuecomment-1',updatedAt:stamp,authorAssociation:'OWNER'}]}
]
for(const change of errors){const r=fresh();change(r);reject(()=>check(r))}
for(const u of [[],[x,y,t,w,z],Array(65).fill(x),[x,x.replace('one','One')],[x+'?q'],[x+'#a'],[x+'\n'],[null],[x.replace('9','2147483648')],[x.replace('https','http')],[x.replace('github.com','example.org')],[x.replace('9','09')],Array.from({length:11},(_,i)=>x+i)])reject(()=>request(u))
for(const edit of [c=>c.repos.pop(),c=>c.repos.reverse(),c=>c.v=2,c=>c.repos[1].issues=[x],c=>c.repos[0].facts[0].pop(),c=>c.repos[0].identities='mismatch']){
 const c=structuredClone(old);edit(c);reject(()=>review({issues,response,checkpoint:c}))
}
reject(()=>review({issues,response,checkpoint,token:'unused'}))
reject(()=>review({issues:[x],response,checkpoint}))
eq(checkpoint,old)
eq(check(response).state,'same')
console.log(JSON.stringify({ok:true,checks,network:false,authority:'none'}))
