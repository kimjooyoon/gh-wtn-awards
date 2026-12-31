import {get as verifiedGet} from 'node:https'
import {checkServerIdentity as verifyWTNName} from 'node:tls'
import {X509Certificate as WTNCert} from 'node:crypto'
const wtnHost='wtn.global'
const wtnGroup='X25519MLKEM768'
const wtnAuth='ecdsa_secp384r1_sha384'
const wtnTls='TLSv1.3'
const wtnAgentPolicy=Object.freeze({
 minVersion:wtnTls,maxVersion:wtnTls,ecdhCurve:wtnGroup,sigalgs:wtnAuth,
 servername:wtnHost,agent:false,rejectUnauthorized:true,
 checkServerIdentity(host,cert){
  try{
   if(host!==wtnHost||!cert?.raw||verifyWTNName(wtnHost,cert))return Error('wtn_identity')
   const x=new WTNCert(cert.raw),k=x.publicKey
   if(k.asymmetricKeyType!=='ec'||k.asymmetricKeyDetails?.namedCurve!=='secp384r1'||!x.checkHost(wtnHost,{subject:'never'})||!(Date.parse(x.validFrom)<=Date.now()&&Date.now()<Date.parse(x.validTo)))return Error('wtn_key_policy')
  }catch{return Error('wtn_certificate')}
 }
})
import * as wtnTrust from 'node:tls'
function wtnIsP384(x,now){
 const key=x.publicKey
 return key.asymmetricKeyType==='ec'&&key.asymmetricKeyDetails?.namedCurve==='secp384r1'&&Date.parse(x.validFrom)<=now&&now<Date.parse(x.validTo)
}
function wtnSelectAnchors(entries,now){
 const roots=[]
 for(const pem of entries){
  try{
   const x=new WTNCert(pem)
   if(x.ca&&wtnIsP384(x,now)&&x.issuer===x.subject&&x.checkIssued(x))roots.push(x)
  }catch{}
 }
 if(!roots.length)throw Error('wtn_missing_anchors')
 return roots
}
function wtnCheckPath(cert,roots){
 try{
  const seen=new Set(),now=Date.now()
  for(let depth=0;depth<8&&cert?.raw;depth++,cert=cert.issuerCertificate){
   const x=new WTNCert(cert.raw)
   if(!wtnIsP384(x,now)||x.ca!==(depth>0)||seen.has(x.fingerprint256))return Error('wtn_path_key')
   seen.add(x.fingerprint256)
   if(depth>0&&roots.some(r=>r.subject===x.subject&&r.publicKey.equals(x.publicKey)&&wtnIsP384(r,now)))return
  }
 }catch{return Error('wtn_path_certificate')}
 return Error('wtn_path_anchor')
}
function wtnVerifiedPolicy(){
 const roots=wtnSelectAnchors(wtnTrust.getCACertificates('default'),Date.now())
 return {...wtnAgentPolicy,ca:roots.map(x=>x.toString()),checkServerIdentity(host,cert){
  return wtnAgentPolicy.checkServerIdentity(host,cert)||wtnCheckPath(cert,roots)
 }}
}
function wtnAgentReady(socket){
 return socket.authorized===true&&socket.getProtocol()===wtnTls&&!socket.isSessionReused()&&!wtnAgentPolicy.checkServerIdentity(wtnHost,socket.getPeerCertificate())
}
function wtnResult(){
 return {protocol:wtnTls,only_offered_group:wtnGroup,only_offered_signature:wtnAuth,server_authentication:'classical_p384',issuer_key_policy:'default_trusted_p384_only',post_quantum_authentication:false,automatic_fallback:false,application_scope:'public_preflight',verified_chain_signatures:null,allow_sensitive_data:false,sign:false,claim:false,grant:false,pay:false}
}
function readWtnPublic(name){
 const path=name==='release'?'/v1/release':name==='descriptor'?'/v1':null
 if(!path)throw Error('scope')
 return new Promise((resolve,reject)=>{
  const req=verifiedGet('https://wtn.global'+path,{...wtnVerifiedPolicy(),headers:{accept:'application/json','WTN-Probe':'1','user-agent':'WTN Entry / read-only transport check'},signal:AbortSignal.timeout(10000)},res=>{
   try{
    const b=res.headers['wtn-build']
    if(!wtnAgentReady(res.socket)||res.statusCode!==200||!/^application\/json(?:;|$)/i.test(res.headers['content-type']||'')||typeof b!=='string'||!/^[0-9a-f]{64}$/.test(b))throw Error('wtn_response')
    let n=0
    const parts=[]
    res.on('error',reject)
    res.on('data',v=>{n+=v.length;if(n>131072)res.destroy(Error('size'));else parts.push(v)})
    res.on('end',()=>{
     try{
      if(!res.complete)throw Error('incomplete')
      const raw=new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(parts)),x=JSON.parse(raw)
      if(x.build!==b)throw Error('wtn_build')
      if(name==='release'){
       if(x.run!==false||x.wire!==1||x.minimum!==1||x.upgrade!=='compare_etag_then_schema_then_preview')throw Error('wtn_release')
      }else if(x.scope!=='preflight'||x.fee!==0||x.offer?.paid!==false||x.network!=='none'||x.direct!=='/v1'||x.update!=='/v1/release'||['payment','order','delivery_verified','settlement'].some(k=>x[k]!==false))throw Error('wtn_preflight')
      resolve({tls:wtnTls,header:b,raw,transport:wtnResult()})
     }catch(err){reject(err)}
    })
   }catch(err){res.destroy();reject(err)}
  })
  req.once('error',reject)
 })
}
async function checkWTNTransport(){
 try{
  const r=await readWtnPublic('release'),d=await readWtnPublic('descriptor')
  if(d.header!==r.header)throw Error('build_drift')
  return {v:1,decision:'public_read_only',origin:'https://wtn.global',build:d.header,...d.transport}
 }catch{return {v:1,decision:'hold',verified:false,fallback:false,sign:false,claim:false,grant:false,pay:false}}
}
export {checkWTNTransport}
import {pathToFileURL as fileURL} from 'node:url'
if(process.argv[1]&&import.meta.url===fileURL(process.argv[1]).href){
 const out=process.argv.length===2?await checkWTNTransport():{v:1,decision:'hold',verified:false}
 console.log(JSON.stringify(out))
 if(out.decision==='hold')process.exitCode=2
}
