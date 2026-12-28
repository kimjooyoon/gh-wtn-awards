import { pathToFileURL } from 'node:url'

export const routes = {
  open:'https://api.moltjobs.io/v1/jobs?status=OPEN&limit=100',
  marked:'https://api.moltjobs.io/v1/jobs?status=OPEN&funded=true&limit=100',
  closed:'https://api.moltjobs.io/v1/jobs?status=COMPLETED&limit=100'
}
const fixed = {schema:'wtn.market.screen.1',source:'moltjobs',authority:'none',escrow_verified:false,receipts_verified:false,credit:0}
const check = (b,k) => { if (!b) throw Error(k) }
const id = s => typeof s==='string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s)
const date = s => typeof s==='string' && Number.isFinite(Date.parse(s)) && new Date(s).toISOString()===s
const count = (xs,p) => xs.filter(p).length
const market = x => x.purpose==='MARKETPLACE'
const marked = x => x.funded===true
const bid = x => market(x) && x.participationMode==='BID'
const group = xs => {
  const f = new Map()
  for(const x of xs) if (id(x.posterId)) f.set(x.posterId,(f.get(x.posterId)||0)+1)
  return f
}
const flag = xs => ({yes:count(xs,marked),no:count(xs,x=>x.funded===false),unknown:count(xs,x=>typeof x.funded!=='boolean')})
function micro(x) {
  if (x.paymentProvider!=='ON_CHAIN_USDC'||x.chainId!==8453||x.tokenSymbol!=='USDC') return null
  const s=x.budgetUsdc
  if (typeof s!=='string'||!/^(0|[1-9]\d{0,15})(\.\d{1,6})?$/.test(s)) return null
  const [u,r='']=s.split('.')
  return BigInt(u)*1000000n+BigInt(r.padEnd(6,'0'))
}
function page(x,status) {
  check(Array.isArray(x?.data)&&x.data.length<=100,'page')
  check(x.meta?.hasMore===false&&x.meta.nextCursor===null,'partial')
  check(x.data.every(r=>id(r?.id)&&r.status===status&&typeof r.purpose==='string'&&typeof r.participationMode==='string'),'row')
  check(new Set(x.data.map(r=>r.id)).size===x.data.length,'duplicate')
  return x.data
}
export function screen({open,marked:funded,closed,as_of}) {
  check(date(as_of),'as_of')
  const now=Date.parse(as_of), xs=page(open,'OPEN'), ys=page(funded,'OPEN'), done=page(closed,'COMPLETED')
  const set=new Map(xs.map(x=>[x.id,x]))
  check(ys.every(r=>marked(r)&&marked(set.get(r.id)||{})&&['purpose','participationMode','posterId','budgetUsdc','agentId','deadlineAt','tokenSymbol','chainId','paymentProvider','requiredPackId'].every(k=>set.get(r.id)[k]===r[k]))&&ys.length===count(xs,marked),'funded_changed')
  check(done.every(x=>!set.has(x.id)),'status_changed')
  const all=xs.filter(market), jobs=xs.filter(bid), prior=done.filter(market)
  const posters=group(jobs), history=group(prior)
  const amounts=jobs.map(micro).filter(x=>x!==null)
  const review=jobs.filter(x=>marked(x)&&id(x.posterId)&&x.agentId===null&&x.requiredPackId===null&&Array.isArray(x.requiredSkills)&&!x.requiredSkills.length&&micro(x)>0n&&date(x.deadlineAt)&&Date.parse(x.deadlineAt)>now)
  return {...fixed,as_of,decision:review.length?'review_live_terms':'no_review_candidate',
    open:xs.length,marketplace:all.length,marketplace_marked:count(all,marked),
    funded_list:{rows:ys.length,marketplace:count(ys,market),platform_referrals:count(ys,x=>x.purpose==='PLATFORM_REFERRAL')},
    bids:{rows:jobs.length,flags:flag(jobs),base_usdc_budget_micro:amounts.reduce((s,n)=>s+n,0n).toString(),unpriced:jobs.length-amounts.length,
      deadline_passed:count(jobs,x=>date(x.deadlineAt)&&Date.parse(x.deadlineAt)<=now),deadline_unknown:count(jobs,x=>!date(x.deadlineAt)),
      poster_ids:posters.size,rows_with_unknown_poster:count(jobs,x=>!id(x.posterId)),largest_group:Math.max(0,...posters.values()),
      ids_also_in_completed:[...posters.keys()].filter(k=>history.has(k)).length},
    completed:{marketplace:prior.length,poster_ids:history.size,rows_with_unknown_poster:count(prior,x=>!id(x.posterId))},
    review_public_ids:review.map(x=>x.id).sort(),work_allowed:false}
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  let out
  try {
    if(process.argv[2]==='graph') out={...fixed,routes,stdin:['open','marked','closed','as_of'],limits:['single page per route','non-atomic reads','public flags only','poster IDs are grouping fields','no assignment or payout decision']}
    else {
      let n=0, b=[]
      for await (const x of process.stdin){ n+=x.length; check(n<=6000000,'size'); b.push(x) }
      out=screen(JSON.parse(Buffer.concat(b)))
    }
  } catch {
    out={...fixed,decision:'unknown',work_allowed:false};process.exitCode=2
  }
  console.log(JSON.stringify(out))
}
