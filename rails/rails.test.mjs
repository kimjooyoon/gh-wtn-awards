import a from 'node:assert/strict'
import {verify,graph,check,sum,run} from './rails.mjs'
const hex=(n,size=64)=>'0x'+BigInt(n).toString(16).padStart(size,'0')
const key=hex(15),hash=hex(25),issuer=hex(35,40),wallet=hex(45,40),wallet2=hex(55,40)
const topic=addr=>'0x'+'0'.repeat(24)+addr.slice(2)
const usd='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const paid='0x0c01e82f21f6dc480e3553e62cba7e6511685aa15d312f971ea64663bef07ecb'
const award=(workerAddress,amount,rank)=>({workerAddress,rank,isPrimary:rank===1,settlementTxHash:hash,grossAmount:amount,workerPayment:amount,platformFee:'0'})
const one='9007199254740993',two='3',total='9007199254740996'
const task={hasAccessPassword:false,verifiedBy:[],submissionCount:4,referenceCode:'TSK-00000001',chainId:8453,id:key,requester:issuer,taskVisibility:'public',phase:'resolved',status:'completed',mode:'bounty',platformFeeBps:0,netReward:total,reward:total,primaryAward:{workerAddress:wallet},awardCount:2,awards:[award(wallet,one,1),award(wallet2,two,2)]}
const link={transactionHash:hash,blockNumber:'0x2',blockHash:hex(65),transactionIndex:'0x1'}
const fixturePair=(w,n,i)=>[
 {...link,address:graph.networks[8453].asset,topics:[usd,topic(graph.networks[8453].market),topic(w)],data:hex(n),logIndex:'0x'+i,removed:false},
 {...link,address:graph.networks[8453].market,topics:[paid,key,topic(issuer),topic(w)],data:hex(n)+'0'.repeat(64),logIndex:'0x'+(i+1),removed:false}
]
const receipt={...link,status:'0x1',logs:[...fixturePair(wallet,one,1),...fixturePair(wallet2,two,3)]}
const input={id:key,task,chain:'0x2105',receipt,block:{number:'0x2',hash:hex(65),transactions:[hex(12),hash]},finalized:{number:'0x5',hash:hex(57)}}
import {createHash} from 'node:crypto'
let calls=0,holds=0
const old=globalThis.fetch
globalThis.fetch=()=>{calls++;throw Error('offline')}
const tempo=structuredClone(input),route=graph.networks[4217]
tempo.chain='0x1079'
Object.assign(tempo.task,{chainId:4217,verifiedBy:['tap:identity:verified']})
for(const [i,x]of tempo.receipt.logs.entries()){
 x.address=i%2===0?route.asset:route.market
 if(i%2===0)x.topics[1]=topic(route.market)
}
const reject=x=>{a.equal(x.decision,'hold');a.equal(x.pay,false);a.equal(x.sign,false);holds++}
for(const x of [input,tempo]){
 const y=verify(x)
 a.equal(y.decision,'matched');a.equal(y.token,x===tempo?'OUSD':'USDC')
 a.deepEqual(y.row.slice(3,6),[x===input?0:1,4,total])
 a.deepEqual(y.row[9],[[1,one,2,1],[2,two,4,3]])
 for(const edit of [
  z=>z.chain=x===input?'0x1079':'0x2105',z=>z.task.chainId=x===tempo?8453:4217,z=>z.task.chainId='4217',
  z=>z.task.awards[0].rank=2,z=>z.task.primaryAward.workerAddress=wallet2,z=>z.task.awards[1].settlementTxHash=hex(7),
  z=>z.task.awards[0].workerPayment='01',z=>z.task.awardCount=1,z=>z.task.phase='active',z=>z.task.platformFeeBps=1,
  z=>z.task.netReward='1',z=>z.task.verifiedBy=['unknown'],z=>z.task.submissionCount=0,z=>z.task.referenceCode='other',
  z=>z.task.hasAccessPassword=true,z=>z.task.mode='campaign',z=>z.task.taskVisibility='other',
  z=>z.block.hash=hex(6),z=>z.block.transactions=[],z=>z.finalized.number='0x1',z=>z.receipt.status='0x0',z=>z.receipt.logs.pop(),
  z=>z.receipt.logs[1].removed=true,z=>z.receipt.logs[0].data=hex(1),z=>z.receipt.logs[0].topics[2]=topic(issuer),
  z=>z.receipt.logs[1].topics[1]=hex(7),z=>z.receipt.logs[0].logIndex='0x2',z=>z.receipt.logs[2].topics[1]=topic(wallet2),
  z=>z.receipt.logs[0].address=graph.networks[x===tempo?8453:4217].asset,
  z=>z.receipt.logs[1].address=graph.networks[x===tempo?8453:4217].market
 ]){
  const q=structuredClone(x);edit(q);reject(verify(q))
 }
}
const b=verify(input).row,t=verify(tempo).row
t[1]='TSK-00000002';t[2]=hex(111)
const rows=[t,b],y=sum(rows)
a.deepEqual(y.totals.groups.map(q=>[q.token,q.tap,q.micro]),[['OUSD',1,total],['USDC',0,total]])
reject(sum([]));reject(sum([b,b]))
for(const edit of [r=>r[0]=0,r=>r[3]=2,r=>r[4]=-1,r=>r[5]='0',r=>r[7]=0,r=>r[9][0][1]='1',r=>r[9][0][0]=2,r=>r[9].pop(),r=>r[9][0][3]=2,r=>r[9][0][2]=1.1]){
 const r=structuredClone(b);edit(r);reject(sum([r]))
}
const more=structuredClone(b)
more[1]='TSK-00000003';more[2]=hex(112);more[6]=hex(113)
reject(sum([more,b]))
more[7]++
a.equal(sum([more,b]).totals.groups[0].micro,'18014398509481992')
const {schema,columns,pair}=graph
const digest=b=>createHash('sha256').update(b).digest('hex')
const file=Buffer.from(JSON.stringify({schema,columns,pair,rows,totals:y.totals})+'\n')
a(check(file,digest(file)).exact_bytes)
reject(check(file,digest('wrong')))
const changed=Buffer.from(file.toString().replace('OUSD','USDC'))
reject(check(changed,digest(changed)))
for(const args of [[],['read'],['read','https://example.org/'],['read',key,'bad'],['verify','bad'],['check'],['sum','1'],['foo'],['graph','x']])reject(await run(args,[]))
a.equal(calls,0)
globalThis.fetch=old
console.log(JSON.stringify({status:'pass',network_calls:calls,chains:2,holds,large_integers:true}))
