// Local only. Run node scripts/waittest.mjs to test the real handlers and SDK.
// After npm run build, pass a localhost port to serve the compiled UI with test data.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomBytes, scryptSync} from 'node:crypto'

const hex = n => randomBytes(n).toString('hex')
const password = process.env.SUZU_TEST_PASS || hex(16)
const salt = hex(16)
for (const key of ['VERCEL','BLOB_STORE_ID','VERCEL_OIDC_TOKEN']) delete process.env[key]
Object.assign(process.env,{
  VERCEL_BLOB_API_URL:'https://test.invalid',
  BLOB_READ_WRITE_TOKEN:'local_test_token_memory_'+hex(32), VERCEL_BLOB_RETRIES:'0',
  SUZU_SESSION_KEY:hex(32), SUZU_OWNER_HASH:salt+':'+scryptSync(password,salt,32).toString('hex')
})

const store = new Map()
const original = globalThis.fetch
const fail = status => Response.json({error:{code:status===412?'precondition_failed':'bad_request'}},{status})
const memory = 'memory.private.blob.vercel-storage.com'
let broken = false
globalThis.fetch = async (input,init={})=>{
  const url = new URL(input.url || input)
  if (url.hostname==='127.0.0.1' || url.hostname==='localhost') return original(input,init)
  const headers = new Headers(init.headers)
  assert.equal(headers.get('authorization'),'Bearer '+process.env.BLOB_READ_WRITE_TOKEN)
  if (url.hostname===memory) {
    if (!url.pathname.startsWith('/owner/brand/') || url.pathname.endsWith('.json')) assert.equal(url.searchParams.get('cache'),'0')
    const data = store.get(url.pathname.slice(1))
    if (data && headers.get('range') && Buffer.isBuffer(data.body)) {
      const [a,b]=headers.get('range').slice(6).split('-')
      const total=data.body.length, start=a?Number(a):Math.max(0,total-Number(b)), last=a&&b?Math.min(total-1,Number(b)):total-1
      return new Response(data.body.subarray(start,last+1),{status:206,headers:{etag:data.etag,'content-length':String(last-start+1),'content-range':'bytes '+start+'-'+last+'/'+total}})
    }
    return data ? new Response(data.body,{headers:{etag:data.etag}}) : fail(404)
  }
  assert.equal(url.hostname,'test.invalid')
  const params = url.searchParams
  const key = params.get('pathname')
  const tag = headers.get('x-if-match')
  if (init.method==='PUT') {
    assert.equal(headers.get('x-vercel-blob-access'),'private')
    if (broken && key.startsWith('waitlist/opening/')) return fail(400)
    const old = store.get(key)
    if (old && headers.get('x-allow-overwrite')!=='1') return fail(400)
    if (tag && tag!==old?.etag) return fail(412)
    const data = {pathname:key,etag:hex(8),uploadedAt:new Date(),body:init.body}
    store.set(key,data)
    return Response.json({pathname:key,etag:data.etag})
  }
  if (url.pathname==='/delete') {
    const [path] = JSON.parse(init.body).urls
    if (tag && tag!==store.get(path)?.etag) return fail(412)
    store.delete(path)
    return Response.json({})
  }
  assert.equal(init.method,'GET')
  const rows = Array.from(store.values()).filter(b=>b.pathname.startsWith(params.get('prefix')))
  const index = Number(params.get('cursor')||0)
  // Force pagination at two items to exercise backend cursors.
  return Response.json({blobs:rows.slice(index,index+2),cursor:String(index+2),hasMore:rows.length>index+2})
}

const {default:signup} = await import('../pages/api/waitlist.js')
const {default:admin} = await import('../pages/api/owner/waitlist.js')
const {cookieName,signIn,signOut} = await import('../lib/owner.js')
const token = await signIn(password)
const host = '127.0.0.1:3124'
const origin = 'http://'+host
async function call(fn,method,body,options={}) {
  const req = {method,body,query:options.query || {},socket:{remoteAddress:'127.0.0.1'},
    headers:{origin,host,'content-type':'application/json',...options.headers},
    cookies:{[cookieName]:options.token ?? token}}
  const res = {headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},
    json(data){this.data=data},end(){},send(data){this.data=data}}
  await fn(req,res)
  assert.match(res.headers['Cache-Control'],/no-store/)
  assert.match(res.headers['X-Robots-Tag'],/noindex/)
  return res
}
const {invitationPurpose,invitationNotice}=await import('../data/notice.mjs')
const join = (email,options={})=>call(signup,'POST',{email,website:'',consent:true,purpose:invitationPurpose},options)
const address = 'first+list@example.org'
assert.equal((await call(admin,'GET',null,{token:''})).code,401)
assert.equal((await call(admin,'GET',null,{query:{format:'csv'},token:''})).code,401)
assert.equal((await call(admin,'DELETE',{}, {token:''})).code,401)
assert.equal((await call(signup,'GET')).code,405)
assert.equal((await join(address,{headers:{origin:'https://other.invalid'}})).code,403)
assert.equal((await join(address,{headers:{'content-type':'text/plain'}})).code,403)
for (const bad of ['one',0,null,'a..b@example.org','name@site','a@-mail.test','a\n@mail.test','a@a.com,b@b.com','a'.repeat(65)+'@mail.org']) {
  assert.equal((await join(bad)).code,400)
}
for (const extra of [{consent:false},{website:'spam'},{detail:'extra'}]) {
  assert.equal((await call(signup,'POST',{email:address,consent:true,...extra})).code,400)
}
assert.deepEqual((await join(' '+address.toUpperCase()+' ')).data,{ok:true})
assert.deepEqual((await join(address)).data,{ok:true})
assert.equal((await join('=formula@example.org')).code,200)
assert.equal((await call(signup,'POST',{email:'another@example.org',consent:true})).code,200)
const first = await call(admin,'GET',null,{query:{page:'1',limit:'2'}})
assert.equal(first.data.total,3)
assert.equal(first.data.entries.length,2)
assert.equal((await call(admin,'GET',null,{query:{page:'3',limit:'2'}})).data.entries.length,1)
const lookup = async ()=> (await call(admin,'POST',{email:address})).data.entries[0]
const row = await lookup()
assert.equal(row.email,address)
assert.equal(row.consent,true)
assert.ok(![...store.keys()].some(p=>p.includes('@') || p.includes('127.0.0.1')))
assert.equal(row.notice,invitationNotice)
assert.equal((await call(admin,'GET',null,{query:{format:'csv'}})).code,400)
const exportList = options=>call(admin,'POST',{action:'export',confirm:true},options)
assert.equal((await exportList({token:''})).code,401)
assert.equal((await exportList({headers:{origin:'null'}})).code,403)
assert.equal((await call(admin,'POST',{action:'export',confirm:false})).code,400)
const csv = (await exportList()).data
assert.ok(csv.includes('Opening and booking only') && csv.includes('Opening, booking, services and prices'))
assert.ok(csv.includes('"\'=formula@example.org"') && csv.includes(address) && !csv.includes(row.id))
assert.equal((await call(admin,'DELETE',row,{headers:{origin:'null'}})).code,403)
assert.equal((await call(admin,'DELETE',{...row,id:'../owner/catalog.json'})).code,400)
assert.equal((await call(admin,'DELETE',row)).code,204)
assert.equal(await lookup(),undefined)
await new Promise(resolve=>setTimeout(resolve,5))
assert.equal((await join(address)).code,200)
assert.equal((await call(admin,'DELETE',row)).code,409)
broken=true
assert.equal((await join('failed@example.org')).code,503)
broken=false
for(let i=0;i<2;i++)assert.equal((await join(address)).code,200)
assert.equal((await join(address)).code,429)
const stop = (email,extra={},headers={})=>call(signup,'POST',{email,action:'stop',...extra},{token:'',headers})
assert.equal((await stop(address,{consent:true})).code,400)
assert.equal((await stop(address,{notes:'test'})).code,400)
assert.equal((await stop(address,{},{origin:'null'})).code,403)
assert.equal((await stop('invalid')).code,400)
assert.equal((await call(signup,'POST',{email:address,consent:true,purpose:'other'})).code,400)
assert.deepEqual((await stop('unknown@example.org')).data,{ok:true})
assert.equal((await call(admin,'POST',{email:'unknown@example.org'})).data.total,0)
assert.deepEqual((await stop(' '+address.toUpperCase()+' ')).data,{ok:true})
const paused=await lookup()
assert.equal((await call(admin,'DELETE',{id:paused.id,createdAt:paused.createdAt})).code,409)
assert.ok(paused.pausedAt && paused.notice===invitationNotice)
assert.deepEqual((await stop(address)).data,{ok:true})
const {enroll}=await import('../lib/waitlist.js')
await enroll(address,invitationPurpose)
assert.deepEqual(await lookup(),paused)
const fresh=(await exportList()).data
assert.ok(!fresh.includes(address) && fresh.includes('another@example.org'))
await signOut(token)
assert.equal((await call(admin,'GET')).code,401)
store.clear()
console.log('Waitlist API checks passed')

if (process.argv[2]) {
  if (process.env.SUZU_TEST_CATALOG) {
    const body=await readFile(process.env.SUZU_TEST_CATALOG,'utf8')
    store.set('owner/catalog.json',{body,pathname:'owner/catalog.json',etag:hex(8)})
  }
  if (process.env.SUZU_TEST_DASHBOARD) {
    const body=await readFile(process.env.SUZU_TEST_DASHBOARD,'utf8')
    store.set('owner/dashboard.json',{body,pathname:'owner/dashboard.json',etag:hex(8)})
  }
  if (process.env.SUZU_TEST_BRAND) {
    const {readdir}=await import('node:fs/promises')
    const dir=process.env.SUZU_TEST_BRAND
    for(const sub of await readdir(dir,{withFileTypes:true})) {
      const paths=sub.isDirectory()?(await readdir(dir+'/'+sub.name)).map(f=>sub.name+'/'+f):[sub.name]
      for(const f of paths){
        const body=await readFile(dir+'/'+f)
        store.set('owner/brand/'+f,{body,pathname:'owner/brand/'+f,etag:hex(8)})
      }
    }
  }
  const port=Number(process.argv[2])
  const {default:next}=await import('next')
  const app=next({dev:false,port,hostname:'127.0.0.1'})
  await app.prepare()
  createServer(app.getRequestHandler()).listen(port,'127.0.0.1',()=>{
    console.log('Waitlist test server on http://127.0.0.1:'+port)
    if (!process.env.SUZU_TEST_PASS) console.log('Temporary local password',password)
  })
}
