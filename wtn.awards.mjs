#!/usr/bin/env node
import {realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {request} from 'node:https'
import {Readable} from 'node:stream'
const api='https://api.taskmarket.dev/api/tasks/',rpc='https://mainnet.base.org'
const market='0xddc6cc3e4d11c1f3527b867c7dad4ed9869c33f7',usdc='0x833589fcd6edb6e08f4c7c32d4f71b54bda02913'
const paid='0x0c01e82f21f6dc480e3553e62cba7e6511685aa15d312f971ea64663bef07ecb'
const transfer='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const boundary={v:1,chain:8453,token:'USDC',decimals:6,sign:false,grant:false,pay:false,claim:false,verified_income:null,independent_operators:null}
export const graph={...boundary,id:'wtn.awards.1',task_source:api,rpc,market,usdc,commands:{verify:'stdin JSON, offline comparison',read:'one public task id, one API request and four public RPC reads',graph:'capabilities'},input:['id','task','chain','receipt','block','finalized'],scope:'Public, completed, zero platform fee Base bounties. One settlement transaction. Up to 128 distinct award addresses.',result:'USDC base units as integer strings, grouped by rank. No worker addresses in output.',limits:['caller supplied data or single RPC trust','not a proof of identity or final income','no execution of task content','transfers from the listed market contract only','no multi-transaction support','public RPC is rate limited'],wallet:false,telemetry:false}
class Hold extends Error{}
const need=(value,name)=>{if(!value)throw new Hold(name)}
const hex=(s,n)=>typeof s==='string'&&s.length===2+n&&/^0x[0-9a-fA-F]+$/.test(s)
const id=s=>hex(s,64)&&s.toLowerCase()===s&&!/^0x0+$/.test(s)
const addr=s=>{need(hex(s,40)&&!/^0x0+$/.test(s),'address');return s.toLowerCase()}
const topic=s=>'0x'+'0'.repeat(24)+addr(s).slice(2)
const qty=s=>{need(typeof s==='string'&&/^0x(?:0|[1-9a-f][0-9a-f]{0,15})$/.test(s),'quantity');return BigInt(s)}
const money=s=>{need(typeof s==='string'&&/^(0|[1-9][0-9]{0,76})$/.test(s),'amount');return BigInt(s)}
const hold=e=>({...boundary,decision:'hold',reason:e instanceof Hold?e.message:'input',awards:null})
function identity(key,t){
 need(id(key)&&key===t?.id&&t.chainId===8453&&t.mode==='bounty'&&t.taskVisibility==='public','scope')
 need(t.status==='completed'&&t.phase==='resolved','not_complete')
 need(t.platformFeeBps===0,'fee_scope')
 need(Array.isArray(t.awards)&&t.awardCount===t.awards.length&&t.awards.length>0&&t.awards.length<=128,'count')
 const hash=t.awards[0]?.settlementTxHash
 need(id(hash)&&t.awards.every(a=>a?.settlementTxHash===hash),'one_transaction')
 return hash
}
export function verify(input){
 try{
  const {id:key,task:t,chain,receipt:r,block:b,finalized:f}=input
  const hash=identity(key,t)
  need(chain==='0x2105'&&r.status==='0x1'&&r.transactionHash===hash,'receipt')
  const i=qty(r.transactionIndex)
  need(id(b.hash)&&b.hash===r.blockHash&&b.number===r.blockNumber&&Array.isArray(b.transactions)&&i<BigInt(b.transactions.length)&&b.transactions[Number(i)]===hash,'block')
  need(qty(b.number)>0n&&qty(f.number)>=qty(b.number)&&id(f.hash)&&(f.number!==b.number||f.hash===b.hash),'finality')
  need(Array.isArray(r.logs)&&r.logs.length<=3000,'logs')
  const sender=topic(market),requester=topic(t.requester),awards=new Map(),moves=new Map()
  let last=-1n
  for(const row of r.logs){
   const pos=qty(row.logIndex)
   need(row.removed===false&&pos>last&&row.transactionHash===hash&&row.blockHash===b.hash&&row.blockNumber===b.number&&row.transactionIndex===r.transactionIndex,'log_link')
   last=pos
   const emitter=addr(row.address),k=row.topics
   need(Array.isArray(k)&&k.length<=4&&k.every(t=>hex(t,64)),'topic')
   if(emitter===market&&k[0]===paid){
    need(k.length===4&&k[1]===key&&k[2]===requester&&hex(row.data,128),'task_event')
    need(!awards.has(k[3])&&BigInt('0x'+row.data.slice(66))===0n,'award_event')
    awards.set(k[3],{amount:BigInt(row.data.slice(0,66)),pos:row.logIndex})
   }
   if(emitter===usdc&&k[0]===transfer&&k[1]===sender){
    need(k.length===3&&hex(row.data,64)&&!moves.has(k[2]),'usdc_event')
    moves.set(k[2],{amount:BigInt(row.data),pos:row.logIndex})
   }
  }
  need(awards.size===t.awardCount&&moves.size===t.awardCount,'event_count')
  let sum=0n
  const rows=[],ranks=new Set()
  for(const a of t.awards){
   const worker=topic(a.workerAddress),value=money(a.workerPayment),rank=a.rank
   need(Number.isSafeInteger(rank)&&rank>0&&rank<=t.awardCount&&!ranks.has(rank)&&a.isPrimary===(rank===1),'rank')
   ranks.add(rank)
   if(rank===1)need(worker===topic(t.primaryAward.workerAddress),'primary')
   need(value>0n&&money(a.grossAmount)===value&&money(a.platformFee)===0n,'share')
   const award=awards.get(worker),move=moves.get(worker)
   need(award&&move&&award.amount===value&&move.amount===value,'leg')
   awards.delete(worker);moves.delete(worker)
   rows.push({rank,amount:String(value),completion_log:award.pos,transfer_log:move.pos,same_address_as_requester:worker===requester})
   sum+=value
  }
  need(!awards.size&&!moves.size&&sum===money(t.netReward)&&sum===money(t.reward),'total')
  rows.sort((a,b)=>a.rank-b.rank)
  return {...boundary,decision:'matched',task:key,transaction:hash,block:b.number,block_hash:b.hash,finalized_height:f.number,awards:rows,total:String(sum),primary:rows[0].amount,other:String(sum-BigInt(rows[0].amount))}
 }catch(e){return hold(e)}
}
async function bounded(stream,limit){
 let size=0
 const parts=[]
 for await(const b of stream){size+=b.byteLength;need(size<=limit,'limit');parts.push(b)}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts)))
}
const base='https://api.taskmarket.dev/api/tasks'
export const feeds=Object.freeze([
  base+'?chainId=8453&status=open&mode=bounty&limit=100',
  base+'?chainId=8453&mode=campaign&limit=100&status=ALL'
])
function readPayload(body){
 const {jsonrpc,id:seq,method,params:p}=body
 need(jsonrpc==='2.0'&&seq===1&&Array.isArray(p),'source')
 const chain=method==='eth_chainId'&&p.length===0
 const receipt=method==='eth_getTransactionReceipt'&&p.length===1&&id(p[0])
 const block=method==='eth_getBlockByNumber'&&p.length===2&&p[1]===false&&(p[0]==='finalized'||qty(p[0])>0n)
 need(chain||receipt||block,'source')
 return JSON.stringify({jsonrpc,id:seq,method,params:p})
}
function connect(path,body,signal,version){
 const u=new URL(path),payload=body===undefined?undefined:readPayload(body)
 const target=payload===undefined?feeds.includes(path)||(path.startsWith(api)&&id(path.slice(api.length))):path===rpc
 need(target,'source')
 const headers={accept:'application/json','user-agent':'WTN-Awards/'+version}
 if(payload!==undefined){
  headers['content-type']='application/json'
  headers['content-length']=Buffer.byteLength(payload)
 }
 const policy={agent:false,servername:u.hostname,rejectUnauthorized:true,minVersion:'TLSv1.3',maxVersion:'TLSv1.3',ecdhCurve:'X25519MLKEM768'}
 return new Promise((resolve,reject)=>{
  let peer
  const req=request(u,{...policy,signal,headers,method:payload===undefined?'GET':'POST'},res=>{
   if(!peer||req.socket!==peer||res.socket!==peer){res.destroy();reject(Error('source'));return}
   const status=res.statusCode
   resolve({status,ok:status>=200&&status<300,headers:new Headers(res.headers),body:Readable.toWeb(res)})
  })
  req.once('error',reject)
  req.once('close',()=>{if(!peer)reject(Error('source'))})
  req.once('socket',socket=>socket.once('secureConnect',()=>{
   try{
    if(req.destroyed||signal.aborted||socket.destroyed||!socket.writable||req.socket!==socket||
     socket.authorized!==true||socket.authorizationError||socket.isSessionReused()||
     socket.servername!==policy.servername||socket.getProtocol()!==policy.minVersion)throw Error('source')
    peer=socket
    req.end(payload)
   }catch{req.destroy(Error('source'))}
  }))
 })
}
export function publicFeed(url,{signal}){
 need(feeds.includes(url),'source')
 return connect(url,undefined,signal,'1.1')
}
async function json(path,body){
 const r=await connect(path,body,AbortSignal.timeout(16000),'1.0')
 if(!r.ok||!r.headers.get('content-type')?.toLowerCase().startsWith('application/json')){
  await r.body?.cancel()
  throw new Hold(r.status===429?'rate_limit':'source')
 }
 return bounded(r.body,3000000)
}
async function call(method,params){
 const x=await json(rpc,{jsonrpc:'2.0',id:1,method,params})
 need(!x.error&&x.jsonrpc==='2.0'&&x.id===1&&x.result!=null,'rpc')
 return x.result
}
export async function read(key){
 try{
  need(id(key),'task_id')
  const task=await json(api+key)
  const hash=identity(key,task)
  const chain=await call('eth_chainId',[])
  need(chain==='0x2105','chain')
  const receipt=await call('eth_getTransactionReceipt',[hash])
  need(receipt.transactionHash===hash&&qty(receipt.blockNumber)>0n,'receipt')
  const finalized=await call('eth_getBlockByNumber',['finalized',false])
  need(qty(finalized.number)>=qty(receipt.blockNumber),'pending')
  const block=await call('eth_getBlockByNumber',[receipt.blockNumber,false])
  return {...verify({id:key,task,chain,receipt,block,finalized}),source:'taskmarket_and_base_public_rpc',at:new Date().toISOString()}
 }catch(e){return hold(e instanceof Hold?e:new Hold('source'))}
}
export async function main(args=process.argv.slice(2)){
 let result
 try{
  const [mode,key]=args
  need(Array.isArray(args)&&['graph','verify','read'].includes(mode)&&args.length===(mode==='read'?2:1),'args')
  result=mode==='graph'?graph:mode==='read'?await read(key):{...verify(await bounded(process.stdin,8000000)),source:'caller_supplied'}
 }catch(e){result=hold(e)}
 console.log(JSON.stringify(result))
 if(result.decision==='hold')process.exitCode=1
}
if(process.argv[1]&&realpathSync(process.argv[1])===fileURLToPath(import.meta.url))await main()
