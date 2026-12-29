import assert from 'node:assert/strict'
import {scan,graph,demo,run} from './wtn-scope.mjs'
const rec=i=>({id:'0x'+String(i+1).padStart(64,'0'),chainId:8453,taskVisibility:'public',hasAccessPassword:false,mode:'bounty',status:'completed',platformFeeBps:0})
const win=tasks=>Buffer.from(JSON.stringify({tasks}))
const single=win([rec(0)])
let checks=0
function check(buf,cap,d){
 const r=scan(buf,cap,d)
 assert(r.network===false&&r.sign===false&&r.pay===false&&!r.assigned&&!r.post&&!r.order&&!r.checkout&&r.submit==='hold')
 assert(!('request' in r)&&!('tasks' in r)&&!('payment' in r))
 checks++
 return r
}
const model=graph()
model.options[1].report_usdc=0
model.gates.pop()
assert.equal(graph().options[1].report_usdc,1)
assert.equal(graph().gates.length,4)
for(let n=1;n<=100;n++){
 const tasks=Array.from({length:n},(_,i)=>rec(i))
 const raw=win(tasks),fee=n<=10?1:5
 const free=check(raw)
 assert.equal(free.reason,'free')
 assert.equal(free.report_usdc,fee)
 assert.equal(check(raw,String(fee-1)).reason,'cap')
 const exact=check(raw,String(fee),free.scope)
 assert.equal(exact.match,true)
 assert.equal(exact.signal,(n<=10?'quote ':'review ')+n)
 assert.equal(exact.scope,free.scope)
 const changed=win([...tasks.slice(0,-1),rec(n)])
 assert.equal(check(changed,'5',exact.scope).reason,'different_scope')
 assert.equal(check(Buffer.concat([raw,Buffer.from('\n')]),'5',exact.scope).match,false)
 const tempo=win(tasks.map(x=>({...x,chainId:4217})))
 assert.equal(check(tempo,'5').signal,'review '+n)
 assert.equal(check(tempo,'5',exact.scope).match,false)
 assert.equal(check(win([...tasks,tasks[0]]),'5').reason,n===100?'window':'duplicate')
 if(n>1)assert.equal(check(win(tasks.reverse()),'5',exact.scope).match,false)
}
const special=[{chainId:1},{status:'open'},{mode:'campaign'},{platformFeeBps:200}]
const mixed=win([rec(0),...special.map((v,i)=>({...rec(i+1),...v}))])
assert.deepEqual(check(mixed,'5').counts,[1,1,1,1,1])
for(const item of special)assert.equal(check(win([{...rec(0),...item}]),'5').reason,'no_candidate')
for(const item of [{id:'?'},{id:'0x'+'0'.repeat(64)},{taskVisibility:'private'},{hasAccessPassword:true},{hasAccessPassword:undefined},{chainId:0}]){
 const v=check(win([{...rec(0),...item}]),'5')
 assert(!v.signal&&!v.scope&&v.decision==='hold')
}
for(const cap of [0,1,null,{},[],false,'','05','-1','+1','5.00','5\n','5e0','1000000000'])assert.equal(check(single,cap).reason,'cap')
for(const d of ['','x','A'.repeat(64),'0'.repeat(63),false,null])assert.equal(check(single,'5',d).reason,'comparison')
for(const bin of [Buffer.alloc(0),Buffer.alloc(2097153),Buffer.from([255]),Buffer.from('{}'),win([]),Buffer.from('{"tasks":[],"ta\\u0073ks":[]}'),Buffer.from(single.toString().replace('"chainId":','"chainId":1,"chainId":')),Buffer.from(single.toString().replace('Bps":0','Bps":1e-400')),Buffer.from('['.repeat(80)+']'.repeat(80))]){
 const x=check(bin,'5')
 assert(!x.signal&&!x.scope&&x.decision==='hold')
}
assert.equal((await run(['scan','1'],[single.subarray(0,10),single.subarray(10)])).signal,'quote 1')
assert.equal((await run(['scan'],[Buffer.alloc(2097152),single])).reason,'size')
assert.equal(demo().changed.reason,'different_scope')
assert.equal(check(win([{...rec(0),description:'omit this private input'}])).description,undefined)
console.log(JSON.stringify({ok:true,checks,n:[1,100],network:false,post:false}))
