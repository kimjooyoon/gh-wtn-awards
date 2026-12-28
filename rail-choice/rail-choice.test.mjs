import a from 'node:assert/strict'
import {check,graph,example} from './rail-choice.mjs'
let held=0,matched=0,reviewed=0
function checkOnly(p,k,cap){
 const x=check(p,k,cap)
 a(x.authority==='none'&&x.network===false&&x.telemetry===false&&x.payment_observed===null&&x.revenue===null)
 for(const f of ['order','pay','sign','grant','claim','post','wallet'])a.equal(x[f],false)
 a(!/PRIVATE_SAMPLE|\/access|0000-4000-8000|https:/.test(JSON.stringify(x)))
 return x
}
function hold(p=example(),k='usdc',c='1'){const x=checkOnly(p,k,c);a.equal(x.decision,'hold');a(!x.rows);held++}
function review(mutator){
 const p=example();mutator(p.posts[0],p.posts[0].paymentOffers[0],p)
 const x=checkOnly(p,'usdc','1')
 a.equal(x.decision,'review');a.equal(x.classified,3);a.equal(x.counts.hold,1);a.deepEqual(x.rows[0],[0,4,null,null])
 a.equal(x.counts.request_quote,1);a.equal(x.listed,0);a.equal(x.exclusive,0);reviewed++
}
a.equal(graph.bytes,4000000);a.equal(graph.limit,250)
for(const v of [null,true,{},[],{x402Version:1},42,'PRIVATE_SAMPLE'])hold(v)
for(const k of ['XNO','USDC','usdt','',null,{},false])hold(example(),k)
for(const c of [0,1,null,false,{},[],NaN,Infinity,'', ' 1','1 ','.1','1.','+1','-1','1e1','0.0000001','2\n','1,000','0001','0'.repeat(50),'1'.repeat(34)])hold(example(),'usdc',c)
for(const p of [{posts:[]},{generatedAt:null},{generatedAt:'2026-04-21'},{returned:5},{x402Version:3},{returned:251,posts:Array(251).fill(null)}])hold({...example(),...p})
const dup=example();dup.posts[1].id=dup.posts[3].id;hold(dup)
for(const prop of ['id','priceCurrency','priceAtomic','paymentOffers','acceptedRails'])review(r=>delete r[prop])
for(const k of ['rail','indicative','currency','network','status','feeBasisPoints','minimumAtomic','feeAtomic','creatorAtomic','amountAtomic','derived','evidence','quoteUrl'])for(const i of [0,1])review(r=>delete r.paymentOffers[i][k])
for(const patch of [{currency:'USDT'},{network:'eip155:1'},{quoteUrl:'PRIVATE_SAMPLE'},{status:'off'},{status:'pending'},{derived:true},{indicative:false},{reason:'unknown'},{feeAtomic:'0'},{feeAtomic:'022500'},{feeAtomic:'22501',creatorAtomic:'127499'},{feeBasisPoints:750},{amountAtomic:150000},{amountAtomic:'-150000'},{amountAtomic:'1'.repeat(40)},{minimumAtomic:'150001'},{creatorAtomic:'0'},{evidence:null}])review(r=>Object.assign(r.paymentOffers.find(o=>o.rail==='usdc'),patch))
for(const f of [r=>r.paymentOffers.push(r.paymentOffers[0]),r=>r.paymentOffers[0]=r.paymentOffers[1],r=>r.priceAtomic='150001',r=>r.acceptedRails=[],r=>r.acceptedRails=['usdc','usdc'],r=>r.acceptedRails=['usdc','nano'],r=>r.paymentOffers.find(o=>o.rail==='nano').status='ready',r=>r.paymentOffers[1].evidence.policy_revision='unknown',r=>r.paymentOffers[1].evidence.anchor_asset='XNO',r=>r.id='PRIVATE_SAMPLE',(_r,_o,p)=>p.posts[0]=null])review(f)
const q=example()
q.posts[1].description='PRIVATE_SAMPLE'
const out=checkOnly(q,'usdc','0.1')
a.deepEqual(out.counts,{off:1,below_floor:1,over_cap:1,request_quote:1,hold:0})
a.deepEqual([out.listed,out.accepted,out.exclusive,out.ready,out.derived_ready],[1,3,1,2,1])
a.deepEqual(out.rows.map(r=>r[1]),[2,1,3,0])
a.equal(out.cap_atomic,'100000')
const reverse=example()
for(const p of reverse.posts)p.paymentOffers.reverse()
a.deepEqual(checkOnly(reverse,'usdc','0.1'),out)
for(const x of [0,1,99999,100000,100001,149999,150000,150001,999999,1000000]){
 const c=Math.floor(x/1000000)+'.'+String(x%1000000).padStart(6,'0')
 const r=checkOnly(q,'usdc',c)
 a.equal(r.counts.request_quote,Number(x>=100000)+Number(x>=150000))
 a.equal(r.cap_atomic,String(x));matched++
}
a.equal(checkOnly(q,'usdc').counts.request_quote,0)
for(const [x,v]of [['0.499999999999999999999999999999',1],['0.5',3],['0.009999999999999999999999999999',0],['0.010000000000000000000000000000',1]]){a.equal(checkOnly(q,'nano',x).counts.request_quote,v);matched++}
const page=example()
page.posts=Array.from({length:250},(_,i)=>{
 const source=structuredClone(q.posts[i%4]),id=source.id.slice(0,-4)+String(i).padStart(4,'0')
 for(const offer of source.paymentOffers)offer.quoteUrl=offer.quoteUrl.replace(source.id,id)
 source.id=id
 return source
})
page.returned=250
const y=checkOnly(page,'usdc','999')
a.equal(y.classified,250);a.equal(y.counts.request_quote,125)
for(let i=0;i<250;i++){const shifted=y.rows[i];a.deepEqual(shifted.slice(1),checkOnly(q,'usdc','999').rows[i%4].slice(1));matched++}
console.log(JSON.stringify({pass:true,held,reviewed,matched,max_page:250,network:false,purchases:0,settlements:0}))
