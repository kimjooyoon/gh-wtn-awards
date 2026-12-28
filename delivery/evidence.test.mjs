import {strict as a} from 'node:assert'
import {check,graph} from './evidence.mjs'
let checks=0
function held(i,reason){
 const o=check(i)
 a(o.result==='hold'&&o.reason===reason&&o.credit===0&&!o.pay&&!o.send&&!o.order&&!o.network_io&&!o.verdict_change)
 a(o.feedback_link===null&&o.correctness===null)
 checks++
}
const target={network:'eip155:42220',resource_key:'example.org/demo',endpoint_id:'22222222-2222-4222-8222-222222222222',purchase_id:'11111111-1111-4111-8111-111111111111',tx_hash:'0x'+'0'.repeat(64)}
for(const x of [null,{},false,[],{target:null},'x'])held(x,'target')
for(const k of Object.keys(target))for(const v of [null,{},true,[],0,'','x y']){
 held({target:{...target,[k]:v}},'target')
}
for(const v of [{endpoint_id:target.purchase_id},{purchase_id:target.endpoint_id},{network:'celo'},{network:'eip155:8453'},
 {resource_key:'example.org/demo?scope=all'},{resource_key:'example.org/demo#path'}])held({target:{...target,...v}},'target')
for(const x of [undefined,{},{header:null},{header:'unsupported'}])held({target,by_id:x},'pack_signature_or_schema')
let replay=false,changes=0
if(process.argv[2]==='replay'){
 const chunks=[];let size=0
 for await(const c of process.stdin){size+=c.length;a(size<=graph.stdin_max);chunks.push(c)}
 const i=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(chunks)))
 const o=check(i)
 a.equal(o.result,'info');a.equal(o.query,'unknown');a.equal(o.query_refused,true)
 a.equal(o.attempt,'2026-12-21T12:01:47Z');a.equal(o.observation.block,85953751)
 a.equal(o.observation.usdc_units,'10000');a.equal(o.reported_bytes,1056)
 a(!o.verdict_change&&!o.response_recomputed&&o.correctness===null&&o.feedback_link===null&&!o.credit)
 a.equal(check({...i,target:{...i.target,query_sha256:'a'.repeat(64)}}).query,'unknown')
 for(const v of [i.target.tx_hash,i.target.resource_key,i.by_id.body.pay_to,i.receipts.body.current.receipt.payer_ref])if(v)a(!JSON.stringify(o).includes(v))
 const test=(reason,edit)=>{const clone=structuredClone(i);edit(clone);held(clone,reason);changes++}
 test('target',v=>v.target.endpoint_id=v.target.purchase_id)
 test('target',v=>v.target.network='eip155:1')
 test('pack_signature_or_schema',v=>delete v.by_tx)
 test('pack_signature_or_schema',v=>delete v.by_id.header)
 test('pack_signature_or_schema',v=>v.by_id=v.by_tx)
 test('mismatched_records',v=>v.target.resource_key='elsewhere.example/other')
 test('mismatched_records',v=>v.target.endpoint_id=target.endpoint_id)
 test('receipt_or_terms',v=>delete v.receipts)
 test('query_digest',v=>v.target.query_sha256='raw')
 for(const edit of [
  r=>r.chain_id='0x1',r=>r.receipt.status='0x0',r=>r.receipt.transactionHash=target.tx_hash,
  r=>r.block.hash=target.tx_hash,r=>r.block.transactions=[],r=>r.block.number='0x1',
  r=>r.receipt.logs=[],r=>r.receipt.logs.push(...r.receipt.logs),r=>r.receipt.transactionIndex='0x0',
  r=>r.receipt.logs.forEach(x=>x.removed=true),r=>r.receipt.logs.forEach(x=>x.address='0x'+'1'.repeat(40)),
  r=>r.receipt.logs.forEach(x=>x.topics[2]=target.tx_hash),r=>r.receipt.logs.forEach(x=>x.data=target.tx_hash)
 ])test('transfer_or_block',v=>edit(v.rpc))
 replay=true
}else a.equal(process.argv.length,2)
console.log(JSON.stringify({status:'pass',checks,replay,changes,network:false,pay:false}))
