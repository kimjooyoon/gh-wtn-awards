// Keep this reviewed verifier outside the candidate. Content evidence never authorizes an update.
import {createHash} from 'node:crypto'
import {closeSync,constants,fstatSync,lstatSync,openSync,opendirSync,readSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

export const project = 'gh-wtn-awards'
export const tag = 'v1.1.0'
export const commit = 'd1bf01bfe43f013c962510ee5ebca8d220d4aea2'
export const release_id = 500241585
export const source = {
  'SHA256SUMS':[646,"0341bc53b338cd0dafadabfc2c4550634765f685a5c82a9fcbf33ce42393be95"],
  'agent.json':[3966,"ae92bc51e7ff0185e64576235a22d4e937500ee1cd94a783086578919f09a42c"],
  'gh-wtn-awards':[1515,"1b99927f1eca8f8435cb1828df2d0709a3c47a4ddd267efb23702f22ca6e46be"],
  'offer.json':[1562,"c0c566ed17d1b90d9284f12a4bc10428a4d457a11534677ba3afeaead8397386"],
  'sample.json':[4674,"1da44d8e1ba6cb3e3480372b93465e39d5f1d18097cd5ec5f0b320b68a781e2e"],
  'wtn.awards.mjs':[7553,"3723f1ffc3329d564b10a9df6577c0ab8ac5cdbf2661c69ed038ddc359f6fe44"],
  'wtn.awards.test.mjs':[3631,"0a7eea7fcdf8d67a0a3c82c24efeaa51aa2c614e47ee0b174c50357995e658cb"],
  'wtn.window.mjs':[4839,"1e8d5d075ed19fe85be6e01e899df00926e4a66fca761359db87f27e4f5cc291"],
  'wtn.window.test.mjs':[4107,"32f8a3b1ffab657f42113d6bbee033b74628fac9a3cf48a27a5be506e640508d"]
}
export const release = {
  'batch.json':[11761,"01ec08d0b6789809d47a65601f4bcfa424a9bd5536e237ac8c5d937087866548"],
  'wtn-batch.mjs':[11014,"8055893d96916cea02560b1a4525093ce2e9b30735510524ea7dbf72988c3672"],
  'wtn-batch.test.mjs':[4946,"0e704034416b01898aaff9ab34f450c727043f6e043b4b4c6ed9edab0123e8b0"]
}
const sets = {source, release}

// A future update needs an independently provisioned issuer. No suite is authorized here.
export const updatePolicy = Object.freeze({"v":1,"signature":"ML-DSA-87","oid":"2.16.840.1.101.3.4.3.19","trusted_issuer":null,"allow_fallback":false})
const noActions = {
  update_policy:updatePolicy,
  authority:[], pq_authorized:false, update:false, install:false, run:false, retry:false,
  automatic_update:false, sign:false, pay:false
}
function check(ok) {
  if (!ok) throw Error('mismatch')
}
const digest = bytes => createHash('sha256').update(bytes).digest('hex')

function member(file, [size, hash], executable) {
  const meta = lstatSync(file)
  check(meta.isFile() && meta.size === size)
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = fstatSync(fd)
    check(stat.isFile() && stat.size === size && stat.dev === meta.dev && stat.ino === meta.ino)
    if (executable) check((stat.mode & 0o111) !== 0)
    const bytes = Buffer.alloc(size + 1)
    let used = 0
    while (used < bytes.length) {
      const count = readSync(fd, bytes, used, bytes.length - used)
      if (!count) break
      used += count
    }
    check(used === size && digest(bytes.subarray(0, size)) === hash)
  } finally {
    closeSync(fd)
  }
}

// Traverse only the closed set of reviewed paths. Never use a downloaded checksum list as a root.
function directory(root, files, checkout = false) {
  check(lstatSync(root).isDirectory())
  const names = new Set(Object.keys(files).map(file => file.split('/')[0]))
  const dir = opendirSync(root)
  try {
    for (let item; (item = dir.readSync());) {
      if (checkout && item.name === '.git' && (item.isDirectory() || item.isFile())) continue
      check(names.delete(item.name))
      const path = join(root, item.name)
      if (Object.hasOwn(files, item.name)) {
        member(path, files[item.name], item.name === project)
      } else {
        const children = Object.entries(files)
          .filter(([name]) => name.startsWith(item.name + '/'))
          .map(([name, pin]) => [name.slice(item.name.length + 1), pin])
        directory(path, Object.fromEntries(children))
      }
    }
    check(names.size === 0)
  } finally {
    dir.closeSync()
  }
}

function inspect(args) {
  const [scope, root] = args
  if (args.length === 2 && Object.hasOwn(sets, scope)) {
    directory(root, sets[scope], scope === 'source')
    return Object.keys(sets[scope])
  }
  throw Error('command')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const envelope = {v:1, project, tag, commit, release_id, ...noActions}
  try {
    const files = inspect(args)
    console.log(JSON.stringify({...envelope, decision:'review_only', scope:args[0], files, content_matched:true}))
  } catch {
    const reason = ['update','upgrade','install'].includes(args[0]) ? 'untrusted_update' : 'unverified'
    console.log(JSON.stringify({...envelope, decision:'hold', reason, content_matched:false}))
    process.exitCode = 2
  }
}
