/**
 * `puzel mapa --web`: el rompecabezas de la app en el navegador. Un servidor local, de solo lectura:
 *  - `/` la página (web/mapa.html), `/datos.json` el tablero, `/eventos` avisa (SSE) cuando cambian archivos,
 *    `/thumbs/<librería>/<pieza>.webp` las miniaturas del Studio.
 *  - Solo 127.0.0.1, Host comprobado (una web ajena no puede hablarle con su dominio: DNS rebinding) y un token en
 *    la URL. No escribe nada: cada pieza recomendada trae su comando `puzel add` para copiar.
 * El tablero sale de `mapa` si el proyecto tiene pedido guardado, o de `analizar` si no.
 */
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync, watch } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Analisis } from './analyze'
import type { Puzel } from './index'
import { BLUEPRINTS } from './lexicon'
import type { PuzzleMap } from './map'
import { PUZEL_ROOT } from './paths'
import { RULE_LABEL, type RuleId } from './rules'
import { t as tr } from './idioma'

const HTML_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'web', 'mapa.html')
const THUMBS_DIR = join(PUZEL_ROOT, 'apps', 'studio', 'public', 'thumbs')

export type Estado = 'encajada' | 'cambiada' | 'a-mano' | 'falta'

export interface PiezaVista {
  id: string
  titulo: string
  set: string
  setLabel: string
  calidad: number
  reglas: string[]
  lineas: number
  thumb: string | null
  comando: string
}

export interface Ficha {
  id: string
  label: string
  estado: Estado
  pieza: PiezaVista | null
  archivo?: string
  cambios?: string
  problemas: string[]
  sugerencias: PiezaVista[]
}

export interface Tablero {
  id: string
  label: string
  fichas: Ficha[]
}

export interface Vista {
  nombre: string
  fuente: 'mapa' | 'analisis'
  pedidos: string[]
  compila: { ok: boolean; errores: number } | null
  llenas: number
  total: number
  tableros: Tablero[]
  sets: { id: string; label: string; piezas: number }[]
  avisos: string[]
}

const ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/
const PLANO_LABEL = new Map(BLUEPRINTS.map((b) => [b.id, b.label]))

/** Ficha de una pieza para la página (sin código). */
export function piezaVista(pz: Puzel, id: string): PiezaVista | null {
  const p = pz.finder.byId.get(id)
  if (!p || !ID.test(id)) return null
  const [lib, name] = id.split('/') as [string, string]
  const app = lib.startsWith('app-')
  return {
    id,
    titulo: p.title,
    set: lib,
    setLabel: app ? `app ${p.libraryTitle.replace(/^app[- ]/i, '')}` : p.libraryTitle,
    calidad: p.quality,
    reglas: (p.rules ?? []).map((r) => RULE_LABEL[r as RuleId] ?? r),
    lineas: p.loc,
    thumb: existsSync(join(THUMBS_DIR, lib, `${name}.webp`)) ? `/thumbs/${lib}/${name}.webp` : null,
    comando: `puzel add ${id}`,
  }
}

const some = <T>(xs: (T | null)[]): T[] => xs.filter((x): x is T => x !== null)

export function vistaDeMapa(pz: Puzel, m: PuzzleMap): Vista {
  const tableros = new Map<string, Tablero>()
  const board = (id: string, label: string) => tableros.get(id) ?? tableros.set(id, { id, label, fichas: [] }).get(id)!
  for (const s of m.slots) {
    const cambios = s.cambios ? (s.cambios.mas != null ? `+${s.cambios.mas} −${s.cambios.menos}` : `${s.cambios.archivos.length} archivo(s)`) : undefined
    board(s.plano ?? 'otras', s.planoLabel).fichas.push({
      id: s.id,
      label: s.label,
      estado: s.state,
      pieza: s.pieza ? piezaVista(pz, s.pieza) : null,
      ...(s.archivo ? { archivo: s.archivo } : {}),
      ...(cambios ? { cambios } : {}),
      problemas: [],
      sugerencias: some(s.sugerencias.map((id) => piezaVista(pz, id))),
    })
  }
  if (m.extras.length)
    board('extras', tr('motor-barrido.mapa_web.fuera')).fichas.push(
      ...m.extras.map((e) => ({ id: e.pieza, label: pz.finder.byId.get(e.pieza)?.title ?? e.pieza, estado: e.state, pieza: piezaVista(pz, e.pieza), problemas: [], sugerencias: [] })),
    )
  return finish({ nombre: m.nombre, fuente: 'mapa', pedidos: m.pedidos, compila: m.compila, tableros: [...tableros.values()], avisos: m.avisos })
}

export function vistaDeAnalisis(pz: Puzel, a: Analisis): Vista {
  const tableros = new Map<string, Tablero>()
  const board = (id: string, label: string) => tableros.get(id) ?? tableros.set(id, { id, label, fichas: [] }).get(id)!
  for (const c of a.componentes) {
    const plano = c.kind?.plano ?? (c.kind ? 'sueltas' : 'propias')
    const label = c.kind?.plano ? (PLANO_LABEL.get(c.kind.plano) ?? c.kind.plano) : c.kind ? tr('motor-barrido.mapa_web.comunes') : tr('motor-barrido.mapa_web.propias')
    board(plano, label).fichas.push({
      id: c.archivo,
      label: c.kind?.label ?? c.nombres[0] ?? c.archivo,
      estado: 'a-mano',
      pieza: null,
      archivo: c.archivo,
      problemas: c.problemas,
      sugerencias: some(c.reemplazo.map((id) => piezaVista(pz, id))),
    })
  }
  for (const h of a.huecos)
    board('huecos', tr('motor-barrido.mapa_web.huecos')).fichas.push({
      id: `${h.modulo}#${h.componente}`,
      label: h.kind ? `${h.componente} (${h.kind.label})` : h.componente,
      estado: 'falta',
      pieza: null,
      archivo: h.usadoEn[0],
      problemas: h.props.length ? [tr('motor-barrido.mapa_web.recibe', { lista: h.props.join(', ') })] : [],
      sugerencias: some(h.sugerencias.map((s) => piezaVista(pz, s.id))),
    })
  for (const m of a.mejoras)
    board(`mejora-${m.plano}`, tr('motor-barrido.mapa_web.le_falta', { plano: m.plano })).fichas.push({ id: `mejora-${m.falta.id}`, label: m.falta.label, estado: 'falta', pieza: null, problemas: [], sugerencias: some([m.pieza ? piezaVista(pz, m.pieza) : null]) })
  // las propias del dominio al final: son el «diseño» del usuario, no piezas de la caja
  const order = (t: Tablero) => (t.id === 'huecos' ? 0 : t.id === 'propias' ? 3 : t.id === 'sueltas' ? 2 : 1)
  return finish({ nombre: a.nombre, fuente: 'analisis', pedidos: [], compila: a.compila, tableros: [...tableros.values()].sort((x, y) => order(x) - order(y)), avisos: a.avisos })
}

function finish(v: Omit<Vista, 'llenas' | 'total' | 'sets'>): Vista {
  const fichas = v.tableros.flatMap((t) => t.fichas)
  const sets = new Map<string, { id: string; label: string; piezas: number }>()
  for (const f of fichas)
    for (const p of [f.pieza, ...f.sugerencias]) {
      if (!p) continue
      const s = sets.get(p.set) ?? sets.set(p.set, { id: p.set, label: p.setLabel, piezas: 0 }).get(p.set)!
      s.piezas++
    }
  return { ...v, llenas: fichas.filter((f) => f.estado !== 'falta').length, total: fichas.length, sets: [...sets.values()].sort((a, b) => b.piezas - a.piezas) }
}

/** El tablero del proyecto: del pedido guardado (mapa) o, si no hay, del análisis del código. */
export function vista(pz: Puzel, dir: string): Vista {
  const m = pz.map(dir)
  return m.sinEstado ? vistaDeAnalisis(pz, pz.analyze(dir)) : vistaDeMapa(pz, m)
}

const sameSecret = (a: string, b: string) => {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export interface WebOptions {
  port?: number
  token?: string
}

/** Levanta el servidor y devuelve su URL (con el token). */
export function serveMapa(pz: Puzel, dirIn: string, o: WebOptions = {}): Promise<{ url: string; server: Server }> {
  const dir = resolve(dirIn)
  const token = o.token ?? randomBytes(18).toString('base64url')
  const clients = new Set<import('node:http').ServerResponse>()
  let port = o.port ?? 0
  const server = createServer((req, res) => {
    const host = String(req.headers.host ?? '').toLowerCase()
    if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) return void res.writeHead(421).end()
    const url = new URL(req.url ?? '/', `http://${host}`)
    if (!sameSecret(url.searchParams.get('t') ?? '', token)) return void res.writeHead(401).end(tr('motor-barrido.mapa_web.token'))
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }
    if (url.pathname === '/') {
      return void res
        .writeHead(200, { ...headers, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'" })
        .end(readFileSync(HTML_PATH))
    }
    if (url.pathname === '/datos.json') {
      try {
        return void res.writeHead(200, { ...headers, 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(vista(pz, dir)))
      } catch (e) {
        return void res.writeHead(500, { ...headers, 'Content-Type': 'application/json' }).end(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }))
      }
    }
    if (url.pathname === '/eventos') {
      res.writeHead(200, { ...headers, 'Content-Type': 'text/event-stream', Connection: 'keep-alive' })
      res.write(': hola\n\n')
      clients.add(res)
      req.on('close', () => clients.delete(res))
      return
    }
    const thumb = /^\/thumbs\/([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)\.webp$/.exec(url.pathname)
    if (thumb) {
      const file = join(THUMBS_DIR, thumb[1]!, `${thumb[2]}.webp`)
      if (!existsSync(file)) return void res.writeHead(404).end()
      return void res.writeHead(200, { ...headers, 'Content-Type': 'image/webp', 'Cache-Control': 'max-age=3600' }).end(readFileSync(file))
    }
    res.writeHead(404).end()
  })

  // cambios en el proyecto → los navegadores abiertos vuelven a pedir el tablero
  const IGNORED = /(^|[\\/])(node_modules|\.git|dist|build|\.next|\.turbo|coverage)([\\/]|$)/
  let timer: ReturnType<typeof setTimeout> | null = null
  const notify = () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      for (const c of clients) c.write('data: cambio\n\n')
    }, 300)
  }
  try {
    const w = watch(dir, { recursive: true }, (_e, f) => {
      if (!f || !IGNORED.test(String(f))) notify()
    })
    server.on('close', () => w.close())
  } catch {
    /* sin fs.watch recursivo: la página tiene botón para actualizar */
  }
  const ping = setInterval(() => {
    for (const c of clients) c.write(': ping\n\n')
  }, 25_000)
  server.on('close', () => {
    clearInterval(ping)
    for (const c of clients) c.end()
  })

  return new Promise((ok, fail) => {
    server.once('error', fail)
    server.listen(port, '127.0.0.1', () => {
      port = (server.address() as import('node:net').AddressInfo).port
      ok({ url: `http://127.0.0.1:${port}/?t=${token}`, server })
    })
  })
}
