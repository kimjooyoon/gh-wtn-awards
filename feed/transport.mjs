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
function wtnAgentReady(socket){
 return socket.authorized===true&&socket.getProtocol()===wtnTls&&!socket.isSessionReused()&&!wtnAgentPolicy.checkServerIdentity(wtnHost,socket.getPeerCertificate())
}
function wtnResult(){
 return {protocol:wtnTls,only_offered_group:wtnGroup,only_offered_signature:wtnAuth,server_authentication:'classical_p384',post_quantum_authentication:false,automatic_fallback:false,application_scope:'public_preflight',verified_chain_signatures:null,allow_sensitive_data:false,sign:false,claim:false,grant:false,pay:false}
}
function readWtnPublic(name){
 const path=name==='release'?'/v1/release':name==='descriptor'?'/v1':null
 if(!path)throw Error('scope')
 return new Promise((resolve,reject)=>{
  const req=verifiedGet('https://wtn.global'+path,{...wtnAgentPolicy,headers:{accept:'application/json','WTN-Probe':'1','user-agent':'WTN Entry / read-only transport check'},signal:AbortSignal.timeout(10000)},res=>{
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
