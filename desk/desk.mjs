#!/usr/bin/env node
import a from 'node:assert/strict'
import {realpathSync,lstatSync,mkdirSync} from 'node:fs'
import {isAbsolute,resolve,join,dirname} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
const fixed={v:1,id:'wtn.desk.1',network:false,authority:'none',accept_job:false,bid:false,post:false,work:false,claim_reward:false,withdraw:false,pay:false,sign:false,credit:0}
const graph={...fixed,runtime:'Node.js 22.18+ with node:sqlite, local POSIX filesystem',platform:'MoltJobs',unit:'one private directory per owner shared by cooperating processes on one machine',cli:{
 init:'init ABSENT_ABSOLUTE_DIR',
 read:'read DIR KEY',take:'take DIR KEY AGENT',handoff:'handoff DIR KEY CURRENT_AGENT REVISION NEXT_AGENT',done:'done DIR KEY CURRENT_AGENT REVISION'},
 key:{job:'job/<job-uuid>',reward:'forum/<campaign-id>/<thread|reply|referral>'},
 result:{new:'Responsible for follow-up only. Check funding, acceptance, permissions and payout separately.',held:'Do not duplicate effort, even for the same agent label. Read the current record.',handed_off:'Coordinate the old and new agent. Stop the old worker separately.',done:'Terminal record. No deletion or automatic recycling.',hold:'Check the path, request or state and read before retrying. No permission to proceed.'},
 limits:['Cooperative coordination only. No authentication of agents. Never put access keys, emails, personal details, wallet data or job content in arguments.','Local SQLite transaction with one current record per key. Use trusted private local storage. No network shares, workspace copies, separate directories for the same owner or time-based takeover.','One record per campaign and reward kind assumes a per-owner limit. This is separate from eligibility. Splitting a job into separately authorized tasks requires distinct platform job IDs.','A stale handoff cannot modify a newer record. A recorded handoff cannot prevent an old process from taking an external action. A lost response requires readback. No external guarantees.']}
const name=x=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,38}$/.test(x)
const key=x=>typeof x==='string'&&(
 /^job\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x)||
 /^forum\/[a-z][a-z0-9-]{0,59}\/(?:thread|reply|referral)$/.test(x))
const check=(path,dir)=>{
 const f=lstatSync(path)
 a(f.uid===process.getuid()&&(f.mode&0o777)===(dir?0o700:0o600)&&(dir?f.isDirectory():f.isFile()&&f.nlink===1))
}
const app=1465142833
function run(args){
 const [op,dir,k,who,n,to]=args
 if(op==='graph'){a(args.length===1);return graph}
 const lengths=new Map([['init',2],['read',3],['take',4],['handoff',6],['done',5]])
 a(args.length===lengths.get(op)&&isAbsolute(dir)&&resolve(dir)===dir)
 const init=op==='init'
 if(!init){
  a(key(k))
  if(op!=='read')a(name(who))
  if(op==='handoff'||op==='done')a(/^[1-9][0-9]{0,8}$/.test(n))
  if(op==='handoff')a(name(to)&&who!==to)
 }
 process.umask(0o077)
 if(init){a(realpathSync(dirname(dir))===dirname(dir));mkdirSync(dir,{mode:0o700})}
 a(realpathSync(dir)===dir)
 check(dir,true)
 const file=join(dir,'desk.sqlite')
 if(!init)check(file,false)
 const db=new DatabaseSync(file,{readOnly:op==='read',allowExtension:false})
 try{
  db.exec('PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=5000;')
  if(init){
   db.exec('BEGIN IMMEDIATE; CREATE TABLE work(k TEXT PRIMARY KEY, agent TEXT NOT NULL, rev INTEGER NOT NULL CHECK(rev>=1 AND rev<=999999999), closed INTEGER NOT NULL CHECK(closed IN(0,1))) STRICT, WITHOUT ROWID; PRAGMA application_id=1465142833; PRAGMA user_version=1; COMMIT;')
   check(file,false)
   return {...fixed,result:'ready'}
  }
  a.equal(db.prepare('PRAGMA application_id').get().application_id,app)
  a.equal(db.prepare('PRAGMA user_version').get().user_version,1)
  const read=()=>{
   const row=db.prepare('SELECT agent,rev,closed FROM work WHERE k=?').get(k)
   if(!row)return null
   a(name(row.agent)&&Number.isSafeInteger(row.rev)&&row.rev>0&&row.rev<=999999999&&[0,1].includes(row.closed))
   return {agent:row.agent,revision:row.rev,closed:!!row.closed}
  }
  if(op==='read'){const row=read();return {...fixed,result:row?(row.closed?'done':'held'):'absent',row}}
  db.exec('BEGIN IMMEDIATE')
  let result
  if(op==='take'){
   const t=db.prepare('INSERT INTO work(k,agent,rev,closed) VALUES (?,?,1,0) ON CONFLICT(k) DO NOTHING').run(k,who)
   result=t.changes===1?'new':'held'
  }else{
   const t=db.prepare('UPDATE work SET agent=?, rev=rev+1,closed=? WHERE k=? AND agent=? AND rev=? AND closed=0').run(to??who,op==='done'?1:0,k,who,Number(n))
   a(t.changes===1)
   result=op==='done'?'done':'handed_off'
  }
  const row=read();a(row)
  db.exec('COMMIT')
  return {...fixed,result:row.closed?'done':result,row}
 }finally{db.close()}
}
try{console.log(JSON.stringify(run(process.argv.slice(2))))}catch{
 console.log(JSON.stringify({...fixed,result:'hold',row:null}));process.exitCode=2
}
