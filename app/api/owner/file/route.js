import { get } from '@vercel/blob'
import { authorized, cookieName, privateHeaders } from '../../../../lib/owner'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const brandPath = /^brand\/(?:catalog\.json|kits\/[a-z0-9-]+\.zip|(?:logos|social|youtube|motion|production|embroidery|signage|web|templates|fonts|studio)\/[a-z0-9-]{1,80}\.(?:png|jpg|svg|pdf|eps|gif|webm|mp4|mov|woff2|ttf|txt|ico|ase|css|pptx|dst|pes))$/
const types = {
  svg: 'image/svg+xml', ico: 'image/x-icon', gif: 'image/gif', eps: 'application/postscript',
  webm: 'video/webm', mov: 'video/quicktime', ttf: 'font/ttf', woff2: 'font/woff2',
  css: 'text/plain', txt: 'text/plain', ase: 'application/octet-stream',
  dst:'application/octet-stream', pes:'application/octet-stream',
  pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  json: 'application/json', pdf: 'application/pdf', mp4: 'video/mp4',
  jpg: 'image/jpeg', webp: 'image/webp', png: 'image/png', zip: 'application/zip',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  md: 'text/plain; charset=utf-8', glb: 'model/gltf-binary',
  blend: 'application/octet-stream', obj: 'model/obj', mtl: 'model/mtl',
}

export async function GET(req) {
  const end = status => new Response(null, { status, headers: privateHeaders })
  const token = req.cookies.get(cookieName)?.value
  try {
    if (!await authorized(token)) return end(401)
    const query = req.nextUrl.searchParams
    const file = query.get('file') || ''
    const projectAsset = /^assets\/[A-Za-z0-9_-]{1,96}\.(?:glb|blend|obj|mtl|zip|jpg|pdf)$/.test(file)
    const brandAsset = brandPath.test(file)
    if (!brandAsset && !projectAsset && !/^(?:(?:catalog|dashboard)\.json|files\/[a-z0-9_-]+\.(?:pdf|md|zip|xlsx)|films\/[a-z0-9_-]+\.(?:jpg|webp|png|mp4))$/.test(file)) return end(404)
    const range = req.headers.get('range')
    if (range && !/^bytes=(?:\d{1,12}-\d{0,12}|-\d{1,12})$/.test(range)) return end(416)
    const asset = await get('owner/' + file, {
      access: 'private', useCache: !file.endsWith('.json'),
      ...(range && { headers: { range } }), abortSignal: req.signal,
    })
    if (!asset) return end(404)
    const ext = file.split('.').pop()
    const attach = (brandAsset && ['eps','pptx','dst','pes','ase','css','mov','ttf'].includes(ext)) || query.get('download') === '1' || ['zip','xlsx','blend','mtl','obj','glb'].includes(ext)
    const headers = new Headers(privateHeaders)
    headers.set('Content-Type', types[ext])
    // Model and material files must retain their original linked filenames.
    if (brandAsset && ext==='svg') headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox")
    const name = (projectAsset || brandAsset ? '' : 'Suzu-') + file.split('/').pop()
    headers.set('Content-Disposition', (attach ? 'attachment' : 'inline') + '; filename="' + name + '"')
    headers.set('Accept-Ranges', 'bytes')
    if (ext === 'json') headers.set('X-Session-Until', token.split('.')[0])
    for (const name of ['content-length', 'content-range']) {
      if (asset.headers.has(name)) headers.set(name, asset.headers.get(name))
    }
    if (req.method === 'HEAD') await asset.stream.cancel()
    return new Response(req.method === 'HEAD' ? null : asset.stream, {
      status: headers.has('content-range') ? 206 : 200, headers,
    })
  } catch (error) {
    return end(/416/.test(error.message) ? 416 : 503)
  }
}

export { GET as HEAD }
