import {configured} from '../../lib/owner.js'
import {protect, sameOriginJSON, allowSignup, normalizeEmail, enroll} from '../../lib/waitlist.js'

export const config = {api:{bodyParser:{sizeLimit:'1kb'}}}

export default async function handle(req,res) {
  protect(res)
  const reply = status => res.status(status).json({ok:status===200})
  if (req.method!=='POST') {
    res.setHeader('Allow','POST')
    return reply(405)
  }
  if (!sameOriginJSON(req)) return reply(403)
  const body = req.body
  const email = normalizeEmail(body?.email)
  if (!email || body.consent!==true || (body.website!==undefined && body.website!=='') ||
      Object.keys(body).some(k=>!['email','consent','website'].includes(k))) return reply(400)
  if (!configured()) return reply(503)
  try {
    if (!await allowSignup(req)) {
      res.setHeader('Retry-After','600')
      return reply(429)
    }
    await enroll(email)
    return reply(200)
  } catch {
    return reply(503)
  }
}
