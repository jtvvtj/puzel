/**
 * La IA del propio computador (Ollama, LM Studio, llama.cpp, LocalAI, vLLM, Jan u otro servidor compatible con OpenAI)
 * como un modelo más del chat, «Crear» y «Seguir». Está apagada hasta que la persona la activa en «Conectar».
 *
 *   OpenCode (encerrado) → 127.0.0.1 del encierro → ia.sock → filtro (afuera) → 127.0.0.1:<puerto>
 *
 * En Windows y Mac el servidor está al otro lado de la máquina Linux: el filtro sigue por el puente del programa de
 * escritorio (comprobar/puente-ia.mjs y apps/escritorio/src/puente-ia.ts). Ver docs/ia-local.md.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import type { RequestOptions } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SIN_COMPLEMENTOS } from '../ciber/red-modelo'
import { t as tr } from '../idioma'
import type { Modelo } from '../modelos'
import { escribirSeguro } from '../servicios-cuentas'
import { pedidor, reconocer, type Hallado, type ModeloVisto, type Tipo } from './detectar'
import { CONVERSAR, destinoLocal, direccionDe, type Destino } from './destino'
import { abrirFiltro, enSimple, mensajeDe } from './filtro'

/** Un modelo de este computador: «local/<servidor>/<nombre>». */
export const esLocal = (modelo: string) => modelo.startsWith('local/')
/** Menos que esto y no caben ni las instrucciones con que trabaja OpenCode. */
export const CONTEXTO_MINIMO = 16_000
/** Lo que Ollama recomienda para programar (docs/context-length). */
export const CONTEXTO_BUENO = 64_000
/** Si el servidor no dice cuánto lee: un valor prudente. */
const CONTEXTO_SUPUESTO = 32_768
/** El puerto dentro del encierro. La red de adentro es propia: no choca con nada. */
const PUERTO_ADENTRO = 11_435
/** El único sitio que se abre si la persona deja instalar paquetes. */
export const PAQUETES = ['registry.npmjs.org']

export const NOMBRES: Record<Tipo, string> = { ollama: 'Ollama', lmstudio: 'LM Studio', llamacpp: 'llama.cpp', localai: 'LocalAI', vllm: 'vLLM', jan: 'Jan', get otro() { return tr('ia-local.servidor.otro') } }
/** Los puertos con que viene cada programa. llama.cpp usaba el 8080 hasta hace poco. */
const PUERTOS = [11_434, 1234, 9931, 8080, 1337, 8000]
/** Uno que se vio y ya no contesta se sigue mostrando («apagada») unos días. */
const RECORDAR = 7 * 24 * 60 * 60_000
const VIGENCIA = 15_000
/** La hora, sin minutos: así volver a verlo no obliga a guardar de nuevo. */
const hoy = () => Math.floor(Date.now() / 3_600_000) * 3_600_000

type Via = 'aqui' | 'puente'
interface Servidor { id: string; tipo: Tipo; direccion: string; via: Via; propio: boolean; estado: 'listo' | 'clave' | 'apagado'; visto: number; deNube: number; modelos: ModeloVisto[] }
export type Resultado = 'sabe' | 'conversa' | 'lenta' | 'falla'
interface Prueba { r: Resultado; cuando: string; segundos: number; dice?: string }
interface Guardado { activa: boolean; paquetes: boolean; propia: { direccion: string; clave: string } | null; servidores: Servidor[]; pruebas: Record<string, Prueba> }
const NADA: Guardado = { activa: false, paquetes: false, propia: null, servidores: [], pruebas: {} }

/** Lo que necesita el encierro para llegar a un modelo de este computador, y a nada más. */
export interface IaPreparada {
  /** va después de salida.mjs: el puerto de adentro */
  antes: string[]
  solo: string[]
  archivos: Record<string, string>
  env: Record<string, string>
  /** configuración de OpenCode, para sumar a la de quien lo lanza */
  config: Record<string, unknown>
  enRed: (carpeta: string) => Promise<() => void>
}

/** Un problema que se le cuenta tal cual a la persona. */
export class NoDisponible extends Error {}

export class IaLocal {
  private g: Guardado
  private llavePuente = ''
  /** las puertas abiertas a IA que están trabajando: al desactivar se cierran */
  private puertas = new Set<() => void>()
  /** cambia al desactivar y al cambiar la dirección o la clave: lo que se preparó antes ya no vale */
  private generacion = 0
  private buscando: Promise<void> | null = null
  private buscado = 0
  private probando: { id: string; h: ChildProcess | null; parar: boolean } | null = null
  constructor(readonly raiz: string, private readonly o: { puertos?: number[] } = {}) {
    this.g = this.leer()
    if (this.g.activa) publicar(this)
  }
  private get archivo() {
    return join(this.raiz, '.puzel', 'ia-local', 'ajustes.json')
  }
  private leer(): Guardado {
    try {
      if (lstatSync(this.archivo).isSymbolicLink()) return structuredClone(NADA)
      return { ...structuredClone(NADA), ...(JSON.parse(readFileSync(this.archivo, 'utf8')) as Partial<Guardado>) }
    } catch {
      return structuredClone(NADA)
    }
  }
  private guardar(x: Partial<Guardado>) {
    Object.assign(this.g, x)
    escribirSeguro(this.archivo, JSON.stringify(this.g))
    publicar(this)
  }

  // ---------- lo que ve la pantalla ----------

  /** Sin la clave: solo si hay una. */
  estado() {
    this.alDia()
    const { activa, paquetes, propia, servidores, pruebas } = this.g
    return {
      activa, paquetes,
      buscando: !!this.buscando,
      propia: propia && { direccion: propia.direccion, conClave: !!propia.clave },
      probando: this.probando?.id ?? null,
      servidores: activa ? servidores.map((s) => ({ id: s.id, nombre: NOMBRES[s.tipo], direccion: s.direccion, propio: s.propio, estado: s.estado, deNube: s.deNube, tipo: s.tipo, sinVerificar: s.tipo === 'otro' || s.tipo === 'localai', modelos: s.modelos.map((m) => {
        const id = `local/${s.id}/${m.real}`
        return { id, nombre: m.nombre, contexto: m.contexto, maximo: m.maximo, herramientas: m.herramientas, ...consejo(s.tipo, m), prueba: pruebas[id] ?? null }
      }) })) : [],
    }
  }
  /** Para la lista de IA. Los de un servidor apagado siguen ahí: si desaparecieran, se elegiría otra IA sin querer. */
  modelos(): Modelo[] {
    if (!this.g.activa) return []
    this.alDia()
    return this.g.servidores.filter((s) => s.estado !== 'clave').flatMap((s) => s.modelos.map((m) => ({ id: `local/${s.id}/${m.real}`, titulo: tr(s.estado === 'listo' ? 'ia-local.modelo.titulo' : 'ia-local.modelo.apagado', { nombre: `${m.nombre.replace(/[,，]/g, ' ')} · ${NOMBRES[s.tipo]}` }) })))
  }

  // ---------- elegir y buscar ----------

  /** Lo que se estaba usando (o preparando) con los ajustes de antes se corta. */
  private cortar() {
    this.generacion++
    for (const cerrar of [...this.puertas]) cerrar()
  }
  async activar(si: boolean) {
    if (!si) this.cortar()
    this.guardar({ activa: si })
    if (si) await this.buscar()
    else this.pararPrueba()
  }
  permitirPaquetes(si: boolean) {
    this.guardar({ paquetes: si })
  }
  get conPaquetes() {
    return this.g.paquetes
  }
  /** Otra dirección. La clave es de esa dirección: al cambiarla se olvida la anterior, para no mandarla a otra parte. */
  async ponerPropia(direccion: unknown, clave: unknown) {
    const d = destinoLocal(direccion)
    if (!d) throw new NoDisponible(tr('ia-local.direccion.no_es_de_aqui'))
    const c = typeof clave === 'string' ? clave.trim() : ''
    if (c.length > 500 || /[^\x21-\x7e]/.test(c)) throw new NoDisponible(tr('ia-local.direccion.clave_rara'))
    this.cortar()
    this.guardar({ propia: { direccion: direccionDe(d), clave: c } })
    await this.buscar()
  }
  async quitarPropia() {
    this.cortar()
    this.guardar({ propia: null, servidores: this.g.servidores.filter((s) => !s.propio) })
    await this.buscar()
  }
  /** El programa de escritorio avisa que el puente a Windows o Mac está listo ('' : ya no). */
  ponerPuente(llave: unknown) {
    this.llavePuente = typeof llave === 'string' && /^[\w-]{32,100}$/.test(llave) ? llave : ''
    if (this.g.activa) void this.buscar()
  }
  private alDia() {
    if (this.g.activa && !this.buscando && Date.now() - this.buscado > VIGENCIA && !process.env.VITEST) void this.buscar()
  }
  private por(d: Destino, via: Via): RequestOptions {
    // «host» lo pone Node: es la dirección a la que va, no lo que diga la IA
    return via === 'aqui' ? { host: d.host, port: d.puerto } : { socketPath: join(this.raiz, '.puzel', 'ia-local', 'puente.sock'), headers: { 'x-puzel-llave': this.llavePuente, 'x-puzel-destino': direccionDe(d) } }
  }
  private claveDe(direccion: string) {
    return this.g.propia?.direccion === direccion ? this.g.propia.clave : ''
  }
  private async mirar(d: Destino): Promise<{ via: Via; h: Hallado | 'clave' } | null> {
    // lo que corre en el mismo Linux va primero; en Windows y Mac, después, lo que está al otro lado
    for (const via of ['aqui', ...(this.llavePuente ? ['puente'] : [])] as Via[]) {
      const h = await reconocer(pedidor(this.por(d, via), this.claveDe(direccionDe(d))))
      if (h) return { via, h }
    }
    return null
  }
  buscar(): Promise<void> {
    // si ya se está buscando, se busca otra vez al terminar: algo cambió
    const p: Promise<void> = (this.buscando ?? Promise.resolve()).then(() => this.recorrer()).catch(() => {}).finally(() => void (this.buscando === p && (this.buscando = null)))
    return (this.buscando = p)
  }
  private async recorrer() {
    if (!this.g.activa) return
    const propia = this.g.propia && destinoLocal(this.g.propia.direccion)
    const donde: Destino[] = [...(propia ? [propia] : []), ...(this.o.puertos ?? PUERTOS).filter((p) => p !== propia?.puerto).map((puerto) => ({ host: '127.0.0.1' as const, puerto }))]
    const nuevos = (await Promise.all(donde.map(async (d): Promise<Servidor | null> => {
      const direccion = direccionDe(d)
      const esPropia = d === propia
      const antes = this.g.servidores.find((s) => s.direccion === direccion)
      const r = await this.mirar(d)
      if (r && r.h !== 'clave') {
        // en esos puertos puede haber cualquier otra cosa: uno que no se reconoce solo vale si la persona lo escribió
        if (r.h.tipo === 'otro' && !esPropia) return null
        return { id: `${r.h.tipo}-${d.puerto}`, tipo: r.h.tipo, direccion, via: r.via, propio: esPropia, estado: 'listo', visto: hoy(), deNube: r.h.deNube, modelos: r.h.modelos.sort((a, b) => a.nombre.localeCompare(b.nombre)) }
      }
      if (r && (esPropia || antes || [11_434, 1234, 1337, 9931].includes(d.puerto))) {
        const tipo = antes?.tipo ?? ({ 1234: 'lmstudio', 1337: 'jan', 9931: 'llamacpp', 11434: 'ollama' } as Record<number, Tipo>)[d.puerto] ?? 'otro'
        return { id: `${tipo}-${d.puerto}`, tipo, direccion, via: r.via, propio: esPropia, estado: 'clave', visto: hoy(), deNube: 0, modelos: antes?.modelos ?? [] }
      }
      if (antes && (esPropia || Date.now() - antes.visto < RECORDAR)) return { ...antes, propio: esPropia, estado: 'apagado' }
      return esPropia ? { id: `otro-${d.puerto}`, tipo: 'otro', direccion, via: 'aqui', propio: true, estado: 'apagado', visto: hoy(), deNube: 0, modelos: [] } : null
    }))).filter((s) => s !== null)
    this.buscado = Date.now()
    const pruebas = Object.fromEntries(Object.entries(this.g.pruebas).filter(([id]) => nuevos.some((s) => id.startsWith(`local/${s.id}/`))))
    // se busca seguido: al disco solo va si cambió algo
    if (JSON.stringify([nuevos, pruebas]) !== JSON.stringify([this.g.servidores, this.g.pruebas])) this.guardar({ servidores: nuevos, pruebas })
  }

  // ---------- usarla ----------

  /**
   * Antes de cada trabajo se vuelve a mirar el servidor: que esté, que el modelo siga ahí y corra en este computador, que
   * sepa usar herramientas y que le quepa el trabajo. Si algo no calza, se dice qué hacer (NoDisponible).
   */
  async preparar(modelo: string, alCortar?: (que: string) => void): Promise<IaPreparada> {
    const g = this.generacion
    const vigente = () => {
      if (g !== this.generacion) throw new NoDisponible(tr('ia-local.falla.cambio'))
    }
    const s = this.g.servidores.find((x) => modelo.startsWith(`local/${x.id}/`))
    if (!this.g.activa) throw new NoDisponible(tr('ia-local.falla.desactivada'))
    // sin encierro la IA vería todo el computador, y «no sale de tu equipo» no se podría cumplir
    if (process.env.PUZEL_SIN_ENCIERRO) throw new NoDisponible(tr('ia-local.falla.sin_encierro'))
    if (!s) throw new NoDisponible(tr('ia-local.falla.ya_no_esta'))
    const real = modelo.slice(`local/${s.id}/`.length)
    const d = destinoLocal(s.direccion)!
    const nombre = NOMBRES[s.tipo]
    const clave = this.claveDe(s.direccion)
    const ver = async () => {
      const r = await this.mirar(d)
      if (!r) throw new NoDisponible(tr('ia-local.falla.apagada_nombre', { nombre }))
      if (r.h === 'clave') throw new NoDisponible(tr('ia-local.falla.clave'))
      const m = r.h.tipo === s.tipo ? r.h.modelos.find((x) => x.real === real) : undefined
      if (!m) throw new NoDisponible(tr('ia-local.falla.ya_no_esta'))
      return { m, por: this.por(d, r.via) }
    }
    let { m, por } = await ver()
    if (m.herramientas === false) throw new NoDisponible(tr('ia-local.falla.herramientas'))
    if (m.contexto === null && (s.tipo === 'ollama' || s.tipo === 'lmstudio')) {
      // estos dos lo cargan al primer pedido, y recién ahí dicen con cuánto quedó: se carga con una palabra
      const r = await pedidorLento(por, clave, { model: real, messages: [{ role: 'user', content: 'hola' }], max_tokens: 1, stream: false })
      if (r && r.estado !== 200) throw new NoDisponible(enSimple(r.estado, mensajeDe(r.texto), clave))
      ;({ m, por } = await ver())
    }
    if (m.contexto !== null && m.contexto < CONTEXTO_MINIMO) throw new NoDisponible(`${tr('ia-local.contexto.corto', { n: enMiles(m.contexto) })} ${tr(`ia-local.subir.${s.tipo}`)}`)
    const contexto = m.contexto ?? Math.min(m.maximo ?? CONTEXTO_SUPUESTO, CONTEXTO_SUPUESTO)
    const pide = modelo.slice('local/'.length)
    return {
      antes: [join(import.meta.dirname, '..', '..', 'comprobar', 'ia-local.mjs'), String(PUERTO_ADENTRO)],
      solo: this.g.paquetes ? [...PAQUETES] : [],
      archivos: { ...SIN_COMPLEMENTOS },
      env: { OPENCODE_DISABLE_MODELS_FETCH: '1', OPENCODE_DISABLE_LSP_DOWNLOAD: '1', OPENCODE_DISABLE_SHARE: '1' },
      config: {
        enabled_providers: ['local'],
        model: modelo,
        // el que pone título a la conversación también: sin esto OpenCode podría buscar otro
        small_model: modelo,
        share: 'disabled',
        autoupdate: false,
        provider: { local: { npm: '@ai-sdk/openai-compatible', name: 'IA de este computador', options: { baseURL: `http://127.0.0.1:${PUERTO_ADENTRO}/v1`, apiKey: 'puzel', headerTimeout: false, chunkTimeout: 900_000 }, models: { [pide]: { name: m.nombre, tool_call: true, limit: { context: contexto, output: Math.min(8192, Math.floor(contexto / 4)) } } } } },
      },
      enRed: async (carpeta) => {
        vigente()
        const quita = await abrirFiltro(carpeta, { por, pide, real, clave, alCortar })
        try {
          vigente()
        } catch (e) {
          quita()
          throw e
        }
        const cerrar = () => (this.puertas.delete(cerrar), quita())
        this.puertas.add(cerrar)
        return cerrar
      },
    }
  }

  // ---------- «Probar» ----------

  /** ¿Sabe leer y cambiar un archivo? Se mira el archivo, no lo que dice: un modelo sin herramientas también termina «bien». */
  probar(modelo: string, tope = 3 * 60_000): Promise<void> {
    if (this.probando) throw new NoDisponible(tr('ia-local.probar.ya_una'))
    if (!this.modelos().some((m) => m.id === modelo)) throw new NoDisponible(tr('ia-local.falla.ya_no_esta'))
    const yo = (this.probando = { id: modelo, h: null as ChildProcess | null, parar: false })
    const desde = Date.now()
    return this.correrPrueba(modelo, yo, tope).catch((e: unknown): Omit<Prueba, 'cuando' | 'segundos'> => ({ r: 'falla', dice: e instanceof Error ? e.message.slice(0, 400) : '' })).then((x) => {
      if (this.probando === yo) this.probando = null
      if (!yo.parar) this.guardar({ pruebas: { ...this.g.pruebas, [modelo]: { ...x, cuando: new Date().toISOString(), segundos: Math.round((Date.now() - desde) / 1000) } } })
    })
  }
  pararPrueba() {
    if (!this.probando) return
    this.probando.parar = true
    matar(this.probando.h)
    this.probando = null
  }
  private async correrPrueba(modelo: string, yo: { h: ChildProcess | null; parar: boolean }, tope: number): Promise<Omit<Prueba, 'cuando' | 'segundos'>> {
    const { encerrarAgente } = await import('../encierro-agente')
    const { traducir } = await import('../taller')
    const { explicarFalla } = await import('../falla-asistente')
    const dir = mkdtempSync(join(tmpdir(), 'puzel-ia-local-'))
    const f = join(dir, 'saludo.txt')
    writeFileSync(f, 'Nos vemos antes.\n')
    let e: Awaited<ReturnType<typeof encerrarAgente>> | null = null
    let reloj: ReturnType<typeof setTimeout> | undefined
    try {
      let tarde = false
      const vence = new Promise<null>((ok) => (reloj = setTimeout(() => ((tarde = true), matar(yo.h), ok(null)), tope)))
      // cargar el modelo también cuenta en el tope
      const local = await Promise.race([this.preparar(modelo), vence])
      if (!local) return { r: 'lenta' }
      e = await encerrarAgente(dir, 'opencode', modelo, ['run', 'En el archivo saludo.txt de esta carpeta cambia la palabra «antes» por «después». No cambies nada más.', '--format', 'json', '--model', modelo, '--auto', '--dir', dir, '--print-logs', '--log-level', 'ERROR'], { local })
      if (yo.parar || tarde) return { r: 'lenta' }
      let error = ''
      let registro = ''
      const h = (yo.h = spawn(e.cmd, e.args, { cwd: dir, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...e.env, PWD: dir, OPENCODE_DISABLE_PROJECT_CONFIG: '1', OPENCODE_CONFIG_CONTENT: JSON.stringify({ ...local.config, permission: { external_directory: 'deny', bash: 'deny', webfetch: 'deny', websearch: 'deny', task: 'deny' } }) } }))
      let resto = ''
      h.stdout!.on('data', (x) => {
        const ls = (resto += String(x)).split('\n')
        resto = ls.pop()!.slice(-1_000_000)
        for (const l of ls) error = traducir(l).error ?? error
      })
      h.stderr!.on('data', (x) => (registro = (registro + String(x)).slice(-12_000)))
      await new Promise<void>((ok) => h.on('error', () => ok()).on('close', () => ok()))
      const quedo = existsSync(f) && !lstatSync(f).isSymbolicLink() ? readFileSync(f, 'utf8').trim() : ''
      if (/^Nos vemos despu[eé]s\.?$/.test(quedo)) return { r: 'sabe' }
      if (tarde) return { r: 'lenta' }
      if (error) return { r: 'falla', dice: explicarFalla({ error, registro }).texto.slice(0, 400) }
      return { r: 'conversa' }
    } finally {
      clearTimeout(reloj)
      e?.limpiar()
      rmSync(dir, { recursive: true, force: true })
    }
  }
}

function matar(h: ChildProcess | null) {
  if (!h?.pid || h.exitCode !== null) return
  try {
    process.kill(-h.pid, 'SIGKILL')
  } catch {}
}
/** 65536 → «64», como lo dicen los programas; 40000 → «40» */
export const enMiles = (n: number) => String(Math.round(n % 1024 ? n / 1000 : n / 1024))
/** Qué decirle a la persona sobre cuánto lee ese modelo, y cómo subirlo en ese programa. */
function consejo(tipo: Tipo, m: ModeloVisto): { aviso?: string; subir?: string } {
  if (m.herramientas === false) return { aviso: tr('ia-local.falla.herramientas') }
  if (m.contexto === null || m.contexto >= CONTEXTO_BUENO) return {}
  return { aviso: tr(m.contexto < CONTEXTO_MINIMO ? 'ia-local.contexto.corto' : 'ia-local.contexto.justo', { n: enMiles(m.contexto) }), subir: tr(`ia-local.subir.${tipo}`) }
}
/** El primer pedido a un modelo que hay que cargar: puede tomar minutos. */
async function pedidorLento(por: RequestOptions, clave: string, cuerpo: object): Promise<{ estado: number; texto: string } | null> {
  const r = await pedidor(por, clave, 10 * 60_000)('POST', CONVERSAR, cuerpo)
  return r && { estado: r.estado, texto: JSON.stringify(r.json ?? '') }
}

const abiertas = new Map<string, IaLocal>()
/** La de un taller (una por raíz). */
export function iaLocalDe(raiz: string): IaLocal {
  let x = abiertas.get(raiz)
  if (!x) abiertas.set(raiz, (x = new IaLocal(raiz)))
  return x
}
/** Las listas de modelos no saben de qué carpeta son (ver MODELOS en taller.ts): aquí queda la última que se usó. */
let ultima: IaLocal | null = null
const publicar = (x: IaLocal) => void (ultima = x)
export const modelosLocales = (): Modelo[] => ultima?.modelos() ?? []
