import a from 'node:assert/strict'
import {check,graph,replay} from './wtn-settled.mjs'
const id=i=>'0x'+i.toString(16).padStart(64,'0')
const row=(i,by,to,v,t=10,network=4217)=>[network,id(i),id(500+i),t,by,[[to,0,v]]]
const review=rows=>check({from_s:10,until_s:20,rows})
const x=row(1,1,2,'5'),y=row(2,2,3,'4'),z=row(3,1,1,'50')
const sample=[x,y,z,row(1,1,2,'7',16,8453),row(4,1,5,'2',9),row(5,1,6,'90',20)]
const m=review(sample),[t,b]=m.chains
a.equal(m.outside_tasks,2)
a.equal(t.total_micro,'9')
a.equal(t.median_transfer_micro,'4.5')
a.equal(t.excluded_same_address,1)
a.deepEqual(t.requester_hhi,['41','81'])
a.equal(t.without_largest.total_micro,'4')
a.equal(b.total_micro,'7')
a.equal(b.without_largest.median_transfer_micro,null)
a.deepEqual(m,review(sample.toReversed()))
a.equal(review([row(1,1,2,'9007199254740993'),row(2,3,4,'9007199254740994')]).chains[0].median_transfer_micro,'9007199254740993.5')
a.equal(review([z]).chains[0].largest,null)
a.equal(review([x,row(2,2,4,'5')]).chains[0].largest.tied,2)
const both=structuredClone(x);both[5].push([4,2,'1'])
a.equal(review([both,y]).chains[0].median_task_micro,'5')
a.equal(review([both,y]).chains[0].median_transfer_micro,'4')
const bad=[[],[x,x],[x,{...x}],[x,[y[0],y[1],x[2],...y.slice(3)]],[x,[y[0],x[1],...y.slice(2)]],[[...x.slice(0,5),[[2,0,'1'],[3,0,'2']]]],[[...x.slice(0,5),[[2,0,'1'],[2,1,'1']]]],Array(501).fill(x)]
for(const amount of ['0','01','1.1','-1','1e2',1,true,null,'1'.repeat(78)])bad.push([row(10,1,2,amount)])
for(const [k,val]of [[3,-1],[0,0],[0,'4217'],[2,id(0)],[4,0],[1,'a'],[5,[]]])bad.push([x.with(k,val)])
for(const r of bad)a.throws(()=>review(r))
for(const n of [10,9,9999999])a.throws(()=>check({from_s:10,until_s:n,rows:[x]}))
a.throws(()=>replay('{}'))
for(const r of [m,graph])a(!r.network&&!r.sign&&!r.pay&&!r.order&&!r.apply&&r.independent_parties===null&&r.net_earnings===null)
console.log(JSON.stringify({ok:true,rejected_batches:bad.length,clock_bounds:true,token_isolation:true,exact_medians:true}))
