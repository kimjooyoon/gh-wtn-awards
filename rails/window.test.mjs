import a from 'node:assert/strict'
import {check,example,delta,run} from './window.mjs'
const beforeFetch=globalThis.fetch
let calls=0,flags=0,holds=0
globalThis.fetch=()=>{calls++;throw Error('offline')}
const raw=example()
const {at,records:[r]}=raw
const t={...r,verifiedBy:[],description:'Source text only.'}
const source={...raw,records:[t]}
const evaluate=(row,offer={},expected=0)=>{
 const z=check({...raw,records:[{...t,...row}],offers:{tasks:[{...raw.offers.tasks[0],...offer}]}})
 a.equal(z.decision,'review')
 a.equal(z.rows[0][2],expected)
 a(z.pay===false&&z.eligible===null&&!z.network&&!z.sign&&z.payment===null)
 flags++
}
const deny=x=>{a.equal(x.decision,'hold');a.equal(x.rows,null);holds++}
evaluate({})
evaluate(r,{},24)
evaluate({verifiedBy:['tap:identity:verified']},{},8)
evaluate({description:'abc'.repeat(2000)+' FLAPJAX only. A USDC listing deposit.'},{},16)
evaluate({description:'The posting-deposit is not required.'},{},16)
evaluate({netReward:'14999'},{pays_usd:0.01})
evaluate({netReward:'15000'},{pays_usd:0.02})
evaluate({netReward:'7827635',chainId:4217},{pays_usd:7.83,paid_in:'OUSD on Tempo'})
for(const [row,tag] of [
 [{status:'completed'},2],[{phase:'awaiting_settlement'},2],[{submissionWindowOpen:false},2],[{expiryTime:at},2],
 [{taskVisibility:'private'},4],[{hasAccessPassword:true},4],[{stakeBps:5},4],[{stakeRequired:true},4],[{identity:['gate']},4],[{terms:{}},4],[{platformFeeBps:10},4],
 [{verifiedBy:['other']},128],[{verifiedBy:['other','tap:identity:verified']},136],[{description:null},128],[{description:'a'.repeat(16500)},128],[{verifiedBy:null},128],[{netReward:'0'},32],[{netReward:100},32],
 [{chainId:4217},32],[{chainId:12345},96],[{mode:'campaign'},64],[{mode:'claim'},64],[{mode:'pitch',submissionWindowOpen:false},66]])evaluate(row,{},tag)
evaluate({},{seen_open_at:'2026-12-27T21:59:59Z'},2)
evaluate({},{seen_open_at:'2026-12-28T00:00:01Z'},2)
evaluate({},{paid_in:'OUSD on Tempo'},32)
evaluate({},{pays_usd:1.001},32)
evaluate({},{pays_usd:'1.00'},32)
for(const z of [null,{},[],{...raw,records:[t,t]},{...raw,records:[t,{...t,id:'0x'+'c'.repeat(64)}]},{...raw,at:'2026-02-29T00:00:00Z'},{...raw,offers:{tasks:[...raw.offers.tasks,...raw.offers.tasks]}},{...raw,offers:{tasks:[{...raw.offers.tasks[0],url:'https://example.com'}]}}])deny(check(z))
a.equal(check({...raw,records:[]}).rows[0][2],1)
const closed={...t,status:'completed',phase:'resolved',awardCount:2,recentActivityCount:1,reward:'1000000',submissionWindowOpen:false}
const page=x=>({tasks:[x],hasMore:true})
const events={before:page(closed),after:page({...closed,recentActivityCount:7}),from:at,at:'2026-12-28T00:05:00Z'}
a.deepEqual(delta(events).activity_only,[t.referenceCode])
const z=delta({...events,after:page(Object.fromEntries(Object.entries(closed).reverse()))})
a.equal(z.identical,1);a.equal(z.receipt_status,'not_checked')
for(const change of [{description:'new'},{netReward:'1000001'},{identity:['new']},{verifiedBy:['next']},{awardCount:3},{newField:true},{primaryAward:{rank:1}}]){
 const out=delta({...events,after:page({...closed,...change,recentActivityCount:2})})
 a.deepEqual(out.changed,[t.referenceCode]);a.equal(out.automatic_reuse,false);flags++
}
const moved=delta({...events,after:page({...closed,id:'0x'+'c'.repeat(64),referenceCode:'TSK-00000002'})})
a.deepEqual(moved.entered,['TSK-00000002']);a.deepEqual(moved.departed,[t.referenceCode])
for(const x of [null,{}, {...events,at:at},{...events,at:'2026-12-28T03:00:00Z'},{...events,after:page(t)},{...events,before:page({...closed,chainId:500})},{...events,before:page({...closed,recentActivityCount:-1})},{...events,before:page({...closed,awardCount:-1})},{...events,after:{tasks:[closed,closed],hasMore:false}}])deny(delta(x))
for(const args of [[],['read'],['check','extra'],['delta'],['verify'],['graph','x'],['submit']])deny(await run(args,[Buffer.from('invalid')]))
deny(await run(['check'],[Buffer.alloc(6000001)]))
a.equal(calls,0)
globalThis.fetch=beforeFetch
console.log(JSON.stringify({status:'pass',network_calls:calls,flags,holds}))
