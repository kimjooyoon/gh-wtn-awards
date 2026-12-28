import a from 'node:assert/strict'
import {verify,read,graph} from './wtn.awards.mjs'
const hex=(n,size=64)=>'0x'+BigInt(n).toString(16).padStart(size,'0')
const key=hex(15),hash=hex(25),issuer=hex(35,40),wallet=hex(45,40),wallet2=hex(55,40)
const topic=addr=>'0x'+'0'.repeat(24)+addr.slice(2)
const usd='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const paid='0x0c01e82f21f6dc480e3553e62cba7e6511685aa15d312f971ea64663bef07ecb'
const award=(workerAddress,amount,rank)=>({workerAddress,rank,isPrimary:rank===1,settlementTxHash:hash,grossAmount:amount,workerPayment:amount,platformFee:'0'})
const one='9007199254740993',two='3',total='9007199254740996'
const task={chainId:8453,id:key,requester:issuer,taskVisibility:'public',phase:'resolved',status:'completed',mode:'bounty',platformFeeBps:0,netReward:total,reward:total,primaryAward:{workerAddress:wallet},awardCount:2,awards:[award(wallet,one,1),award(wallet2,two,2)]}
const link={transactionHash:hash,blockNumber:'0x2',blockHash:hex(65),transactionIndex:'0x1'}
const pair=(w,n,i)=>[
 {...link,address:graph.usdc,topics:[usd,topic(graph.market),topic(w)],data:hex(n),logIndex:'0x'+i,removed:false},
 {...link,address:graph.market,topics:[paid,key,topic(issuer),topic(w)],data:hex(n)+'0'.repeat(64),logIndex:'0x'+(i+1),removed:false}
]
const receipt={...link,status:'0x1',logs:[...pair(wallet,one,1),...pair(wallet2,two,3)]}
const input={id:key,task,chain:'0x2105',receipt,block:{number:'0x2',hash:hex(65),transactions:[hex(12),hash]},finalized:{number:'0x5',hash:hex(57)}}
const test=(edit=()=>{})=>{const y=structuredClone(input);edit(y,y.task,y.receipt,y.receipt.logs,y.task.awards);return verify(y)}
const valid=test()
a.equal(valid.decision,'matched')
a.equal(valid.total,total);a.equal(valid.primary,one);a.equal(valid.other,two)
a.deepEqual(test((y,t)=>t.awards.reverse()),valid)
a(!JSON.stringify(valid).includes(wallet))
const edits=[
 y=>y.id=hex(39),y=>y.chain='0x1',y=>y.task.mode='campaign',y=>y.task.taskVisibility='private',
 y=>y.task.status='cancelled',y=>y.task.phase='active',y=>y.task.platformFeeBps=1,y=>y.task.awardCount=1,
 y=>y.task.netReward='0',y=>y.task.reward='00033',y=>y.task.primaryAward.workerAddress=wallet2,
 (y,t,r)=>r.status='0x0',(y,t,r)=>r.transactionHash=hex(1),y=>y.block.hash=hex(1),y=>y.block.transactions.reverse(),
 y=>y.finalized.number='0x1',y=>y.finalized.number='0x2',y=>y.block.number='0x3',y=>y.finalized.hash='',
 (y,t,r,l)=>l[0].removed=true,(y,t,r,l)=>l[0].blockHash=hash,(y,t,r,l)=>l[0].data=hex(1),
 (y,t,r,l)=>l[0].address=wallet,(y,t,r,l)=>l[1].address=wallet,(y,t,r,l)=>l[0].topics[1]=topic(issuer),
 (y,t,r,l)=>l[1].topics[1]=hash,(y,t,r,l)=>l[1].topics[2]=topic(wallet),(y,t,r,l)=>l[1].topics[3]=topic(issuer),
 (y,t,r,l)=>l[1].data=hex(1)+'0'.repeat(64),(y,t,r,l)=>l[1].logIndex=l[0].logIndex,
 (y,t,r,l)=>l[0].transactionIndex='0x3',(y,t,r,l)=>l[1].topics[0]=hex(3),(y,t,r,l)=>l[1].data=hex(1),
 (y,t,r,l)=>l.push(...pair(wallet,one,5)),(y,t,r,l)=>l.splice(1,1),
 (y,t,r,l,s)=>s[1].workerAddress=wallet,(y,t,r,l,s)=>s[0].rank=2,(y,t,r,l,s)=>s[0].isPrimary=false,
 (y,t,r,l,s)=>s[1].settlementTxHash=hex(9),(y,t,r,l,s)=>s[0].workerPayment=Number(one),(y,t,r,l,s)=>s[0].platformFee='10'
]
for(const edit of edits){
 const out=test(edit)
 a.equal(out.decision,'hold');a.equal(out.awards,null);a.equal(out.verified_income,null)
}
for(const key of ['sign','grant','pay','claim'])a.equal(valid[key],false)
a.equal((await read('not-a-task')).reason,'task_id')
console.log(JSON.stringify({v:1,synthetic:true,network:false,rejected:edits.length,exact_above_safe_integer:true,one_to_one:true,credit:0}))
