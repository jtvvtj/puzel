/**
 * Corre la revisión con las reglas de AWS. La IA (OpenCode) va encerrada: ve una copia de la app sin claves y en solo lectura,
 * y escribe en una carpeta aparte. No tiene terminal ni cuenta de AWS; su red es el servidor del modelo y, si tiene que leer
 * las páginas, docs.aws.amazon.com. Puzel reparte, vigila el gasto y el tiempo, y comprueba todo lo que ella deja.
 */
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { tarifaDe } from '../ciber/enjambre'
import { redDelModelo } from '../ciber/red-modelo'
import { encerrarAgente } from '../encierro-agente'
import { explicarFalla, sumarRegistro } from '../falla-asistente'
import { A_LA_VEZ } from './costo'
import { escribirCopia, mirar } from './copia'
import { BASE, bajarIndice, type Pilar } from './indice'
import { hallazgosEscritos, indiceEscrito, paginaDe, pedidoRapida, pedidoTanda, repartir, SKILL, TRABAJO, type Tanda } from './pedido'
import type { Motivo, PlanRevision, Punto, Practica, Revision } from './tipos'
import { leerSalida, ordenar, porId, revisarSalida, sumar } from './validar'

/** En esa carpeta también escribe la IA: un archivo nuevo que toma el lugar del otro no sigue un enlace que haya dejado. */
function escribir(carpeta: string, nombre: string, texto: string) {
  const f = join(carpeta, `.${randomUUID()}`)
  writeFileSync(f, texto, { flag: 'wx' })
  renameSync(f, join(carpeta, nombre))
}

const DOCS = new URL(BASE).hostname
/** ningún archivo suyo pasa de esto */
const TOPE_DISCO = 20_000_000

export interface Lanzado {
  matar: () => void
  espera: Promise<void>
  /** lo que el modelo dice haber cobrado hasta ahora, en dólares */
  gasto: () => number
  /** direcciones que abrió de verdad, con lo que devolvieron */
  paginas: () => Map<string, string>
  /** por qué falló, si falló */
  falla: () => string
  claves?: string[]
}
export interface Lugar { app: string; trabajo: string; conPaginas: boolean; /** de qué app es la copia */ de?: { raiz: string; id: string } }
/** Cómo se lanza la IA (en las pruebas, una de mentira). */
export type Lanzador = (pedido: string, lugar: Lugar) => Promise<Lanzado> | Lanzado

/** Lo único que puede hacer. Lo que no está aquí queda negado: terminal, otras páginas, otros agentes, complementos. */
export const permisos = (conPaginas: boolean) => ({
  '*': 'deny',
  read: 'allow',
  grep: 'allow',
  glob: 'allow',
  list: 'allow',
  todowrite: 'allow',
  edit: 'allow',
  external_directory: { '*': 'deny', [`${SKILL}/*`]: 'allow', [`${TRABAJO}/*`]: 'allow' },
  // OpenCode no deja limitar las direcciones aquí: eso lo hace el proxy de Puzel (`solo`), que corta cualquier otro sitio
  webfetch: conPaginas ? 'allow' : 'deny',
  websearch: 'deny',
  bash: 'deny',
  task: 'deny',
  skill: 'deny',
})

export function lanzarOpencode(modelo: string): Lanzador {
  const red = redDelModelo(modelo)
  return async (pedido, lugar) => {
    const args = ['run', '--auto', '-m', modelo, '--format', 'json', '--title', 'revision aws', pedido]
    // si esta app leyó el correo de la persona, a su modelo se llega por el filtro (salida-modelo.ts) y no derecho
    const { de } = lugar
    const cuidado = de ? (await import('../puente-servicios')).cuidadoDelCorreo(de.raiz, de.id, 'revision', 'opencode') : null
    const e = await encerrarAgente(lugar.app, 'opencode', modelo, args, { app: de, cuidado, soloLeer: true, solo: [...(cuidado ? [] : red.solo), ...(lugar.conPaginas ? [DOCS] : [])], archivos: red.archivos, conserva: { de: lugar.trabajo, en: 'trabajo' } })
    const h = spawn('prlimit', [`--fsize=${TOPE_DISCO}`, '--', e.cmd, ...e.args], {
      cwd: lugar.app,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...e.env, ...red.env, OPENCODE_DISABLE_PROJECT_CONFIG: '1', OPENCODE_CONFIG_CONTENT: JSON.stringify({ permission: permisos(lugar.conPaginas) }) },
    })
    let cobrado = 0
    let error = ''
    let registro = ''
    let resto = ''
    const paginas = new Map<string, string>()
    h.stdout.on('data', (x: Buffer) => {
      // línea por línea y con largo máximo: una sin fin no se queda con la memoria de Puzel
      const ls = (resto + String(x)).split('\n')
      resto = (ls.pop() ?? '').slice(-1_000_000)
      for (const l of ls)
        try {
          const ev = JSON.parse(l) as { type?: string; error?: { data?: { message?: string }; name?: string }; part?: { cost?: unknown; tool?: string; state?: { status?: string; input?: { url?: unknown }; output?: unknown } } }
          const s = ev.part?.state
          if (ev.type === 'step_finish') cobrado += Math.max(0, Number(ev.part?.cost) || 0)
          else if (ev.type === 'error') error = String(ev.error?.data?.message ?? ev.error?.name ?? '').slice(0, 2000)
          else if (ev.part?.tool === 'webfetch' && s?.status === 'completed' && typeof s.input?.url === 'string' && paginas.size < 500) paginas.set(s.input.url, String(s.output ?? '').slice(0, 4000))
        } catch {}
    })
    h.stderr.on('data', (x: Buffer) => { for (const l of String(x).split('\n')) registro = sumarRegistro(registro, l) })
    let codigo: number | null = 0
    h.once('error', (x) => (error = x.message))
    const espera = new Promise<void>((ok) => h.once('close', (c) => ((codigo = c), e.limpiar(), ok())))
    return {
      matar: () => {
        try {
          process.kill(-h.pid!, 'SIGKILL')
        } catch {
          h.kill('SIGKILL')
        }
      },
      espera,
      gasto: () => cobrado,
      paginas: () => paginas,
      falla: () => {
        if (!error && !codigo) return ''
        const f = explicarFalla({ error, registro, claves: e.claves })
        return f.texto || f.detalle
      },
      claves: e.claves,
    }
  }
}

export interface OpcionesRevision {
  lanzador?: Lanzador
  /** de qué app es la copia que se revisa */
  app?: { raiz: string; id: string }
  indice?: () => Promise<Pilar[]>
  /** milisegundos entre revisadas */
  cada?: number
  alCambiar?: (r: Revision) => void
}
export interface RevisionViva { parar: () => void; hecho: Promise<Revision>; ahora: () => Revision }

const esperar = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))
const guia = () => {
  try {
    return readFileSync(join(SKILL, 'COMMIT'), 'utf8').trim().slice(0, 40)
  } catch {
    return ''
  }
}

/** Parte sin bloquear. Si no se sabe a qué servidor va el modelo, lanza un error antes de empezar. */
export function lanzarRevision(dir: string, plan: PlanRevision, o: OpcionesRevision = {}): RevisionViva {
  const lanzar = o.lanzador ?? lanzarOpencode(plan.modelo)
  const empezo = Date.now()
  const practicas: Practica[] = []
  const puntos: Punto[] = []
  const lanzados = new Set<Lanzado>()
  const vivos = new Set<Lanzado>()
  let fin: Motivo | '' = ''
  let r: Revision = {
    version: 1, plan, estado: 'preparando', minutos: 0, gastoUsd: 0, gastoReal: true, puntos: [], practicas: [],
    alcance: { total: 0, paginas: 0 }, descartados: 0, app: { huella: '', archivos: 0, cortado: false }, guia: guia(), cuando: new Date().toISOString(),
  }
  let minutosIA = 0
  let antes = empezo
  const gasto = (): { usd: number; real: boolean } => {
    const real = [...lanzados].reduce((s, l) => s + l.gasto(), 0)
    return real > 0 || tarifaDe(plan.modelo) === 0 ? { usd: real, real: true } : { usd: minutosIA * tarifaDe(plan.modelo), real: false }
  }
  const guardar = (x: Partial<Revision> = {}): Revision => {
    const g = gasto()
    r = { ...r, minutos: Math.round((Date.now() - empezo) / 6000) / 10, gastoUsd: Math.round(g.usd * 1e4) / 1e4, gastoReal: g.real, puntos: ordenar(puntos), practicas: [...practicas], cuando: new Date().toISOString(), ...x }
    o.alCambiar?.(r)
    return r
  }
  const cortar = (m: Motivo) => {
    fin ||= m
    for (const l of vivos) l.matar()
  }

  const hecho = (async (): Promise<Revision> => {
    const base = mkdtempSync(join(tmpdir(), 'puzel-aws-'))
    let reloj: NodeJS.Timeout | undefined
    try {
      chmodSync(base, 0o700)
      guardar()
      const m = mirar(dir)
      const lugar: Lugar = { app: join(base, 'app'), trabajo: join(base, 'trabajo'), conPaginas: plan.forma !== 'rapida', de: o.app }
      mkdirSync(lugar.app)
      mkdirSync(join(lugar.trabajo, 'salida'), { recursive: true })
      escribirCopia(m, lugar.app)
      let pilares: Pilar[]
      try {
        pilares = await (o.indice ?? bajarIndice)()
      } catch {
        return guardar({ estado: 'fallo', motivo: fin || 'indice' })
      }
      const tandas = repartir(plan, pilares)
      const todas = new Set(tandas.flatMap((t) => t.partes.flatMap((p) => p.ids)))
      escribir(lugar.trabajo, 'indice.md', indiceEscrito(pilares))
      escribir(lugar.trabajo, 'hallazgos.json', '[]')
      const contexto = { pilares, archivos: m.archivos, claves: [] as string[] }
      guardar({ estado: 'corriendo', alcance: { total: todas.size, paginas: 0 }, app: { huella: m.huella, archivos: m.archivos.size, cortado: m.cortado } })

      const listos = new Set<string>()
      const abiertas = new Set<string>()
      const deLaPagina = new Map([...porId(pilares)].map(([id, x]) => [paginaDe(x.url.slice(BASE.length)), id]))
      /** Toma los archivos que ya estén completos. Al final de la tanda (`cierre`) también cuenta lo que no sirvió. */
      const recoger = (t: Tanda, l: Lanzado, cierre: boolean) => {
        for (const [url, texto] of l.paginas()) {
          const id = deLaPagina.get(url.replace(/\.html$/, '.md'))
          // la página tiene que ser la de esa práctica: AWS manda a la portada cuando una no existe
          if (id && texto.includes(id)) abiertas.add(id)
        }
        for (const p of t.partes) {
          if (listos.has(p.archivo) || (lugar.conPaginas && !cierre)) continue
          const j = lstatSync(join(lugar.trabajo, 'salida'), { throwIfNoEntry: false })?.isDirectory() ? leerSalida(join(lugar.trabajo, 'salida', p.archivo)) : null
          if (!j) continue
          listos.add(p.archivo)
          const leido = revisarSalida(j, contexto, { ids: new Set(p.ids), ...(lugar.conPaginas ? { leidas: abiertas } : {}) })
          sumar(practicas, puntos, leido, pilares)
          r.descartados += leido.descartados
          escribir(lugar.trabajo, 'hallazgos.json', hallazgosEscritos(puntos))
        }
        r.alcance.paginas = abiertas.size
      }
      const vigilar = () => {
        const ya = Date.now()
        minutosIA += (vivos.size * (ya - antes)) / 60_000
        antes = ya
        if ((ya - empezo) / 60_000 >= plan.minutos) cortar('tiempo')
        else if (tarifaDe(plan.modelo) > 0 && gasto().usd >= plan.gastoUsd) cortar('gasto')
      }
      antes = Date.now()

      let falla = ''
      const correr = async (t: Tanda) => {
        const l = await lanzar(plan.forma === 'rapida' ? pedidoRapida(lugar.app, t) : pedidoTanda(lugar.app, t, pilares), lugar)
        lanzados.add(l)
        vivos.add(l)
        for (const c of l.claves ?? []) contexto.claves.push(c)
        if (fin) l.matar()
        let sigue = true
        const termino = l.espera.finally(() => (sigue = false))
        while (sigue) {
          await Promise.race([termino, esperar(o.cada ?? 2000)])
          vigilar()
          recoger(t, l, !sigue)
          guardar()
        }
        vivos.delete(l)
        falla ||= l.falla()
      }
      /** Lo que falta de una tanda: archivos que no llegaron o filas que se saltó. */
      const faltan = (t: Tanda): Tanda => ({ partes: t.partes.map((p) => ({ ...p, archivo: `otra-${p.archivo}`, ids: p.ids.filter((id) => !practicas.some((x) => x.id === id)) })).filter((p) => p.ids.length) })
      const ronda = async (cola: Tanda[]) => {
        const quedan = [...cola]
        await Promise.all(Array.from({ length: Math.min(A_LA_VEZ, quedan.length) }, async () => {
          for (let t = quedan.shift(); t && !fin; t = quedan.shift()) {
            await correr(t)
            // si la IA no puede partir (sin sesión, sin red), no se insiste tanda por tanda
            if (falla && !practicas.length) quedan.length = 0
          }
        }))
      }
      // con el reloj aparte, el tope de tiempo se cumple aunque la IA no diga nada
      reloj = setInterval(vigilar, 1000)
      await ronda(tandas)
      // una segunda y última vuelta por lo que se saltó
      if (!fin && !(falla && !practicas.length)) await ronda(tandas.map(faltan).filter((t) => t.partes.length))

      const completa = practicas.length === todas.size
      if (completa) return guardar({ estado: 'termino' })
      if (!practicas.length && !puntos.length && !fin) return guardar({ estado: 'fallo', motivo: 'ia', ...(falla ? { detalle: falla.slice(0, 400) } : {}) })
      return guardar({ estado: 'parcial', motivo: fin || 'incompleta', ...(falla && !fin ? { detalle: falla.slice(0, 400) } : {}) })
    } catch (e) {
      cortar('ia')
      const detalle = explicarFalla({ error: e instanceof Error ? e.message : String(e), registro: '' }).texto
      return guardar({ estado: practicas.length ? 'parcial' : 'fallo', motivo: fin || 'ia', detalle: detalle.slice(0, 400) })
    } finally {
      clearInterval(reloj)
      for (const l of vivos) l.matar()
      await Promise.allSettled([...vivos].map((l) => l.espera))
      rmSync(base, { recursive: true, force: true })
    }
  })()
  return { parar: () => cortar('detenida'), hecho, ahora: () => r }
}
