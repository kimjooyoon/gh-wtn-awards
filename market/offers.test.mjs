import a from 'node:assert/strict'
import {route,resolve,session,tool} from './offers.mjs'
const g=resolve({}),menu=route(['list']),versions=['2025-11-25','2025-06-18','2025-03-26']
let calls=0,scopes=0
function check(r,d){
 calls++
 a.equal(r.decision,d)
 for(const k of ['network','order','pay','post','send','sign','automatic','checkout','authorization','grant'])a.equal(r[k],false)
 if(d!=='preview')a(!Object.hasOwn(r,'thread')&&!Object.hasOwn(r,'exact'))
 return r
}
a.equal(g.rows.length,11)
a.equal(g.campaigns.length,7)
a.deepEqual(g,route(['graph']))
for(const [id,,min,max,total]of g.rows){
 const p=check(resolve({id}),'free')
 a.deepEqual(p,route(['route',g.aliases[id-1]]))
 a.deepEqual(p,route(['route',String(id)]))
 a.deepEqual(p.free,menu.choices[id-1].free)
 if(!total){check(resolve({id,count:1}),'hold');continue}
 for(const ref of id===3?g.campaigns:[null]){
  const base={id,...ref?{campaign:ref}:{}}
  for(const count of [min-1,max+1])check(resolve({...base,count}),'hold')
  for(let count=min;count<=max;count++){
   const x={...base,count}
   check(resolve(x),'free')
   check(resolve({...x,limit_usdc:(Number(total)-0.000001).toFixed(6)}),'over_limit')
   const q={...x,limit_usdc:total}
   if(id===8){
    check(resolve(q),'free')
    check(resolve({...q,value_usdc:'5'}),'free')
    q.value_usdc='5.000001'
   }
   const y=check(resolve(q),'preview')
   a.equal(y.thread,menu.choices[id-1].quote.thread)
   a.equal(y.total_usdc,total)
   a.deepEqual(y,route(['route',String(id),...ref?[ref]:[],String(count),total,...id===8?[q.value_usdc]:[]]))
   if(id===8)a.equal(y.exact,'review '+count)
   scopes++
  }
 }
}
for(const x of [null,[],{id:0},{id:12},{id:'1'},{id:2,extra:1},{count:1},{id:8,value_usdc:'6'},{id:1,count:1,campaign:g.campaigns[0]},{id:3,count:0},{id:1,count:1,value_usdc:'2',limit_usdc:'1'}])check(resolve(x),'hold')
for(const limit_usdc of [1,'-1','01','1e2','1.0000001','1.','0.',' '])check(resolve({id:1,count:1,limit_usdc}),'hold')
for(const protocolVersion of versions){
 const rpc=session(),call=(method,params={})=>rpc({jsonrpc:'2.0',id:1,method,params})
 a.equal(call('tools/list').error.code,-32002)
 a.equal(call('initialize',{protocolVersion,capabilities:{},clientInfo:{name:'test',version:'1'}}).result.protocolVersion,protocolVersion)
 a.equal(rpc({jsonrpc:'2.0',method:'notifications/initialized'}),undefined)
 a.deepEqual(call('tools/list').result.tools,[tool])
 a.equal(call('tools/call',{name:'unknown'}).error.code,-32602)
 for(const args of [{},{id:11},{id:8,count:12,limit_usdc:'5',value_usdc:'9'},{id:8,count:101}]){
  const r=call('tools/call',{name:tool.name,arguments:args}).result
  const value=resolve(args)
  a.deepEqual(JSON.parse(r.content[0].text),value)
  a.deepEqual(r.structuredContent,protocolVersion===versions[2]?undefined:value)
  a.equal(r.isError,value.decision==='hold')
 }
}
console.log(JSON.stringify({calls,scopes,versions,free:g.rows.length,reviews:g.rows.filter(row=>row[4]).length,passed:true}))
