import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { get, put, del } from '@vercel/blob'

const derive = promisify(scrypt)
const store = { access: 'private', useCache: false }
const ephemeral = { access: 'private', ttlDays: 1, cacheControlMaxAge: 60 }
const key = () => process.env.SUZU_SESSION_KEY
const mac = value => createHmac('sha256', key()).update(value).digest('hex')
const ttl = 4 * 60 * 60
export const cookieName = process.env.VERCEL ? '__Host-suzu' : 'suzu-local'
export const privateHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Vercel-CDN-Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'no-referrer',
}

export function configured() {
  return !!process.env.BLOB_READ_WRITE_TOKEN && /^[a-f0-9]{64}$/.test(key() || '') &&
    /^[a-f0-9]{32}:[a-f0-9]{64}$/.test(process.env.SUZU_OWNER_HASH || '')
}

export function cookie(value) {
  return cookieName + '=' + value + '; HttpOnly; Path=/; SameSite=Strict; Max-Age=' +
    (value ? ttl : 0) + (process.env.VERCEL ? '; Secure' : '')
}

async function read(path) {
  const result = await get(path, store)
  if (!result) return null
  return { text: await new Response(result.stream).text(), etag: result.blob.etag }
}

// Count attempts across serverless instances. Never persist an IP or a password.
export async function allowAttempt(ip) {
  const slice = Math.floor(Date.now() / 600000)
  const path = 'access/tries/' + mac('tries.' + slice + '.' + ip)
  const current = await read(path)
  const count = current ? Number(current.text) : 0
  if (!(count < 8)) return false
  try {
    await put(path, String(count + 1), {
      ...ephemeral, ...(current ? { allowOverwrite: true, ifMatch: current.etag } : {})
    })
    return true
  } catch (error) {
    if (/Precondition|AlreadyExists/.test(error.name)) return false
    throw error
  }
}

export async function signIn(password) {
  const [salt, hash] = process.env.SUZU_OWNER_HASH.split(':')
  const digest = await derive(password, salt, 32)
  if (!timingSafeEqual(digest, Buffer.from(hash, 'hex'))) return null
  const value = (Date.now() + ttl * 1000) + '.' + randomBytes(32).toString('hex')
  const signature = mac('login.' + value)
  await put('access/sessions/' + mac('active.' + value), '1', ephemeral)
  return value + '.' + signature
}

function activePath(token) {
  if (!configured() || !/^\d{13}\.[a-f0-9]{64}\.[a-f0-9]{64}$/.test(token || '')) return null
  const [until, nonce, signature] = token.split('.')
  const value = until + '.' + nonce
  if (Number(until) <= Date.now() || !timingSafeEqual(Buffer.from(mac('login.' + value)), Buffer.from(signature))) return null
  return 'access/sessions/' + mac('active.' + value)
}

export async function authorized(token) {
  const path = activePath(token)
  return path && (await read(path))?.text === '1'
}

export async function signOut(token) {
  const path = activePath(token)
  if (path) await del(path)
}
