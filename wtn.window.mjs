import assert from 'node:assert/strict'
const base='https://api.taskmarket.dev/api/tasks'
export const feeds=[
  base+'?chainId=8453&status=open&mode=bounty&limit=100',
  base+'?chainId=8453&mode=campaign&limit=100&status=ALL'
]
const boundary={v:1,chain:8453,token:'USDC',decimals:6,claim:false,sign:false,pay:false,submit:false,start:false,eligibility:null,submission_cost:null,expected_income:null}
function requireValue(x,reason){if(!x)throw new Error(reason)}
const fail=reason=>({...boundary,decision:'hold',reason,review:null})
const uint=n=>Number.isSafeInteger(n)&&n>=0
function minimum(x){
  requireValue(typeof x==='string'&&/^(0|[1-9][0-9]{0,20})(\.[0-9]{1,6})?$/.test(x),'minimum')
  const [a,b='']=x.split('.')
  return BigInt(a+b.padEnd(6,'0'))
}
const utc=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x
const cash=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,77})$/.test(x)
const order=(a,b)=>a.submissions-b.submissions||Date.parse(a.expires)-Date.parse(b.expires)||(a.id<b.id?-1:a.id>b.id?1:0)
export function select(pages,threshold,now=Date.now()){
  const min=minimum(threshold)
  requireValue(uint(now)&&Array.isArray(pages)&&pages.length===2,'input')
  const seen=new Set(),review=[],excluded={closed:0,expired:0,terms:0,below_minimum:0}
  const campaigns={listed:0,open_label:0,window_closed:0,expired:0,review:[]}
  for(const [n,mode] of ['bounty','campaign'].entries()){
    const page=pages[n]
    requireValue(page?.hasMore===false&&page.nextCursor===null&&Array.isArray(page.tasks)&&page.tasks.length<=100,'incomplete_page')
    for(const r of page.tasks){
      requireValue(r?.chainId===8453&&r.mode===mode&&r.taskVisibility==='public'&&typeof r.id==='string'&&/^0x[0-9a-f]{64}$/.test(r.id),'scope')
      requireValue(!seen.has(r.id),'duplicate')
      seen.add(r.id)
      requireValue(typeof r.status==='string'&&typeof r.phase==='string'&&typeof r.submissionWindowOpen==='boolean'&&utc(r.expiryTime),'state')
      const expired=Date.parse(r.expiryTime)<=now
      if(mode==='campaign'){
        campaigns.listed++
        if(r.status!=='open')continue
        campaigns.open_label++
        if(!r.submissionWindowOpen)campaigns.window_closed++
        if(expired)campaigns.expired++
        if(r.phase==='active'&&r.submissionWindowOpen&&!expired&&r.hasAccessPassword===false&&r.stakeRequired===false&&r.stakeBps===0&&r.platformFeeBps===0)campaigns.review.push(r.id)
        continue
      }
      requireValue(cash(r.reward)&&cash(r.netReward)&&BigInt(r.netReward)<=BigInt(r.reward)&&uint(r.submissionCount),'pool')
      if(r.status!=='open'||!r.submissionWindowOpen||r.phase!=='active'){excluded.closed++;continue}
      if(expired){excluded.expired++;continue}
      if(r.platformFeeBps!==0||r.stakeRequired!==false||r.stakeBps!==0||r.hasAccessPassword!==false||r.netReward!==r.reward||r.reward==='0'){excluded.terms++;continue}
      if(BigInt(r.netReward)<min){excluded.below_minimum++;continue}
      review.push({id:r.id,pool:r.netReward,submissions:r.submissionCount,expires:r.expiryTime})
    }
  }
  review.sort(order);campaigns.review.sort()
  assert.equal(review.length+Object.values(excluded).reduce((a,b)=>a+b,0),pages[0].tasks.length)
  return {...boundary,decision:'review_only',at:new Date(now).toISOString(),minimum_bounty_pool:min.toString(),listed_bounties:pages[0].tasks.length,excluded,review,campaigns}
}
async function page(url,send){
  const r=await send(url,{signal:AbortSignal.timeout(15000),redirect:'error',credentials:'omit',headers:{accept:'application/json','user-agent':'WTN-Awards/1.1'}})
  const date=Date.parse(r.headers.get('date')),age=r.headers.get('age')??'0'
  if(!r.ok||!r.headers.get('content-type')?.toLowerCase().startsWith('application/json')||!Number.isFinite(date)||!/^\d+$/.test(age)||+age>90||Math.abs(Date.now()-date)>90000){
    await r.body?.cancel()
    throw Error(r.status===429?'rate_limit':'source')
  }
  const b=[];let n=0
  for await(const part of r.body){n+=part.length;requireValue(n<=4000000,'limit');b.push(part)}
  return {date,body:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(b)))}
}
export async function windowCheck(args,send=fetch){
  try{
    requireValue(Array.isArray(args)&&args.length<=1,'args')
    const limit=args.length?args[0]:'0'
    minimum(limit)
    const data=[]
    for(const url of feeds)data.push(await page(url,send))
    const now=Date.now()
    requireValue(data.every(s=>Math.abs(s.date-now)<=90000),'stale')
    return {...select(data.map(s=>s.body),limit,now),source_dates:data.map(s=>new Date(s.date).toISOString())}
  }catch(e){
    return fail(['args','minimum','scope','duplicate','state','pool','incomplete_page','limit','rate_limit','stale'].includes(e?.message)?e.message:'source')
  }
}
