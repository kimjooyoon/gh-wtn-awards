import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

const base='Base Mainnet',vault='0xddbf3b1d7df7e2ba1655b4895d228a1bed8a1f99',asset='0x833589fcd6edb6e08f4c7c32d4f71b54bda02913'
const transfer='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const pool='0xafef06a571676c564e879b71d96eef58575073f7c701c3031c8e74ce9dc6e64e'
const fixed={schema:'wtn.slots.1',authority:'none',apply:false,earnings:null,remaining_balance:null,available_now:null,eligible:null,credit:0}
const check=(v,reason)=>{if(!v)throw Error(reason)}
const hex=s=>typeof s==='string'&&/^0x[a-f0-9]{64}$/.test(s)
const height=s=>typeof s==='string'&&/^0x[1-9a-f][a-f0-9]{0,15}$/.test(s)
const word=s=>'0x'+s.slice(2).padStart(64,'0')
const clean=s=>s.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,' ')
const once=(s,re)=>{const z=[...s.matchAll(re)];check(z.length===1,'field');return z[0]}
const digits=s=>{check(/^(?:0|[1-9]\d{0,2}(?:,\d{3}){0,2}|[1-9]\d{0,8})$/.test(s),'integer');return Number(s.replaceAll(',',''))}
const atomic=s=>{const [u,p='']=s.split('.');check(/^\d{0,6}$/.test(p),'precision');return String(BigInt(digits(u))*1000000n+BigInt(p.padEnd(6,'0')))}
const iso=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s
export function capacity({id,html,observed_at}){
 check(typeof id==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)&&id.length===36,'id')
 check(typeof html==='string'&&html.length<=1500000&&iso(observed_at),'input')
 const h=clean(html),s=h.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ')
 const canonical=once(h,/<link\s+rel="canonical"\s+href="([^"]{1,250})"\s*\/?>/gi)[1]
 check(canonical==='https://www.finchtech.ai/en/market/tasks/'+id,'canonical')
 const fields=once(s,/Reward recipients ([\d,]+) Total Rewards ([\d,]+(?:[.]\d{1,6})?) USDC Submitted ([\d,]+) /g)
 const limit=once(s,/Submitting accounts: ([\d,]+) \/ ([\d,]+)[.] /g)
 const paid=once(s,/Rewards paid ([\d,]+) \/ ([\d,]+) /g)
 const chain=once(s,/Chain (Base Mainnet|Injective|Avalanche) Vault /g)[1]
 const prefix=once(s,/Protocol evidence Pool ([a-f0-9]{8}) Create tx /g)[1]
 const warning=s.includes('Submission Limit Reached')
 const slots=digits(limit[2]),used=digits(limit[1]),winners=digits(fields[1]),paid_count=digits(paid[1])
 const amount=atomic(fields[2])
 check(id.startsWith(prefix)&&used===digits(fields[3])&&slots>0&&used<=slots&&winners>0&&paid_count<=winners&&winners===digits(paid[2])&&BigInt(amount)>0n,'inconsistent')
 check(warning===(used===slots),'closure')
 const out={id,observed_at,chain,amount_micro:amount,used,slots,winners,paid_count,decision:warning?'skip_full':'review_terms',html_sha256:createHash('sha256').update(html).digest('hex')}
 if(chain===base){
   check(once(h,/href="https:\/\/basescan[.]org\/address\/(0x[a-f0-9]{40})"/g)[1]===vault,'vault')
   out.tx=once(h,/href="https:\/\/basescan[.]org\/tx\/(0x[a-f0-9]{64})"/g)[1]
 }
 return out
}
export function deposit(row,proof){
 const {id,chain,block,finalized,receipt:r}=proof
 check(row.chain===base&&id===row.id&&chain==='0x2105'&&hex(row.tx)&&r.transactionHash===row.tx&&r.status==='0x1','transaction')
 check(height(block.number)&&block.number===r.blockNumber&&hex(block.hash)&&block.hash===r.blockHash&&height(finalized.number)&&hex(finalized.hash)&&BigInt(block.number)<=BigInt(finalized.number),'block')
 check(Array.isArray(r.logs)&&r.logs.length>0&&r.logs.length<=512,'logs')
 const seen=new Set()
 for(const l of r.logs){
   check(l.removed===false&&l.transactionHash===row.tx&&l.blockHash===block.hash&&l.blockNumber===block.number&&/^0x(0|[1-9a-f][a-f0-9]*)$/.test(l.logIndex)&&!seen.has(l.logIndex),'log')
   check(Array.isArray(l.topics)&&l.topics.every(hex),'topics')
   seen.add(l.logIndex)
 }
 const key='0x'+id.replaceAll('-','').padStart(64,'0')
 const ps=r.logs.filter(l=>l.address===vault&&l.topics[0]===pool&&l.topics[1]===key)
 check(ps.length===1&&ps[0].topics.length===3&&/^0x[0-9a-f]{384}$/.test(ps[0].data),'pool')
 const p=ps[0]
 check(p.data.slice(0,66)===word(asset)&&BigInt('0x'+p.data.slice(66,130)).toString()===row.amount_micro,'amount')
 const ts=r.logs.filter(l=>l.address===asset&&l.topics[0]===transfer&&l.topics[2]===word(vault))
 const t=ts[0]
 const same=ts.length===1&&t.topics.length===3&&t.topics[1]===p.topics[2]&&hex(t.data)&&BigInt(t.data).toString()===row.amount_micro&&BigInt(t.logIndex)<BigInt(p.logIndex)
 return {block:block.number,block_hash:block.hash,pool_log:p.logIndex,exact_inbound_log:same?t.logIndex:null,initial:same?'same_amount_transfer':'pool_event_only'}
}
export function checked(x){
 const row=capacity(x)
 return {...fixed,...row,...(x.proof?deposit(row,x.proof):{initial:'unchecked'})}
}
export const graph={...fixed,stdin:['id','html','observed_at','proof?'],html:'English public Finch task page with script and style elements removed internally',proof:['id','chain','receipt','block','finalized'],scope:'Supplied snapshot only. Caller must bind the page URL to the ID, record UTC read time and verify RPC sources independently.',network:'none',base:{vault,asset,transfer,pool},limits:['For new submissions. Existing entries may have update rights.','Recheck before spending. Partial capacity never authorizes dispatch.','Single Base deposit pattern only. A pool event without a matching inbound transfer may use existing credit. No live vault or payout inference.']}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
   if(process.argv[2]==='graph') console.log(JSON.stringify(graph))
   else {
     let n=0,b=[]
     for await(const x of process.stdin){n+=x.length;check(n<=2700000,'size');b.push(x)}
     console.log(JSON.stringify(checked(JSON.parse(Buffer.concat(b)))))
   }
 }catch{console.log(JSON.stringify({...fixed,decision:'unknown'}));process.exitCode=2}
}
