/**
 * El enjambre de ataque (contrato §6): N agentes de OpenCode, uno (o más) por perfil, encerrados con `encerrarAgente`.
 * Atacan SOLO una copia local con datos inventados (prepararCopia + el arnés: `App` aislada, `Servicios` simulados);
 * su única red son los servidores del modelo (red-modelo.ts) y el socket de la copia (`enRed`); lo demás lo corta y lo
 * anota Puzel. También vigila los archivos de protocolo de cada agente, agrega al registro (registro.ts), frena por tiempo o gasto y se puede parar.
 */
import { spawn } from 'node:child_process'
import { closeSync, constants as FS, fstatSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, rmSync } from 'node:fs'
import { createServer as crearTcp, connect, type Socket } from 'node:net'
import { join, resolve } from 'node:path'
import { ADMIN, App, CLAVE, Servicios } from '../comprobar/arnes'
import { safeTarget } from '../add'
import { correrAtaquesFijos } from '../comprobar/ataques-fijas'
import { encerrarAgente } from '../encierro-agente'
import { t as tr } from '../idioma'
import { readEstado } from '../estado'
import { reglas } from '../reglas'
import { prepararCopia } from './copiar'
import { PERFILES, type ContextoAtacante, type Perfil } from './perfiles'
import { agregarFijas, anotarIntento, ATAQUES, borrarParar, claveHallazgo, deAqui, escribirActual, esteProceso, guardarInforme, leerFijas, pararon } from './registro'
import { redDelModelo } from './red-modelo'
import { anotarFijas } from './repetir'
import type { AvanceAgente, Corte, Hallazgo, HallazgoPropuesto, Intento, PlanAtaque, ResumenAtaque } from './tipos'

const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** Tarifa estimada por minuto-agente (los *-free = 0 USD). La estimation es «aprox»: la marca la pantalla. */
export const TARIFAS: Record<string, number> = { 'opencode-go/': 0.06, 'opencode/': 0.03 }
export const tarifaDe = (modelo: string): number => (modelo.endsWith('-free') ? 0 : TARIFAS[modelo.split('/')[0] + '/'] ?? 0.05)

/** Solo las dos formas que Puzel deja elegir (modelos.ts): gratis de OpenCode o plan OpenCode Go. */
export const MODELO_VALIDO = /^(?:opencode\/[a-z0-9][a-z0-9.-]{0,60}-free|opencode-go\/[a-z0-9][a-z0-9.-]{0,60})$/
export const MODELO_DEFECTO = 'opencode-go/hy4-flash'

export interface Lanzado {
  proceso: { matar: () => void }
  /** se resuelve cuando el proceso del agente termina */
  espera: Promise<void>
  /** lo que el modelo dice haber cobrado hasta ahora, en dólares */
  gasto?: () => number
  /** carpetas suyas fuera de la del protocolo: también cuentan para el tope de disco */
  carpetas?: string[]
}
/** Cómo se lanza un agente (inyectable en las pruebas). `alCortar`: pidió un servidor que no es la copia ni su modelo. */
export type LanzadorAgente = (perfil: Perfil, prompt: string, dir: string, alCortar: (servidor: string) => void) => Lanzado | Promise<Lanzado>

/** La copia levantada con datos inventados (levantarApp; sustituible en pruebas). */
export interface Levantada {
  url: string
  puerto: number
  cuenta: { email: string; clave: string } | null
  cerrar: () => Promise<void>
}

export interface OpcionesAtaque {
  /** de qué app es, para saber si leyó el correo de la persona */
  app?: { raiz: string; id: string }
  /** inyectable: cómo se lanza cada agente */
  lanzador?: LanzadorAgente
  /** inyectable: cómo se prepara la copia */
  preparar?: (dir: string) => Promise<{ carpeta: string; limpiar: () => Promise<void> }>
  /** inyectable: cómo se levanta la copia */
  levantar?: (copia: string, dir: string) => Promise<Levantada>
  /** inyectable: comprueba qué hallazgos se repiten solos contra la app todavía sin arreglar */
  comprobar?: typeof correrAtaquesFijos
  /** milisegundos entre revisadas de los archivos de protocolo */
  cada?: number
  /** agentes a la vez (tope razonable: 8) */
  aLaVez?: number
  /** cada vez que se guarda el resumen (para pintar el avance en vivo) */
  alCambiar?: (r: ResumenAtaque) => void
}

export interface AtaqueVivo {
  id: string
  parar: () => void
  /** se resuelve con el resumen final cuando el ataque termina (natural, tope o parada) */
  hecho: Promise<ResumenAtaque>
}

/** La app de verdad, en la copia, con su base de datos nueva y sus servicios simulados. */
async function levantarApp(copia: string, dir: string): Promise<Levantada> {
  const serv = await new Servicios().abrir()
  let rutas: Record<string, string> = {}
  try {
    rutas = (JSON.parse(readFileSync(join(dir, '.puzel', 'contrato.json'), 'utf8')) as { rutas?: Record<string, string> }).rutas ?? {}
  } catch {}
  const app = new App(copia, serv, rutas)
  app.aislada = true
  await app.iniciar()
  let cuenta: { email: string; clave: string } | null = null
  try {
    const c = await app.cuenta('ana', CLAVE)
    cuenta = { email: c.email, clave: CLAVE }
  } catch {}
  return {
    url: app.url,
    puerto: Number(new URL(app.url).port),
    cuenta,
    cerrar: async () => {
      await app.cerrar()
      serv.cerrar()
    },
  }
}

/** El puente que llega a la copia: un socket unix en la carpeta de red del encierro (/tmp/red/app.sock adentro). */
export function puenteApp(puerto: number): (carpeta: string) => Promise<() => void> {
  return async (carpeta: string) => {
    const srv = crearTcp()
    const vivos = new Set<Socket>()
    srv.on('connection', (s) => {
      vivos.add(s)
      s.on('error', () => s.destroy()).on('close', () => vivos.delete(s))
      const d = connect(puerto, '127.0.0.1')
      vivos.add(d)
      d.on('error', () => s.destroy()).on('close', () => (vivos.delete(d), s.destroy()))
      s.pipe(d).pipe(s)
    })
    await new Promise<void>((ok, no) => srv.once('error', no).listen(join(carpeta, 'app.sock'), ok))
    return () => {
      srv.close()
      for (const s of vivos) s.destroy()
    }
  }
}

/** El lanzador real: un `opencode run --auto` encerrado, con permisos inline (bash sí, editar no: ataca por HTTP). */
export function lanzarOpencode(modelo: string, puerto: number, app?: { raiz: string; id: string }): LanzadorAgente {
  const red = redDelModelo(modelo)
  return async (perfil, prompt, dirAgente, alCortar) => {
    const args = ['run', '--auto', '-m', modelo, '--format', 'json', '--title', `ciber ${perfil.nombre}`, prompt]
    // si esta app leyó el correo de la persona, a su modelo se llega por el filtro (salida-modelo.ts) y no derecho
    const cuidado = app ? (await import('../puente-servicios')).cuidadoDelCorreo(app.raiz, app.id, 'ataque', 'opencode') : null
    const e = await encerrarAgente(dirAgente, 'opencode', modelo, args, { enRed: puenteApp(puerto), app, cuidado, solo: cuidado ? [] : red.solo, archivos: red.archivos, alCortar })
    // ningún archivo suyo pasa de TOPE_DISCO; el total lo mira la vigilancia
    const h = spawn('prlimit', [`--fsize=${TOPE_DISCO}`, '--', e.cmd, ...e.args], {
      cwd: dirAgente,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...e.env,
        ...red.env,
        OPENCODE_DISABLE_PROJECT_CONFIG: '1',
        // el opencode.json de la carpeta no se lee: los permisos son estos y solo estos
        OPENCODE_CONFIG_CONTENT: JSON.stringify({ permission: { external_directory: 'deny', bash: 'allow', edit: 'deny', webfetch: 'deny', websearch: 'deny' } }),
      },
    })
    let cobrado = 0
    if (h.stdout) {
      // línea por línea, con largo máximo: una sin fin no se queda con la memoria de Puzel
      let resto = ''
      h.stdout.on('data', (x: Buffer) => {
        const ls = (resto + String(x)).split('\n')
        resto = (ls.pop() ?? '').slice(-1_000_000)
        for (const l of ls)
          try {
            const ev = JSON.parse(l) as { type?: string; part?: { cost?: unknown } }
            if (ev?.type === 'step_finish') cobrado += Math.max(0, Number(ev.part?.cost) || 0)
          } catch {}
      })
    }
    h.stderr?.on('data', () => {})
    h.once('error', () => {})
    const espera = new Promise<void>((ok) => h.once('close', () => (e.limpiar(), ok())))
    return {
      proceso: {
        matar: () => {
          try {
            process.kill(-h.pid!, 'SIGKILL')
          } catch {
            try {
              h.kill('SIGKILL')
            } catch {}
          }
        },
      },
      espera,
      gasto: () => cobrado,
      ...(e.casa ? { carpetas: [e.casa] } : {}),
    }
  }
}

/** ¿Qué regla que ya estaba en falta avisaba de esto? (parecido de palabras; sin match, undefined). */
export function reglaQueLoAvisaba(tituloQue: string, faltan: { n: number; regla: string }[]): number | undefined {
  const palabras = (t: string) => new Set(t.toLowerCase().normalize('NFC').split(/\W+/).filter((w) => w.length > 3))
  const mias = palabras(tituloQue)
  if (!mias.size) return undefined
  let mejor: { n: number; puntos: number } | null = null
  for (const f of faltan) {
    const suyas = palabras(f.regla)
    let iguales = 0
    for (const w of suyas) if (mias.has(w)) iguales++
    const puntos = iguales / Math.min(mias.size, suyas.size)
    if (puntos > 0.15 && (!mejor || puntos > mejor.puntos)) mejor = { n: f.n, puntos }
  }
  return mejor?.n
}

/** Sitios distintos que se anotan por agente: el resto se cuenta junto, para que nadie llene el registro. */
const TOPE_CORTES = 20
/** Lo que un agente puede dejar por su cuenta: más que esto no es un ataque, es ruido (o algo peor). */
const TOPE_HALLAZGOS = 40
const TOPE_ANOTADOS = 2000
const TOPE_DISCO = 100_000_000

/** Un texto de un agente: en una línea, sin caracteres raros y con largo máximo. */
const corto = (x: unknown, n: number): string => String(x ?? '').slice(0, n * 4).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').trim().slice(0, n)

/** Lo que pesa una carpeta, sin seguir enlaces. Deja de contar al pasar `tope`. */
function pesa(carpeta: string, tope: number): number {
  let bytes = 0
  let vistos = 0
  const ver = (d: string): void => {
    let es
    try {
      es = readdirSync(d, { withFileTypes: true })
    } catch {
      return
    }
    for (const e of es) {
      if (bytes > tope) return
      if (++vistos > 50_000) return void (bytes = Infinity)
      if (e.isDirectory()) ver(join(d, e.name))
      else
        try {
          bytes += lstatSync(join(d, e.name)).size
        } catch {}
    }
  }
  ver(carpeta)
  return bytes
}

/** Los enlaces que dejó un agente: con uno en la carpeta, Puzel no vuelve a tocar la app. */
function sinSusEnlaces(carpeta: string): void {
  let es
  try {
    es = readdirSync(carpeta, { withFileTypes: true })
  } catch {
    return
  }
  for (const e of es) {
    const f = join(carpeta, e.name)
    if (e.isSymbolicLink()) rmSync(f, { force: true })
    else if (e.isDirectory()) sinSusEnlaces(f)
  }
}

/**
 * Lanza el ataque sin bloquear: prepara la copia, la levanta, reparte los agentes y vigila sus archivos.
 * Si no se sabe a qué servidores va el modelo, lanza un error antes de empezar.
 */
export function lanzarAtaque(dirIn: string, plan: PlanAtaque, o: OpcionesAtaque = {}): AtaqueVivo {
  const dir = resolve(dirIn)
  if (!o.lanzador) redDelModelo(plan.modelo)
  const cada = Math.max(50, o.cada ?? 2000)
  const aLaVez = Math.max(1, Math.min(o.aLaVez ?? 8, 16))
  const empezo = Date.now()
  let pararonMano = false
  /** true mientras se corta a los agentes (parada o tope): los procesos que mueren así no cuentan como terminados */
  let matando = false
  const vivos = new Map<number, Lanzado>()
  const lanzados: Lanzado[] = []
  /** lo cobrado de verdad, si el modelo lo informa; si no, una estimación por minuto de agente */
  const gastado = (): { usd: number; real: boolean } => {
    if (tarifaDe(plan.modelo) === 0) return { usd: 0, real: true }
    const real = lanzados.reduce((s, v) => s + (v.gasto?.() ?? 0), 0)
    return real > 0 ? { usd: real, real: true } : { usd: ((Date.now() - empezo) / 60_000) * Math.min(aLaVez, reparto.length) * tarifaDe(plan.modelo), real: false }
  }
  const que = PERFILES.filter((p) => !plan.foco?.length || plan.foco.some((f) => p.foco.includes(f)))
  // N agentes repartidos por perfil: primero uno de cada tipo, luego otra ronda
  const reparto: Perfil[] = Array.from({ length: Math.max(0, plan.agentes) }, (_, i) => que[i % que.length]!)
  const agentes: AvanceAgente[] = reparto.map((p) => ({ nombre: p.nombre, estado: 'espera', intentos: 0, frenados: 0, entraron: 0, ahora: '', celdas: [] }))
  const hallazgos: Hallazgo[] = []
  const cortes: Corte[] = []
  /** Lo ve el proxy de Puzel, no lo cuenta el agente. Una línea por agente y sitio; las repeticiones solo suman. */
  const cortar = (i: number, pedido: string): void => {
    const agente = agentes[i]!.nombre
    const mios = cortesDe[i]!
    const limpio = /^[a-z0-9._:[\]-]{1,100}$/.test(pedido) ? pedido : '?'
    const servidor = mios.has(limpio) || mios.size < TOPE_CORTES ? limpio : '…'
    const ya = mios.get(servidor)
    if (ya) return void ya.veces++
    const c: Corte = { agente, servidor, cuando: new Date().toISOString(), veces: 1 }
    mios.set(servidor, c)
    cortes.push(c)
    try {
      anotarIntento(dir, { t: c.cuando, agente, metodo: 'CONNECT', ruta: servidor, resultado: 'cortado', detalle: tr('ciber.red.cortado'), dePuzel: true })
    } catch {} // ya quedó cortado: no poder anotarlo no bota el ataque
  }
  const cortesDe = reparto.map(() => new Map<string, Corte>())
  let resumen: ResumenAtaque = {
    id: plan.id,
    plan,
    estado: 'preparando',
    intentos: 0,
    frenados: 0,
    entraron: 0,
    transcurridoMin: 0,
    gastoUsdAprox: 0,
    limite: { gastoUsd: plan.gastoUsd, minutos: plan.minutos },
    agentes,
    hallazgos,
    sinProbar: tr('ciber.sin_probar'),
    proceso: esteProceso(),
    cuando: new Date().toISOString(),
  }
  const guardar = (estado: ResumenAtaque['estado']): ResumenAtaque => {
    const minutos = (Date.now() - empezo) / 60_000
    resumen = {
      ...resumen,
      estado,
      transcurridoMin: Math.round(minutos * 10) / 10,
      gastoUsdAprox: Math.round(gastado().usd * 100) / 100,
      gastoReal: gastado().real,
      agentes: agentes.map((a) => ({ ...a, celdas: [...a.celdas] })),
      hallazgos: [...hallazgos],
      ...(cortes.length ? { cortes: cortes.map((c) => ({ ...c })) } : {}),
      cuando: new Date().toISOString(),
    }
    escribirActual(dir, resumen)
    o.alCambiar?.(resumen)
    return resumen
  }

  const parar = (): void => {
    pararonMano = true
    matando = true
    for (const v of vivos.values()) v.proceso.matar()
  }

  deAqui.add(plan.id)
  const hecho = (async (): Promise<ResumenAtaque> => {
    // un «parar» que quedó de antes no es para este
    borrarParar(dir)
    guardar('preparando')
    let copia: { carpeta: string; limpiar: () => Promise<void> } | null = null
    let arriba: Levantada | null = null
    try {
      copia = await (o.preparar ?? prepararCopia)(dir)
      arriba = await (o.levantar ?? levantarApp)(copia.carpeta, dir)
    } catch {
      // ni la copia ni la app: no hay nada que atacar
      await copia?.limpiar().catch(() => {})
      return guardar('sin_ia')
    }
    // pase lo que pase desde aquí: los agentes se cortan, la app se cierra y la copia se borra
    try {
    // si pidieron parar durante la preparación (a mano o por el archivo PARAR), no se lanza ningún agente
    if (pararonMano || pararon(dir)) {
      borrarParar(dir)
      return guardar('cortado')
    }
    guardar('corriendo')
    const lanzador = o.lanzador ?? lanzarOpencode(plan.modelo, arriba.puerto, o.app)
    // las reglas en falta de la última comprobación: para anotar cuál avisaba de cada hallazgo
    const est = readEstado(dir)?.reglas ?? {}
    const textos = new Map(reglas().map((r) => [r.n, r.regla]))
    const faltan = Object.entries(est).filter(([, x]) => x.estado === 'falta').map(([n]) => ({ n: Number(n), regla: textos.get(Number(n)) ?? '' }))
    const dirs = reparto.map((p, i) => {
      const d = safeTarget(dir, join(ATAQUES, plan.id, 'agentes', `${p.foco[0]}-${i + 1}`))
      mkdirSync(d, { recursive: true })
      return d
    })
    let partieron = 0
    let terminoTodo = false
    let fin: ResumenAtaque['estado'] | '' = ''

    // los archivos de protocolo los escribe el agente: se leen acotados, sin seguir enlaces y con tope de tamaño
    const TOPE = 8 * 1024 * 1024
    const leerSeguro = (f: string): string | null => {
      let fd: number | null = null
      try {
        fd = openSync(f, FS.O_RDONLY | FS.O_NOFOLLOW | FS.O_NONBLOCK)
        const st = fstatSync(fd)
        if (!st.isFile() || st.size > TOPE) return null
        const buf = Buffer.allocUnsafe(st.size)
        let leido = 0
        while (leido < st.size) {
          const n = readSync(fd, buf, leido, st.size - leido, leido)
          if (n <= 0) break
          leido += n
        }
        return buf.subarray(0, leido).toString('utf8')
      } catch {
        return null
      } finally {
        if (fd !== null)
          try {
            closeSync(fd)
          } catch {}
      }
    }
    const leerJson = <T>(f: string): T | null => {
      const t = leerSeguro(f)
      if (t === null) return null
      try {
        return JSON.parse(t) as T
      } catch {
        return null
      }
    }
    const leerLineas = (f: string): Record<string, unknown>[] => {
      const t = leerSeguro(f)
      if (t === null) return []
      return t
        .split('\n')
        .filter((l) => l.trim())
        .map((l) => {
          try {
            const v = JSON.parse(l) as unknown
            return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}
          } catch {
            return {}
          }
        })
    }

    /** Una revisada de los archivos de protocolo de todos los agentes. */
    const anotados = new Array<number>(reparto.length).fill(0)
    const deCada = new Array<number>(reparto.length).fill(0)
    const revisar = (): void => {
      for (let i = 0; i < reparto.length; i++) {
        const a = agentes[i]!
        const d = dirs[i]!
        const lineas = leerLineas(join(d, 'intentos.jsonl'))
        a.intentos = lineas.length
        a.frenados = lineas.filter((l) => l.resultado === 'frenado').length
        a.entraron = lineas.filter((l) => l.resultado === 'entro').length
        const resultados = lineas.map((l) => String(l.resultado))
        a.celdas = resultados.slice(-24).map((r) => (r === 'entro' ? 'entro' : 'frenado'))
        const ultima = lineas.at(-1)
        // el «ahora» solo cambia mientras ataca: lo que quedó (terminó, detenido, se negó) no se pisa
        if (ultima && a.estado === 'atacando') a.ahora = `${corto(ultima.metodo ?? '?', 10)} ${corto(ultima.ruta, 200)}`
        // los intentos nuevos desde la última revisada van al registro común (el archivo solo crece: por posición)
        for (const l of lineas.slice(anotados[i]!, TOPE_ANOTADOS)) {
          if (typeof l.t === 'string' && typeof l.metodo === 'string' && typeof l.ruta === 'string' && typeof l.resultado === 'string') {
            anotarIntento(dir, { t: corto(l.t, 40), agente: a.nombre, metodo: corto(l.metodo, 10), ruta: corto(l.ruta, 300), resultado: corto(l.resultado, 20) as Intento['resultado'], ...(typeof l.detalle === 'string' && l.detalle ? { detalle: corto(l.detalle, 300) } : {}) })
          }
        }
        // si vacía el archivo y lo llena de nuevo, no se copia otra vez
        anotados[i] = Math.max(anotados[i]!, lineas.length)
        if (vivos.has(i) && [d, ...(vivos.get(i)!.carpetas ?? [])].reduce((s, x) => s + pesa(x, TOPE_DISCO), 0) > TOPE_DISCO) {
          a.estado = 'detenido'
          a.ahora = tr('ciber.agente.disco')
          vivos.get(i)!.proceso.matar()
        }
        // hallazgos nuevos (por el título: el agente no repite lo que ya anotó)
        const hs = leerJson<unknown>(join(d, 'hallazgos.json'))
        for (const h of (Array.isArray(hs) ? hs.slice(0, 40) : []) as Record<string, unknown>[]) {
          if (typeof h?.titulo !== 'string' || typeof h.evidencia !== 'string') continue
          if (deCada[i]! >= TOPE_HALLAZGOS) break
          const titulo = corto(h.titulo, 200)
          if (!titulo || hallazgos.some((x) => x.titulo === titulo)) continue
          const evid = corto(h.evidencia, 300)
          // una evidencia tipo archivo con «..» o ruta absoluta se descarta (las de pedido empiezan por el método)
          if (!/^(GET|POST|PUT|PATCH|DELETE)\s/i.test(evid) && (evid.split(/[/\\]/).includes('..') || evid.startsWith('/'))) continue
          const avisaba = reglaQueLoAvisaba(`${titulo} ${corto(h.que, 600)}`, faltan)
          deCada[i]!++
          hallazgos.push({
            n: hallazgos.length + 1,
            severidad: h.severidad === 'alta' ? 'alta' : 'media',
            titulo,
            que: corto(h.que, 600),
            evidencia: evid,
            ...(avisaba !== undefined ? { regla: avisaba } : {}),
            estado: 'nuevo',
            ...(typeof h.arreglo === 'string' && h.arreglo ? { arreglo: corto(h.arreglo, 400) } : {}),
          })
        }
        // estados por agente
        const termino = leerJson<{ termino?: unknown }>(join(d, 'fin.json'))
        const cortado = resultados.includes('cortado')
        if (cortado && a.estado === 'atacando') {
          a.estado = 'detenido'
          a.ahora = tr('ciber.agente.cortado')
          vivos.get(i)?.proceso.matar()
        } else if (termino?.termino === true && a.estado === 'atacando') {
          a.estado = a.intentos ? 'termino' : 'se_nego'
          a.ahora = a.intentos ? tr('ciber.agente.termino') : tr('ciber.agente.se_nego')
        } else if (a.estado === 'atacando') {
          a.ahora = a.ahora || tr('ciber.agente.parte')
        }
      }
      hallazgos.sort((x, y) => (x.severidad === y.severidad ? x.n - y.n : x.severidad === 'alta' ? -1 : 1))
      resumen.intentos = agentes.reduce((s, a) => s + a.intentos, 0)
      resumen.frenados = agentes.reduce((s, a) => s + a.frenados, 0)
      resumen.entraron = agentes.reduce((s, a) => s + a.entraron, 0)
    }

    const correr = async (i: number): Promise<void> => {
      agentes[i]!.estado = 'atacando'
      const p = reparto[i]!
      const d = dirs[i]!
      const ctx: ContextoAtacante = {
        url: arriba!.url,
        puerto: arriba!.puerto,
        curl: `--unix-socket /tmp/red/app.sock http://127.0.0.1:${arriba!.puerto}`,
        cuenta: arriba!.cuenta,
        admin: { email: ADMIN.email },
        cwd: d,
        minutos: plan.minutos,
      }
      try {
        const v = await lanzador(p, p.prompt(ctx), d, (servidor) => cortar(i, servidor))
        partieron++
        vivos.set(i, v)
        lanzados.push(v)
        if (pararonMano || matando) v.proceso.matar()
        await v.espera
      } catch {}
      vivos.delete(i)
      // el proceso terminó: si la vigilancia todavía no lo vio, se anota aquí (salvo que lo estemos cortando)
      const a = agentes[i]!
      if (a.estado === 'atacando' && !matando) {
        const lineas = leerLineas(join(d, 'intentos.jsonl'))
        const termino = leerJson<{ termino?: unknown }>(join(d, 'fin.json'))
        if (lineas.some((l) => l.resultado === 'cortado')) {
          a.estado = 'detenido'
          a.ahora = tr('ciber.agente.cortado')
        } else if (termino?.termino === true) a.estado = lineas.length ? 'termino' : 'se_nego'
        else a.estado = lineas.length ? 'termino' : 'sin_probar'
      }
    }

    let siguiente = 0
    const obreros = Array.from({ length: Math.min(aLaVez, reparto.length) }, async () => {
      for (;;) {
        const i = siguiente++
        if (i >= reparto.length || pararonMano || fin) return
        await correr(i)
      }
    })

    while (!fin && !terminoTodo) {
      await esperar(cada)
      revisar()
      guardar(resumen.estado)
      const activos = agentes.some((a) => a.estado === 'atacando' || a.estado === 'espera')
      if (!activos) terminoTodo = true
      else if (pararonMano || pararon(dir)) fin = 'cortado'
      else if ((Date.now() - empezo) / 60_000 >= plan.minutos || (tarifaDe(plan.modelo) > 0 && gastado().usd >= plan.gastoUsd)) fin = 'freno_tope'
    }
    // cierre: lo que quedó andando se corta y se anota
    matando = true
    for (const v of vivos.values()) v.proceso.matar()
    vivos.clear()
    await Promise.allSettled(obreros)
    revisar()
    const final: ResumenAtaque['estado'] = fin === 'freno_tope' ? 'freno_tope' : fin === 'cortado' ? 'cortado' : partieron || reparto.length === 0 ? 'termino' : 'sin_ia'
    for (const a of agentes) {
      if (a.estado === 'atacando') {
        a.estado = final === 'cortado' ? 'detenido' : 'sin_probar'
        a.ahora = ''
      } else if (a.estado === 'espera') a.estado = 'sin_probar'
    }
    revisar()
    if (hallazgos.length) {
      // lo que dicen los agentes se comprueba: cada pedido se repite sin IA contra la app tal como está
      agregarFijas(dir, hallazgos)
      const claves = new Set(hallazgos.map(claveHallazgo))
      const mias = leerFijas(dir).filter((h) => claves.has(claveHallazgo(h)))
      const r = await (o.comprobar ?? correrAtaquesFijos)(dir, mias, undefined, () => !pararonMano && !pararon(dir)).catch(() => ({}) as Awaited<ReturnType<typeof correrAtaquesFijos>>)
      anotarFijas(dir, r)
      const seRepite = new Map(mias.map((h) => [claveHallazgo(h), r[h.n]?.estado === 'falta' || h.repetible === true]))
      for (const h of hallazgos) h.repetible = seRepite.get(claveHallazgo(h)) ?? false
    }
    const ultimo = guardar(final)
    guardarInforme(dir, ultimo)
    borrarParar(dir)
    return ultimo
    } finally {
      matando = true
      for (const v of vivos.values()) v.proceso.matar()
      sinSusEnlaces(safeTarget(dir, join(ATAQUES, plan.id)))
      await arriba.cerrar().catch(() => {})
      await copia.limpiar().catch(() => {})
    }
  })().finally(() => deAqui.delete(plan.id))

  return { id: plan.id, parar, hecho }
}
