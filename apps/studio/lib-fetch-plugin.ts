/**
 * «Descargar librería» desde el Studio. Solo existe en el servidor de desarrollo local (Puzel se usa en la máquina de
 * cada usuario; no hay versión web). Rutas y trabajo de descarga: ver `libFetch`.
 *
 * Seguridad: solo librerías con distribution «download» (nombre validado contra el disco, nunca interpolado en un
 * shell), solo POST con cabecera propia (un formulario de otro sitio no puede enviarla sin CORS) y Host local.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Plugin } from 'vite'

export interface DownloadableLib {
  library: string
  title: string
  url: string
  license: string
  tagline: string
  highlights: string[]
  showcase: string
  total: number
  missing: number
}

export function downloadableLibs(reg: string): DownloadableLib[] {
  const items = join(reg, 'items')
  const out: DownloadableLib[] = []
  for (const lib of readdirSync(items).sort()) {
    const lj = join(items, lib, 'library.json')
    if (!existsSync(lj)) continue
    const info = JSON.parse(readFileSync(lj, 'utf8'))
    if (info.distribution !== 'download' || !info.download) continue
    let total = 0
    let missing = 0
    for (const name of readdirSync(join(items, lib))) {
      const ij = join(items, lib, name, 'item.json')
      if (!existsSync(ij)) continue
      total++
      const item = JSON.parse(readFileSync(ij, 'utf8'))
      if (!existsSync(join(items, lib, name, item.files[0]))) missing++
    }
    out.push({ library: lib, title: info.title, url: info.url, license: info.license, tagline: info.download.tagline, highlights: info.download.highlights ?? [], showcase: info.download.showcase, total, missing })
  }
  return out
}

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/

export interface FetchEvent {
  phase: string
  type: string
  message: string
  total?: number
  fetched?: number
  ids?: string[]
}

/** Trabajo de descarga en curso (o el último). Sobrevive a las recargas de la página: el Studio lo consulta. */
export interface FetchJob {
  lib: string
  running: boolean
  ok: boolean | null
  events: FetchEvent[]
}

/**
 * Rutas:
 *   GET  /__puzel/libs                   librerías descargables
 *   POST /__puzel/libs/<lib>/fetch       inicia la descarga (+ miniaturas con ?thumbs=1); responde 202
 *   GET  /__puzel/libs/job               estado del trabajo (progreso, fin)
 * La descarga corre en el servidor: al regenerarse el manifest, Vite recarga la página, y el trabajo sigue.
 */
export function libFetch(reg: string, studio: string): Plugin {
  let job: FetchJob | null = null
  return {
    name: 'puzel-lib-fetch',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://x')
        if (!url.pathname.startsWith('/__puzel/libs')) return next()
        // mismo origen: Vite acepta CORS desde otros puertos de localhost
        const origen = req.headers.origin
        if (!LOCAL.test(req.headers.host ?? '') || (origen !== undefined && origen !== `http://${req.headers.host}`)) {
          res.statusCode = 403
          return res.end()
        }
        const json = (status: number, body: unknown) => {
          res.statusCode = status
          res.setHeader('content-type', 'application/json')
          res.setHeader('cache-control', 'no-store')
          res.end(JSON.stringify(body))
        }
        if (req.method === 'GET' && url.pathname === '/__puzel/libs') return json(200, downloadableLibs(reg))
        if (req.method === 'GET' && url.pathname === '/__puzel/libs/job') return json(200, job)
        const m = /^\/__puzel\/libs\/([a-z0-9-]+)\/fetch$/.exec(url.pathname)
        if (req.method !== 'POST' || !m || req.headers['x-puzel-action'] !== 'fetch-lib') return json(400, null)
        const lib = m[1]!
        if (!downloadableLibs(reg).some((l) => l.library === lib)) return json(404, null)
        if (job?.running) return json(409, { message: 'Ya hay una descarga en curso.' })
        const current: FetchJob = { lib, running: true, ok: null, events: [] }
        job = current
        const origin = `http://${req.headers.host}`
        const thumbs = url.searchParams.get('thumbs') === '1'
        let fetchedIds: string[] = []
        const push = (e: FetchEvent) => {
          if (e.ids) fetchedIds = e.ids
          current.events = [...current.events.slice(-60), e]
        }
        const step = (cmd: string, args: string[], cwd: string, phase: string) =>
          new Promise<number>((done) => {
            const child = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, FORCE_COLOR: '0' } })
            let buf = ''
            child.stdout.on('data', (c: Buffer) => {
              buf += c.toString()
              const lines = buf.split('\n')
              buf = lines.pop() ?? ''
              for (const l of lines.filter((x) => x.trim())) {
                try {
                  push({ phase, ...(JSON.parse(l) as Omit<FetchEvent, 'phase'>) })
                } catch {
                  push({ phase, type: 'log', message: l.trim() })
                }
              }
            })
            child.stderr.on('data', (c: Buffer) => {
              for (const l of c.toString().split('\n').filter((x) => x.trim())) push({ phase, type: 'log', message: l.trim() })
            })
            child.on('exit', (code) => done(code ?? 1))
          })
        void (async () => {
          let ok = false
          try {
            const code = await step(process.execPath, ['--import', 'tsx', join(reg, 'scripts', 'fetch-lib.ts'), lib, '--json'], reg, 'fetch')
            ok = code === 0
            if (ok && thumbs && fetchedIds.length) {
              // miniaturas y estado ok/broken solo de las piezas recién descargadas
              push({ phase: 'thumbs', type: 'start', message: `Generando ${fetchedIds.length} miniaturas en tu máquina…` })
              const dir = mkdtempSync(join(tmpdir(), 'puzel-thumbs-'))
              writeFileSync(join(dir, 'ids.txt'), fetchedIds.join('\n'))
              await step(process.execPath, ['--import', 'tsx', join(studio, 'scripts', 'smoke.ts'), '--ids-file', join(dir, 'ids.txt'), '--url', origin, '--concurrency', '2'], studio, 'thumbs')
              rmSync(dir, { recursive: true, force: true })
            }
            push({ phase: 'end', type: ok ? 'done' : 'error', message: ok ? 'Listo.' : 'La descarga falló (ver el detalle).', fetched: fetchedIds.length, ids: fetchedIds })
          } finally {
            current.running = false
            current.ok = ok
          }
        })()
        return json(202, current)
      })
    },
  }
}
