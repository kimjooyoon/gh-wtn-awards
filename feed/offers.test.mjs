import a from 'node:assert/strict'
import {route} from './offers.mjs'
const m=route(['list']),g=route(['graph'])
a(m.choices.length===7&&m.terms.length===5&&g.campaigns.length===7&&g.rows.length===7)
a(m.separate_agreement_required&&!m.pay&&!m.sign&&!m.post&&!m.checkout&&!m.live&&!m.maintenance.auto_open&&m.maintenance.optional)
const costs=['1','0.05','1','1','5'],under=['0.999999','0.049999','0.999999','0.999999','4.999999']
let cases=0,skips=0,holds=0,samples=0
const check=(args,decision)=>{
 const out=route(args)
 a.equal(out.decision,decision)
 a(out.nonbinding&&!out.send&&!out.pay&&!out.order&&!out.checkout&&!out.post&&!out.authority&&!out.authorization&&!out.network&&!out.sign&&!out.grant&&!out.live)
 if(decision!=='preview')a(!Object.hasOwn(out,'thread')&&!Object.hasOwn(out,'exact'))
 if(decision==='hold')holds++
 else if(decision==='over_limit')skips++
 else if(decision==='free')samples++
 return out
}
for(const [id,,lo,hi]of g.rows){
 const method=g.aliases[id-1],c=m.choices[id-1]
 a(c.free.url.startsWith('https://')&&/^[0-9a-f]{64}$/.test(c.free.sha256)&&c.free.cost===0)
 if(id>5){a.equal(c.quote,null);check(['route',method],'free');check(['route',String(id)],'free');check(['route',method,'1'],'hold');continue}
 const refs=id===3?g.campaigns:[null]
 for(const ref of refs){
  for(let n=lo;n<=hi;n++){
   const argv=['route',method,...ref?[ref]:[],String(n)]
   const exact=[null,'quote '+n,'archive','refresh '+ref,'quote '+n,'review '+n][id]
   const x=check([...argv,costs[id-1]],'preview')
   a.equal(x.exact,exact);a.equal(x.total_usdc,costs[id-1]);a.equal(x.withdraw,'withdraw');a.equal(x.public_handle,true)
   a.equal(x.thread,'https://github.com/kimjooyoon/'+[null,'wtn-agent-plugins/issues/2','gh-wtn-awards/issues/1','gh-wtn-awards/issues/2','gh-wtn-awards/issues/1','gh-wtn-awards/issues/3'][id])
   a.deepEqual(x,check([...argv.with(1,String(id)),costs[id-1]],'preview'))
   a.deepEqual(x.free,check(argv,'free').free)
   a.equal(check([...argv,under[id-1]],'over_limit').total_usdc,costs[id-1])
   a.equal(check([...argv,'500.111111'],'preview').total_usdc,costs[id-1])
   cases++
  }
  for(const v of [String(lo-1),String(hi+1),'01','-1','1.0','1e0','1\n','',1,null])check(['route',method,...ref?[ref]:[],v,'5'],'hold')
 }
}
for(const x of ['NaN','Inf','0.0500000','0.0000001','-1','+5','5.','5e0','.5','05','0x5',5,[],{},true])check(['route','feed','2',x],'hold')
for(const x of [[],['post'],['pay'],['graph','send'],['list','now'],['route'],['route','0'],['route','8','1'],['route','issues','10','1','submit'],['route','snapshot'],['route','campaign','TSK-12345678','0','1'],['route','campaign',g.campaigns[0]],['route','batch','2','1','0'],['route','events','1'],['__proto__']])check(x,'hold')
a.equal(cases,1927)
console.log(JSON.stringify({status:'pass',cases,skips,holds,samples,quotes:5,free:7,network_calls:0}))
