import a from 'node:assert/strict'
import {select,feeds,windowCheck} from './wtn.window.mjs'
const now=Date.now()
const id=n=>'0x'+String(n).padStart(64,'0')
const entry=(n,fields={})=>({chainId:8453,taskVisibility:'public',id:id(n),mode:'bounty',status:'open',phase:'active',submissionWindowOpen:true,expiryTime:new Date(now+3600000).toISOString(),stakeRequired:false,stakeBps:0,platformFeeBps:0,hasAccessPassword:false,submissionCount:5,netReward:'1000000',reward:'1000000',...fields})
const page=tasks=>({hasMore:false,nextCursor:null,tasks})
const data=[page([
 entry(8),entry(7),entry(6,{submissionCount:3}),entry(5,{expiryTime:new Date(now+8000).toISOString()}),
 entry(9,{reward:'999999',netReward:'999999'}),entry(10,{submissionWindowOpen:false}),
 entry(11,{expiryTime:new Date(now).toISOString()}),entry(12,{status:'completed'}),
 entry(13,{stakeRequired:true}),entry(14,{stakeBps:100}),entry(15,{hasAccessPassword:true}),
 entry(16,{platformFeeBps:10}),entry(17,{netReward:'999999'}),entry(18,{phase:'awaiting_settlement'})
]),page([
 entry(21,{mode:'campaign',submissionWindowOpen:false,phase:'awaiting_settlement',expiryTime:new Date(now-1).toISOString()}),
 entry(22,{mode:'campaign'}),entry(23,{mode:'campaign',status:'completed',phase:'resolved',submissionWindowOpen:false}),
 entry(24,{mode:'campaign',hasAccessPassword:true})
])]
const r=select(data,'1',now)
a.equal(r.decision,'review_only')
a.deepEqual(r.review.map(x=>x.id),[6,5,7,8].map(id))
a.deepEqual(r.campaigns,{listed:4,open_label:3,window_closed:1,expired:1,review:[id(22)]})
a.deepEqual(r.excluded,{below_minimum:1,terms:5,closed:3,expired:1})
a.equal(select(data,'0.999999',now).review.length,5)
a.equal(select(data,'1.000001',now).review.length,0)
a.equal(select(data,'9007199254740993.000002',now).minimum_bounty_pool,'9007199254740993000002')
const stub=async (url,opts)=>{
 a(feeds.includes(url)&&opts.redirect==='error'&&opts.credentials==='omit')
 a.deepEqual(Object.keys(opts.headers).sort(),['accept','user-agent'])
 return Response.json(data[feeds.indexOf(url)],{headers:{date:new Date().toUTCString()}})
}
const live=await windowCheck(['1'],stub)
a.equal(live.decision,'review_only')
a.deepEqual(live.review,r.review)
a(!live.start&&!live.submit&&!live.pay&&!live.claim&&!live.sign)
a.equal(live.expected_income,null)
let negatives=0
const bad=async result=>{a(result.decision==='hold'&&result.review===null&&!result.start&&!result.pay);negatives++}
for(const args of [[''],['$2'],['2e4'],['01'],['-1'],['0.0000010'],['1','2'],[null],[1],['http://example.org']]){
 let calls=0
 await bad(await windowCheck(args,()=>{calls++}))
 a.equal(calls,0)
}
for(const patch of [{id:id(7)},{chainId:1},{taskVisibility:'hidden'},{id:'bad'},{phase:null},{mode:'campaign'},{submissionCount:-1},{submissionWindowOpen:null},{submissionCount:1.5},{expiryTime:'2026-02-31T12:00:00.000Z'},{netReward:'1000001'},{reward:'1.1'},{netReward:2},{status:null}]){
 const copy=structuredClone(data)
 Object.assign(copy[0].tasks[0],patch)
 await bad(await windowCheck([],async url=>Response.json(copy[feeds.indexOf(url)],{headers:{date:new Date().toUTCString()}})))
}
for(const page of [{hasMore:true},{nextCursor:'next'},{tasks:null},{tasks:Array(101).fill(null)}]){
 await bad(await windowCheck([],async url=>Response.json(url===feeds[0]?data[0]:{...data[1],...page},{headers:{date:new Date().toUTCString()}})))
}
for(const headers of [{},{date:new Date(now-120000).toUTCString()},{date:new Date(now+150000).toUTCString()},{date:new Date().toUTCString(),age:'91'}])await bad(await windowCheck([],async()=>Response.json(data[0],{headers})))
for(const status of [302,401,429,500])await bad(await windowCheck([],async()=>new Response(null,{status})))
await bad(await windowCheck([],async()=>{throw Error('network')}))
await bad(await windowCheck([],async()=>new Response('x'.repeat(4000001),{headers:{date:new Date().toUTCString(),'content-type':'application/json'}})))
console.log(JSON.stringify({v:1,offline:true,negative_cases:negatives,order:true,threshold_exact:true,boundary_time:true,partial_results_rejected:true,automatic_spend:false}))
