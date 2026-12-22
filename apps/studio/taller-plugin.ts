/**
 * La página «Crear» habla con el taller de Puzel (packages/puzel/src/taller.ts) a través del servidor de desarrollo.
 * El taller es otro proceso, en esta misma máquina: se lanza la primera vez que se usa y se cierra con el Studio.
 *
 * Seguridad: Host local, cabecera propia y mismo origen en todos los pedidos. Lo del origen importa: Vite acepta CORS
 * desde cualquier puerto de localhost, y ahí mismo corre la app que se está probando. La llave del taller no sale nunca
 * hacia la página.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { request, type IncomingHttpHeaders } from 'node:http'
import { createInterface } from 'node:readline'
import type { Plugin } from 'vite'

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/
const RUTA = '/__puzel/taller'
/** ¿Lo pide una página del propio Studio? (no otro sitio ni otra app de esta máquina) */
export function desdeElStudio(h: IncomingHttpHeaders): boolean {
  const sitio = h['sec-fetch-site']
  return LOCAL.test(h.host ?? '') && h['x-puzel-action'] === 'taller' && (h.origin === undefined || h.origin === `http://${h.host}`) && sitio === 'same-origin'
}

export function taller(bin: string): Plugin {
  let hijo: ChildProcess | null = null
  let listo: Promise<{ url: string; llave: string }> | null = null
  const abrir = () =>
    (listo ??= new Promise((ok, no) => {
      const h = spawn(process.execPath, [bin, 'taller'], { stdio: ['pipe', 'pipe', 'inherit'] })
      hijo = h
      createInterface({ input: h.stdout! }).once('line', (l) => {
        try {
          ok(JSON.parse(l))
        } catch {
          no(new Error(l))
        }
      })
      h.on('error', no)
      h.on('exit', () => {
        if (hijo === h) hijo = listo = null
        no(new Error('el taller se cerró'))
      })
    }))
  return {
    name: 'puzel-taller',
    apply: 'serve',
    configureServer(server) {
      const cerrar = () => void hijo?.stdin?.end()
      server.httpServer?.on('close', cerrar)
      process.once('exit', cerrar)
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith(`${RUTA}/`)) return next()
        const error = (s: number, texto: string) => {
          if (res.headersSent) return void res.destroy()
          res.statusCode = s
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ error: texto }))
        }
        if (!desdeElStudio(req.headers)) return error(403, 'Solo desde el Studio.')
        abrir().then(
          ({ url, llave }) => {
            const r = request(url + req.url!.slice(RUTA.length), { method: req.method, headers: { 'x-puzel-llave': llave, ...(req.headers['content-length'] ? { 'content-length': req.headers['content-length'] } : {}), ...(/^(es|en|zh)$/.test(String(req.headers['x-puzel-idioma'] ?? '')) ? { 'x-puzel-idioma': String(req.headers['x-puzel-idioma']) } : {}) } }, (x) => {
              const foto = /^image\/(png|jpeg)$/.test(x.headers['content-type'] ?? '')
              res.writeHead(x.statusCode ?? 502, { 'content-type': foto ? x.headers['content-type']! : 'application/json; charset=utf-8', 'cache-control': foto ? 'private, max-age=86400' : 'no-store', 'x-content-type-options': 'nosniff' })
              x.pipe(res)
            })
            r.on('error', () => error(502, 'El taller no respondió. Intenta de nuevo.'))
            req.pipe(r)
          },
          () => {
            listo = null
            error(502, 'No pude abrir el taller de Puzel.')
          },
        )
      })
    },
  }
}
