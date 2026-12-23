/**
 * Codex en el chat: lo que cuenta `codex app-server` → los mismos eventos que Claude Code y OpenCode (chat.ts), y la
 * conversación con el programa (sesión, permisos, turnos). Ver docs/chat-ia.md.
 *
 * Codex a veces escribe archivos con un comando, sin avisar de un cambio: por eso Puzel guarda cómo estaba la carpeta y
 * la compara cuando algo termina. Lo que hay en ella no es de fiar: no se siguen enlaces y todo tiene tope.
 */
import { isUtf8 } from 'node:buffer'
import { constants } from 'node:fs'
import { lstat, open, readdir, readlink } from 'node:fs/promises'
import { join } from 'node:path'
import { safeTarget } from './add'
import { cambioTranquilo } from './delicados'
import { conEntera, corto, frase, frases, lanzar, largos, matar, muestra, nuevoId, pregunta, recorte, relDe, vigilar, type Abrir, type Programa, type Salida } from './chat'
import { CAJA, ClienteCodex, clavesCodex, entradaCodex, entradaDeMentira, fallaCodex, type Entrada, type Pedido } from './codex'
import { elFinal, explicarFalla } from './falla-asistente'
import { t as tr } from './idioma'
import { SALTAR } from './perfiles/detectar'
import { bloquesDe } from './scm'

// ---------- lo que se muestra ----------

/** Las palabras de un comando escrito para bash. null si no se entiende (o si trae algo más que palabras). */
function palabras(c: string): string[] | null {
  const r: string[] = []
  let i = 0
  while (i < c.length) {
    if (/\s/.test(c[i]!)) {
      i++
      continue
    }
    let p = ''
    while (i < c.length && !/\s/.test(c[i]!)) {
      const x = c[i]!
      if (x === "'") {
        const f = c.indexOf("'", i + 1)
        if (f < 0) return null
        p += c.slice(i + 1, f)
        i = f + 1
      } else if (x === '"') {
        for (i++; c[i] !== '"'; i++) {
          if (i >= c.length) return null
          if (c[i] === '\\' && /[$`"\\\n]/.test(c[i + 1] ?? '')) i++
          p += c[i]
        }
        i++
      } else {
        if (x === '\\') i++
        p += c[i++] ?? ''
      }
    }
    r.push(p)
  }
  return r
}
const MIRAN = new Set(['cat', 'cd', 'grep', 'head', 'ls', 'nl', 'pwd', 'rg', 'sed', 'tail', 'wc'])
/**
 * ¿El comando solo mira? Codex lee los archivos con comandos, y preguntar por cada lectura cansa: Claude Code y OpenCode
 * tampoco preguntan por leer. La lista es corta a propósito: con cualquier cosa que no se entienda entera, se pregunta.
 */
export function soloMira(comando: string): boolean {
  const c = deAdentro(comando)
  const partes: string[] = ['']
  const suma = (x: string) => (partes[partes.length - 1] += x)
  for (let i = 0; i < c.length; i++) {
    const x = c[i]!
    if (x === "'" || x === '"') {
      const f = c.indexOf(x, i + 1)
      // entre comillas dobles bash todavía reemplaza cosas
      if (f < 0 || (x === '"' && /[$`\\!]/.test(c.slice(i, f)))) return false
      suma(c.slice(i, f + 1))
      i = f
    } else if (x === '|' || x === ';' || (x === '&' && c[i + 1] === '&')) {
      if (c[i + 1] === x && x !== ';') i++
      partes.push('')
    // sin comodines: un archivo que se llame «--pre=./x» pasaría a ser una opción
    } else if (/[\w ./,:@%+=-]/.test(x)) suma(x)
    else return false
  }
  return partes.every((p) => {
    const [que = '', ...args] = palabras(p.trim()) ?? []
    if (!MIRAN.has(que)) return false
    // sed puede escribir y correr programas: solo «sed -n 1,80p archivo»
    if (que === 'sed') return args[0] === '-n' && /^\d+(,(\d+|\$))?p$/.test(args[1] ?? '') && args.slice(2).every((a) => !a.startsWith('-'))
    // rg puede correr otro programa sobre cada archivo
    if (que === 'rg') return !args.some((a) => /^--(pre|hostname-bin|search-zip)/.test(a) || /^-[^-]*z/.test(a))
    return true
  })
}
/** `/bin/bash -lc 'npm test'` → `npm test`. Solo la shell del sistema: un «./bash» puede ser cualquier programa de la carpeta. */
export function deAdentro(comando: string): string {
  const p = palabras(comando)
  return p?.length === 3 && /^(\/usr)?\/bin\/(ba|z|da)?sh$/.test(p[0]!) && /^-l?c$/.test(p[1]!) ? p[2]! : comando
}

/** Codex nombra los archivos con su ruta completa, que lleva el nombre de la persona: se muestran desde la app. */
export function sinCarpeta(dir: string, texto: string, laCarpeta = '.'): string {
  let x = texto
  for (const d of new Set([dir, encodeURI(dir)])) {
    const e = d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    x = x.replace(new RegExp(`(?<![\\w.-])${e}/(?=[^\\s\`"')\\]>},;:])`, 'g'), '').replace(new RegExp(`(?<![\\w.-])${e}(?:/|(?![\\w/-]|\\.\\w))`, 'g'), () => laCarpeta)
  }
  return x
}
/** Lo mismo con un texto que llega a pedazos: lo que podría ser el comienzo de la ruta espera al pedazo siguiente. */
export class TextoVivo {
  /** todo lo que ha llegado, tal cual */
  crudo = ''
  private espera = ''
  private previo = ''
  constructor(private dir: string) {}
  private limpia(x: string) {
    const r = sinCarpeta(this.dir, this.previo + x, tr('chat-pasos.la_carpeta')).slice(this.previo.length)
    this.previo = x.slice(-1) || this.previo
    return r
  }
  suma(x: string): string {
    this.crudo += x
    const t = this.espera + x
    const ds = [...new Set([this.dir, encodeURI(this.dir)])]
    let i = Math.max(0, t.length - Math.max(...ds.map((d) => d.length)) - 1)
    while (i < t.length && !ds.some((d) => d.startsWith(t.slice(i)) || t.slice(i) === `${d}/` || t.slice(i) === `${d}.`)) i++
    this.espera = t.slice(i)
    return i ? this.limpia(t.slice(0, i)) : ''
  }
  /** `entero`: el mensaje completo; si trae algo que no llegó a pedazos, se agrega. */
  termina(entero: string): string {
    const falta = entero.startsWith(this.crudo) ? entero.slice(this.crudo.length) : ''
    this.crudo += falta
    const t = this.espera + falta
    this.espera = ''
    return t ? this.limpia(t) : ''
  }
}

// ---------- los archivos, antes y después ----------

const FUERA = new Set([...SALTAR, 'out', '.nuxt', '.svelte-kit', '.output', '.turbo', '.vercel', '.cache', '.expo', 'datos'])
const GRANDE = 2_000_000
const TOPES = { archivos: 20_000, memoria: 60_000_000, ms: 5000, cambios: 100 }
interface Ficha {
  tam: number
  hecho: number
  cambiado: number
  /** null: no es texto, o es muy grande */
  texto: string | null
}
/** null: no existe. undefined: existe, pero no se sabe qué decía */
export interface Diferente { archivo: string; antes: string | null | undefined; despues: string | null; /** cambió, pero no es texto que se pueda mostrar */ oculto?: true }

/** Cómo estaban los archivos de la app la última vez que se miró. */
export class Foto {
  private fichas: Map<string, Ficha> | null = null
  private rendida = false
  constructor(private dir: string, private topes = TOPES) {}
  /** ¿Se sabe cómo estaba este archivo? */
  sabe(rel: string) {
    return !!this.fichas && !!rel && !rel.split('/').some((p) => FUERA.has(p))
  }
  private async ficha(rel: string, vieja?: Ficha): Promise<Ficha | null> {
    try {
      const f = safeTarget(this.dir, rel)
      const s = await lstat(f)
      if (!s.isFile()) return null
      if (vieja && vieja.tam === s.size && vieja.hecho === s.mtimeMs && vieja.cambiado === s.ctimeMs) return vieja
      return { tam: s.size, hecho: s.mtimeMs, cambiado: s.ctimeMs, texto: s.size < GRANDE ? await this.texto(f) : null }
    } catch {
      return null
    }
  }
  private async texto(f: string): Promise<string | null> {
    // NONBLOCK: si lo cambiaron por una tubería, abrirla no deja a Puzel esperando
    const h = await open(f, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
    try {
      const s = await h.stat()
      if (!s.isFile() || s.size >= GRANDE) return null
      // entre mirar y abrir pudieron cambiar una carpeta del camino por un enlace
      if (process.platform === 'linux' && (await readlink(`/proc/self/fd/${h.fd}`)) !== f) return null
      const b = await h.readFile()
      return b.length < GRANDE && !b.includes(0) && isUtf8(b) ? b.toString('utf8') : null
    } finally {
      await h.close()
    }
  }
  /** null si la carpeta pasa los topes. */
  private async recorre(): Promise<Map<string, Ficha> | null> {
    const r = new Map<string, Ficha>()
    const empezo = Date.now()
    let memoria = 0
    const carpetas = ['']
    while (carpetas.length) {
      const c = carpetas.pop()!
      const hay = await readdir(join(this.dir, c), { withFileTypes: true }).catch(() => [])
      const suyos: string[] = []
      for (const e of hay) {
        const rel = c ? `${c}/${e.name}` : e.name
        if (FUERA.has(e.name) || e.isSymbolicLink()) continue
        if (e.isDirectory()) carpetas.push(rel)
        else if (e.isFile()) suyos.push(rel)
      }
      for (let i = 0; i < suyos.length; i += 32) {
        if (r.size + suyos.length > this.topes.archivos || Date.now() - empezo > this.topes.ms) return null
        const fs = await Promise.all(suyos.slice(i, i + 32).map(async (rel) => [rel, await this.ficha(rel, this.fichas?.get(rel))] as const))
        for (const [rel, f] of fs) {
          if (!f) continue
          r.set(rel, f)
          memoria += f.texto?.length ?? 0
        }
        if (memoria > this.topes.memoria) return null
      }
    }
    return r
  }
  private async renueva(): Promise<Map<string, Ficha> | null> {
    if (this.rendida) return null
    const r = await this.recorre()
    // pasó los topes: no se intenta de nuevo en cada mensaje
    if (!r) (this.rendida = true), (this.fichas = null)
    return r
  }
  async toma() {
    this.fichas = await this.renueva()
  }
  /**
   * Qué cambió desde la última vez, y queda anotado. `desde`: lo que cambió antes de esa hora no es de la IA (la persona
   * también edita) y se anota sin contarlo. `solo`: mirar nada más que esos archivos.
   */
  async compara(o: { desde?: number; solo?: string[] } = {}): Promise<Diferente[]> {
    const viejas = this.fichas
    if (!viejas) return []
    let nuevas: Map<string, Ficha> | null
    if (o.solo) {
      nuevas = new Map(viejas)
      for (const rel of o.solo.filter((x) => this.sabe(x))) {
        const f = await this.ficha(rel, viejas.get(rel))
        if (f) nuevas.set(rel, f)
        else nuevas.delete(rel)
      }
    } else nuevas = await this.renueva()
    if (!nuevas) return []
    this.fichas = nuevas
    const r: Diferente[] = []
    for (const rel of [...new Set([...viejas.keys(), ...nuevas.keys()])].sort()) {
      const [a, b] = [viejas.get(rel), nuevas.get(rel)]
      if (a === b || (b && o.desde && b.cambiado < o.desde)) continue
      const [antes, despues] = [a ? a.texto : null, b ? b.texto : null]
      // lo que no es texto no se puede mostrar
      if (typeof antes !== 'string' && typeof despues !== 'string') {
        r.push({ archivo: rel, antes: undefined, despues: null, oculto: true })
        if (r.length >= this.topes.cambios) break
        continue
      }
      if (antes === despues && !(a && !b) && !(b && !a)) continue
      r.push({ archivo: rel, antes: a && antes === null ? undefined : antes, despues })
      if (r.length >= this.topes.cambios) break
    }
    return r
  }
}

const renglones = (t: string) => (t.match(/[^\n]*\n|[^\n]+$/g) ?? []).map((l) => l.replace(/\n$/, ''))
/** Un archivo entero que aparece (+) o desaparece (-), como parche. */
function entero(t: string, signo: '+' | '-'): string {
  const ls = renglones(t)
  return ls.length ? [signo === '+' ? `@@ -0,0 +1,${ls.length} @@` : `@@ -1,${ls.length} +0,0 @@`, ...ls.map((l) => signo + l)].join('\n') : ''
}
/** El parche entre dos textos, con tres renglones alrededor. */
export function parcheDe(antes: string | null, despues: string | null): string {
  if (antes === null) return entero(despues ?? '', '+')
  if (despues === null) return entero(antes, '-')
  const [A, B] = [renglones(antes), renglones(despues)]
  const juntos: ReturnType<typeof bloquesDe>['bloques'][] = []
  for (const b of bloquesDe(antes, despues).bloques) {
    const u = juntos.at(-1)
    if (u && b.antesDesde - u.at(-1)!.antesHasta <= 6) u.push(b)
    else juntos.push([b])
  }
  return juntos
    .map((bs) => {
      const [p, u] = [bs[0]!, bs.at(-1)!]
      const antesDe = Math.min(3, p.antesDesde - 1)
      const despuesDe = Math.min(3, A.length + 1 - u.antesHasta)
      const ls: string[] = A.slice(p.antesDesde - 1 - antesDe, p.antesDesde - 1).map((l) => ` ${l}`)
      bs.forEach((b, i) => {
        ls.push(...A.slice(b.antesDesde - 1, b.antesHasta - 1).map((l) => `-${l}`), ...B.slice(b.despuesDesde - 1, b.despuesHasta - 1).map((l) => `+${l}`))
        ls.push(...A.slice(b.antesHasta - 1, bs[i + 1] ? bs[i + 1]!.antesDesde - 1 : b.antesHasta - 1 + despuesDe).map((l) => ` ${l}`))
      })
      const [m, n] = [ls.filter((l) => l[0] !== '+').length, ls.filter((l) => l[0] !== '-').length]
      return [`@@ -${m ? p.antesDesde - antesDe : 0},${m} +${n ? p.despuesDesde - antesDe : 0},${n} @@`, ...ls].join('\n')
    })
    .join('\n')
}

// ---------- los avisos ----------

interface CambioCodex { path: string; kind?: { type?: string; move_path?: string | null }; diff?: string }
/** En lo nuevo y lo borrado, `diff` trae el contenido y no un parche. */
const suParche = (c: CambioCodex) => {
  // al final de lo movido agrega adónde, con la ruta completa
  const d = String(c.diff ?? '').replace(/\s*\nMoved to: [^\n]*\n?$/, '')
  return c.kind?.type === 'add' ? entero(d, '+') : c.kind?.type === 'delete' && !d.startsWith('@@') ? entero(d, '-') : d
}
const cambiosDe = (i: any): CambioCodex[] => (Array.isArray(i?.changes) ? i.changes : []).filter((c: any) => typeof c?.path === 'string')

export interface SalidaCodex extends Salida {
  /** algo terminó y pudo cambiar archivos: hay que mirarlos. Con `cambios`, solo esos */
  mira?: { id: string; desde?: number; cambios?: CambioCodex[] }
}
/** Lo que contestó una herramienta de un servicio; '' si todavía no termina. */
const dichoMcp = (i: any): string => (Array.isArray(i.result?.content) ? i.result.content.map((x: any) => x?.text ?? '').join('\n') : '')
/** Avisos de `codex app-server`. Uno por programa: se acuerda de lo que está en marcha. */
export class LectorCodex {
  sesion = ''
  /** el turno en curso, '' si no hay */
  turno = ''
  private textos = new Map<string, TextoVivo>()
  /** los cambios que propone cada paso: el pedido de permiso no los trae */
  private propone = new Map<string, CambioCodex[]>()
  private activos = new Map<string, number>()
  private conError = false
  constructor(private dir: string, private enClaro: (e: any) => string = (e) => fallaCodex(e) || corto(e?.message, 300)) {}
  propuesta(id: unknown) {
    return this.propone.get(String(id))
  }
  private paso(i: any, entera = false): string {
    if (i.type === 'commandExecution') return frase('bash', { command: sinCarpeta(this.dir, deAdentro(String(i.command ?? ''))) }, this.dir, { entera })
    if (i.type === 'mcpToolCall') return frase(`${i.server}_${i.tool}`, i.arguments && typeof i.arguments === 'object' ? i.arguments : {}, this.dir, { entera, dijo: dichoMcp(i) })
    if (i.type === 'webSearch') return i.action?.type === 'openPage' && i.action.url ? frase('webfetch', { url: i.action.url }, this.dir, { entera }) : frase('websearch', { query: i.query }, this.dir, { entera })
    const cs = cambiosDe(i)
    return frase(cs.length === 1 && cs[0]!.kind?.type === 'add' ? 'write' : 'edit', cs.length === 1 ? { file_path: cs[0]!.path } : {}, this.dir, { entera })
  }
  private detalle(i: any): string | undefined {
    const t = i.type === 'commandExecution' ? i.aggregatedOutput : i.type === 'mcpToolCall' ? (i.error?.message ?? dichoMcp(i)) : ''
    return recorte(sinCarpeta(this.dir, String(t ?? '')), 2000) || undefined
  }
  leer(metodo: string, p: any): SalidaCodex[] {
    // un ayudante de Codex tiene su propia conversación: lo que hace se cuenta, lo que dice y cuándo termina no
    const suya = !!this.sesion && p?.threadId === this.sesion
    const i = p?.item
    if (metodo === 'turn/started' && suya) {
      this.turno = String(p.turn?.id ?? '')
      this.conError = false
    }
    if (metodo === 'item/agentMessage/delta' && suya && typeof p.delta === 'string') {
      const id = String(p.itemId)
      const v = this.textos.get(id) ?? new TextoVivo(this.dir)
      this.textos.set(id, v)
      const texto = v.suma(p.delta)
      return texto ? [{ ev: { tipo: 'texto', id, texto } }] : []
    }
    if (metodo === 'item/fileChange/patchUpdated') this.propone.set(String(p.itemId), cambiosDe(p))
    if ((metodo === 'item/started' || metodo === 'item/completed') && i) {
      const id = String(i.id)
      const empieza = metodo === 'item/started'
      if (i.type === 'agentMessage') {
        if (empieza || !suya) return []
        const dijo = String(i.text ?? '')
        const v = this.textos.get(id) ?? new TextoVivo(this.dir)
        let texto = v.termina(dijo)
        // también puede preguntar con opciones: se contesta con el mensaje siguiente
        for (const q of Array.isArray(i.questions) ? i.questions : []) {
          if (q?.title && !dijo.includes(q.title)) texto += [`\n\n${sinCarpeta(this.dir, String(q.title))}`, ...(Array.isArray(q.options) ? q.options : []).map((x: unknown) => `- ${sinCarpeta(this.dir, String(x))}`)].join('\n')
        }
        this.textos.delete(id)
        return texto ? [{ ev: { tipo: 'texto', id, texto } }] : []
      }
      if (!/^(commandExecution|mcpToolCall|webSearch|fileChange)$/.test(i.type)) return []
      if (i.type === 'fileChange') this.propone.set(id, cambiosDe(i))
      if (empieza) {
        if (i.type !== 'webSearch') this.activos.set(id, Number(i.startedAtMs ?? p.startedAtMs) || Date.now() - 1000)
        return [{ ev: { tipo: 'paso', id, frase: this.paso(i), ...conEntera(this.paso(i), this.paso(i, true)), estado: 'andando' } }]
      }
      const mal = i.status === 'failed' || i.status === 'declined'
      const r: SalidaCodex[] = [{ ev: { tipo: 'paso', id, frase: this.paso(i), detalle: this.detalle(i), estado: mal ? 'fallo' : 'listo' } }]
      // otro comando que sigue andando pudo escribir antes de que este empezara
      const desde = Math.min(this.activos.get(id) ?? 0, ...this.activos.values()) - 50
      this.activos.delete(id)
      this.propone.delete(id)
      if (i.status === 'declined' || i.type === 'webSearch') return r
      if (i.type !== 'fileChange') r.push({ mira: { id, desde } })
      // un cambio que falló pudo alcanzar a escribir una parte
      else r.push({ mira: { id, cambios: cambiosDe(i).map((c) => (mal ? { ...c, diff: undefined } : c)) } })
      return r
    }
    if (metodo === 'error' && suya && !p.willRetry && !this.conError) {
      this.conError = true
      return [{ error: this.enClaro(p.error) }]
    }
    if (metodo === 'turn/completed' && suya) {
      const r: SalidaCodex[] = []
      // lo que alcanzó a decir y lo que dejó andando
      for (const [id, v] of this.textos) {
        const texto = v.termina('')
        if (texto) r.push({ ev: { tipo: 'texto', id, texto } })
      }
      if (this.activos.size) r.push({ mira: { id: String(p.turn?.id ?? 'fin'), desde: Math.min(...this.activos.values()) - 50 } })
      if (p.turn?.status === 'failed' && !this.conError) r.push({ error: this.enClaro(p.turn.error) })
      this.textos.clear()
      this.activos.clear()
      this.propone.clear()
      this.turno = ''
      return [...r, { fin: true }]
    }
    return []
  }
}

// ---------- el programa ----------

/** Avisos de Codex al partir que no explican ninguna falla. */
const sinRuido = (x: string) =>
  x
    .replace(/\x1b\[[0-9;]*m/g, '')
    .split('\n')
    .filter((l) => !/bubblewrap|could not create PATH aliases|Project-local config|marked as untrusted in the effective|^\s+\d+\. \//i.test(l))
    .join('\n')

export async function abrirCodex(o: Abrir): Promise<Programa> {
  // antes de abrir: si hubo que renovar el pase, lo que se oculta de los mensajes es el nuevo
  const suya = await entradaCodex()
  // con acceso al correo el pase de verdad se queda afuera: lo pone el filtro
  const paraAdentro = (x: Entrada) => (o.cuidado ? entradaDeMentira(x, o.cuidado.pase) : x)
  const entrada = paraAdentro(suya)
  // sin encierro lee la configuración de la persona: que igual no obedezca lo que trae la carpeta
  const suelto = process.env.PUZEL_SIN_ENCIERRO ? ['-c', 'project_doc_max_bytes=0', '-c', 'skills.include_instructions=false', '-c', `projects={${JSON.stringify(o.dir)}={trust_level="untrusted"}}`] : []
  const { h, e } = await lanzar(o, [...suelto, 'app-server'], {})
  const claves = [...(e.claves ?? [])]
  let registro = ''
  let sinPase = false
  h.stderr!.on('data', (x) => (registro = elFinal(`${registro}${String(x)}`)))
  const enClaro = (x: any) => (sinPase ? tr('chat.codex.sin_sesion') : fallaCodex(x) || explicarFalla({ error: corto(x?.message, 300), registro: sinRuido(registro), claves }).texto || tr('chat.error.ia_problema'))
  const lector = new LectorCodex(o.dir, enClaro)
  const foto = new Foto(o.dir)
  const pendientes = new Map<string, (si: boolean) => void>()
  let terminado = () => {}
  let enCurso: Promise<void> | null = null

  const cambios = async (m: NonNullable<SalidaCodex['mira']>) => {
    const rutas = m.cambios?.flatMap((c) => [c.path, c.kind?.move_path]).map((x) => relDe(o.dir, x)).filter(Boolean)
    const ds = await foto.compara(rutas ? { solo: rutas } : { desde: m.desde })
    ds.forEach((d, k) => o.alSalir(d.oculto ? { toca: d.archivo } : { cambio: { id: `c${m.id}-${k}`, archivo: d.archivo, patch: d.antes === undefined ? '' : parcheDe(d.antes, d.despues), antes: d.antes, despues: d.despues } }))
    // de lo que no hay foto queda lo que dice Codex
    m.cambios?.forEach((c, k) => {
      const nuevo = c.kind?.type === 'add'
      const rel = relDe(o.dir, c.kind?.move_path || c.path)
      // Codex llama «agregar» también a escribir encima: sin saber si existía, no se ofrece deshacer
      if (c.diff !== undefined && rel && !foto.sabe(rel)) o.alSalir({ cambio: { id: `c${m.id}-d${k}`, archivo: rel, patch: suParche(c), ...(nuevo ? { antes: null } : {}), ...(nuevo || c.kind?.move_path ? { sinVuelta: true } : {}) } })
    })
  }
  const avisa = async (metodo: string, p: any) => {
    o.alSalir({}) // da señales de vida
    if (metodo === 'turn/started' && p.threadId === lector.sesion) enCurso ??= new Promise((ok) => (terminado = ok))
    for (const s of lector.leer(metodo, p)) {
      if (s.mira) await cambios(s.mira)
      else {
        if (s.fin) (pendientes.clear(), (enCurso = null), terminado())
        o.alSalir(s)
      }
    }
  }
  const pregunto = (f: { frase: string; entera?: string; comando?: string; incierto?: true }, rutas: string[], detalle: string, responde: (si: boolean) => void) => {
    const id = nuevoId('p')
    pendientes.set(id, responde)
    o.alSalir({ ev: { tipo: 'permiso', id, ...f, detalle: muestra(id, detalle), rutas } })
  }
  const adentro = (c: CambioCodex) => cambioTranquilo(o.dir, [c.path, ...(c.kind?.move_path ? [c.kind.move_path] : [])], relDe)
  const pide = (q: Pedido) => {
    const p = q.params
    const decide = (si: boolean) => cliente.contesta(q.id, { decision: si ? 'accept' : 'decline' })
    if (q.method === 'item/commandExecution/requestApproval') {
      const comando = String(p.command ?? '')
      // va entero, con todo lo que pide además del comando
      const extra = { ...(p.cwd && p.cwd !== o.dir ? { cwd: p.cwd } : {}), ...(p.networkApprovalContext ? { networkApprovalContext: p.networkApprovalContext } : {}), ...(p.additionalPermissions ? { additionalPermissions: p.additionalPermissions } : {}), ...(p.kind && p.kind !== 'command' ? { kind: p.kind } : {}) }
      if (!comando && !Object.keys(extra).length) return decide(false)
      // (sin encierro no: ahí «leer» alcanza todo el computador)
      if (!Object.keys(extra).length && !process.env.PUZEL_SIN_ENCIERRO && soloMira(comando)) return decide(true)
      return pregunto({ ...frases(pregunta, 'bash', { command: sinCarpeta(o.dir, deAdentro(comando)) }, o.dir), comando: deAdentro(comando), ...(!comando || Object.keys(extra).length ? { incierto: true as const } : {}) }, [], [comando, Object.keys(extra).length ? JSON.stringify(extra, null, 2) : ''].filter(Boolean).join('\n\n'), decide)
    }
    if (q.method === 'item/fileChange/requestApproval') {
      const cs = lector.propuesta(p.itemId)
      // no se puede permitir lo que no se puede mostrar
      if (!cs?.length) return decide(false)
      if (o.permisos !== 'preguntar' && !p.grantRoot && cs.every(adentro)) return decide(true)
      const uno = cs.length === 1 ? cs[0]! : null
      const detalle = cs.map((c) => [`${relDe(o.dir, c.path) || c.path}${c.kind?.move_path ? ` → ${relDe(o.dir, c.kind.move_path) || c.kind.move_path}` : ''}`, suParche(c)].filter(Boolean).join('\n')).join('\n\n')
      return pregunto({ ...frases(pregunta, uno?.kind?.type === 'add' ? 'write' : 'edit', uno ? { file_path: uno.path } : {}, o.dir), ...(p.grantRoot ? { incierto: true as const } : {}) }, cs.flatMap((c) => [c.path, ...(c.kind?.move_path ? [c.kind.move_path] : [])]), detalle + (p.grantRoot ? `\n\ngrantRoot: ${p.grantRoot}` : ''), decide)
    }
    if (q.method === 'mcpServer/elicitation/request') return cliente.contesta(q.id, { action: 'decline', content: null, _meta: null })
    cliente.rechaza(q.id)
  }
  const renueva = async (q: Pedido) => {
    try {
      const x = paraAdentro(await entradaCodex(true))
      if (x.type !== 'chatgptAuthTokens') throw new Error()
      claves.push(...clavesCodex())
      cliente.contesta(q.id, { accessToken: x.accessToken, chatgptAccountId: x.chatgptAccountId, chatgptPlanType: x.chatgptPlanType })
    } catch {
      sinPase = true
      cliente.rechaza(q.id)
    }
  }
  // en orden: mirar los archivos toma tiempo, y el fin no puede adelantarse a los cambios
  let cola = Promise.resolve()
  const enFila = (f: () => unknown) => void (cola = cola.then(f).then(() => {}, () => {}))
  const cliente = new ClienteCodex(h, {
    alAvisar: (m, p) => enFila(() => avisa(m, p)),
    alPedir: (q) => (q.method === 'account/chatgptAuthTokens/refresh' ? void renueva(q) : enFila(() => pide(q))),
  })
  const olvida = vigilar(h, e, { ...o, alCerrar: (c) => enFila(() => o.alCerrar(sinRuido(c))) }, () => {})
  const bien = async <T,>(f: () => Promise<T>): Promise<T> => {
    try {
      return await f()
    } catch (x) {
      throw new Error(enClaro(x))
    }
  }

  const politica = { approvalPolicy: o.permisos === 'todo' ? 'never' : 'untrusted', approvalsReviewer: 'user' }
  const mcp = (x: { command: string; args: string[] }) => ({ ...x, tool_timeout_sec: 600, default_tools_approval_mode: 'approve', env_vars: ['PUZEL_ROOT', 'PLAYWRIGHT_BROWSERS_PATH', 'npm_config_cache', 'HTTPS_PROXY', 'https_proxy', 'HTTP_PROXY', 'http_proxy', 'NO_PROXY', 'no_proxy', 'NODE_USE_ENV_PROXY'] })
  // con el correo a mano, sin su búsqueda web: abre páginas desde los servidores de OpenAI, donde Puzel no puede preguntar
  const servidores = { ...(o.mcp?.length && o.permisos === 'todo' ? { puzel: mcp({ command: o.mcp[0]!, args: o.mcp.slice(1) }) } : {}), ...(o.servicios ? { servicios: mcp(o.servicios.mcp) } : {}) }
  const hilo = { cwd: o.dir, model: o.modelo, ...politica, developerInstructions: o.instruye, ...(Object.keys(servidores).length || o.cuidado ? { config: { ...(Object.keys(servidores).length ? { mcp_servers: servidores } : {}), ...(o.cuidado ? { web_search: 'disabled' } : {}) } } : {}) }
  try {
    await bien(async () => {
      await cliente.saluda()
      await cliente.pide('account/login/start', entrada)
      const t = (o.sesion && (await cliente.pide('thread/resume', { threadId: o.sesion, ...hilo }).catch(() => null))) || (await cliente.pide('thread/start', hilo))
      lector.sesion = String(t?.thread?.id ?? '')
      if (!lector.sesion) throw new Error(tr('chat.codex.no_responde'))
    })
  } catch (x) {
    matar(h)
    throw x
  }
  o.alSalir({ sesion: lector.sesion })
  return {
    async enviar(texto, imagenes) {
      if (enCurso) {
        // quedó algo del mensaje anterior: se detiene, y el nuevo espera
        await cliente.pide('turn/interrupt', { threadId: lector.sesion, turnId: lector.turno }, 10_000).catch(() => {})
        const paro = await Promise.race([enCurso.then(() => true), new Promise<boolean>((ok) => setTimeout(() => ok(false), 10_000).unref())])
        if (!paro) throw new Error(tr('chat.codex.no_responde'))
      }
      registro = ''
      sinPase = false
      olvida()
      await foto.toma()
      const input = [{ type: 'text', text: texto, text_elements: [] }, ...imagenes.map((i) => ({ type: 'image', url: `data:${i.mime};base64,${i.datos}` }))]
      await bien(() => cliente.pide('turn/start', { threadId: lector.sesion, input, model: o.modelo, ...politica, sandboxPolicy: CAJA }))
    },
    permiso(id, si) {
      const responde = pendientes.get(id)
      pendientes.delete(id)
      responde?.(largos.delete(id) ? false : si)
    },
    cerrar: () => matar(h),
  }
}
