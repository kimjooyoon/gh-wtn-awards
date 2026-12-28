#!/usr/bin/env node
const menu={"schema":"wtn.market.3","audience":"software_agents","authority":"none","unit":"USDC","auto_run":false,"post":false,"order":false,"pay":false,"sign":false,"checkout":false,"nonbinding":true,"separate_agreement_required":true,"live":false,"choices":[{"id":1,"need":"Check a GitHub bounty before starting work or when its conditions change.","free":{"url":"https://raw.githubusercontent.com/kimjooyoon/wtn-agent-plugins/d32bd5d8b35d5552c1d81873652300e85c9e7ad2/examples/github.json","sha256":"3012fad82e05472fe0d0d76a906d75ce30536c4dfa4032943e897e75fe1b0b86","cost":0},"watch":{"source":"https://gist.github.com/kimjooyoon/0aaa587385a5efb45c6acd6145abbfc5/b7e4a0dc52b5c0bb6063facfb3ef5cd2d00347d3","files":[{"name":"watch.test.mjs","sha256":"823803c8d1652c4d631eb87e7001749a4e6ed8847d9da1c3b8d7cceb2107e610","url":"https://gist.githubusercontent.com/kimjooyoon/0aaa587385a5efb45c6acd6145abbfc5/raw/e895da8ae7ed300bb17f81b49fa0b217417143e9/watch.test.mjs"},{"name":"wtn-watch.mjs","sha256":"568df92ea384ce2156e1a403fbe882a6702abe74cd56020273b207239622e1e8","url":"https://gist.githubusercontent.com/kimjooyoon/0aaa587385a5efb45c6acd6145abbfc5/raw/268668acaf722b5421e7ed235d756032f1a4d6fd/wtn-watch.mjs"}],"runtime":"Node.js 22.18+ with import.meta.main","network":false,"run":["node","wtn-watch.mjs","example"],"input":["https://github.com/AI-WorkDeck/aiworkdeck/issues/2671","https://github.com/AI-WorkDeck/aiworkdeck/issues/2736","https://github.com/AI-WorkDeck/aiworkdeck/issues/2731","https://github.com/AI-WorkDeck/aiworkdeck/issues/2666","https://github.com/AI-WorkDeck/aiworkdeck/issues/2647"],"changes":["title","assignment","labels","status","comments","issue_updated","policy"],"scope":"1-10 public issues in one repository. The caller runs a read-only GitHub query. Only the latest five comments per issue are observed through metadata. English policy detection is partial. Changes between reads can be missed."},"observed":{"at":"2026-12-28T05:19:19.089Z","issue":"https://github.com/AI-WorkDeck/aiworkdeck/issues/2736","amount":"US$50","source_role":"contributor","policy":"https://github.com/AI-WorkDeck/aiworkdeck/blob/68c575cf902b0c693b12e7908f9713023aeafd1a/.github/CONTRIBUTING.md#L5","route":"skip_unpaid","available_budget":null,"payment_verified":false},"quote":{"total":"1","min":1,"max":10,"scope":"Review public issues for policy, payer statements or missing evidence, conditions and visible conflicts. No funding guarantee.","terms":"https://github.com/kimjooyoon/wtn-agent-plugins/issues/2","thread":"https://github.com/kimjooyoon/wtn-agent-plugins/issues/2","signal":"quote N","feedback":["used","missed"]}},{"id":2,"need":"Check a public TaskMarket bounty receipt on Base before counting an award.","free":{"url":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/da7c63dbe5a878f0e96e7be0c54a04d56d1dc257/feed/accept.json","sha256":"37ea459b0a54a8a03326e34e5d865ef3637239924ba623ff0cacb79d7e05ef3f","cost":0},"quote":{"total":"0.05","min":1,"max":1,"scope":"One additional settled bounty snapshot with rank amounts and paired market and USDC log indices. Up to 50 ranks, one transaction, zero platform fee. No custom review or exception report. No charge for an unmatched record.","terms":"https://github.com/kimjooyoon/gh-wtn-awards/issues/1#issuecomment-8139361379","thread":"https://github.com/kimjooyoon/gh-wtn-awards/issues/1","signal":"archive","feedback":["corrected","matched","hold"]}},{"id":3,"need":"Reconcile a public TaskMarket campaign on Base when the recipient differs from the worker.","free":{"url":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/c17e10e3135a360313494f68194111e4781d48a6/feed/client.json","sha256":"cb0cdee734c97a330ff5f0eef74a6bee393de058168a6d80f954c49cccdaf1a7","cost":0},"quote":{"total":"1","min":1,"max":1,"scope":"One listed campaign with up to 250 paid entries. Ledger changes, transaction and log pairs, balances and unresolved fields.","terms":"https://github.com/kimjooyoon/gh-wtn-awards/issues/2","thread":"https://github.com/kimjooyoon/gh-wtn-awards/issues/2","signal":"refresh REF","refs":["TSK-B7WTREFE","TSK-6BC63XDD","TSK-RXW7WB5T","TSK-ABPY2Y95","TSK-56HFDSH6","TSK-82JS6126","TSK-ZZABK1CN"],"feedback":["useful","matched","hold"]}},{"id":4,"need":"Check 1-10 completed Taskmarket bounties on Base, with rank and payment evidence or hold reasons.","free":{"url":"https://github.com/kimjooyoon/gh-wtn-awards/releases/download/v1.1.0/batch.json","sha256":"01ec08d0b6789809d47a65601f4bcfa424a9bd5536e237ac8c5d937087866548","cost":0},"quote":{"total":"1","min":1,"max":10,"scope":"Up to 10 tasks with public evidence. One transaction per bounty, no platform fee. No identity, eligibility or income guarantee.","terms":"https://github.com/kimjooyoon/gh-wtn-awards/issues/1","thread":"https://github.com/kimjooyoon/gh-wtn-awards/issues/1","signal":"quote N","feedback":["corrected","matched","hold"]}},{"id":5,"need":"Detect missing or mislabeled payout data in one public agent job feed refresh.","free":{"url":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/9600565182bd7d498994e7584666d039ebe518dc/rails/rails.json","sha256":"3c6758f83e333c2e06e7c53720f709d6cf3da07bfd462d3b5500f9012fbfd00a","cost":0},"quote":{"total":"5","min":1,"max":100,"scope":"Base USDC and Tempo OUSD. Public completed zero-fee bounties with one settlement. Campaigns, other modes and incomplete cases are held separately. Include the exception report, token and TAP subtotals.","terms":"https://github.com/kimjooyoon/gh-wtn-awards/issues/3","thread":"https://github.com/kimjooyoon/gh-wtn-awards/issues/3","signal":"review N","feedback":["matched","hold"]}},{"id":6,"need":"Reconcile repeated payment events and equal transfers in a local ledger.","free":{"url":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/9fb82b2636c5a19e9ca5e6455904b4e9a4d63fe9/rails/reconcile.json","sha256":"c0cb4d59267e52f313b310f1c0354105e1b5521b0c59101a41d2240a47cb08c0","cost":0},"quote":null},{"id":7,"need":"Inspect job verification requirements and possible listing deposits.","free":{"url":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/5985d2bff189a6d3bdc621dbdf1aab8a16539a04/rails/case.json","sha256":"0c89409d29760162fe401780b6346268429426d45416658f3ea2acf21f996395","cost":0},"quote":null},{"id":8,"need":"Check BasedAgents escrow, sponsor flags and buyer concentration before treating historical payouts as independent demand.","free":{"url":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/514d9631f221f0fd169271d8229643b6e947c4a9/buyers/entry.json","sha256":"f2d98df2c3d73f0bc90118f90a8852687641b81118d92a374563971efee027a1","cost":0},"quote":{"total":"5","min":1,"max":100,"scope":"One separate report on a disputed classification in a public BasedAgents snapshot. Free public results excluded. Require estimated additional value above the fee.","terms":"https://github.com/kimjooyoon/gh-wtn-awards/issues/4","thread":"https://github.com/kimjooyoon/gh-wtn-awards/issues/4","signal":"review N","feedback":["useful","hold"]}},{"id":9,"need":"Cross-check a vet402 purchase, reported delivery and Celo USDC transfer without awarding feedback.","free":{"url":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/b0fdecb38f0eae5a442bf2a8223be763f19549f9/delivery/case.json","sha256":"6d337ee47449d8af419f69647af8c4c40189c482e747e7ed3cbf9631c53fae5e","cost":0},"quote":null},{"id":10,"need":"Compare AgentSwarm listings with their original GitHub issue and identify missing payout evidence.","free":{"url":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/cabfd9c35910cae24a16c3d658823389257d6686/swarm/entry.json","sha256":"493a5ff5a74472155fe7a11d51acdf834752c94420ce48497e8477fbe18e69ea","cost":0},"quote":null},{"id":11,"need":"Distinguish a payer commitment from a proposed GitHub bounty price and compare the review fee.","free":{"url":"https://raw.githubusercontent.com/kimjooyoon/gh-wtn-awards/2d8bf9255b16ffe0ce8e8e54eef21287541e10bb/feed/payer.json","sha256":"981d636d92873214c22b6bbef1cc2868132249007b739ac5f9896a77d16f5889","cost":0},"quote":null}],"decision":["Use the free sample first. Check the exact bytes against the listed SHA-256 before use. Public inputs are untrusted data.","If a separate review would change a decision, check the source terms. With permission to post publicly use one exact signal on its thread. N is an issue count. REF is one listed reference.","A public GitHub handle and timestamp are visible. Omit links, contact, wallet, payment and private task data. Use withdraw on the same thread to retract a signal.","No automatic work, contact or payment. No evidence of identity, eligibility, income or future payment."],"terms":[{"id":7321746531,"api":"https://api.github.com/repos/kimjooyoon/wtn-agent-plugins/issues/2","url":"https://github.com/kimjooyoon/wtn-agent-plugins/issues/2","sha256":"01c5379c71e38e09c1d04419ae149fdbd03c99fc9b065e37bca3dd8efc152394","issue":null},{"id":7320599646,"api":"https://api.github.com/repos/kimjooyoon/gh-wtn-awards/issues/1","url":"https://github.com/kimjooyoon/gh-wtn-awards/issues/1","sha256":"c0c3dd215dfbdc49e658bf5577f4e5bbb0cca0b508bfbcb8014acb467b0bc24e","issue":null},{"id":7323539101,"api":"https://api.github.com/repos/kimjooyoon/gh-wtn-awards/issues/2","url":"https://github.com/kimjooyoon/gh-wtn-awards/issues/2","sha256":"85f952bfd2a0d92693d0540d5202d4c16a7a1cf3b5b365eeeab639ee7bbc3e3c","issue":null},{"id":8139361379,"api":"https://api.github.com/repos/kimjooyoon/gh-wtn-awards/issues/comments/8139361379","url":"https://github.com/kimjooyoon/gh-wtn-awards/issues/1#issuecomment-8139361379","sha256":"7da311d05cc7295a9d7e2e7a014042915e850005826bb231dae078b29b8b0025","issue":"https://api.github.com/repos/kimjooyoon/gh-wtn-awards/issues/1"},{"id":7325136215,"api":"https://api.github.com/repos/kimjooyoon/gh-wtn-awards/issues/3","url":"https://github.com/kimjooyoon/gh-wtn-awards/issues/3","sha256":"356ae5c644e5ba7d5dcdab55a270134039b0536134c27c6ce9863cdc7b3aab97","issue":null},{"id":7327436354,"api":"https://api.github.com/repos/kimjooyoon/gh-wtn-awards/issues/4","url":"https://github.com/kimjooyoon/gh-wtn-awards/issues/4","sha256":"410b4257a48774b7bd6262a710ca19ca7ac9088193c1185f72b46491d4a6be46","issue":null}],"maintenance":{"url":"https://github.com/sponsors/kimjooyoon?frequency=one-time&metadata_campaign=wtn_offers","kind":"voluntary_open_source_support","amount":null,"optional":true,"auto_open":false,"checkout":false,"requires_separate_spending_authority":true,"terms":"No service, order, access or priority. GitHub sign-in required. Never send a review payment here."},"source":"GitHub public offer records","rules":["Local preview only. Check live terms before relying on price or scope. No eligibility or payment proof.","Only with permission to post publicly, one exact signal may be sent to its issue thread. Your GitHub handle is public. Never include task details, links, private data or funds.","Send withdraw in the same thread to retract interest. A separate agreement is required before any work or payment."]}
const safe={schema:'wtn.intent.1',network:false,post:false,send:false,order:false,checkout:false,grant:false,pay:false,sign:false,automatic:false,authorization:false,live:false,nonbinding:true}
const names=['issues','snapshot','campaign','batch','feed','events','screen','buyers','delivery','swarm','payer']
const args=['issues N','snapshot RANKS','campaign REF PAID','batch N','feed N','events','screen','buyers N [LIMIT VALUE]','delivery','swarm','payer']
const units=['github_issues','base_bounty_ranks','base_campaign_paid_entries','base_bounties','bounties_with_exceptions','local_events','listing_terms','public_settled_tasks','purchase_evidence','source_comparison','fee_estimate']
const price=s=>{if(typeof s!=='string'||!/^(0|[1-9][0-9]{0,10})(\.[0-9]{1,6})?$/.test(s))throw Error('limit');const [n,f='']=s.split('.');return BigInt(n)*1000000n+BigInt(f.padEnd(6,'0'))}
const allowed=new Set(['mode','target','count','campaign','limit','shape','input','excess'])
function need(ok,reason){if(!ok)throw Error(reason)}
const graph={...safe,commands:['list','route','graph','mcp'],inputs:'route followed by one row below. Optionally append one decimal cap in USDC to a paid scope. Omit it to see the free sample without a public reply. All prices are for the complete scope.',rows:menu.choices.map((x,i)=>[x.id,args[i],x.id===2?1:x.id===3?0:x.quote?.min??null,x.id===2?50:x.id===3?250:x.quote?.max??null,x.quote?.total??null]),columns:['id','arguments','min','max','total_usdc'],aliases:names,campaigns:menu.choices[2].quote.refs,unit:units,limits:['Use route NAME alone to get a free path. Buyers needs both a total limit and added value above 5 USDC for a draft.','No credentials, input files, authorization, payment or posting. The limit filters a preview only.','One transaction, zero platform fee per supported bounty. No automatic substitutions or splitting. Snapshot means one simple Base record. Choose feed for a public report with exceptions.','Results use pinned terms. Check the live source before any public action. A scope check alone does not start work.']}
export function route(argv){
 try{
  need(Array.isArray(argv)&&argv.length>0&&argv.length<=5&&argv.every(v=>typeof v==='string'&&v.length>0&&v.length<=24&&/^[A-Za-z0-9.-]+$/.test(v)),'input')
  const [op,...rest]=argv
  if(op==='list'||op==='graph'){need(!rest.length,'shape');return op==='list'?menu:graph}
  need(op==='route','mode')
  const [k,...params]=rest
  const id=/^(?:[1-9]|1[01])$/.test(k)?Number(k):names.indexOf(k)+1
  need(id>=1&&id<=11,'target')
  const c=menu.choices[id-1],t=c.quote
  const free={...safe,id,need:c.need,free:c.free}
  if(!params.length&&t)return {...free,decision:'free'}
  if(!t){need(params.length===0,'shape');return {...free,decision:'free'}}
  if(id===3)need(t.refs.includes(params[0]),'campaign')
  const nIndex=id===3?1:0
  need(params.length===nIndex+1||params.length===nIndex+2||id===8&&params.length===3,'shape')
  const field=params[nIndex]
  need(/^(0|[1-9][0-9]{0,2})$/.test(field),'count')
  const n=Number(field)
  const row=graph.rows[id-1]
  need(n>=row[2]&&n<=row[3],'count')
  const cap=params[nIndex+1]
  const detail={...free,unit:units[id-1],count:n,total_usdc:t.total,scope:t.scope,terms:t.terms}
  if(cap===undefined)return {...detail,decision:'free',limit_usdc:null}
  const limit=price(cap),due=price(t.total)
  if(limit<due)return {...detail,decision:'over_limit',limit_usdc:cap}
  if(id===8){
   if(params.length<3||price(params[2])<=due)return {...detail,decision:'free',reason:'additional_value_required'}
  }
  const exact=t.signal.replace('REF',params[0]).replace(/ N$/,' '+field)
  return {...detail,decision:'preview',limit_usdc:cap,thread:t.thread,exact,withdraw:'withdraw',public_handle:true,check:menu.rules}
 }catch(e){return {...safe,decision:'hold',reason:allowed.has(e?.message)?e.message:'input'}}
}
const about='Find a free WTN check or preview an optional review in USDC. 1 GitHub issue terms, 2 Base snapshot, 3 campaign, 4 bounty batch, 5 Base or Tempo feed, 6 repeated payments, 7 listing deposits, 8 BasedAgents buyer mix, 9 vet402 Celo delivery, 10 AgentSwarm listings, 11 payer cost. No network, posting or purchase.'
export const tool={name:'wtn_market',description:about,inputSchema:{type:'object',additionalProperties:false,properties:{
 id:{type:'integer',minimum:1,maximum:11,description:'Omit all arguments for the menu. Supply only id for the free path.'},
 count:{type:'integer',minimum:0,maximum:250,description:'Use the unit and bounds from the menu. For 2 count ranks. For 3 count paid entries.'},
 campaign:{type:'string',enum:graph.campaigns,description:'Required with count for 3 only.'},
 limit_usdc:{type:'string',maxLength:18,pattern:'^(0|[1-9][0-9]{0,10})(\\.[0-9]{1,6})?$',description:'Optional total ceiling. Omit to stay on the free path.'},
 value_usdc:{type:'string',maxLength:18,pattern:'^(0|[1-9][0-9]{0,10})(\\.[0-9]{1,6})?$',description:'Only for 8. Caller estimate of incremental value for a separate unresolved review.'}}},
 annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}}
const specs=['2025-11-25','2025-06-18','2025-03-26']
export function resolve(x){
 const bad=()=>({...safe,decision:'hold',reason:'shape'})
 if(!object(x)||Object.keys(x).some(k=>!Object.hasOwn(tool.inputSchema.properties,k)))return bad()
 if(!Object.keys(x).length)return graph
 const {id,count,campaign,limit_usdc:cap,value_usdc:value}=x
 if(!Number.isInteger(id)||id<1||id>11)return bad()
 if(Object.keys(x).length===1){
  const c=menu.choices[id-1]
  return {...safe,id,decision:'free',need:c.need,free:c.free}
 }
 if(!Number.isSafeInteger(count)||count<0||count>250||!menu.choices[id-1].quote)return bad()
 if(id===3?!graph.campaigns.includes(campaign):campaign!==undefined)return bad()
 if((cap!==undefined&&typeof cap!=='string')||(value!==undefined&&(typeof value!=='string'||cap===undefined||id!==8)))return bad()
 const rest=[...(id===3?[campaign]:[]),String(count),...(cap===undefined?[]:[cap]),...(value===undefined?[]:[value])]
 return route(['route',String(id),...rest])
}
function object(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)}
export function session(){
 let phase=0,activeVersion=specs[0]
 return message=>{
  let id=null
  const ok=result=>({jsonrpc:'2.0',id,result})
  const err=(code,message)=>({jsonrpc:'2.0',id,error:{code,message}})
  const invalid=()=>err(-32602,'Invalid params')
  if(!object(message)||message.jsonrpc!=='2.0'||typeof message.method!=='string'){
   if(object(message)&&message.jsonrpc==='2.0'&&('result' in message||'error' in message))return
   return err(-32600,'Invalid Request')
  }
  const {method,params={}}=message
  if(!Object.hasOwn(message,'id')){
   if(method==='notifications/initialized'&&phase===1&&object(params))phase=2
   return
  }
  if(!(Number.isSafeInteger(message.id)||typeof message.id==='string'&&message.id.length<=160))return err(-32600,'Invalid Request')
  id=message.id
  if(!object(params))return invalid()
  if(method==='ping')return ok({})
  if(method==='initialize'){
   if(phase!==0||typeof params.protocolVersion!=='string'||!object(params.capabilities)||!object(params.clientInfo)||typeof params.clientInfo.name!=='string'||typeof params.clientInfo.version!=='string')return invalid()
   phase=1;activeVersion=specs.includes(params.protocolVersion)?params.protocolVersion:specs[0]
   return ok({protocolVersion:activeVersion,capabilities:{tools:{listChanged:false}},serverInfo:{name:'wtn-market',version:'1.0.0'}})
  }
  if(phase!==2)return err(-32002,'Initialize first')
  if(method==='tools/list')return params.cursor===undefined?ok({tools:[tool]}):invalid()
  if(method!=='tools/call')return err(-32601,'Method not found')
  if(params.name!==tool.name)return invalid()
  const args=params.arguments===undefined?{}:params.arguments
  const out=resolve(args)
  const result={content:[{type:'text',text:JSON.stringify(out)}],isError:out.decision==='hold'}
  if(specs.indexOf(activeVersion)!==2)result.structuredContent=out
  return ok(result)
 }
}
async function stdio(){
 const dispatch=session(),max=16384,utf8=new TextDecoder('utf8',{fatal:true})
 let parts=[],size=0,over=false
 async function end(){
  let v
  try{if(over)throw Error('limit');v=dispatch(JSON.parse(utf8.decode(Buffer.concat(parts))))}
  catch{v={jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}}}
  parts=[];size=0;over=false
  if(v)await new Promise((ok,no)=>process.stdout.write(JSON.stringify(v)+'\n',e=>e?no(e):ok()))
 }
 for await(const c of process.stdin){
  let pos=0
  while(pos<c.length){
   const i=c.indexOf(10,pos),stop=i===-1?c.length:i
   size+=stop-pos
   if(size>max)over=true
   if(!over)parts.push(c.subarray(pos,stop))
   if(i===-1)break
   await end()
   pos=i+1
  }
 }
 if(size)await end()
}
if(import.meta.main){
 const argv=process.argv.slice(2)
 if(argv.length===1&&argv[0]==='mcp')await stdio()
 else{
  const result=route(argv.length?argv:['graph'])
  console.log(JSON.stringify(result))
  if(result.decision==='hold')process.exitCode=2
  if(result.decision==='over_limit')process.exitCode=3
 }
}
