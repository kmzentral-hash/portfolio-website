import { readFile, readdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { normalizePagePath } from '../src/page-path.mjs'

const defaultRoot = fileURLToPath(new URL('../dist/', import.meta.url))
/** @type {{ slug: string, title: string }[]} */
const services = JSON.parse(await readFile(new URL('../src/services.json', import.meta.url), 'utf8'))
const serviceNames = new Map(services.map(service => [service.slug, service.title]))
/** @type {Record<string, string>} */
const pageTitles = JSON.parse(await readFile(new URL('../src/page-titles.json', import.meta.url), 'utf8'))
const pages = new Set([
  ...Object.keys(pageTitles),
  ...services.map(service => '/leistungen/' + service.slug),
])
const contentTypes = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.hdr': 'application/octet-stream', '.glb': 'model/gltf-binary', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
}))
const loopback = '127.0.0.1'
const contactLimit = 20000

/** @typedef {import('node:http').IncomingMessage} IncomingMessage */
/** @typedef {import('node:http').ServerResponse} ServerResponse */
/** @typedef {{ name: string, email: string, message: string, service: string }} ContactData */
/** @typedef {(data: ContactData) => Promise<void | 'rate-limited'>} ContactTransport */

/** @param {import('node:http').Server} server */
function localOrigin(server) {
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Lokale TCP-Adresse fehlt')
  return 'http://' + loopback + ':' + address.port
}

/** @param {ServerResponse} response @param {number} status @param {object} body */
function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(body))
}

/** @param {unknown} value @param {number} min @param {number} max @returns {value is string} */
function validField(value, min, max) {
  return typeof value === 'string' && value.trim().length >= min && value.length <= max
}

/** @param {unknown} data @returns {data is ContactData} */
function validContact(data) {
  if (!data || typeof data !== 'object') return false
  const { name, email, message, service } = /** @type {Partial<Record<keyof ContactData, unknown>>} */ (data)
  return validField(name, 1, 100) && validField(email, 3, 254) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) && validField(message, 20, 4000) &&
    typeof service === 'string' && (service === '' || serviceNames.has(service))
}

/** @param {IncomingMessage} request @returns {Promise<{ data?: unknown, status?: number }>} */
async function parseBody(request) {
  const chunks = []
  let length = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length
    if (length > contactLimit) {
      request.resume()
      return { status: 413 }
    }
    chunks.push(chunk)
  }
  try {
    return { data: JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  } catch {
    return { status: 400 }
  }
}

/** @returns {ContactTransport} */
export function formspreeTransport(send = fetch) {
  return async data => {
    const response = await send('https://formspree.io/f/xvkrkban', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name.trim(),
        email: data.email,
        leistung: serviceNames.get(data.service) ?? 'Beratung',
        message: data.message.trim(),
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    })
    if (response.status === 429) return 'rate-limited'
    if (!response.ok) throw new Error('Formspree hat die Anfrage nicht bestätigt')
    const result = await response.json()
    if (!result || typeof result !== 'object' || !('ok' in result) || result.ok !== true) {
      throw new Error('Formspree hat die Anfrage nicht bestätigt')
    }
  }
}

/** @param {{ port?: number, transport?: ContactTransport | null, contentRoot?: string }} [options] */
export async function startClassic({ port = 5173, transport = formspreeTransport(), contentRoot: root = defaultRoot } = {}) {
  const html = await readFile(join(root, 'index.html'))
  const compressed = new Map()
  for (const name of await readdir(join(root, 'assets'))) {
    if (name.endsWith('.js') || name.endsWith('.css')) {
      compressed.set('/assets/' + name, gzipSync(await readFile(join(root, 'assets', name))))
    }
  }
  let sentInWindow = 0
  let resetAt = 0
  const server = createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('X-Robots-Tag', 'noindex, nofollow')
    response.setHeader('Referrer-Policy', 'no-referrer')
    response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
    const origin = localOrigin(server)
    const expectedHost = new URL(origin).host
    if (request.headers.host !== expectedHost || (request.headers.origin && request.headers.origin !== origin)) {
      return json(response, 403, { ok: false })
    }

    try {
      if (!request.url) return json(response, 400, { ok: false })
      const url = new URL(request.url, origin)
      if (url.pathname === '/api/contact') {
        if (request.method === 'GET') return json(response, 200, { enabled: Boolean(transport) })
        if (request.method !== 'POST') {
          response.setHeader('Allow', 'GET, POST')
          return json(response, 405, { ok: false })
        }
        if (!transport) return json(response, 503, { ok: false })
        if (request.headers.origin !== origin) return json(response, 403, { ok: false })
        if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
          return json(response, 415, { ok: false })
        }
        const { data, status } = await parseBody(request)
        if (status || !validContact(data)) return json(response, status ?? 400, { ok: false })
        if (Date.now() >= resetAt) {
          resetAt = Date.now() + 60000
          sentInWindow = 0
        }
        if (sentInWindow >= 5) {
          response.setHeader('Retry-After', String(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))))
          return json(response, 429, { ok: false })
        }
        sentInWindow++
        try {
          const result = await transport(data)
          if (result === 'rate-limited') return json(response, 429, { ok: false })
          return json(response, 200, { ok: true })
        } catch {
          return json(response, 502, { ok: false })
        }
      }

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.setHeader('Allow', 'GET, HEAD')
        return json(response, 405, { ok: false })
      }
      const pathname = url.pathname
      const type = contentTypes.get(extname(pathname))
      if (type && /^(?:\/(?:assets|branding|visuals|experience)\/[\w.-]+|\/(?:robots\.txt|sitemap\.xml|favicon\.ico))$/.test(pathname)) {
        const path = resolve(root, '.' + pathname)
        if (relative(root, path).startsWith('..')) return json(response, 404, { ok: false })
        const gzip = compressed.get(pathname)
        if (gzip) response.setHeader('Vary', 'Accept-Encoding')
        const useGzip = gzip && /(?:^|,)\s*gzip\s*(?:,|$)/i.test(request.headers['accept-encoding'] ?? '')
        const asset = useGzip ? gzip : await readFile(path).catch(error => {
          if (error.code !== 'ENOENT') throw error
          return null
        })
        if (!asset) return json(response, 404, { ok: false })
        if (useGzip) response.setHeader('Content-Encoding', 'gzip')
        response.writeHead(200, {
          'Content-Type': type,
          'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
        })
        return response.end(request.method === 'HEAD' ? undefined : asset)
      }

      response.writeHead(pages.has(normalizePagePath(pathname)) ? 200 : 404, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
      })
      response.end(request.method === 'HEAD' ? undefined : html)
    } catch {
      if (!response.destroyed) json(response, 500, { ok: false })
    }
  })
  server.requestTimeout = 15000

  /** @param {number} requestedPort @returns {Promise<void>} */
  function listen(requestedPort) {
    return new Promise((accept, reject) => {
      server.once('error', reject)
      server.listen(requestedPort, loopback, () => {
        server.off('error', reject)
        accept()
      })
    })
  }
  try {
    await listen(port)
  } catch (error) {
    if (!(error instanceof Error) || !('code' in error) || error.code !== 'EADDRINUSE') throw error
    await listen(0)
  }
  return { server, url: localOrigin(server) }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { url } = await startClassic({ port: Number(process.env.MAUSORBIT_PORT ?? 5173) })
  const startUrl = url + '/'
  console.log('MausOrbit läuft lokal unter ' + startUrl + ' (Classic: ' + url + '/classic)')
  if (process.argv.includes('--open') && process.platform === 'win32') {
    const { spawn } = await import('node:child_process')
    const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', startUrl], { windowsHide: true })
    browser.on('error', () => console.log('Bitte die angezeigte Adresse im Browser öffnen.'))
  }
}
