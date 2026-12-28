#!/usr/bin/env node
import {createHash} from 'node:crypto'
const api='https://api.taskmarket.dev/api/tasks/'
const networks=Object.freeze({
 4217:Object.freeze({chain:4217,code:'0x1079',token:'OUSD',decimals:6,rpc:'https://rpc.tempo.xyz',market:'0xf4f4a00011b080ebc1e599a765d8bce7557b97e7',asset:'0x20c0000000000000000000006a37da5c996874be'}),
 8453:Object.freeze({chain:8453,code:'0x2105',token:'USDC',decimals:6,rpc:'https://mainnet.base.org',market:'0xddc6cc3e4d11c1f3527b867c7dad4ed9869c33f7',asset:'0x833589fcd6edb6e08f4c7c32d4f71b54bda02913'})
})
const boundary={schema:'wtn.rails.1',authority:'none',sign:false,wallet:false,pay:false,post:false,claim:false,eligible:null,income:null,independent_users:null,telemetry:false}
const columns=['chain','ref','task','tap','submissions','total','tx','block','block_hash','pairs']
const pair=['rank','amount','completion_log','transfer_log']
const paid='0x0c01e82f21f6dc480e3553e62cba7e6511685aa15d312f971ea64663bef07ecb'
const transfer='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
export const graph={...boundary,networks,api,paid,transfer,columns,pair,tap:{0:'Empty verifiedBy list',1:'tap:identity:verified only'},runtime:'Node.js >= 22.18',unit:'Unsigned integer strings in millionths of the network token. No conversion.',commands:{graph:'Offline interface',verify:'Offline stdin {id,task,chain,receipt,block,finalized}. Chain is the RPC hex result.',sum:'Offline stdin array of 1 to 100 rows. Local arithmetic only.',check:'Offline stdin rails.json with expected SHA-256 of the exact file as argument. Recompute rows and split totals. Get the digest independently.',read:'One task ID. Read its public record and four read-only RPC calls. Reveals the query to those services.'},limits:['Public completed zero-fee bounties only. Positive awards to distinct workers in one transaction. No campaign, redirect or fee support.','TaskMarket supplies ranks, submission counts and verifiedBy. A missing TAP flag says nothing about other entry conditions.','Receipt matching uses one RPC per chain including its reported finalized height. No consensus proof. A local file alone cannot establish payment or identity.','Never combine amounts across tokens. Operator income, fees outside the transfers, eligibility and conversion value remain unknown.'],base_source:'https://github.com/kimjooyoon/gh-wtn-awards/commit/d1bf01bfe43f013c962510ee5ebca8d220d4aea2'}
function network(n){need(n===4217||n===8453,'chain');return networks[n]}
function gate(t){
 need(Array.isArray(t.verifiedBy)&&(t.verifiedBy.length===0||t.verifiedBy.length===1&&t.verifiedBy[0]==='tap:identity:verified'),'verification')
 need(t.hasAccessPassword===false&&Number.isSafeInteger(t.submissionCount)&&t.submissionCount>=t.awardCount,'fields')
 need(typeof t.referenceCode==='string'&&/^TSK-[A-Z0-9]{8}$/.test(t.referenceCode),'reference')
 return t.verifiedBy.length
}
const expectedHash=b=>createHash('sha256').update(b).digest('hex')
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
 need(id(key)&&key===t?.id&&network(t.chainId)&&t.mode==='bounty'&&t.taskVisibility==='public','scope')
 need(t.status==='completed'&&t.phase==='resolved','not_complete')
 need(t.platformFeeBps===0,'fee_scope');gate(t)
 need(Array.isArray(t.awards)&&t.awardCount===t.awards.length&&t.awards.length>0&&t.awards.length<=128,'count')
 const hash=t.awards[0]?.settlementTxHash
 need(id(hash)&&t.awards.every(a=>a?.settlementTxHash===hash),'one_transaction')
 return hash
}
export function verify(input){
 try{
  const {id:key,task:t,chain,receipt:r,block:b,finalized:f}=input
  const hash=identity(key,t)
  const {market,asset,code}=network(t.chainId)
  need(chain===code&&r.status==='0x1'&&r.transactionHash===hash,'receipt')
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
   if(emitter===asset&&k[0]===transfer&&k[1]===sender){
    need(k.length===3&&hex(row.data,64)&&!moves.has(k[2]),'token_event')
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
   need(qty(award.pos)<=9007199254740991n&&qty(move.pos)<=9007199254740991n,'index')
   rows.push([rank,String(value),Number(award.pos),Number(move.pos)])
   sum+=value
  }
  need(!awards.size&&!moves.size&&sum===money(t.netReward)&&sum===money(t.reward),'total')
  rows.sort((a,b)=>a[0]-b[0])
  need(qty(b.number)<=9007199254740991n,'height')
  return {...boundary,decision:'matched',chain:t.chainId,token:network(t.chainId).token,row:[t.chainId,t.referenceCode,key,gate(t),t.submissionCount,String(sum),hash,Number(b.number),b.hash,rows],finalized_height:f.number}
 }catch(e){return hold(e)}
}
async function bounded(stream,limit){
 let size=0
 const parts=[]
 for await(const b of stream){size+=b.byteLength;need(size<=limit,'limit');parts.push(b)}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts)))
}
async function json(path,body){
 const r=await fetch(path,{method:body?'POST':'GET',headers:{accept:'application/json','user-agent':'WTN-Awards/1.0',...body?{'content-type':'application/json'}:{}},credentials:'omit',redirect:'error',signal:AbortSignal.timeout(16000),...body?{body:JSON.stringify(body)}:{}})
 if(!r.ok||!r.headers.get('content-type')?.toLowerCase().startsWith('application/json')){
  await r.body?.cancel()
  throw new Hold(r.status===429?'rate_limit':'source')
 }
 return bounded(r.body,3000000)
}
async function call(rpc,method,params){
 const x=await json(rpc,{jsonrpc:'2.0',id:1,method,params})
 need(!x.error&&x.jsonrpc==='2.0'&&x.id===1&&x.result!=null,'rpc')
 return x.result
}
export async function read(key){
 try{
  need(id(key),'task_id')
  const task=await json(api+key)
  const hash=identity(key,task),{rpc,code}=network(task.chainId)
  const chain=await call(rpc,'eth_chainId',[])
  need(chain===code,'chain')
  const receipt=await call(rpc,'eth_getTransactionReceipt',[hash])
  need(receipt.transactionHash===hash&&qty(receipt.blockNumber)>0n,'receipt')
  const finalized=await call(rpc,'eth_getBlockByNumber',['finalized',false])
  need(qty(finalized.number)>=qty(receipt.blockNumber),'pending')
  const block=await call(rpc,'eth_getBlockByNumber',[receipt.blockNumber,false])
  return {...verify({id:key,task,chain,receipt,block,finalized}),source:'taskmarket_and_public_rpc',at:new Date().toISOString()}
 }catch(e){return hold(e instanceof Hold?e:new Hold('source'))}
}
function split(rows){
 need(Array.isArray(rows)&&rows.length>0&&rows.length<=100,'count')
 const refs=new Set(),ids=new Set(),txs=new Set(),heights=new Map(),logs=new Set(),groups=new Map()
 const once=(set,key)=>{need(!set.has(key),'duplicate');set.add(key)}
 for(const row of rows){
  need(Array.isArray(row)&&row.length===columns.length,'row')
  const [chain,ref,key,tap,submits,total,tx,block,hash,pairs]=row
  const {token}=network(chain)
  need(id(key)&&id(tx)&&id(hash)&&typeof ref==='string'&&/^TSK-[A-Z0-9]{8}$/.test(ref),'ids')
  need(Number.isSafeInteger(block)&&block>0&&[0,1].includes(tap),'terms')
  need(Array.isArray(pairs)&&pairs.length>0&&pairs.length<=128&&Number.isSafeInteger(submits)&&submits>=pairs.length,'entries')
  once(ids,key);once(refs,ref);once(txs,chain+'-'+tx)
  const height=chain+'-'+block
  need(!heights.has(height)||heights.get(height)===hash,'block_conflict')
  heights.set(height,hash)
  let sum=0n
  for(const [i,r] of pairs.entries()){
   need(Array.isArray(r)&&r.length===4&&r[0]===i+1&&money(r[1])>0n,'pair')
   for(const n of r.slice(2)){
    need(Number.isSafeInteger(n)&&n>=0,'log')
    once(logs,height+'-'+n)
   }
   sum+=money(r[1])
  }
  need(money(total)===sum,'total')
  const g=token+tap
  if(!groups.has(g))groups.set(g,{chain,token,tap,tasks:0,pairs:0,submissions:0,micro:'0'})
  const r=groups.get(g)
  r.tasks++;r.pairs+=pairs.length;r.submissions+=submits
  need(Number.isSafeInteger(r.submissions),'submissions')
  r.micro=String(BigInt(r.micro)+sum)
 }
 return {tasks:rows.length,transactions:txs.size,logs:logs.size,groups:[...groups.values()].sort((a,b)=>a.chain-b.chain||a.tap-b.tap)}
}
export function sum(rows){
 try{return {...boundary,decision:'recounted',network:false,source_checked:false,totals:split(rows)}}catch(e){return hold(e)}
}
export function check(bytes,expected){
 try{
  need(typeof expected==='string'&&/^[0-9a-f]{64}$/.test(expected)&&expectedHash(bytes)===expected,'digest')
  const x=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
  need(x.schema===boundary.schema&&JSON.stringify(columns)===JSON.stringify(x.columns)&&JSON.stringify(pair)===JSON.stringify(x.pair),'format')
  const result=sum(x.rows)
  need(result.decision==='recounted'&&JSON.stringify(result.totals)===JSON.stringify(x.totals),'summary')
  return {...result,exact_bytes:true}
 }catch(e){return hold(e)}
}
export async function run(args,input){
 try{
  const [op,k]=args
  need(['read','graph','verify','sum','check'].includes(op)&&args.length===(op==='check'||op==='read'?2:1),'args')
  if(op==='graph')return graph
  if(op==='read')return read(k)
  if(op==='check'){
   const buf=[];let n=0
   for await(const b of input){n+=b.byteLength;need(n<=2000000,'limit');buf.push(b)}
   return check(Buffer.concat(buf),k)
  }
  const x=await bounded(input,8000000)
  if(op==='sum')return sum(x)
  return {...verify(x),source:'caller_supplied',network:false}
 }catch(e){return hold(e)}
}
if(import.meta.main){
 const x=await run(process.argv.slice(2),process.stdin)
 console.log(JSON.stringify(x))
 if(x.decision==='hold')process.exitCode=1
}
