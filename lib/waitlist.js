import {createHmac, randomBytes} from 'node:crypto'
import {get, put, list, del, BlobPreconditionFailedError} from '@vercel/blob'
import {invitationNotice,invitationPurpose} from '../data/notice.mjs'
import {allowAttempt, privateHeaders} from './owner.js'

const prefix = 'waitlist/opening/'
const keyPath = 'waitlist/config/identity'
const read = {access:'private', useCache:false}
const create = {
  access:'private', addRandomSuffix:false, allowOverwrite:false, cacheControlMaxAge:60
}
const idPattern = /^[a-f0-9]{64}$/
const pathOf = id => prefix + id + '.json'

export function protect(res) {
  for (const [name, value] of Object.entries(privateHeaders)) res.setHeader(name,value)
}

export function sameOriginJSON(req) {
  const {origin,host} = req.headers
  const local = !process.env.VERCEL && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
  return origin === (local ? 'http://' : 'https://') + host &&
    /^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')
}

export function normalizeEmail(value) {
  if (typeof value !== 'string' || /[^ -~]/.test(value)) return null
  const email = value.trim().toLowerCase()
  if (email.length > 254) return null
  const [user,domain,...extra] = email.split('@')
  if (extra.length || !domain || !user || user.length>64 || user.startsWith('.') ||
      user.endsWith('.') || user.includes('..') || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(user)) return null
  const labels = domain.split('.')
  if (labels.length < 2 || !/^(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/.test(labels.at(-1))) return null
  if (!labels.every(label=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return null
  return email
}

export function allowSignup(req,scope="opening") {
  // Reuse the temporary HMAC-based rate limit in a separate namespace from login.
  const ip = process.env.VERCEL ? (req.headers['x-vercel-forwarded-for'] ||
    req.headers['x-forwarded-for'] || 'unknown') : req.socket.remoteAddress
  return allowAttempt(scope+'.' + String(ip).split(',')[0].trim())
}

// One store-local secret keeps IDs stable even when owner credentials rotate.
// Create-only writes make simultaneous first signups agree on the same key.
async function identity(email) {
  let blob = await get(keyPath,read)
  if (!blob) {
    try {
      await put(keyPath,randomBytes(32).toString('hex'),create)
    } catch (error) {
      // Another instance may have initialized this store while we were writing.
      blob = await get(keyPath,read)
      if (!blob) throw error
    }
    blob ||= await get(keyPath,read)
  }
  const key = blob && await new Response(blob.stream).text()
  if (!key || !idPattern.test(key)) throw Error('Waitlist identity unavailable')
  return createHmac('sha256',Buffer.from(key,'hex')).update(email).digest('hex')
}

async function retrieve(id) {
  const blob = await get(pathOf(id),read)
  if (!blob) return null
  const {email,createdAt,consent,notice,pausedAt} = await new Response(blob.stream).json()
  if (!email || normalizeEmail(email)!==email || consent!==true ||
      new Date(createdAt).toISOString()!==createdAt) throw Error('Invalid waitlist record')
  if(pausedAt!==undefined && new Date(pausedAt).toISOString()!==pausedAt)throw Error('Invalid preference')
  return {entry:{id,email,createdAt,consent,notice,pausedAt},etag:blob.blob.etag}
}

export async function enroll(email,purpose) {
  const id = await identity(email)
  const body = JSON.stringify({email,createdAt:new Date().toISOString(),consent:true,
    ...(purpose===invitationPurpose?{notice:invitationNotice}:{})})
  try {
    await put(pathOf(id),body,{...create,contentType:'application/json'})
  } catch (error) {
    // A duplicate or a retried request is successful only if its contact is durable.
    if ((await retrieve(id))?.entry.email !== email) throw error
  }
}

// An anonymous request can only stop mail. It cannot retrieve, delete or resume a signup.
// Preserve the original consent and never undo a stop on a retry or duplicate form submission.
export async function stopUpdates(email) {
  const id=await identity(email)
  for(let attempt=0;attempt<3;attempt++){
    const record=await retrieve(id)
    if(!record || record.entry.pausedAt)return
    if(!record.etag)throw Error('Preference update unavailable')
    const {id:ignored,...entry}=record.entry
    try{
      await put(pathOf(id),JSON.stringify({...entry,pausedAt:new Date().toISOString()}),
        {...create,allowOverwrite:true,ifMatch:record.etag,contentType:'application/json'})
      return
    }catch(error){
      if(!(error instanceof BlobPreconditionFailedError) || attempt===2)throw error
    }
  }
}

export async function lookup(email) {
  return (await retrieve(await identity(email)))?.entry || null
}

export function validRemoval(body) {
  return typeof body?.id==='string' && idPattern.test(body.id) &&
    typeof body.createdAt==='string' && Number.isFinite(Date.parse(body.createdAt))
}

export async function remove({id,createdAt,pausedAt}) {
  const row = await retrieve(id)
  if (!row) return true
  if (row.entry.createdAt!==createdAt || row.entry.pausedAt!==pausedAt || !row.etag) return false
  try {
    await del(pathOf(id),{ifMatch:row.etag})
    return true
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) return false
    throw error
  }
}

// Count and sort from blob metadata. Only fetch emails in the requested page.
export async function sortedIDs() {
  const rows = []
  let cursor
  do {
    const batch = await list({prefix,limit:1000,cursor})
    for (const {pathname,uploadedAt} of batch.blobs) {
      const id = pathname.slice(prefix.length,-5)
      if (idPattern.test(id) && pathOf(id)===pathname) rows.push({id,uploadedAt})
    }
    if (batch.hasMore && (!batch.cursor || batch.cursor===cursor)) throw Error('Missing page')
    cursor = batch.hasMore ? batch.cursor : undefined
  } while (cursor)
  return rows.sort((a,b)=>b.uploadedAt-a.uploadedAt || a.id.localeCompare(b.id)).map(row=>row.id)
}

export async function entriesFor(ids) {
  const entries = []
  for (let n=0;n<ids.length;n+=16) {
    const batch = await Promise.all(ids.slice(n,n+16).map(retrieve))
    for (const row of batch) if (row) entries.push(row.entry)
  }
  return entries
}

export function csv(rows) {
  // Quoting alone does not stop spreadsheet formulas in an email's local part.
  return rows.filter(row=>!row.pausedAt).map(({email,createdAt,notice})=>{
    const safe = /^[=+@-]/.test(email) ? "'"+email : email
    return '"' + safe.replaceAll('"','""') + '","' + createdAt + '","Yes","' + (notice===invitationNotice?'Opening, booking, services and prices':'Opening and booking only') + '"\r\n'
  }).join('')
}
