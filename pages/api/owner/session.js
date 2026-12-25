import { allowAttempt, signIn, signOut, configured, cookie, cookieName, privateHeaders } from '../../../lib/owner'

export const config = { api: { bodyParser: { sizeLimit: '1kb' } } }

export default async function handle(req, res) {
  for (const [name, value] of Object.entries(privateHeaders)) res.setHeader(name, value)
  const end = code => res.status(code).end()
  if (req.method !== 'POST') return end(405)
  const { origin, host } = req.headers
  const local = !process.env.VERCEL && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
  if (origin !== (local ? 'http://' : 'https://') + host ||
      !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return end(403)
  try {
    if (req.body?.action === 'logout') {
      res.setHeader('Set-Cookie', cookie(''))
      await signOut(req.cookies[cookieName])
      return end(204)
    }
    if (!configured()) return end(503)
    const password = req.body?.password
    if (typeof password !== 'string' || !password.length || password.length > 128) return end(400)
    const ip = process.env.VERCEL ? (req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || 'unknown') : req.socket.remoteAddress
    if (!await allowAttempt(String(ip).split(',')[0].trim())) {
      res.setHeader('Retry-After', '600')
      return end(429)
    }
    const value = await signIn(password)
    if (!value) return end(401)
    res.setHeader('Set-Cookie', cookie(value))
    return res.status(200).json({ until: Number(value.split('.')[0]) })
  } catch {
    return end(503)
  }
}
