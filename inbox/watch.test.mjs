import a from 'node:assert/strict'
import {review,request,example} from './wtn-watch.mjs'
const test=example()
a.deepEqual(test.change,[{index:0,fields:['assignment','comments']}])
a(!test.recheck[0].payment_verified&&test.recheck[0].available_budget===null&&test.again==='same')
const url='https://github.com/example/example/issues/13',issues=[url]
const stamp='2026-12-20T00:00:00Z',g={totalCount:0,nodes:[]},n=txt=>({__typename:'Blob',isBinary:false,isTruncated:false,text:txt,byteSize:Buffer.byteLength(txt),oid:'b'.repeat(40)})
const base={id:'REPO1',nameWithOwner:'example/example',isDisabled:false,isPrivate:false,visibility:'PUBLIC',isArchived:false,defaultBranchRef:{target:{oid:'a'.repeat(40)}},p0:n('We do not pay for contributions.'),p1:null,
 i0:{url,id:'ISS13',state:'OPEN',number:13,locked:false,updatedAt:stamp,title:'Proposal US$50',authorAssociation:'NONE',assignees:g,labels:g,comments:g}}
function get(change=()=>{}){
 const repository=structuredClone(base)
 change(repository,repository.i0)
 return {data:{repository}}
}
const result=review({issues,response:get()}),record=result.items[0],checkpoint=result.checkpoint
a.equal(record.quoted_amount,'US$50');a.equal(record.policy_route,'skip_unpaid')
const run=change=>review({checkpoint,response:get(change)})
a.equal(run().state,'same')
a.equal(run(x=>x.defaultBranchRef.target.oid='1'.repeat(40)).state,'same')
const nodes=(...nodes)=>({totalCount:nodes.length,nodes})
const comment={id:'C1',url:url+'#issuecomment-9',updatedAt:stamp,authorAssociation:'OWNER'}
const changes=[
 ['assignment',(r,i)=>i.assignees=nodes({id:'A'})],
 ['policy',r=>r.p0=n('Contributions welcome.')],
 ['policy',r=>{r.p1=r.p0;r.p0=null}],
 ['policy',r=>r.p0=null],
 ['comments',(r,i)=>i.comments=nodes(comment)],
 ['labels',(r,i)=>i.labels=nodes({name:'funded'})],
 ['title',(r,i)=>i.title='USD 600 proposal'],
 ['status',(r,i)=>i.state='CLOSED'],
 ['status',(r,i)=>i.locked=true],
 ['issue_updated',(r,i)=>i.updatedAt='2026-12-20T00:00:01Z']]
for(const [field,edit]of changes){
 const x=run(edit)
 a.deepEqual(x.changes,[{index:0,fields:[field]}])
 a(x.state==='review'&&x.items[0].available_budget===null&&!x.items[0].payment_verified&&!x.pay&&!x.start)
 a.equal(review({checkpoint:x.checkpoint,response:get(edit)}).state,'same')
}
const link=run(changes[4][1]).items[0]
a.deepEqual(link.review_links,[comment.url]);a.equal(link.review,'check_issuer');a.equal(link.policy_route,'skip_unpaid')
const invalid=[r=>r.isPrivate=true,r=>r.visibility='PRIVATE',r=>r.isDisabled=true,r=>r.isArchived=true,r=>r.id='changed',r=>r.nameWithOwner='elsewhere',r=>r.p0.isTruncated=true,r=>r.p0.isBinary=true,r=>r.p0.text='changed',r=>r.p0.byteSize=-1,r=>delete r.p0,r=>r.p0.oid='bad',r=>r.i0.number=90,r=>r.i0.url=url+'1',r=>r.i0.id='other',r=>r.i0.locked=null,r=>r.i0.authorAssociation='UNREAD',r=>r.i0.updatedAt='bad',r=>r.i0.comments={totalCount:1,nodes:[]},r=>r.i0.comments=nodes({...comment,url:url+'1#issuecomment-9'}),r=>r.i0.labels=nodes({name:'x'},{name:'x'}),r=>r.i0.assignees={totalCount:30,nodes:[]}]
for(const edit of invalid)a.throws(()=>run(edit))
const bad=[[],[url,url],[url,'https://github.com/example/another/issues/13'],[url+'?x=1'],[url+'#issuecomment-2'],[url.replace('https','http')],['invalid'],[url+'000000000'],Array.from({length:11},(_,i)=>url+i)]
for(const list of bad)a.throws(()=>request(list))
a.throws(()=>review({issues,response:{...get(),errors:[{}]}}))
a.throws(()=>review({checkpoint:{...checkpoint,identities:'x'},response:get()}))
a.throws(()=>review({checkpoint:{...checkpoint,facts:[]},response:get()}))
a(!request(issues).query.includes('mutation'))
console.log(JSON.stringify({status:'pass',network:false,changes:changes.length,repeat:0,rejected:invalid.length+bad.length+3,auto_starts:0}))
