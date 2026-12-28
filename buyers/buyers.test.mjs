import a from 'node:assert/strict'
import {graph,check,collect} from './buyers.mjs'
const at='2026-12-28T00:00:00.000Z',made='2026-11-01T00:00:00.000Z',paid='2026-11-02T00:00:00.000Z'
const task=i=>'task_'+String(i).padStart(21,'0')
const price={token:'USDC',network:'eip155:8453',amount_display:'0.10',amount_atomic:'100000'}
const row=i=>({task_id:task(i),payment_tx_hash:'0x'+String(i).padStart(64,'0'),payment_status:'settled',status:'verified',payment_verified:1,payment_settled:1,bounty:price,bounty_amount:price.amount_atomic,bounty_token:price.token,bounty_network:price.network,creator:{id:'buyer_private',name:'ignore'},creator_agent_id:'buyer_private',creator_kind:'agent',description:(graph.markers[i]||'Other')+(i===0?' ':', ')+'example_only',created_at:made,settled_at:paid})
const rows=Array.from({length:5},(_,i)=>row(i))
const settled=rows.map((r,i)=>({task_id:r.task_id,tx_hash:r.payment_tx_hash,created_at:r.created_at,settled_at:r.settled_at,sponsored:i===4,bounty:{...price}}))
const listing={...row(9),status:'open',claimable:true,payment_settled:0,payment_verified:0,payment_status:'pending',payment_tx_hash:null,settled_at:null,expires_at:'2027-01-05T00:00:00.000Z',escrow:null}
const stats={computed_at:at,tasks_paid_all_time:5,n:0,window_days:30,usdc_paid_all_time:'0.50'}
const packet={stats,all:[...rows,listing],latest_id:rows[0].task_id,settled,open:[structuredClone(listing)],all_complete:true,settled_complete:true}
let failures=0,tests=0
function result(edit=()=>{}){
 const x=structuredClone(packet);edit(x)
 const r=check(x);tests++
 a(!r.pay&&!r.claim&&!r.sign&&!r.checkout&&!r.post&&!r.order&&r.credit===0)
 a(!JSON.stringify(r).includes('buyer_private')&&!JSON.stringify(r).includes('example_only'))
 return r
}
function change(f){
 const o=result(f);a.equal(o.decision,'hold');failures++
}
const s=result(),h=s.history
a.equal(h.rows,5);a.equal(h.micro_usdc,'500000');a.equal(h.unmarked_disclosures.rows,3)
a.equal(h.unmarked_disclosures.visible_creator_ids,1);a.equal(h.remaining.rows,1)
for(const k of ['explicit_payer','other_client','self_audit','sponsored'])a.equal(h[k].rows,1)
a.equal(h.independent_volume,null);a.equal(h.independent_buyers,null)
a.equal(s.open.escrow_funded.rows,0);a.equal(s.open.escrow_not_confirmed.rows,1)
a.equal(result(x=>{x.all[0].description='Unrelated';x.all[0].creator.name='BasedAgents Testing'}).history.explicit_payer.rows,0)
a.equal(result(x=>x.settled[0].sponsored=true).history.unmarked_disclosures.rows,2)
a.equal(result(x=>x.settled.reverse()).history.micro_usdc,'500000')
a.equal(result(x=>{for(const r of [x.open[0],x.all[5]])r.escrow={status:'funded'}}).open.escrow_funded.rows,1)
a.equal(result(x=>{for(const r of [x.open[0],x.all[5]])r.expires_at=made}).open.claimable.rows,0)
a.equal(result(x=>{for(const r of [x.open[0],x.all[5]]){r.bounty=null;r.bounty_amount=null}}).open.no_amount,1)
for(const op of [
 x=>x.all_complete=false,x=>x.settled_complete=false,x=>x.stats.n=1,x=>x.stats.tasks_paid_all_time++,x=>x.stats.window_days=0,
 x=>x.latest_id=task(12),x=>x.all.push(x.all[0]),x=>x.all.splice(1,1),x=>x.stats.usdc_paid_all_time='0.51',
 x=>x.settled[0].tx_hash=x.settled[1].tx_hash,x=>x.settled[0].sponsored=null,x=>x.settled[0].task_id=task(32),
 x=>x.settled[0].bounty.token='ETH',x=>x.settled[0].bounty.network='eip155:1',x=>x.settled[0].bounty.amount_display='0.1000001',
 x=>x.settled[0].bounty.amount_display='1e-1',x=>x.settled[0].bounty.amount_display='99',x=>x.all[0].payment_status='pending',
 x=>x.all[0].payment_settled=0,x=>x.all[0].payment_verified=0,x=>x.all[0].bounty_amount='100001',x=>x.all[0].creator_agent_id='wrong',
 x=>x.all[0].settled_at=made,x=>x.all[0].description=null,x=>x.open=[],x=>x.open[0].escrow={status:'funded'},
 x=>x.open[0].claimable=false,x=>x.open[0].bounty_amount='0',x=>x.open[0].expires_at=made,
 x=>x.stats.computed_at='invalid',x=>x.settled[1].settled_at=x.all[1].settled_at='2027-01-01T00:00:00.000Z'
])change(op)
const routes=[]
const p=await collect(async url=>{
 routes.push(url);a(url.startsWith(graph.root))
 if(url.includes('/settled?'))return {ok:true,tasks:settled,next_cursor:null,stats}
 if(url.includes('status=open'))return {ok:true,tasks:packet.open}
 return {ok:true,tasks:url.includes('limit=1&')?[rows[0]]:packet.all}
})
a.equal(routes.length,4);a.deepEqual(check(p),s)
let i=0
await a.rejects(()=>collect(async()=>{i++;return {ok:true,tasks:Array(50).fill(settled[0]),next_cursor:'foreign-host',stats}}));a.equal(i,1)
await a.rejects(()=>collect(async()=>({ok:false})))
console.log(JSON.stringify({status:'pass',tests,negative_holds:failures,collection_cases:3,network:false,attribution_granted:false,orders:0}))
