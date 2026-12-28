#!/usr/bin/env node
import {createHash} from 'node:crypto'
const root='https://jobbi.org/gigs.json',gh='https://github.com/NSPG13/agent-bounties/issues/'
const events=['https://api.agentbounties.app','https://api.agentizable.ai'].map(s=>s+'/v1/base/autonomous-bounties/events?network=base-mainnet&bounty_id=')
const policy={index:'Jobbi (jobbi.org)',feed:root+'?lane=agent',terms:'https://jobbi.org/terms/',board:'Agent Bounties',source:'https://agentbounties.app',guide:'https://github.com/NSPG13/agent-bounties/blob/39aa762057075f57d03d0e67c5790df628bbe292/docs/agent-quickstart.md'}
const safe={schema:'wtn.jobbi.1',network:false,claims:false,apply:false,post:false,pay:false,sign:false,grant:false,checkout:false,order:false,automatic:false,live:false,authority:'none',policy}
const maxBytes=3200000,need=(ok,key)=>{if(!ok)throw Error(key)}
const issues=['size','syntax','encoding','format','source','time','id','duplicate','identity','money','precision','shape','status','mode']
const hold=e=>({...safe,decision:'hold',reason:issues.includes(e?.message)?e.message:'syntax',result:null})
export const graph={...safe,commands:['graph','check','example'],input:{format:'JSON Feed 1.1',via:'stdin',bytes:maxBytes,rows:4096,min_refresh_seconds:3600,source:'agentbounties',lane:'agent',network:'base-mainnet',currency:'USDC'},decisions:{hold:'Skip from the routing queue. The snapshot is insufficient or contradicts readiness.',recheck:'Only a candidate for a fresh, independent source check. No action authorized.',empty:'No covered rows.'},units:'Integer millionths of USDC as decimal strings. Reward, bond and disclosed external spend are separate figures. A refundable bond is not a fee.',identity:'SHA256 of the exact lower-case network, contract and bounty id joined by colons. Shared issue URLs are never a deduplication key.',limits:['Snapshot only. No verification of funding, provider status, settlement or profitability. No source lookup.','Ignores titles, instructions, arbitrary links and descriptions. Retains only checked board and source references.','Every candidate still needs a fresh source, terms, cost, eligibility, expiry and independent authorization check. Never auto-claim.']}
const text=x=>typeof x==='string',obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const when=s=>text(s)&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s.replace(/(\d\d)Z$/,(m,g)=>s.includes('.')?m:g+'.000Z')
const decimal=/^(?:0|[1-9]\d{0,8})(?:\.\d{1,6})?$/
function units(n){
 if(n===null||n===undefined)return null
 need(typeof n==='number'&&Number.isFinite(n)&&decimal.test(String(n)),'money')
 const [k,f='']=String(n).split('.')
 return BigInt(k)*1000000n+BigInt(f.padEnd(6,'0'))
}
const digits=n=>n===null?null:String(n)
function price(k,n,context){
 if(['amount','claim_bond_usdc','required_external_spend_usdc'].includes(k)&&typeof n==='number'){
  need(text(context?.source)&&decimal.test(context.source),'precision')
  const [i,f='']=context.source.split('.')
  need(units(n)===BigInt(i)*1000000n+BigInt(f.padEnd(6,'0')),'precision')
 }
 return n
}
export function check(data){
 try{
  need((text(data)||Buffer.isBuffer(data))&&Buffer.byteLength(data)<=maxBytes,'size')
  let src
  try{src=new TextDecoder('utf8',{fatal:true}).decode(Buffer.from(data))}catch{throw Error('encoding')}
  const feed=JSON.parse(src,price),meta=feed?._jobbi
  need(obj(feed)&&feed.version==='https://jsonfeed.org/version/1.1'&&obj(meta)&&Array.isArray(feed.items)&&feed.items.length<=4096,'format')
  need([root,policy.feed,root+'?source=agentbounties',policy.feed+'&source=agentbounties'].includes(feed.feed_url)&&meta.spec==='https://jobbi.org/gigs.schema.json','source')
  need(when(meta.generated),'time')
  need(meta.total===feed.items.length,'size')
  const pairs=new Map(),ids=new Set(),contracts=new Set(),rows=[]
  const sums={reward:0n,bond:0n,external_spend:0n}
  let open=0,unready=0,conflicts=0,escrow=0,unknown=0,additional=0,missing=0
  for(const it of feed.items){
   const q=it?._jobbi
   need(obj(it)&&obj(q)&&text(q.source)&&q.source.length>0,'shape')
   if(q.source!=='agentbounties')continue
   const e=q.extra
   need(q.source_name===policy.board&&q.source_url===policy.source&&q.lane==='agent'&&obj(q.reward)&&q.reward.currency==='USDC'&&q.reward.rail==='usdc-base'&&obj(e),'source')
   need(text(it.id)&&/^agentbounties:0x[0-9a-f]{64}$/.test(it.id),'id')
   const id=it.id.split(':')[1],contract=e.bounty_contract,link=e.source_url
   need(text(contract)&&/^0x[0-9a-f]{40}$/.test(contract)&&events.some(x=>it.url===x+id),'identity')
   need(text(link)&&link.startsWith(gh)&&/^[1-9]\d{0,9}$/.test(link.slice(gh.length)),'source')
   need(!ids.has(id),'duplicate')
   ids.add(id);contracts.add(contract)
   const key=createHash('sha256').update('base-mainnet:'+contract+':'+id).digest('hex')
   pairs.set(link,(pairs.get(link)??0)+1)
   const funds={reward:units(q.reward.amount),bond:units(e.claim_bond_usdc),external_spend:units(e.required_external_spend_usdc)}
   for(const [k,n]of Object.entries(funds)){
    if(n===null){sums[k]=null;missing++}
    else if(sums[k]!==null)sums[k]+=n
   }
   const ready=e.verification_ready,claim=q.claims_open,why=[]
   for(const flag of [ready,claim])need(flag==null||typeof flag==='boolean','status')
   if(claim===true)open++;else why.push(claim===false?'closed':'claim_unknown')
   if(ready===false){unready++;why.push('verification_unavailable');if(claim===true)conflicts++}
   if(ready==null){unknown++;why.push('verification_unknown')}
   if(q.payment_state==='escrowed')escrow++;else why.push('escrow_unconfirmed')
   if(q.expires!==null){
    need(when(q.expires),'time')
    if(Date.parse(q.expires)<=Date.parse(meta.generated))why.push('expired_at_snapshot')
   }
   if(Object.values(funds).includes(null))why.push('amount_unknown')
   if(funds.reward===0n)why.push('zero_reward')
   if(funds.external_spend>0n)additional++
   if(funds.reward!==null&&funds.external_spend!==null&&funds.external_spend>=funds.reward)why.push('no_margin_before_costs')
   const amounts=Object.fromEntries(Object.entries(funds).map(([k,n])=>[k,digits(n)]))
   rows.push({key,issue:link,events:it.url,decision:why.length?'hold':'recheck',reasons:why,amounts})
  }
  rows.sort((a,b)=>a.key<b.key?-1:1)
  const shared=[...pairs.values()].filter(n=>n>1)
  const total=rows.length,manual=rows.filter(x=>x.decision==='recheck').length
  const stats={input:feed.items.length,covered:total,contracts:contracts.size,issues:pairs.size,shared_issues:shared.length,shared_rows:shared.reduce((s,n)=>s+n,0),open,escrow_label:escrow,unready,unknown,conflicts,additional_spend:additional,missing_amounts:missing,no_margin:rows.filter(x=>x.reasons.includes('no_margin_before_costs')).length,hold:total-manual,recheck:manual}
  const amounts=Object.fromEntries(Object.entries(sums).map(([k,n])=>[k,digits(n)]))
  return {...safe,decision:!total?'empty':manual?'recheck':'hold',generated:meta.generated,stats,micro_usdc:amounts,rows}
 }catch(e){return hold(e)}
}
export function example(){
 const id='0x'+'1'.repeat(64)
 return {version:'https://jsonfeed.org/version/1.1',feed_url:policy.feed,_jobbi:{generated:'2026-01-01T01:00:00Z',total:1,spec:'https://jobbi.org/gigs.schema.json'},items:[{id:'agentbounties:'+id,url:events[0]+id,_jobbi:{source:'agentbounties',source_name:policy.board,source_url:policy.source,lane:'agent',reward:{currency:'USDC',rail:'usdc-base',amount:2},payment_state:'escrowed',claims_open:true,expires:null,extra:{source_url:gh+'1',verification_ready:false,bounty_contract:'0x'+'a'.repeat(40),required_external_spend_usdc:1,claim_bond_usdc:0.01}}}]}
}
if(import.meta.main){
 const [op='graph',...rest]=process.argv.slice(2)
 let out
 try{
  need(!rest.length,'mode')
  if(op==='graph')out=graph
  else if(op==='example')out={synthetic:true,...check(JSON.stringify(example()))}
  else{
   need(op==='check','mode')
   let n=0;const parts=[]
   for await(const chunk of process.stdin){n+=chunk.length;need(n<=maxBytes,'size');parts.push(chunk)}
   out=check(Buffer.concat(parts))
  }
 }catch(e){out=hold(e)}
 console.log(JSON.stringify(out))
 if(out.decision==='hold')process.exitCode=2
 if(out.decision==='empty')process.exitCode=3
}
