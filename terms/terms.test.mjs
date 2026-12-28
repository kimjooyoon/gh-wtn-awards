import a from 'node:assert/strict'
import {terms,example,current,offer} from './wtn-sponsor.mjs'
import {createHash} from 'node:crypto'
let checks=0,rejected=0
const clone=structuredClone
const safe=x=>{
 for(const k of ['send','submit','order','grant','pay','checkout','sign','apply','automatic','network','start'])a.equal(x[k],false)
 for(const k of ['available_budget','funded','paid','verified_income','identity_verified','assignment'])a.equal(x[k],null)
}
a.deepEqual(current.commands,['graph','check','example','terms','offer'])
safe(offer)
function review(edit,decision,reason){
 const input=clone(example)
 edit(input,input.evidence,input.project)
 const before=JSON.stringify(input),r=terms(input)
 a.equal(JSON.stringify(input),before)
 a.equal(r.source_record_sha256,createHash('sha256').update(before).digest('hex'))
 a.deepEqual(r,terms(input))
 safe(r);a.equal(r.decision,decision);if(reason)a.equal(r.reason,reason);checks++
 return r
}
const stop=f=>{
 const x=clone(example);f(x,x.evidence,x.project);a.throws(()=>terms(x));rejected++
}
const policy='https://github.com/example/example/blob/'+'a'.repeat(40)+'/CONTRIBUTING.md#L2'
const denied=(x,e,p)=>{x.policy='no_paid_proposals';x.policy_source=p.unpaid_policy_url=policy;p.decision=p.payer_commitment_url?'review_conflict':'skip_unpaid'}
const reaction=(x,e,p)=>{x.evidence={issue:e.issue,source:e.source,scope:e.scope,seen_at:e.seen_at,kind:'reaction'};p.payer_commitment_url=null;p.decision='hold_no_commitment'}
const apart=(x,e,p)=>{denied(x,e,p);x.scope=e.scope='external_report';e.acceptance={by:'independent_reviewer',event:'delivery',criterion:'replay_received'}}
const remove=(e,bits)=>current.extension.fields.forEach((key,i)=>{if(bits&(1<<i))delete e[key]})
for(let mask=0;mask<16;mask++){
 const keys=current.extension.fields.filter((k,i)=>mask&(1<<i))
 const x=review((v,e)=>remove(e,mask),mask?'seek_evidence':'queue_review')
 a.deepEqual(x.missing,keys)
 const blocked=review((v,e,p)=>{denied(v,e,p);remove(e,mask)},'skip_policy','paid_proposals_forbidden')
 a.deepEqual(blocked.missing,keys);a.equal(blocked.payer_state,x.payer_state)
}
a.equal(review(reaction,'seek_evidence','reaction_only').amount_as_stated,null)
a.equal(review((x,e,p)=>{reaction(x,e,p);denied(x,x.evidence,p)},'skip_policy').payer_state,'reaction')
a.equal(review((x,e,p)=>{x.evidence={kind:'none'};p.payer_commitment_url=null;p.decision='hold_no_commitment'},'seek_evidence').payer_state,'none')
review((x,e)=>{x.policy='unknown';x.policy_source=null},'seek_evidence','check_policy')
review(apart,'queue_review','separate_report_only')
review((x,e,p)=>{apart(x,e,p);e.acceptance.event='merge'},'seek_evidence','project_action_required')
for(const [n,expected]of [['US$30','below'],['US$50','equal'],['US$50.000000','equal'],['US$50.000001','above'],['US$49.999999','below'],['US$99999999999999.999999','above'],['USD 50','unknown'],['USDC 50','unknown'],['$50','unknown']]){
 const r=review((x,e)=>e.amount=n,'queue_review')
 a.equal(r.amount_as_stated,n);a.equal(r.requested_price,'US$50');a.equal(r.relative_to_ask,expected)
}
for(const n of ['US$0','US$0.000000','US$00.5','US$1e5','USD -3','US$3.0000001','5','USD 1.','USD 123456789012345','us$1',' USD 3',5,{}])review((x,e)=>e.amount=n,'seek_evidence','invalid_amount')
review((x,e)=>e.payer=x.proposer,'seek_evidence','payer_not_distinct')
review((x,e)=>e.payer='Worker','seek_evidence','payer_not_distinct')
for(const k of ['by','event','criterion'])review((x,e)=>delete e.acceptance[k],'seek_evidence','invalid_acceptance')
review((x,e)=>e.acceptance.event='thumbs_up','seek_evidence','invalid_acceptance')
review((x,e)=>x.as_of='2026-12-28T10:59:59Z','queue_review')
review((x,e)=>x.as_of=e.expires_at,'skip_inactive','expired')
review((x,e)=>x.as_of='2026-12-28T11:00:01Z','skip_inactive','expired')
review((x,e)=>e.withdrawn_at=x.as_of,'skip_inactive','withdrawn')
review((x,e)=>e.expires_at=e.seen_at,'seek_evidence','invalid_expiry')
for(const v of ['2026-02-30T00:00:00Z','2026-12-28','2026-12-28T12:00:00+01:00','2026-12-28T12:00:00.000Z',3])review((x,e)=>e.expires_at=v,'seek_evidence','invalid_expiry')
for(const edit of [
 x=>delete x.as_of,x=>x.as_of='2026-04-31T01:00:00Z',x=>x.policy='allow',x=>x.scope='trial',x=>x.proposer='',x=>x.send=true,
 x=>x.policy_source=null,x=>x.policy_source=x.policy_source.replace('/example/','/changed/'),
 (x,e)=>e.source=e.issue,(x,e)=>e.issue+='1',(x,e)=>e.scope='external_report',(x,e)=>e.seen_at=e.expires_at,(x,e)=>e.withdrawn_at=e.expires_at,
 (x,e)=>e.paid=true,(x,e)=>e.source+='/reply',(x,e)=>e.kind='reaction',
 (x,e,p)=>p.available_budget='US$30',(x,e,p)=>p.payment_verified=true,(x,e,p)=>p.issue+='#comment',(x,e,p)=>p.quote_source+=1,
 (x,e,p)=>p.payer_commitment_url+=1,(x,e,p)=>p.quoted_amount=2,(x,e,p)=>p.decision='skip_unpaid',
 (x,e,p)=>{denied(x,e,p);x.policy_source=example.policy_source},(x,e,p)=>{reaction(x,e,p);x.evidence.amount='US$50'}
])stop(edit)
console.log(JSON.stringify({status:'pass',checks,rejected,field_combinations:16,policy_pairs:16,deterministic:true,input_preserved:true,network:false,automatic:false,credit:0}))
