import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { rbxlx } from './src/project.js'
import { session, serveMcp } from './mcp.js'
function guard(ok, msg = 'Permintaan tidak valid.', status = 400) {
  if (!ok) throw Object.assign(new Error(msg), { status })
}
async function upstream(fetcher, url, config) {
  const response = await fetcher(url, {
    ...config,
    redirect: 'error',
    signal: AbortSignal.timeout(90000),
  })
  const status = response.status
  const msg =
    {
      400: 'Data ditolak Roblox. Periksa konfigurasi.',
      401: 'API key tidak valid.',
      403: 'Akses ditolak. Cek izin API key dan Place ID.',
      404: 'Place, atau operasi tidak ditemukan.',
      429: 'Batas permintaan atau kuota tercapai.',
    }[status] || 'Layanan gagal merespons.'
  guard(response.ok, msg, 502)
  return response.json()
}
const assets = 'https://apis.roblox.com/assets/v1/'
export async function handle(path, body, key, fetcher = fetch) {
  if (['/api/connect', '/api/sync', '/api/rotate', '/api/disconnect'].includes(path))
    return session(path, body)
  guard(typeof key === 'string' && /^[!-~]{5,4096}$/.test(key), 'Periksa API key.')
  const headers = { 'x-api-key': key }
  if (path === '/api/publish') {
    const { placeId, confirm, project } = body
    guard(
      typeof placeId === 'string' &&
        /^[1-9]\d{0,15}$/.test(placeId) &&
        Number.isSafeInteger(Number(placeId)) &&
        confirm === placeId,
      'Konfirmasi Place ID tidak cocok.',
    )
    guard(project?.items?.length > 0, 'Proyek kosong.')
    let xml
    try {
      xml = rbxlx(project)
    } catch {
      guard(false, 'Proyek tidak valid.')
    }
    const form = new FormData()
    form.set(
      'request',
      JSON.stringify({ assetId: Number(placeId), assetType: 'Place', published: true }),
    )
    form.set('fileContent', new Blob([xml], { type: 'application/xml' }), 'Xstudio.rbxlx')
    const data = await upstream(fetcher, assets + 'assets/' + placeId, {
      method: 'PATCH',
      headers,
      body: form,
    })
    guard(
      /^operations\/[\w-]+$/.test(data.path),
      'Roblox tidak memberi ID operasi. Periksa Creator Dashboard.',
      502,
    )
    return { operation: data.path }
  }
  if (path === '/api/status') {
    guard(typeof body.operation === 'string' && /^operations\/[\w-]{1,128}$/.test(body.operation))
    const data = await upstream(fetcher, assets + body.operation, { headers })
    guard(!data.error, 'Pemrosesan gagal di Roblox. Cek Creator Dashboard.', 422)
    if (data.done !== true) return { done: false }
    guard(
      data.response?.isPublished === true && data.response.path === 'assets/' + body.placeId,
      'Publikasi Place belum terkonfirmasi.',
      422,
    )
    return { done: true, revision: String(data.response.revisionId ?? '') }
  }
  guard(false, 'Rute tidak tersedia.', 404)
}
export function server(fetcher) {
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; font-src 'self' data:; img-src 'self' data:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    )
    try {
      const path = req.url.split('?')[0]
      if (['GET', 'HEAD'].includes(req.method) && ['/', '/index.html'].includes(path)) {
        const file = await readFile(new URL('dist/index.html', import.meta.url))
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(file)
        return
      }
      res.setHeader('Content-Type', 'application/json')
      guard(
        req.method === 'POST' && req.headers['content-type']?.split(';')[0] === 'application/json',
        'Rute tidak tersedia.',
        404,
      )
      guard(
        !req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin',
        'Asal ditolak.',
        403,
      )
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        guard(size <= 1_000_000, 'Proyek terlalu besar.', 413)
        chunks.push(chunk)
      }
      let body
      try {
        body = JSON.parse(Buffer.concat(chunks).toString())
      } catch {
        guard(false)
      }
      guard(body && typeof body === 'object')
      if (/^\/mcp\/[a-f0-9]{64}$/.test(path)) {
        guard(
          !req.headers.origin || new URL(req.headers.origin).host === req.headers.host,
          'Asal ditolak.',
          403,
        )
        return await serveMcp(path.slice(5), req, res, body)
      }
      res.end(JSON.stringify(await handle(path, body, req.headers['x-service-key'], fetcher)))
    } catch (e) {
      res.statusCode = e.status || 502
      res.end(
        JSON.stringify({
          error: e.status ? e.message : 'Koneksi gagal. Periksa status layanan sebelum mengulang.',
        }),
      )
    }
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000)
  server().listen(port, process.env.HOST || '127.0.0.1', () => console.log('Xstudio port ' + port))
}
