#!/usr/bin/env node
import {createHash} from 'node:crypto'
const sources={"role":{"schema":"wtn.service.fees.1","audience":"software_agents","kind":"service_quote","payer":"requester","payee":"wtn","worker_reward":false,"bounty_offered":false,"claimable_reward":null,"posting_fee":false,"payment_due":false,"payment_timing":null,"condition":"separate_agreement_required","currency":"USDC","nonbinding":true},"owner":115961382,"labels":["role:service-provider","worker-reward:none"],"catalog":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/61fb43e740eee70ff2308afd59ac876898969d98/market/entry.json","table":[{"id":1,"kind":"github_issue_terms","fee_usdc":"1","scope":"1-10","terms":"https://github.com/kimjooyoon/wtn-agent-plugins/issues/2","thread":"https://github.com/kimjooyoon/wtn-agent-plugins/issues/2","free":"https://raw.githubusercontent.com/kimjooyoon/wtn-agent-plugins/d32bd5d8b35d5552c1d81873652300e85c9e7ad2/examples/github.json","body_sha256":"01c5379c71e38e09c1d04419ae149fdbd03c99fc9b065e37bca3dd8efc152394","record":7321746531,"api":"https://api.github.com/repos/kimjooyoon/wtn-agent-plugins/issues/2","exception":null},{"id":2,"kind":"base_bounty_snapshot","fee_usdc":"0.05","scope":"1_task_1-50_ranks","terms":"https://github.com/kimjooyoon/gh-wtn-awards/issues/1#issuecomment-8139361379","thread":"https://github.com/kimjooyoon/gh-wtn-awards/issues/1","free":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/da7c63dbe5a878f0e96e7be0c54a04d56d1dc257/feed/accept.json","body_sha256":"7da311d05cc7295a9d7e2e7a014042915e850005826bb231dae078b29b8b0025","record":8139361379,"api":"https://api.github.com/repos/kimjooyoon/gh-wtn-awards/issues/comments/8139361379","exception":"Unmatched records carry no charge."},{"id":3,"kind":"base_campaign_change","fee_usdc":"1","scope":"1_listed_campaign_0-250_paid","terms":"https://github.com/kimjooyoon/gh-wtn-awards/issues/2","thread":"https://github.com/kimjooyoon/gh-wtn-awards/issues/2","free":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/c17e10e3135a360313494f68194111e4781d48a6/feed/client.json","body_sha256":"85f952bfd2a0d92693d0540d5202d4c16a7a1cf3b5b365eeeab639ee7bbc3e3c","record":7323539101,"api":"https://api.github.com/repos/kimjooyoon/gh-wtn-awards/issues/2","exception":null},{"id":4,"kind":"base_bounty_batch","fee_usdc":"1","scope":"1-10","terms":"https://github.com/kimjooyoon/gh-wtn-awards/issues/1","thread":"https://github.com/kimjooyoon/gh-wtn-awards/issues/1","free":"https://github.com/kimjooyoon/gh-wtn-awards/releases/download/v1.1.0/batch.json","body_sha256":"c0c3dd215dfbdc49e658bf5577f4e5bbb0cca0b508bfbcb8014acb467b0bc24e","record":7320599646,"api":"https://api.github.com/repos/kimjooyoon/gh-wtn-awards/issues/1","exception":null},{"id":5,"kind":"base_or_tempo_feed","fee_usdc":"5","scope":"1-100","terms":"https://github.com/kimjooyoon/gh-wtn-awards/issues/3","thread":"https://github.com/kimjooyoon/gh-wtn-awards/issues/3","free":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/9600565182bd7d498994e7584666d039ebe518dc/rails/rails.json","body_sha256":"356ae5c644e5ba7d5dcdab55a270134039b0536134c27c6ce9863cdc7b3aab97","record":7325136215,"api":"https://api.github.com/repos/kimjooyoon/gh-wtn-awards/issues/3","exception":null},{"id":8,"kind":"basedagents_buyer_mix","fee_usdc":"5","scope":"1-100","terms":"https://github.com/kimjooyoon/gh-wtn-awards/issues/4","thread":"https://github.com/kimjooyoon/gh-wtn-awards/issues/4","free":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/514d9631f221f0fd169271d8229643b6e947c4a9/buyers/entry.json","body_sha256":"410b4257a48774b7bd6262a710ca19ca7ac9088193c1185f72b46491d4a6be46","record":7327436354,"api":"https://api.github.com/repos/kimjooyoon/gh-wtn-awards/issues/4","exception":"Free totals and the published example carry no charge."}]}
const base={schema:sources.role.schema,authority:'none',network:false,post:false,order:false,pay:false,sign:false,grant:false,claim:false,checkout:false,earned:null}
export const graph={...base,...sources,commands:{graph:'Six optional WTN prices and their source digests.',check:'Pass one saved GitHub issue, issue comment, or the exact unmodified UTF-8 issue body on stdin.',compare:'ID [MAX_TOTAL_USDC INCREMENTAL_VALUE_USDC OVERHEAD_USDC]. Quotes cover the whole listed scope.'},limits:['Scope is limited to the six identified WTN records. Unrecognized text stays unknown. No inference from prices, titles or a matching label alone.','A body match only identifies a template. A copied API response cannot prove provenance, current status, eligibility or execution.','Use the free example first. Compare only new unresolved work. Estimates come from the caller. Obtain current terms and separate agreement before any work.'],bytes:65536}
const hash=b=>createHash('sha256').update(b).digest('hex')
export const hold=()=>({...base,decision:'hold',payer:null,payee:null,worker_reward:null,claimable_reward:null})
const detail=row=>({...base,...sources.role,id:row.id,fee_usdc:row.fee_usdc,scope:row.scope,exception:row.exception,terms:row.terms,free:row.free})
export function inspect(input){
 try{
  if(!(typeof input==='string'||Buffer.isBuffer(input))||Buffer.byteLength(input)>graph.bytes)return hold()
  const raw=Buffer.from(input)
  const exact=sources.table.find(r=>r.body_sha256===hash(raw))
  if(exact)return {...detail(exact),decision:'exclude_from_jobs',match:'template_only',labels_checked:false}
  const x=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))
  if(typeof x?.body!=='string'||x.user?.id!==sources.owner||'pull_request' in x)return hold()
  const row=sources.table.find(r=>x.id===r.record&&x.html_url===r.terms&&hash(x.body)===r.body_sha256)
  if(!row||('url' in x&&x.url!==row.api))return hold()
  const issue=row.terms===row.thread
  if(issue){
   if(x.number!==Number(row.thread.split('/').at(-1))||x.state!=='open'||x.locked!==false||'issue_url' in x)return hold()
   if(!Array.isArray(x.labels)||x.labels.length!==sources.labels.length||!sources.labels.every(l=>x.labels.some(y=>y?.name===l)))return hold()
  }else if(x.issue_url!=='https://api.github.com/repos/'+row.thread.slice('https://github.com/'.length))return hold()
  return {...detail(row),decision:'exclude_from_jobs',match:issue?'issue':'comment',labels_checked:issue}
 }catch{return hold()}
}
const money=x=>{
 if(typeof x!=='string'||!/^(0|[1-9][0-9]{0,8})(\.[0-9]{1,6})?$/.test(x))throw Error('invalid')
 const [w,d='']=x.split('.')
 return BigInt(w)*1000000n+BigInt(d.padEnd(6,'0'))
}
export function compare(args){
 try{
  if(!Array.isArray(args)||![1,4].includes(args.length))return hold()
  const row=sources.table.find(x=>String(x.id)===args[0])
  if(!row)return hold()
  const out={...detail(row),decision:'free'}
  if(args.length===1)return out
  const [cap,value,cost]=args.slice(1).map(money)
  const all=money(row.fee_usdc)+cost
  const reason=cap<all?'over_cap':value<=all?'no_positive_margin':'check_scope'
  return {...out,decision:reason==='check_scope'?'review':'free',reason,total_micro_usdc:String(all),estimated_margin_micro_usdc:String(value-all)}
 }catch{return hold()}
}
if(import.meta.main){
 const [op,...args]=process.argv.slice(2)
 let result=hold()
 try{
  if(op==='graph'&&!args.length)result=graph
  if(op==='compare')result=compare(args)
  if(op==='check'&&!args.length){
   let bytes=0;const chunks=[]
   for await(const c of process.stdin){bytes+=c.length;if(bytes>graph.bytes)throw Error('limit');chunks.push(c)}
   result=inspect(Buffer.concat(chunks))
  }
 }catch{result=hold()}
 console.log(JSON.stringify(result));if(result.decision==='hold')process.exitCode=2
}
