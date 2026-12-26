import {authorized, cookieName} from '../../../lib/owner.js'
import {protect, sameOriginJSON, normalizeEmail, sortedIDs, entriesFor, lookup,
  remove, validRemoval, csv} from '../../../lib/waitlist.js'

export const config = {api:{bodyParser:{sizeLimit:'1kb'}},maxDuration:180}
const positive = value => typeof value==='string' && /^[1-9]\d{0,8}$/.test(value)

export default async function handle(req,res) {
  protect(res)
  const end = status => res.status(status).end()
  if (!['GET','POST','DELETE'].includes(req.method)) {
    res.setHeader('Allow','GET, POST, DELETE')
    return end(405)
  }
  try {
    if (!await authorized(req.cookies[cookieName])) return end(401)
    if (req.method!=='GET' && !sameOriginJSON(req)) return end(403)
    if (req.method==='DELETE') {
      if (!validRemoval(req.body)) return end(400)
      return end(await remove(req.body) ? 204 : 409)
    }
    if (req.method==='POST'&&req.body?.action==='export'&&req.body?.confirm===true) {
      const rows = await entriesFor(await sortedIDs())
      res.setHeader('Content-Type','text/csv; charset=utf-8')
      res.setHeader('Content-Disposition','attachment; filename="SUZU-waitlist.csv"')
      return res.status(200).send('\uFEFF"Email","Joined (UTC)","Opening email consent","Scope"\r\n'+csv(rows))
    }
    if (req.method==='POST') {
      const email = normalizeEmail(req.body?.email)
      if (!email) return end(400)
      const match = await lookup(email)
      return res.status(200).json({total:match?1:0,page:1,limit:25,entries:match?[match]:[]})
    }
    const {page='1',limit='25',format='json'} = req.query
    if (!positive(page) || !positive(limit) || Number(limit)>100 ||
        format!=='json') return end(400)
    const ids = await sortedIDs()
    const size = Number(limit)
    const current = Math.min(Number(page), Math.ceil(ids.length/size) || 1)
    const entries = await entriesFor(ids.slice((current-1)*size,current*size))
    return res.status(200).json({total:ids.length,page:current,limit:size,entries})
  } catch {
    return end(503)
  }
}
