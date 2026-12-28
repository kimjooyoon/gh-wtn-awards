#!/usr/bin/env node
import {createHash} from 'node:crypto'
const sha=x=>createHash('sha256').update(x).digest('hex')
const base=Object.freeze({schema:'wtn.rails.reconcile.1',authority:'none',network:false,pay:false,sign:false,wallet:false,order:false,post:false,telemetry:false,income:null,approval:false,chain_checked:false})
const ref='3c6758f83e333c2e06e7c53720f709d6cf3da07bfd462d3b5500f9012fbfd00a',max=2097152
const asset=c=>c===4217?'OUSD':'USDC'
export const graph={...base,runtime:'Node.js 22.18+',commands:{graph:'Offline interface',example:'Synthetic check input',check:'stdin = [dues, events] with numeric indices starting at zero',replay:'stdin = exact reference bytes. Uses historical rows twice with reversed order on pass two.'},
 reference:{url:'https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/9600565182bd7d498994e7584666d039ebe518dc/rails/rails.json',sha256:ref},
 due:['chain','reference','rank','expected_micro'],event:['due_index','attempt','phase','amount_micro','tx_or_null','transfer_log_or_null'],
 result:['status','matched_micro','pending_attempts','failed_attempts','distinct_transfers'],
 movement:['due_index','tx','transfer_log','amount_micro'],phase:['pending','failed','final'],status:['unseen','pending','failed','partial','exact','review'],
 terms:['Use chain 4217 for OUSD or 8453 for USDC. Amounts are positive decimal strings in millionths. Each reference matches TSK- plus eight uppercase ASCII letters or digits. Rank starts at one.',
 'Each numeric attempt is unique to one due and amount across this batch. A terminal event supersedes pending in either order. Provide a lowercase 32-byte transaction hash and nonnegative transfer log index only for final.',
 'Before marking an event final, independently validate network, token, sender, recipient, successful receipt, block and finality. No raw logs, signatures, secrets or identity data needed.',
 'Equal chain, transaction and Transfer log index indicate the same movement. Changed amount or attribution holds the batch. Review overpayment or exact amount with an unresolved attempt manually. No amount becomes spendable.',
 'Use the complete bounded batch on each call. For separate windows, persist your own unique movement keys and commit atomically with the application ledger. No durable state or cross-process lock.',
 'This checks arithmetic and input consistency only. The replay derives both sides from one historical sample. No proof of funding, delivery, ownership, confirmation or payment.'],
 limits:{bytes:max,dues:2048,events:8192,micro_digits:25}}
function need(ok,code){if(!ok)throw Error(code)}
function money(v){need(typeof v==='string'&&/^[1-9][0-9]{0,24}$/.test(v),'amount');return BigInt(v)}
const int=v=>Number.isSafeInteger(v)&&v>=0&&!Object.is(v,-0)
const tuple=(x,n)=>Array.isArray(x)&&x.length===n
function run(x){
 need(tuple(x,2),'batch')
 const [dues,events]=x
 need(Array.isArray(dues)&&dues.length>0&&dues.length<=2048&&Array.isArray(events)&&events.length<=8192,'count')
 const keys=new Set(),attempts=new Map(),payments=new Map(),groups=new Map()
 const rows=dues.map(d=>{
  need(tuple(d,4),'due')
  const [c,r,k,v]=d
  need((c===4217||c===8453)&&typeof r==='string'&&/^TSK-[A-Z0-9]{8}$/.test(r)&&int(k)&&k>0&&k<=128,'due_key')
  const key=[c,r,k].join('/')
  need(!keys.has(key),'duplicate_due');keys.add(key)
  if(!groups.has(c))groups.set(c,{expected:0n,observed:0n,transfers:0})
  const want=money(v);groups.get(c).expected+=want
  return {c,want,sum:0n,n:0,pending:0,failed:0}
 })
 for(const e of events){
  need(tuple(e,6),'event')
  const [i,id,phase,v,tx,log]=e
  need(int(i)&&i<dues.length&&int(id)&&int(phase)&&phase<=2,'event_key')
  const d=rows[i],amount=money(v)
  if(phase===2)need(typeof tx==='string'&&/^0x[0-9a-f]{64}$/.test(tx)&&!/^0x0+$/.test(tx)&&int(log),'movement')
  else need(tx===null&&log===null,'unconfirmed')
  const a=attempts.get(id)
  if(a){
   need(a.i===i&&a.v===v,'attempt_binding')
   if(phase===0)continue
   if(a.phase!==0){need(a.phase===phase&&a.tx===tx&&a.log===log,'terminal_conflict');continue}
  }
  attempts.set(id,{i,v,phase,tx,log})
  if(phase!==2)continue
  const key=d.c+'/'+tx+'/'+log,prior=payments.get(key)
  if(prior){need(prior[0]===i&&prior[3]===v,'movement_conflict');continue}
  payments.set(key,[i,tx,log,v]);d.n++;d.sum+=amount
  const g=groups.get(d.c);g.observed+=amount;g.transfers++
 }
 for(const {i,phase}of attempts.values()){
  if(phase===0)rows[i].pending++
  if(phase===1)rows[i].failed++
 }
 const counts=Array(6).fill(0)
 const result=rows.map(d=>{
  const s=d.sum>d.want||d.sum===d.want&&d.pending?5:d.sum===d.want?4:d.sum>0n?3:d.pending?1:d.failed?2:0
  counts[s]++
  return [s,String(d.sum),d.pending,d.failed,d.n]
 })
 const totals=[...groups].sort((a,b)=>a[0]-b[0]).map(([chain,g])=>({chain,token:asset(chain),expected_micro:String(g.expected),observed_micro:String(g.observed),transfers:g.transfers}))
 const movements=[...payments.values()].sort((a,b)=>a[0]-b[0]||(a[1]<b[1]?-1:a[1]>b[1]?1:0)||a[2]-b[2])
 return {...base,decision:counts[4]===rows.length?'all_exact':'review',counts,totals,result,movements}
}
const errors=new Set(['batch','count','due','due_key','duplicate_due','event','event_key','amount','attempt_binding','terminal_conflict','unconfirmed','movement','movement_conflict','digest','size','wire','command'])
function hold(e){return {...base,decision:'hold',reason:errors.has(e?.message)?e.message:'format'}}
export function reconcile(x){try{return run(x)}catch(e){return hold(e)}}
export function example(){
 const tx='0x'+'b'.repeat(64)
 return [[[4217,'TSK-EXAMPLE1',1,'30000'],[4217,'TSK-EXAMPLE1',2,'30000']],[[0,11,2,'30000',tx,8],[0,11,0,'30000',null,null],[0,11,2,'30000',tx,8],[1,12,2,'30000',tx,10]]]
}
function replay(bytes){
 need(sha(bytes)===ref,'digest')
 const dues=[],events=[],lost=new Map(),seen=new Set()
 const ledger=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
 for(const [c,r,,,,,tx,,,pairs]of ledger.rows)for(const [k,v,,log]of pairs){
  const i=dues.length,key=c+'/'+tx+'/'+v
  if(seen.has(key)){
   const x=lost.get(c)||{n:0,value:0n};x.n++;x.value+=BigInt(v);lost.set(c,x)
  }
  seen.add(key)
  dues.push([c,r,k,v]);events.push([i,i,2,v,tx,log])
 }
 const one=run([dues,events]),two=run([dues,events.concat([...events].reverse())])
 need(JSON.stringify(one)===JSON.stringify(two)&&one.decision==='all_exact','batch')
 return {...base,decision:'reproduced',source:ref,sampled_at:ledger.source.at,transactions:ledger.rows.length,original:events.length,with_replays:events.length*2,unchanged:true,counts:one.counts,totals:one.totals,simulated_missing_if_keyed_by_chain_tx_amount:one.totals.map(({chain,token})=>({chain,token,count:lost.get(chain)?.n??0,micro:String(lost.get(chain)?.value??0n)}))}
}
export function processBytes(op,buf){
 try{
  need(buf.length<=max,'size')
  if(op==='replay')return replay(buf)
  need(op==='check','command')
  const text=new TextDecoder('utf-8',{fatal:true}).decode(buf)
  let depth=0
  for(const s of text){if(s==='[')need(++depth<=3,'wire');if(s===']')need(--depth>=0,'wire')}
  need(depth===0,'wire')
  const x=JSON.parse(text)
  need(JSON.stringify(x)===text.replace(/[ \t\r\n]/g,''),'wire')
  return run(x)
 }catch(e){return hold(e)}
}
if(import.meta.main){
 try{
  const op=process.argv[2]??'graph'
  need(process.argv.length<=3&&Object.hasOwn(graph.commands,op),'command')
  let out
  if(op==='graph')out=graph
  else if(op==='example')out=example()
  else {const chunks=[];let n=0;for await(const b of process.stdin){n+=b.length;need(n<=max,'size');chunks.push(b)}out=processBytes(op,Buffer.concat(chunks))}
  console.log(JSON.stringify(out))
  if(out.decision==='hold')process.exitCode=2
  if(out.decision==='review')process.exitCode=3
 }catch(e){console.log(JSON.stringify(hold(e)));process.exitCode=2}
}
