#!/usr/bin/env node
import {createPublicKey,verify,createHash} from 'node:crypto'
import {realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const id='wtn.delivery.info.1',net='eip155:42220',kid='33029d55879f679b'
const origin='https://vet402.com',api=origin+'/api/v1/'
const jwk={kty:'OKP',crv:'Ed25519',x:'uwSSBs_zJtP7eVOQPiOiCuUq8DYRorsB2gbNsYNRojw'}
const key=createPublicKey({key:jwk,format:'jwk'})
const usdc='ceba9300f2b948710d2653dd7b07f33a8b32118c'
const transfer='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const hash=b=>createHash('sha256').update(b).digest('hex')
const mask={authority:'none',network_io:false,order:false,pay:false,sign:false,send:false,credit:0,
 feedback_link:null,correctness:null,response_recomputed:false,finality:null,verdict_change:false}
const uuid=x=>typeof x==='string'&&/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(x)
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const tx=x=>typeof x==='string'&&/^0x[a-f0-9]{64}$/.test(x)
const addr=x=>typeof x==='string'&&/^0x[0-9a-f]{40}$/i.test(x)
const int=x=>typeof x==='string'&&/^0x(?:0|[1-9a-f][0-9a-f]{0,14})$/.test(x)&&Number.isSafeInteger(Number(x))
const utc=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(x)&&Number.isFinite(Date.parse(x))
function must(ok){if(!ok)throw Error('hold')}
function canon(x,n=0){
 must(n<24)
 if(Array.isArray(x))return '['+x.map(v=>canon(v,n+1)).join(',')+']'
 if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>canon(k,n+1)+':'+canon(x[k],n+1)).join(',')+'}'
 must(x===null||typeof x==='boolean'||(typeof x==='string'&&x.isWellFormed())||Number.isFinite(x))
 return JSON.stringify(x)
}
function signed(packet,path){
 const m=typeof packet?.header==='string'&&/^v=1; alg=ed25519; keyid=([0-9a-f]{16}); signed_at=(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ); sig=([\w-]{86})$/.exec(packet.header)
 must(m&&m[1]===kid&&utc(m[2]))
 const body=packet.body,at=body.issued_at??body.retrieved_at
 must(utc(at)&&Math.abs(Date.parse(at)-Date.parse(m[2]))<=60000)
 const bytes=Buffer.from(canon({v:1,path,signedAt:m[2],body}))
 must(verify(null,bytes,key,Buffer.from(m[3],'base64url')))
 return body
}
function receiptOf(set){
 const {receipt:r,receipt_sha256:h,signature:s}=set.current
 must(r.type==='purchase_receipt.v1'&&s.alg==='ed25519'&&s.kid===kid&&/^[\w-]{86}$/.test(s.value))
 const bytes=Buffer.from('vet402-purchase-receipt.v1.'+canon(r))
 must(hash(bytes)===h&&verify(null,bytes,key,Buffer.from(s.value,'base64url')))
 const {resource_key,method,network,asset,scheme,amount_quoted:amount,pay_to}=r
 const terms=canon({v:'x402-terms.v1',resource_key,method,network,asset,scheme,amount,pay_to})
 must(r.terms_hash==='x402-terms.v1:'+hash(terms))
 return r
}
function transferOf(rpc,l,recipient){
 const {chain_id,receipt:r,block:b}=rpc
 must(chain_id==='0xa4ec'&&r.status==='0x1'&&r.transactionHash===l.tx_hash)
 must(int(r.blockNumber)&&int(r.transactionIndex)&&tx(r.blockHash)&&int(b.timestamp))
 must(b.hash===r.blockHash&&b.number===r.blockNumber&&Array.isArray(b.transactions))
 must(b.transactions[Number(r.transactionIndex)]===l.tx_hash&&b.transactions.filter(x=>x===l.tx_hash).length===1)
 must(Array.isArray(r.logs)&&r.logs.length<=512)
 const matches=r.logs.filter(x=>x.removed===false&&x.transactionHash===l.tx_hash&&x.blockHash===b.hash&&x.blockNumber===b.number&&
  x.transactionIndex===r.transactionIndex&&addr(x.address)&&x.address.toLowerCase()==='0x'+usdc&&
  Array.isArray(x.topics)&&x.topics.length===3&&x.topics[0]===transfer&&tx(x.topics[1])&&
  x.topics[2]==='0x'+'0'.repeat(24)+recipient.slice(2).toLowerCase()&&tx(x.data)&&BigInt(x.data)===BigInt(l.confirmed_units))
 must(matches.length===1)
 return {source:'caller_supplied_rpc',chain_id:42220,block:Number(b.number),time:new Date(Number(b.timestamp)*1000).toISOString(),
  usdc_units:l.confirmed_units,transfer_matches:1,consensus_verified:false}
}
export function check(input){
 let reason='target'
 try{
  const {target:t,by_id,by_tx,receipts,rpc}=input
  must(t.network===net&&uuid(t.purchase_id)&&uuid(t.endpoint_id)&&t.endpoint_id!==t.purchase_id&&tx(t.tx_hash))
  must(typeof t.resource_key==='string'&&/^[a-z0-9.-]+\/[!-~]{1,500}$/.test(t.resource_key)&&!/[?#]/.test(t.resource_key))
  reason='pack_signature_or_schema'
  const p=signed(by_id,'/api/v1/evidence/'+t.purchase_id)
  const f=signed(by_tx,'/api/v1/evidence/'+net+':'+t.tx_hash)
  reason='mismatched_records'
  for(const x of [p,f]){
   must(x.schema==='vet402.evidence-pack/0.1'&&x.purchase_id===t.purchase_id&&x.observatory_endpoint_id===t.endpoint_id)
   must(x.record_url===origin+'/observatory/e/'+t.endpoint_id&&x.evidence_api_url===api+'evidence/'+t.purchase_id)
   must(addr(x.pay_to)&&x.pay_to===p.pay_to&&canon(x.ledger)===canon(p.ledger)&&x.judgment.purchase_stage==='delivered')
  }
  const l=p.ledger
  for(const k of ['network','purchase_id','resource_key','tx_hash'])must(l[k]===t[k])
  reason='receipt_or_terms'
  const set=signed(receipts,'/api/v1/receipts/'+t.purchase_id)
  const r=receiptOf(set)
  must(set.purchase_id===t.purchase_id&&r.purchase_id===t.purchase_id&&r.network===net&&r.resource_key===l.resource_key)
  must(r.method==='GET'&&r.tx_ref.kind==='tx'&&r.tx_ref.value===l.tx_hash&&r.pay_to.toLowerCase()===p.pay_to.toLowerCase())
  must(r.asset.toLowerCase()==='0x'+usdc&&r.amount_paid===l.confirmed_units&&r.amount_quoted===l.amount_units)
  must(typeof l.confirmed_units==='string'&&/^[1-9][0-9]{0,77}$/.test(l.confirmed_units)&&l.confirmed_units===l.amount_units)
  reason='status_or_response'
  must(l.status==='settled'&&r.outcome==='settled'&&r.delivery==='delivered'&&r.http_status===200&&l.http_status_paid===200)
  must(utc(l.attempted_at)&&utc(r.attempted_at)&&Math.floor(Date.parse(r.attempted_at)/1000)===Date.parse(l.attempted_at)/1000)
  must(r.response_basis==='full_body'&&digest(r.response_sha256)&&r.response_sha256===l.response_sha256)
  must(Number.isSafeInteger(r.response_bytes)&&r.response_bytes>0&&String(r.response_bytes)===l.response_bytes)
  reason='transfer_or_block'
  const observation=transferOf(rpc,l,p.pay_to)
  reason='query_digest'
  if(t.query_sha256!=null)must(digest(t.query_sha256))
  const refused=l.request_query==='refused'
  const available=!refused&&digest(l.request_query_sha256)
  if(available&&t.query_sha256!=null)must(l.request_query_sha256===t.query_sha256)
  return {id,result:'info',issuer:'vet402',kid,attempt:l.attempted_at,as_of:[p.issued_at,f.issued_at,set.retrieved_at].sort()[0],
   query:available&&t.query_sha256!=null?'digest_agrees':'unknown',query_refused:refused,query_bound_by_purchase_receipt:false,
   reported_http:200,reported_bytes:r.response_bytes,issuer_hashes_agree:true,terms_agree:true,observation,...mask}
 }catch{return {id,result:'hold',reason,...mask}}
}
export const graph={id,node_min:22,stdin_max:524288,actions:['graph','check'],key_pin:kid,key_rotation:'hold',
 input:{target:['network','tx_hash','endpoint_id','purchase_id','resource_key','query_sha256?'],by_id:['header','body'],by_tx:['header','body'],receipts:['header','body'],rpc:['chain_id','receipt','block']},
 header:'Vet402-Signature',body:'parsed_json',rpc:'results_only_block_without_expanded_transactions',state:['hold','info'],chain:net,
 scope:'dated_GET_exact_USDC_cross_check',limits:['historical_snapshot','issuer_key_pin','caller_supplied_rpc','no_chain_finality','no_response_body','no_reward_authority'],...mask}
async function run(){
 const [action,...rest]=process.argv.slice(2)
 let value={id,result:'hold',reason:'usage',...mask}
 if(!rest.length&&action==='graph')value=graph
 if(!rest.length&&action==='check'){
  try{
   const chunks=[];let n=0
   for await(const c of process.stdin){n+=c.length;must(n<=graph.stdin_max);chunks.push(c)}
   value=check(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks))))
  }catch{value={id,result:'hold',reason:'input',...mask}}
 }
 process.stdout.write(JSON.stringify(value)+'\n')
 if(value.result==='hold')process.exitCode=2
}
if(process.argv[1]&&realpathSync(process.argv[1])===fileURLToPath(import.meta.url))await run()
