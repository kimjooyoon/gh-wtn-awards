import a from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {tmpdir} from 'node:os'
import {realpathSync,mkdtempSync,rmSync,symlinkSync,chmodSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=mkdtempSync(realpathSync(tmpdir())+'/desk-'),dir=root+'/local',app=fileURLToPath(new URL('./desk.mjs',import.meta.url))
const launch=promisify(execFile)
let invocations=0
async function call(args,bad=false){
 let text
 try{const r=await launch(process.execPath,[app,...args],{env:{},timeout:10000,maxBuffer:30000,encoding:'utf8'});text=r.stdout;a(!bad)}
 catch(e){a(bad&&e.code===2);text=e.stdout}
 const x=JSON.parse(text)
 a(!x.network&&!x.claim_reward&&!x.pay&&!x.withdraw&&!x.work&&!x.sign&&!x.accept_job&&!x.bid&&!x.post&&x.credit===0)
 if(bad)a(x.result==='hold'&&x.row===null)
 invocations++
 return x
}
const k='job/11111111-1111-4111-8111-111111111111',reward='forum/example-launch/reply',names=Array.from({length:16},(_,i)=>'worker-'+i)
try{
 await call(['graph'])
 await call(['read',dir,k],true)
 a.equal((await call(['init',dir])).result,'ready')
 await call(['init',dir],true)
 a.equal((await call(['read',dir,k])).result,'absent')
 for(const id of [k,reward]){
  const rows=await Promise.all(names.map(n=>call(['take',dir,id,n])))
  a.equal(rows.filter(x=>x.result==='new').length,1)
  a.equal(rows.filter(x=>x.result==='held').length,15)
  const winner=rows.find(x=>x.result==='new').row
  a(rows.every(x=>x.row.agent===winner.agent&&x.row.revision===1&&!x.row.closed))
  a.equal((await call(['take',dir,id,winner.agent])).result,'held')
  await call(['handoff',dir,id,'other','1','backup'],true)
  const next=await call(['handoff',dir,id,winner.agent,'1','backup'])
  a(next.row.agent==='backup'&&next.row.revision===2)
  await call(['done',dir,id,winner.agent,'1'],true)
  const back=await call(['handoff',dir,id,'backup','2',winner.agent])
  a(back.row.revision===3&&back.row.agent===winner.agent)
  await call(['handoff',dir,id,winner.agent,'1','late'],true)
  const done=await call(['done',dir,id,winner.agent,'3'])
  a(done.row.closed&&done.row.revision===4)
  a.equal((await call(['take',dir,id,'retry'])).result,'done')
  await call(['handoff',dir,id,winner.agent,'4','retry'],true)
  a.deepEqual((await call(['read',dir,id])).row,done.row)
 }
 for(const f of ['forum/example-launch/thread','forum/other/reply'])a.equal((await call(['take',dir,f,'one'])).result,'new')
 for(const k1 of ['job/','job/1','forum/launch/post','forum/example/REPLY','forum/../reply',k+'#1',k+'/extra','other'])await call(['take',dir,k1,'worker'],true)
 for(const n of ['','user name','../path','0x123','a_b','test+control'])await call(['take',dir,k,n],true)
 for(const op of ['withdraw','send','post','reset','bid','pay'])await call([op,dir,k,'one'],true)
 symlinkSync(dir,root+'/alias')
 await call(['read',root+'/alias',k],true)
 chmodSync(dir,0o755);await call(['read',dir,k],true)
 console.log(JSON.stringify({ok:true,invocations,parallel_per_key:16,keys_in_race:2,new_per_key:1,held_per_key:15,replay:'held',late_handoff:'hold',closed_retake:'done',network:false,earned:null}))
}finally{rmSync(root,{force:true,recursive:true})}
