import {configured} from '../../lib/owner.js'
import {protect, sameOriginJSON, allowSignup, normalizeEmail, enroll, stopUpdates} from '../../lib/waitlist.js'

import {invitationPurpose} from '../../data/notice.mjs'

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
  const stop=body?.action==='stop'
  const allowed=stop?['email','action','website']:['email','consent','website','purpose']
  if(!email || (body.website!==undefined&&body.website!=='') ||
    Object.keys(body).some(k=>!allowed.includes(k)) ||
    (!stop&&(body.consent!==true||(body.purpose!==undefined&&body.purpose!==invitationPurpose))))return reply(400)
  if (!configured()) return reply(503)
  try {
    if (!await allowSignup(req,stop?'stop':'opening')) {
      res.setHeader('Retry-After','600')
      return reply(429)
    }
    if(stop)await stopUpdates(email)
    else await enroll(email,body.purpose)
    return reply(200)
  } catch {
    return reply(503)
  }
}
