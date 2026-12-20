/**
 * Las páginas de Puzel ya armadas (apps/studio/dist), para el programa de escritorio. Escucha solo en este computador y pide
 * una llave en cada pedido: otro programa u otra página no puede leerlas ni usar el taller.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, normalize, sep } from 'node:path'

const TIPO: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.lottie': 'application/octet-stream', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.glb': 'model/gltf-binary' }
const huella = (x: string) => createHash('sha256').update(x).digest()
export function servirStudio(dist: string, llave = randomBytes(24).toString('base64url')): Promise<{ url: string; llave: string; server: Server }> {
  const raiz = normalize(dist)
  const server = createServer((req, res) => {
    const no = (s: number) => void res.writeHead(s, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }).end(s === 401 ? 'Falta la llave.' : 'No existe.')
    if (!timingSafeEqual(huella(String(req.headers['x-puzel-llave'] ?? '')), huella(llave))) return no(401)
    if (req.method !== 'GET' && req.method !== 'HEAD') return no(404)
    let ruta: string
    try {
      ruta = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)
    } catch {
      return no(404)
    }
    let f = normalize(join(raiz, ruta))
    if (f !== raiz && !f.startsWith(raiz + sep)) return no(404)
    const esta = existsSync(f) && statSync(f).isFile()
    // una página de Puzel (/mi/falta) la dibuja index.html; un archivo que no está, no existe
    if (!esta) {
      if (extname(ruta)) return no(404)
      f = join(raiz, 'index.html')
    }
    const eterno = /^\/assets\//.test(ruta)
    res.writeHead(200, { 'content-type': TIPO[extname(f).toLowerCase()] ?? 'application/octet-stream', 'content-length': statSync(f).size, 'cache-control': eterno ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff' })
    if (req.method === 'HEAD') return void res.end()
    createReadStream(f).on('error', () => res.destroy()).pipe(res)
  })
  return new Promise((ok, no) => {
    server.once('error', no)
    server.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, llave, server }))
  })
}
