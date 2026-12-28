// Dependency-free local Pages preview with HTTP range support for seeking.
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat, realpath } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { extname, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'

const root = await realpath(process.argv[3] || fileURLToPath(new URL('../', import.meta.url)))
const mount = '/ldr-cinema-vault/'
const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.flac': 'audio/flac', '.vtt': 'text/vtt', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.md': 'text/plain'
}
const server = createServer(async (req, res) => {
  const fail = status => res.writeHead(status).end()
  if (!['GET', 'HEAD'].includes(req.method)) return fail(405)
  try {
    const url = new URL(req.url, 'http://127.0.0.1')
    if (url.pathname === '/' || url.pathname === mount.slice(0, -1)) {
      return res.writeHead(302, { location: mount + url.search }).end()
    }
    if (!url.pathname.startsWith(mount)) return fail(404)
    const rel = decodeURIComponent(url.pathname.slice(mount.length)) || 'index.html'
    if (!/^(?:(?:media|assets|skills|locales)\/|(?:index\.html|LICENSE|README\.md)$)/.test(rel) ||
        rel.split('/').some(part => part.startsWith('.'))) return fail(404)
    const path = await realpath(resolve(root, rel))
    if (!path.startsWith(root + sep)) return fail(404)
    const file = await stat(path)
    if (!file.isFile()) return fail(404)
    const mime = types[extname(path)] || 'text/plain'
    res.setHeader('Content-Type', mime.startsWith('text/') ? mime + '; charset=utf-8' : mime)
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Accept-Ranges', 'bytes')
    let start = 0, end = file.size - 1
    if (req.headers.range) {
      const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range)
      if (!range || !range[1] && !range[2]) return fail(416)
      start = range[1] ? +range[1] : Math.max(0, file.size - Number(range[2]))
      if (range[1] && range[2]) end = Math.min(end, +range[2])
      if (start > end) {
        res.setHeader('Content-Range', `bytes */${file.size}`)
        return fail(416)
      }
      res.statusCode = 206
      res.setHeader('Content-Range', `bytes ${start}-${end}/${file.size}`)
    }
    res.setHeader('Content-Length', end - start + 1)
    if (req.method === 'HEAD' || !file.size) return res.end()
    await pipeline(createReadStream(path, { start, end }), res)
  } catch {
    if (!res.headersSent && !res.destroyed) fail(404)
  }
})
server.listen(Number(process.argv[2] || 8791), '127.0.0.1', () => {
  console.log(`LDR Cinema Vault   http://127.0.0.1:${server.address().port}${mount}`)
})
