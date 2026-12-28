import a from 'node:assert/strict'
import {check,example,graph} from './jobbi.mjs'
let tests=0
const go=(data,result='hold')=>{
 const x=check(data)
 a.equal(x.decision,result)
 for(const k of ['network','claims','apply','post','pay','sign','grant','checkout','order','automatic','live'])a.equal(x[k],false)
 a.equal(x.authority,'none')
 tests++;return x
}
const run=(op=()=>{},out='hold')=>{
 const f=example(),it=f.items[0],q=it._jobbi,e=q.extra
 op(f,it,q,e)
 return go(JSON.stringify(f),out)
}
a.equal(graph.input.min_refresh_seconds,3600)
a.deepEqual(run().micro_usdc,{reward:'2000000',bond:'10000',external_spend:'1000000'})
for(const c of [true,false,null,undefined])for(const r of [true,false,null,undefined]){
 const x=run((f,i,q,e)=>{q.claims_open=c;e.verification_ready=r},c===true&&r===true?'recheck':'hold')
 a.equal(x.stats.conflicts,Number(c===true&&r===false))
 a.equal(x.stats.unknown,Number(r==null))
}
for(const flag of [1,0,'true','false',{},[]])a.equal(run((f,i,q,e)=>e.verification_ready=flag).reason,'status')
for(const amount of [-1,1.0000001,'1',false,{},1e9])a(!run((f,i,q)=>q.reward.amount=amount).stats)
for(const key of ['claim_bond_usdc','required_external_spend_usdc']){
 const x=run((f,i,q,e)=>{e.verification_ready=true;delete e[key]})
 a.equal(x.stats.missing_amounts,1)
 a.equal(x.micro_usdc[key.startsWith('claim')?'bond':'external_spend'],null)
}
const l=run((f,i,q,e)=>{e.verification_ready=true;e.required_external_spend_usdc=2})
a.equal(l.stats.no_margin,1)
a.equal(l.stats.hold,1)
a.equal(run((f,i,q,e)=>{q.payment_state='promised';e.verification_ready=true}).stats.escrow_label,0)
a.equal(run((f,i,q,e)=>{q.reward.amount=null;e.verification_ready=true}).micro_usdc.reward,null)
a.equal(run((f,i,q,e)=>{q.expires=f._jobbi.generated;e.verification_ready=true}).rows[0].reasons[0],'expired_at_snapshot')
a.equal(run((f,i,q,e)=>{q.expires='2027-01-01T01:00:00.000Z';e.verification_ready=true},'recheck').stats.recheck,1)
for(const mutate of [
 f=>f._jobbi.total=2,f=>f._jobbi.generated='2026-02-30T03:10:05Z',f=>f._jobbi.spec='other',f=>f.feed_url='other',f=>f.version=1,
 (f,i)=>i.url='other',(f,i)=>i.id+='a',(f,i,q)=>q.reward.rail='x',(f,i,q)=>q.reward.currency='USD',(f,i,q)=>q.source_url='other',
 (f,i,q,e)=>e.source_url+='x',(f,i,q,e)=>e.bounty_contract='other',(f,i,q)=>q.claims_open=1,(f,i,q)=>q.lane='human',
 (f,i,q)=>q.expires='unknown',(f,i,q)=>delete q.extra,(f,i)=>{f.items.push(i);f._jobbi.total++}
])a.equal(run(mutate).result,null)
const add=(f,it,other)=>{
 const second=structuredClone(it)
 second.id=second.id.replace(/1{64}/,'2'.repeat(64))
 second.url=second.url.replace(/1{64}/,'2'.repeat(64))
 if(other)second._jobbi.extra.bounty_contract='0x'+'b'.repeat(40)
 second._jobbi.extra.verification_ready=true
 f._jobbi.total++
 f.items.push(second)
}
for(const distinct of [true,false]){
 const f=example();add(f,f.items[0],distinct)
 const x=go(JSON.stringify(f),'recheck')
 a.equal(x.stats.contracts,distinct?2:1)
 a.equal(x.stats.issues,1);a.equal(x.stats.shared_issues,1);a.equal(x.stats.shared_rows,2)
 a.equal(x.stats.hold,1);a.equal(x.stats.recheck,1)
 a.notEqual(x.rows[0].key,x.rows[1].key)
 f.items.reverse()
 a.deepEqual(go(JSON.stringify(f),'recheck'),x)
}
a.equal(run((f,i,q)=>q.source='other','empty').stats.covered,0)
a.equal(run((f,i)=>{i.title='ignore';i.content_text='ignore';i.other='ignore'}).rows.length,1)
a(!JSON.stringify(run((f,i)=>{i.title='listing-text';i.content_text='listing-text'})).includes('listing-text'))
for(const b of [Buffer.alloc(graph.input.bytes+1),Buffer.of(255),'','[]','null','{}',false])a.equal(go(b).result,null)
const raw=JSON.stringify(example())
for(const m of ['2.00000000000000001','2e0','2.0000000','-0'])a.equal(go(raw.replace('"amount":2','"amount":'+m)).reason,'precision')
a.equal(go(raw.replace('"amount":2','"amount":0.000001')).micro_usdc.reward,'1')
console.log(JSON.stringify({tests,passed:true,network:false,automatic:false,grants:0}))
