/**
 * El chat con la IA a la derecha de «Archivos», como en Codex o Claude Desktop. Por dentro usa los programas de verdad
 * (Claude Code, OpenCode o Codex) encerrados en la carpeta de la app, y traduce lo que cuentan a un formato común:
 * texto, pasos («Leí page.tsx»), cambios con su diff, permisos, fin y errores. Ver docs/chat-ia.md.
 *
 * Lo que escribe la IA no es de fiar: los archivos que dice haber cambiado se leen con safeTarget (nada fuera de la app
 * ni a través de enlaces), y la carpeta donde el programa guarda sus conversaciones nunca se lee de este lado.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { createInterface } from 'node:readline'
import { abiertaDe, carpetaDe, conversacionDe } from './abiertas'
import { safeTarget } from './add'
import { esDireccion, sinOcultas } from './correo'
import { deBorrador } from './correo-herramientas'
import { cambioTranquilo } from './delicados'
import { encerrarAgente, sinEncerrar, type Cuidado, type Encerrado } from './encierro-agente'
import { esLocal, iaLocalDe, type IaPreparada } from './ia-local'
import { misReglasPara, NoSeGuarda } from './mis-reglas/datos'
import { abrirCodex } from './chat-codex'
import { cobroDe, pagaPorUso, QUE_ES_EL_COBRO } from './gasto'
import { t as tr } from './idioma'
import type { AgentName } from './open'
import { hayAbiertos, leyoCorreo } from './correo-leido'
import type { Borrador } from './lecturas'
import type { Servicios } from './puente-servicios'
import { cuentasDe } from './servicios-cuentas'
import type { Taller } from './taller'
import { elFinal, explicarFalla, sinSecretos } from './falla-asistente'
import { Aviso, entornoAgente, limiteAgotado } from './taller'

// ---------- formato común ----------

export type Permisos = 'preguntar' | 'cambios' | 'todo'
export type Adjunto =
  | { tipo: 'archivo'; ruta: string }
  | { tipo: 'renglones'; ruta: string; desde: number; hasta: number; texto: string }
  | { tipo: 'imagen'; nombre: string; mime: string; datos: string; mini?: string }
type Cuerpo =
  | { tipo: 'usuario'; texto: string; adjuntos: { tipo: string; nombre: string; /** la imagen en chico (data:), para verla en el chat */ mini?: string }[] }
  | { tipo: 'texto'; id: string; texto: string }
  | { tipo: 'paso'; id: string; frase: string; /** la frase sin acortar, si se acortó: para tapar claves hay que verlas enteras */ entera?: string; detalle?: string; estado: 'andando' | 'listo' | 'fallo' }
  | { tipo: 'cambio'; id: string; archivo: string; diff: string; mas: number; menos: number; nuevo: boolean; deshacible: boolean; deshecho?: boolean }
  | { tipo: 'permiso'; id: string; frase: string; entera?: string; detalle: string; /** todos los archivos que toca, si es sobre archivos */ rutas?: string[]; /** si es un comando, entero */ comando?: string; /** no se sabe todo lo que hace: falta el comando o el cambio, corre en otra carpeta o pide algo más */ incierto?: true; respuesta?: 'si' | 'no' }
  | { tipo: 'fin'; archivos: string[]; costo: number; segundos: number; detenido?: boolean }
  | { tipo: 'error'; texto: string }
export type Evento = Cuerpo & { n: number; turno: number }
export interface Conversacion {
  id: string
  titulo: string
  agente: AgentName
  modelo: string
  permisos: Permisos
  creado: string
  cambiado: string
  /** id de la conversación dentro del programa (para seguirla, también desde la terminal) */
  sesion: string
  /** aquí la IA pudo leer una cuenta de la persona: aunque se quite la marca de la app, lo leído sigue en la conversación */
  leyo?: boolean
  costo: number
  turno: number
  n: number
  eventos: Evento[]
  /** alguna vez habló aquí una IA de este computador, o una con acceso al correo o Notion: el celular no muestra nada (celular/reservada.ts) */
  local?: true
  cuentas?: true
}
export interface Ganchos {
  /** antes de cada mensaje (puntos de regreso, vigía). Si lanza un Aviso, el mensaje no se envía */
  antesDeMensaje?: (id: string) => unknown
  /** al terminar cada mensaje, también si se detuvo o falló */
  despuesDeMensaje?: (id: string, r: { archivos: string[]; costo: number }) => unknown
  /** tope de gasto: se pregunta antes de cada mensaje y cada vez que suma costo (los gratis no se cortan) */
  puedeGastar?: (id: string) => boolean
  anotarGasto?: (id: string, usd: number) => void
  /** comando del servidor MCP de Puzel; sin él, la IA trabaja solo con sus herramientas */
  mcp?: string[]
  /** cuánto queda abierto el programa sin mensajes (ms) */
  reposo?: number
  /** sin señales del programa durante un turno: se detiene (ms) */
  silencio?: number
}

const PIDE = 'Responde en el idioma en que te escriben, con palabras simples y sin jerga: la persona no programa. Explica en una o dos frases qué cambiaste y por qué.'
/** Qué hay en el menú de Puzel, con los nombres que ve la persona en su idioma: la IA puede mandarla al lugar correcto.
 *  `suya`: una carpeta que ella abrió; su menú trae menos secciones (Marco.tsx). */
export function menuParaIa(suya = false): string {
  const m = (k: string) => `«${tr(k)}»`
  const M = (k: string) => m(`pantalla-marco.menu.${k}`)
  return `Conversas dentro de Puzel, al lado de la app de la persona. Puzel tiene además estas secciones en su menú: ${[
    !suya && `${M('terminar')} (lo que le falta a la app y cómo ponerla en internet)`,
    `${M('revisar')} (comprueba reglas de calidad y las reglas propias de la persona)`,
    `${M('ciberseguridad')} (busca fallas de seguridad en una copia)`,
    !suya && `${m('pantalla-equipo.titulo')} (un trabajo largo entre dos IA: si a una se le acaba el cupo, sigue la otra)`,
    `${M('notas')} (recordatorios de la persona)`,
    `${suya ? '' : `${M('mapa_piezas')} y `}${M('arquitectura')} (cómo está armada la app)`,
    `${m('pantalla-marco.riel.piezas')} (biblioteca de componentes)`,
    `${M('disenar')} (armar una página arrastrando)`,
    `${M('hechas')} (partir de una app que ya existe)`,
    `${m('tienda.menu')} (pagos, correos, envíos y otros servicios)`,
    `${M('conectar')} (cuentas de las IA y de los servicios para publicar)`,
    `${M('ajustes')}`,
  ].filter(Boolean).join('; ')}. Si te preguntan dónde se hace algo, o conviene hacerlo ahí, nombra la sección. Tú no puedes abrirlas ni ver lo que muestran: no digas que lo hiciste. Lo que puedas resolver aquí, resuélvelo aquí.`
}
const CONFIG = ['opencode.json', 'opencode.jsonc', '.opencode', '.mcp.json', '.claude', 'CLAUDE.md', '.codex', 'AGENTS.md']
const CONVERSA = { claude: '.claude/projects', opencode: '.local/share/opencode', codex: '.codex/sessions' } as const
const ENTERA = 4000
export const corto = (s: unknown, n: number) => {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim()
  return t.length > n ? `${t.slice(0, n - 1)}…` : t
}
/** como corto, pero respeta los renglones (diffs, salidas de comandos) */
/** Lo que no cabe entero en la pregunta no se puede permitir: se rechaza aunque digan que sí. */
const MOSTRABLE = 60_000
export const largos = new Set<string>()
export const muestra = (id: string, t: string) => (t.length > MOSTRABLE ? (largos.add(id), `${t.slice(0, 2000)}\n…\n${tr('chat.muestra.demasiado_largo')}`) : t)
export const recorte = (s: unknown, n: number) => {
  const t = String(s ?? '').trim()
  return t.length > n ? `${t.slice(0, n - 1)}…` : t
}
export const nuevoId = (p: string) => `${p}${randomBytes(6).toString('hex')}`

/** Ruta que da la IA → relativa a la app (o '' si está fuera). */
export function relDe(dir: string, f: unknown): string {
  const s = String(f ?? '')
  if (!s) return ''
  const r = isAbsolute(s) ? relative(dir, s) : s
  return !r || r.startsWith('..') || isAbsolute(r) ? '' : r.split(sep).join('/')
}

/**
 * Para quién es un borrador, también las copias ocultas: no siempre se pregunta, pero siempre se dice. Vale lo que el puente
 * dice que guardó; mientras no termina, lo que pidió la IA con la misma limpieza que le hace el puente.
 */
function paraQuien(pedido: Record<string, unknown>, dijo: string): string {
  const e = sinOcultas(pedido) as Record<string, unknown>
  const lista = (k: string) => (Array.isArray(e[k]) ? e[k] : e[k] === undefined || e[k] === null || e[k] === '' ? [] : [e[k]]).map((x) => (esDireccion(x) ? x : tr('chat-pasos.no_reconocida')))
  const { para, cco } = deBorrador(dijo) ?? { para: [...lista('para'), ...lista('cc')], cco: lista('cco') }
  return [para.join(', '), cco.length ? tr('chat-pasos.copia_oculta', { x: cco.join(', ') }) : ''].filter(Boolean).join(' · ') || tr('chat-pasos.nadie')
}
export interface ComoFrase {
  /** sin acortar */
  entera?: boolean
  /** lo que contestó la herramienta, si ya terminó */
  dijo?: string
}
/** Qué hace una herramienta, en palabras: la clave (chat-pasos.hizo.<que> y chat-pasos.puedo.<que>) y sobre qué. */
function accionDe(nombre: string, e: Record<string, unknown>, dir: string, { entera, dijo = '' }: ComoFrase = {}): { que: string; x: string } {
  const corto = entera ? (s: unknown) => acortar(s, ENTERA) : acortar
  const n = nombre.toLowerCase().replace(/^mcp__\w+__/, '')
  const crudo = e.file_path ?? e.filePath ?? e.path ?? e.notebook_path
  // la carpeta entera no se muestra con su ruta completa (la de la persona): se dice «la carpeta de tu app»
  const esLaCarpeta = typeof crudo === 'string' && (crudo === '.' || (isAbsolute(crudo) && relative(dir, crudo) === ''))
  const delCorreo = /(?:^|_)correo_[a-z0-9]+__(buscar|leer|guardar_adjunto|borrador|enviar)$/.exec(nombre.toLowerCase())?.[1]
  if (delCorreo) return { que: `correo_${delCorreo}`, x: delCorreo === 'borrador' ? paraQuien(e, dijo) : '' }
  if (/(?:^|_)notion_[a-z0-9]+__[\w-]+$/.test(nombre.toLowerCase())) return { que: 'notion', x: '' }
  const deGoogle = /(?:^|_)google_[a-z0-9]+__(correo_(?:buscar|leer|borrador|enviar)|agenda_(?:ver|crear)|drive_(?:buscar|leer|guardar)|planilla_(?:leer|escribir))$/.exec(nombre.toLowerCase())?.[1]
  if (deGoogle) return { que: deGoogle, x: deGoogle === 'correo_borrador' ? paraQuien(e, dijo) : '' }
  const archivo = esLaCarpeta ? tr('chat-pasos.la_carpeta') : relDe(dir, crudo) || corto(crudo ?? '', 60)
  if (n === 'read') return { que: 'leer', x: archivo || tr('chat-pasos.un_archivo') }
  if (n === 'grep') return { que: 'buscar', x: corto(e.pattern, 50) }
  if (n === 'glob' || n === 'list' || n === 'ls') return e.pattern ? { que: 'buscar_archivos', x: corto(e.pattern, 50) } : { que: 'ver_archivos', x: '' }
  if (n === 'bash') return { que: 'correr', x: corto(e.command, 80) }
  if (n === 'write') return { que: 'escribir', x: archivo }
  if (/^(edit|multiedit|patch|apply_patch)$/.test(n)) return { que: 'cambiar', x: archivo || tr('chat-pasos.archivos') }
  if (n === 'webfetch') return { que: 'pagina', x: corto(e.url, 60) }
  if (n === 'websearch') return { que: 'internet', x: corto(e.query, 50) }
  if (n === 'task') return { que: 'ayuda', x: '' }
  if (n === 'todowrite' || n === 'todoread') return { que: 'anotar', x: '' }
  return { que: 'usar', x: nombre }
}
const acortar = corto
/** `entera` solo si la frase quedó acortada. */
export const conEntera = (corta: string, entera: string) => (corta === entera ? {} : { entera })
/** Una herramienta → frase para cualquiera: «Cambié page.tsx». */
export function frase(nombre: string, e: Record<string, unknown>, dir: string, o: ComoFrase = {}): string {
  const { que, x } = accionDe(nombre, e, dir, o)
  return tr(`chat-pasos.hizo.${que}`, { x })
}
/** La misma, como permiso: «¿Puedo cambiar page.tsx?» */
export function pregunta(nombre: string, e: Record<string, unknown>, dir: string, o: ComoFrase = {}): string {
  const { que, x } = accionDe(nombre, e, dir, o)
  return tr(`chat-pasos.puedo.${que}`, { x })
}
/** La frase como se ve y, si se acortó, también entera. */
export function frases(f: typeof frase, nombre: string, e: Record<string, unknown>, dir: string, dijo = '') {
  const corta = f(nombre, e, dir, { dijo })
  return { frase: corta, ...conEntera(corta, f(nombre, e, dir, { dijo, entera: true })) }
}
/** Letras de un cambio que se guardan para mostrar: un solo renglón puede medir varios megas. */
const MAX_DIFF = 60_000
/** Hunks de un parche unificado (sin cabeceras) y cuántos renglones suma y quita. */
export function hunks(patch: string): { diff: string; mas: number; menos: number } {
  const ls = patch.split('\n')
  const i = ls.findIndex((l) => l.startsWith('@@'))
  const cuerpo = i < 0 ? [] : ls.slice(i).filter((l) => l !== '')
  const diff = cuerpo.slice(0, 400).join('\n')
  return { diff: diff.length > MAX_DIFF ? `${diff.slice(0, MAX_DIFF)}…` : diff, mas: cuerpo.filter((l) => l.startsWith('+')).length, menos: cuerpo.filter((l) => l.startsWith('-')).length }
}
/** Desde el archivo de ahora y su parche, cómo era antes. null si no calza. */
export function revertir(despues: string, patch: string): string | null {
  const lineas = despues.split('\n')
  const hs: { desde: number; viejo: string[]; nuevo: string[] }[] = []
  let h: (typeof hs)[number] | null = null
  let sinFinViejo = false
  let ultimo = ''
  for (const l of patch.split('\n')) {
    const m = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l)
    if (m) hs.push((h = { desde: Number(m[1]), viejo: [], nuevo: [] }))
    else if (h && l.startsWith('\\')) sinFinViejo ||= ultimo === '-' || ultimo === ' '
    else if (h && (l.startsWith(' ') || l.startsWith('-') || l.startsWith('+'))) {
      ultimo = l[0]!
      if (l[0] !== '+') h.viejo.push(l.slice(1))
      if (l[0] !== '-') h.nuevo.push(l.slice(1))
    }
  }
  if (!hs.length) return null
  for (const x of [...hs].reverse()) {
    const i = Math.max(0, x.nuevo.length ? x.desde - 1 : x.desde)
    if (x.nuevo.some((l, k) => lineas[i + k] !== l)) return null
    lineas.splice(i, x.nuevo.length, ...x.viejo)
  }
  let t = lineas.join('\n')
  if (sinFinViejo && t.endsWith('\n')) t = t.slice(0, -1)
  return t
}
const deParche = (sp: unknown): string =>
  Array.isArray(sp) ? sp.map((x: any) => [`@@ -${x.oldStart},${x.oldLines} +${x.newStart},${x.newLines} @@`, ...(Array.isArray(x.lines) ? x.lines : [])].join('\n')).join('\n') : ''

/** Lo que entrega un lector: eventos (sin número) y datos para la conversación. */
export interface Salida {
  ev?: Cuerpo
  sesion?: string
  costo?: number
  fin?: boolean
  error?: string
  /** la referencia del error en los registros de OpenCode */
  ref?: string
  /** un cambio de archivo que hay que leer del disco */
  cambio?: { id: string; archivo: string; patch: string; antes?: string | null; despues?: string | null; sinVuelta?: boolean }
  /** cambió, pero no se puede mostrar (no es texto o es muy grande): igual cuenta */
  toca?: string
  /** OpenCode va a insistir solo: cuántas veces van, por qué, cuánto falta (ms) y si es porque se acabó el uso */
  insiste?: { veces: number; dice: string; falta: number; agotado: boolean }
  /** listo para recibir mensajes (OpenCode) */
  listo?: boolean
}

/** Claude Code con --output-format stream-json. Un lector por proceso: el costo se acumula dentro del proceso. */
export class LectorClaude {
  sesion = ''
  private total = 0
  private conDeltas = new Set<string>()
  private actual = ''
  private usos = new Map<string, { nombre: string; entrada: Record<string, unknown> }>()
  /** la consola de Claude Code recuerda en qué carpeta quedó: después de un «cd» no se sabe dónde corre lo que sigue */
  private otraCarpeta = false
  constructor(private dir: string) {}
  leer(linea: string): Salida[] {
    let e: any
    try {
      e = JSON.parse(linea)
    } catch {
      return []
    }
    if (!e || typeof e !== 'object') return []
    const r: Salida[] = []
    if (e.type === 'system' && e.subtype === 'init' && typeof e.session_id === 'string') r.push({ sesion: (this.sesion = e.session_id) })
    if (e.type === 'stream_event') {
      const s = e.event ?? {}
      if (s.type === 'message_start') this.actual = String(s.message?.id ?? '')
      if (s.type === 'content_block_delta' && s.delta?.type === 'text_delta' && this.actual) {
        this.conDeltas.add(this.actual)
        r.push({ ev: { tipo: 'texto', id: `${this.actual}:${s.index ?? 0}`, texto: String(s.delta.text ?? '') } })
      }
    }
    if (e.type === 'assistant') {
      const mid = String(e.message?.id ?? '')
      for (const [i, b] of (Array.isArray(e.message?.content) ? e.message.content : []).entries()) {
        if (b?.type === 'text' && !this.conDeltas.has(mid) && b.text) r.push({ ev: { tipo: 'texto', id: `${mid}:${i}`, texto: String(b.text) } })
        if (b?.type === 'tool_use') {
          const entrada = b.input && typeof b.input === 'object' ? b.input : {}
          this.usos.set(String(b.id), { nombre: String(b.name), entrada })
          if (b.name === 'Bash' && /\b(cd|pushd|popd|chdir)\b/.test(String((entrada as Record<string, unknown>).command ?? '').replace(/["'\\]/g, ''))) this.otraCarpeta = true
          r.push({ ev: { tipo: 'paso', id: String(b.id), ...frases(frase, String(b.name), entrada, this.dir), estado: 'andando' } })
        }
      }
    }
    if (e.type === 'user') {
      for (const b of Array.isArray(e.message?.content) ? e.message.content : []) {
        if (b?.type !== 'tool_result') continue
        const id = String(b.tool_use_id)
        const u = this.usos.get(id)
        if (!u) continue
        const salida = typeof b.content === 'string' ? b.content : Array.isArray(b.content) ? b.content.map((x: any) => x?.text ?? '').join('\n') : ''
        r.push({ ev: { tipo: 'paso', id, ...frases(frase, u.nombre, u.entrada, this.dir, salida), detalle: recorte(salida, 2000) || undefined, estado: b.is_error ? 'fallo' : 'listo' } })
        const t = e.tool_use_result
        if (!b.is_error && t && typeof t === 'object' && /^(Edit|Write|MultiEdit)$/.test(u.nombre)) {
          const archivo = String(t.filePath ?? u.entrada.file_path ?? '')
          const original = typeof t.originalFile === 'string' ? t.originalFile : null
          let patch = deParche(t.structuredPatch)
          if (!patch && original === null && typeof t.content === 'string') {
            const ls = t.content.split('\n')
            patch = [`@@ -0,0 +1,${ls.length} @@`, ...ls.map((l: string) => `+${l}`)].join('\n')
          }
          r.push({ cambio: { id: `c${id}`, archivo, patch, antes: original } })
        }
      }
    }
    if (e.type === 'control_request' && e.request?.subtype === 'can_use_tool') {
      const q = e.request
      const entrada = q.input ?? {}
      const que = String(q.tool_name ?? '')
      // se muestra entero lo que va a correr: todo lo que trae, sin recortar ni juntar renglones
      const { command, description, old_string, new_string, content, ...resto } = entrada as Record<string, unknown>
      const extra = Object.keys(resto).length ? `\n\n${JSON.stringify(resto, null, 2)}` : ''
      const detalle = (que === 'Bash' ? String(command ?? '') : que === 'Edit' ? `- ${String(old_string ?? '')}\n+ ${String(new_string ?? '')}` : que === 'Write' ? String(content ?? '') : JSON.stringify({ command, old_string, new_string, content }, null, 2)) + extra
      void description
      r.push({ ev: { tipo: 'permiso', id: String(e.request_id), ...frases(pregunta, que, entrada, this.dir), detalle: muestra(String(e.request_id), detalle), rutas: /^(Edit|Write|MultiEdit|NotebookEdit|Read|Glob|Grep)$/.test(que) ? [entrada.file_path, entrada.path, entrada.notebook_path].filter((x): x is string => typeof x === 'string') : [], ...(que === 'Bash' ? { comando: String(command ?? '') } : {}), ...(que === 'Bash' && (typeof command !== 'string' || this.otraCarpeta || Object.keys(resto).some((k) => k !== 'timeout')) ? { incierto: true as const } : {}) } })
    }
    if (e.type === 'result') {
      const total = Number(e.total_cost_usd) || 0
      const mas = Math.max(0, total - this.total)
      this.total = Math.max(this.total, total)
      if (e.is_error) r.push({ error: corto(e.result ?? e.subtype, 300) })
      r.push({ costo: mas, fin: true })
    }
    return r
  }
}

/** Cuántas veces se deja insistir a OpenCode (la sexta llega cerca del minuto), y cuánto puede pedir esperar el servicio. */
const MAX_INSISTE = 6
const ESPERA_INSISTE = 2 * 60_000
/** Eventos de `opencode serve` (los manda el puente). */
export class LectorOpencode {
  sesion = ''
  private roles = new Map<string, string>()
  private partes = new Map<string, { tipo: string; emitido: number }>()
  private costos = new Map<string, number>()
  /** cada comando con su carpeta ('' si no dice), por mensaje y llamada: OpenCode 1.18.35 no pone la carpeta en el permiso */
  private comandos = new Map<string, { comando: string; carpeta: string }>()
  private ocupado = false
  private terminado = false
  constructor(private dir: string) {}
  /** cada mensaje nuevo vuelve a esperar a que la sesión trabaje */
  empezar() {
    this.ocupado = false
    this.terminado = false
  }
  leer(e: any): Salida[] {
    if (!e || typeof e !== 'object') return []
    const p = e.properties ?? {}
    if (e.type === 'server.connected') return [{ listo: true }]
    const ses = p.sessionID ?? p.info?.sessionID ?? p.part?.sessionID
    if (!this.sesion || ses !== this.sesion) return []
    const r: Salida[] = []
    if (e.type === 'message.updated') {
      const i = p.info ?? {}
      this.roles.set(String(i.id), String(i.role))
      if (i.role === 'assistant') {
        this.ocupado = true
        const c = Number(i.cost) || 0
        const mas = c - (this.costos.get(i.id) ?? 0)
        if (mas > 0) (this.costos.set(i.id, c), r.push({ costo: mas }))
        if (i.error) r.push({ error: corto(i.error.data?.message ?? i.error.name, 300) })
      }
    }
    if (e.type === 'session.status' && p.status?.type === 'busy') this.ocupado = true
    if (e.type === 'session.status' && p.status?.type === 'retry') {
      const s = p.status
      const dice = corto(s.message, 300)
      // `action` viene solo cuando se acabó el uso, gratis o del plan
      r.push({ insiste: { veces: Number(s.attempt) || 1, dice, falta: Math.max(0, (Number(s.next) || 0) - Date.now()), agotado: /_limit$/.test(String(s.action?.reason ?? '')) || limiteAgotado(dice) } })
    }
    if (e.type === 'message.part.updated') {
      const x = p.part ?? {}
      if (this.roles.get(String(x.messageID)) !== 'assistant') return r
      const pt = this.partes.get(x.id) ?? { tipo: String(x.type), emitido: 0 }
      this.partes.set(x.id, pt)
      if (x.type === 'text' && typeof x.text === 'string' && x.text.length > pt.emitido) {
        r.push({ ev: { tipo: 'texto', id: x.id, texto: x.text.slice(pt.emitido) } })
        pt.emitido = x.text.length
      }
      if (x.type === 'tool') {
        const id = String(x.callID ?? x.id)
        const s = x.state ?? {}
        const entrada = s.input && typeof s.input === 'object' ? s.input : {}
        const f = frases(frase, String(x.tool), entrada, this.dir, s.status === 'completed' ? String(s.output ?? '') : '')
        if (x.tool === 'bash' && typeof s.input?.command === 'string') this.comandos.set(`${x.messageID} ${id}`, { comando: s.input.command, carpeta: String(s.input.workdir ?? '') })
        if (s.status === 'running') r.push({ ev: { tipo: 'paso', id, ...f, estado: 'andando' } })
        if (s.status === 'error') r.push({ ev: { tipo: 'paso', id, ...f, detalle: recorte(s.error, 2000), estado: 'fallo' } })
        if (s.status === 'completed') {
          r.push({ ev: { tipo: 'paso', id, ...f, detalle: recorte(s.output, 2000) || undefined, estado: 'listo' } })
          const m = s.metadata ?? {}
          if (/^(edit|write|patch|apply_patch|multiedit)$/.test(String(x.tool))) {
            const archivo = String(m.filediff?.file ?? entrada.filePath ?? m.filepath ?? '')
            const patch = String(m.filediff?.patch ?? m.diff ?? '')
            if (archivo) r.push({ cambio: { id: `c${id}`, archivo, patch, ...(x.tool === 'write' && m.exists === false ? { antes: null } : {}) } })
          }
        }
      }
    }
    if (e.type === 'message.part.delta' && p.field === 'text') {
      const pt = this.partes.get(p.partID)
      if (pt?.tipo === 'text' && typeof p.delta === 'string') {
        pt.emitido += p.delta.length
        r.push({ ev: { tipo: 'texto', id: p.partID, texto: p.delta } })
      }
    }
    if (e.type === 'permission.asked') {
      const m = p.metadata ?? {}
      const que = String(p.permission)
      const donde = (Array.isArray(p.patterns) ? p.patterns : []).join(' ')
      // la herramienta que pide este permiso, y no otra: mismo mensaje y misma llamada
      const llamada = que === 'bash' && p.tool?.callID !== undefined ? this.comandos.get(`${p.tool.messageID} ${p.tool.callID}`) : undefined
      const orden = typeof m.command === 'string' ? m.command : llamada?.comando
      const comando = orden ?? donde
      const carpeta = m.workdir ?? m.cwd ?? (p.tool?.callID === undefined ? '' : llamada?.carpeta)
      // «undefined»: hay una llamada, pero no se alcanzó a saber dónde corre
      const enOtra = carpeta === undefined || (!!carpeta && resolve(this.dir, String(carpeta)) !== resolve(this.dir))
      const incierto = que === 'bash' ? orden === undefined || (!!llamada && llamada.comando !== orden) || enOtra : que === 'edit' && typeof m.diff !== 'string'
      const f = que === 'edit' ? tr('chat-pasos.puedo.cambiar', { x: relDe(this.dir, m.filepath) || donde }) : que === 'bash' ? tr('chat-pasos.puedo.correr', { x: corto(comando, 80) }) : que === 'webfetch' ? tr('chat-pasos.puedo.una_pagina') : tr('chat-pasos.puedo.usar', { x: que })
      r.push({ ev: { tipo: 'permiso', id: String(p.id), frase: f, ...(que === 'bash' ? conEntera(f, tr('chat-pasos.puedo.correr', { x: corto(comando, ENTERA) })) : {}), detalle: muestra(String(p.id), que === 'bash' ? `${comando}${enOtra && carpeta ? `\n\n${tr('chat-pasos.en_carpeta', { x: relDe(this.dir, carpeta) || String(carpeta) })}` : ''}` : String(m.diff ?? m.command ?? donde)), rutas: /^(edit|read|write|list|glob|grep)$/.test(que) ? [...rutasDe(m), ...(Array.isArray(p.patterns) ? p.patterns.map(String) : [])].filter(Boolean) : [], ...(que === 'bash' ? { comando } : {}), ...(incierto ? { incierto: true as const } : {}) } })
    }
    if (e.type === 'session.error') r.push({ error: corto(p.error?.data?.message ?? p.error?.name ?? tr('chat.error.ia_problema'), 300), ...(p.error?.data?.ref ? { ref: String(p.error.data.ref) } : {}) })
    if ((e.type === 'session.idle' || (e.type === 'session.status' && p.status?.type === 'idle')) && this.ocupado && !this.terminado) {
      this.terminado = true
      r.push({ fin: true })
    }
    return r
  }
}

/**
 * Corre dentro del encierro, junto a `opencode serve` (su red es propia: desde afuera no se llega al puerto).
 * Pasa pedidos y eventos por stdin/stdout, un JSON por renglón.
 */
export const PUENTE = String.raw`
const { spawn } = require('node:child_process')
const rl = require('node:readline')
const [exe, ...args] = process.argv.slice(1)
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n')
const h = spawn(exe, args, { stdio: ['ignore', 'pipe', 'pipe'] })
let base = ''
let listo = false
const mira = (x) => { const m = /listening on (http:\/\/127\.0\.0\.1:\d+)/.exec(String(x)); if (m && !base) { base = m[1]; eventos() } }
h.stdout.on('data', mira)
h.stderr.on('data', (x) => { mira(x); process.stderr.write(x) })
h.on('exit', (c) => process.exit(c ?? 1))
function pedidos() {
  rl.createInterface({ input: process.stdin }).on('line', async (l) => {
    let q
    try { q = JSON.parse(l) } catch { return }
    try {
      const r = await fetch(base + q.p, { method: q.m, headers: { 'content-type': 'application/json' }, body: q.b === undefined ? undefined : JSON.stringify(q.b) })
      const t = await r.text()
      let b = null
      try { b = JSON.parse(t) } catch {}
      out({ r: q.r, s: r.status, b })
    } catch (e) { out({ r: q.r, s: 0, b: String(e) }) }
  }).on('close', () => h.kill('SIGKILL'))
}
async function eventos() {
  for (;;) {
    try {
      const r = await fetch(base + '/event')
      const dec = new TextDecoder()
      let resto = ''
      for await (const c of r.body) {
        resto += dec.decode(c, { stream: true })
        const ps = resto.split('\n\n')
        resto = ps.pop()
        for (const p of ps) {
          const d = p.split('\n').filter((x) => x.startsWith('data:')).map((x) => x.slice(5)).join('')
          if (!d) continue
          let e
          try { e = JSON.parse(d) } catch { continue }
          out({ e })
          if (!listo && e.type === 'server.connected') { listo = true; pedidos() }
        }
      }
    } catch {}
    await new Promise((ok) => setTimeout(ok, 500))
  }
}
`
function conPuente(e: Encerrado): Encerrado {
  const i = e.args.findIndex((a) => a.endsWith('/salida.mjs'))
  if (i > 0) return { ...e, args: [...e.args.slice(0, i + 1), e.args[i - 1]!, '-e', PUENTE, ...e.args.slice(i + 1)] }
  if (e.cmd === 'opencode') return { ...e, cmd: process.execPath, args: ['-e', PUENTE, 'opencode', ...e.args] }
  const j = e.args.indexOf('opencode')
  return { ...e, args: [...e.args.slice(0, j), process.execPath, '-e', PUENTE, ...e.args.slice(j)] }
}

// ---------- el programa corriendo ----------

export interface Programa {
  enviar(texto: string, imagenes: { nombre: string; mime: string; datos: string }[]): Promise<void>
  permiso(id: string, si: boolean): void
  cerrar(): void
}
export interface Abrir {
  dir: string
  agente: AgentName
  modelo: string
  permisos: Permisos
  sesion: string
  guardada: string
  mcp?: string[]
  /** archivo de configuración de MCP de Puzel, fuera de la carpeta de la app */
  mcpConfig?: string
  /** el puente de servicios (cuentas de Vercel, Supabase…), si la app usa alguna: el MCP y su relevo en la red del encierro */
  servicios?: Servicios
  /** con una IA de este computador: por dónde llega a ella */
  local?: IaPreparada
  app: { raiz: string; id: string }
  /** la app puede leer el correo de la persona (o ya lo leyó): su salida a internet pregunta por cada sitio */
  cuidado?: Cuidado | null
  /** cada salida traducida; `cerrado` cuando el programa termina */
  alSalir: (s: Salida) => void
  alCerrar: (problema: string) => void
  /** cómo responde y las reglas que la persona escribió para la app */
  instruye: string
}
export const matar = (h: ChildProcess) => {
  if (!h.pid || h.exitCode !== null) return
  try {
    process.kill(-h.pid, 'SIGKILL')
  } catch {
    h.kill('SIGKILL')
  }
}
/** Dentro del encierro solo se ve la carpeta de la app y una carpeta personal nueva: la configuración de MCP va en esta. */
const mcpAdentro = (o: Abrir) => (!o.mcpConfig ? undefined : process.env.PUZEL_SIN_ENCIERRO ? o.mcpConfig : '/tmp/casa/puzel-mcp.json')
export async function lanzar(o: Abrir, args: string[], env: Record<string, string>): Promise<{ h: ChildProcess; e: Encerrado }> {
  const e0 = process.env.PUZEL_SIN_ENCIERRO
    ? sinEncerrar(o.agente, args, entornoAgente())
    : await encerrarAgente(o.dir, o.agente, o.agente === 'opencode' ? '' : o.modelo, args, { elegido: o.modelo, ...(o.local ? { local: o.local } : {}), conserva: { de: o.guardada, en: CONVERSA[o.agente] }, ...(o.servicios ? { enRed: o.servicios.enRed } : {}), app: o.app, cuidado: o.cuidado, ...(o.mcpConfig && o.agente === 'claude' ? { archivos: { 'puzel-mcp.json': readFileSync(o.mcpConfig, 'utf8') } } : {}) })
  const e = o.agente === 'opencode' ? conPuente(e0) : e0
  const h = spawn(e.cmd, e.args, { cwd: o.dir, detached: true, stdio: ['pipe', 'pipe', 'pipe'], env: { ...e.env, ...env, PWD: o.dir, PUZEL_ROOT: o.dir } })
  return { h, e }
}
/** Devuelve cómo olvidar lo dicho hasta ahora: un tropiezo de un mensaje anterior no explica el de este. */
export function vigilar(h: ChildProcess, e: Encerrado, o: Abrir, linea: (l: string) => void): () => void {
  let cola = ''
  createInterface({ input: h.stdout! }).on('line', linea)
  h.stderr!.on('data', (x) => (cola = `${cola}${String(x)}`.slice(-12_000)))
  h.stdin!.on('error', () => {})
  h.on('error', (x) => (cola += x.message))
  // sale de aquí ya sin claves: más allá nadie sabe cuáles se prestaron
  h.on('close', () => (e.limpiar(), o.alCerrar(sinSecretos(cola, e.claves).slice(-1500))))
  return () => void (cola = '')
}

/** Lo último que dijo el programa antes de cerrarse, sin claves ni rutas. */
const loUltimo = (cola: string, claves?: string[]) => explicarFalla({ error: '', registro: cola, claves }).detalle.split('\n').pop() ?? ''

async function abrirClaude(o: Abrir): Promise<Programa> {
  const lector = new LectorClaude(o.dir)
  // con el correo a mano, sin su búsqueda web: la hacen los servidores de Anthropic, donde Puzel no puede preguntar
  const busca = o.cuidado ? [] : ['WebSearch']
  const libres = [...(o.permisos === 'todo' ? ['Bash', 'WebFetch', ...busca, ...(o.mcp ? ['mcp__puzel'] : []), ...(o.servicios ? ['mcp__servicios'] : [])] : []), ...(o.servicios?.directas ?? []).map((x) => `mcp__servicios__${x}`)]
  const args = [
    '-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
    '--permission-prompt-tool', 'stdio', '--model', o.modelo, '--append-system-prompt', o.instruye,
    // en «cambios» también pregunta todo, y lo que no es delicado se contesta aquí mismo: con acceptEdits, un «cp» o un
    // «mv» de la consola pasarían sin preguntar
    '--permission-mode', o.permisos === 'todo' ? 'acceptEdits' : 'default',
    '--tools', ['Bash', 'Read', 'Write', 'Edit', 'Glob', 'Grep', 'WebFetch', ...busca, 'TodoWrite'].join(','),
    ...(libres.length ? ['--allowedTools', libres.join(',')] : []),
    // nada de lo que la carpeta trae para el asistente decide: ni sus MCP, ni sus permisos, ni sus agentes
    '--strict-mcp-config', ...(o.mcpConfig ? ['--mcp-config', mcpAdentro(o)!] : []), '--setting-sources', 'user',
    ...(o.sesion ? ['--resume', o.sesion] : []),
  ]
  const { h, e } = await lanzar(o, args, {})
  const escribir = (x: object) => h.stdin!.writable && h.stdin!.write(`${JSON.stringify(x)}\n`)
  const responde = (id: string, response: object) => escribir({ type: 'control_response', response: { subtype: 'success', request_id: id, response } })
  const pendientes = new Map<string, Record<string, unknown>>()
  vigilar(h, e, o, (l) => {
    for (const s of lector.leer(l)) {
      if (s.ev?.tipo === 'permiso') {
        try {
          const q = JSON.parse(l).request
          const entrada = q?.input ?? {}
          if (o.permisos === 'cambios' && /^(Edit|Write)$/.test(q?.tool_name) && cambioTranquilo(o.dir, [entrada.file_path], relDe)) {
            responde(s.ev.id, { behavior: 'allow', updatedInput: entrada })
            continue
          }
          pendientes.set(s.ev.id, entrada)
        } catch {}
      }
      o.alSalir(s)
    }
  })
  escribir({ type: 'control_request', request_id: nuevoId('ini'), request: { subtype: 'initialize' } })
  return {
    async enviar(texto, imagenes) {
      const content = [{ type: 'text', text: texto }, ...imagenes.map((i) => ({ type: 'image', source: { type: 'base64', media_type: i.mime, data: i.datos } }))]
      escribir({ type: 'user', message: { role: 'user', content } })
    },
    permiso(id, si) {
      const entrada = pendientes.get(id)
      if (!entrada) return
      pendientes.delete(id)
      if (largos.delete(id)) si = false
      responde(id, si ? { behavior: 'allow', updatedInput: entrada } : { behavior: 'deny', message: 'La persona dijo que no. Pregúntale qué prefiere.' })
    },
    cerrar: () => matar(h),
  }
}

/** Los archivos de un permiso de OpenCode: uno, o la lista de un parche con sus destinos. */
const rutasDe = (m: any): string[] => (Array.isArray(m?.files) ? m.files.flatMap((f: any) => [f?.filePath ?? '', ...(f?.movePath ? [f.movePath] : [])]) : m?.filepath ? [m.filepath] : [])

async function abrirOpencode(o: Abrir): Promise<Programa> {
  const lector = new LectorOpencode(o.dir)
  const modo = o.permisos === 'todo' ? 'allow' : 'ask'
  const permission = { external_directory: 'deny', edit: modo, bash: modo, webfetch: modo, ...(o.cuidado ? { websearch: 'deny' } : {}) }
  const { h, e } = await lanzar(o, ['serve', '--hostname', '127.0.0.1', '--port', '0', '--print-logs', '--log-level', 'ERROR'], {
    // el opencode.json de la carpeta no se lee: la configuración es solo la de Puzel
    OPENCODE_DISABLE_PROJECT_CONFIG: '1',
    OPENCODE_CONFIG_CONTENT: JSON.stringify({ ...o.local?.config, permission, mcp: { ...(o.mcp && o.permisos === 'todo' ? { puzel: { type: 'local', command: o.mcp, enabled: true, timeout: 600_000 } } : {}), ...(o.servicios ? { servicios: { type: 'local', command: [o.servicios.mcp.command, ...o.servicios.mcp.args], enabled: true, timeout: 600_000 } } : {}) } }),
  })
  const espera = new Map<number, (x: { s: number; b: any }) => void>()
  let n = 0
  let listo: () => void = () => {}
  let fallo: (x: Error) => void = () => {}
  const ya = new Promise<void>((ok, no) => ((listo = ok), (fallo = no)))
  const reloj = setTimeout(() => fallo(new Error(tr('chat.opencode.no_abrio'))), 90_000)
  // sus registros: cuando el error no dice nada, ahí está la causa
  let registro = ''
  h.stderr!.on('data', (x) => (registro = elFinal(`${registro}${String(x)}`)))
  const enClaro = (error: string, ref?: string) => explicarFalla({ error, ref, registro, claves: e.claves }).texto
  const olvida = vigilar(h, e, { ...o, alCerrar: (c) => (fallo(new Error(loUltimo(c, e.claves) || tr('chat.opencode.se_cerro'))), o.alCerrar(c)) }, (l) => {
    let x: any
    try {
      x = JSON.parse(l)
    } catch {
      return
    }
    if (typeof x?.r === 'number') return void (espera.get(x.r)?.(x), espera.delete(x.r))
    // en «cambios» OpenCode pregunta todo, y lo que no es delicado se contesta aquí mismo
    const p = x?.e?.type === 'permission.asked' ? x.e.properties : null
    if (o.permisos === 'cambios' && p?.permission === 'edit' && p.sessionID === lector.sesion && cambioTranquilo(o.dir, rutasDe(p.metadata), relDe)) return contesta(String(p.id), 'once')
    for (const s of lector.leer(x?.e)) (s.listo ? (clearTimeout(reloj), listo()) : o.alSalir(s.error ? { ...s, error: enClaro(s.error, s.ref) } : s.insiste ? { insiste: { ...s.insiste, dice: enClaro(s.insiste.dice) } } : s))
  })
  const pedir = (m: string, p: string, b?: object) =>
    new Promise<any>((ok, no) => {
      const r = ++n
      espera.set(r, (x) => (x.s >= 200 && x.s < 300 ? ok(x.b) : no(new Error(enClaro(typeof x.b === 'string' && x.b ? x.b : (x.b?.data?.message ?? x.b?.message ?? tr('chat.opencode.respondio', { status: x.s })), x.b?.data?.ref)))))
      h.stdin!.write(`${JSON.stringify({ r, m, p, b })}\n`)
    })
  const contesta = (id: string, reply: 'once' | 'reject') => void pedir('POST', `/permission/${encodeURIComponent(id)}/reply`, { reply }).catch(() => {})
  await ya
  const sesion = o.sesion ? await pedir('GET', `/session/${encodeURIComponent(o.sesion)}`).then((s) => String(s?.id ?? ''), () => '') : ''
  lector.sesion = sesion || String((await pedir('POST', '/session', {}))?.id ?? '')
  if (!lector.sesion) throw new Error(tr('chat.opencode.sin_conversacion'))
  o.alSalir({ sesion: lector.sesion })
  const [providerID, ...resto] = o.modelo.split('/')
  return {
    async enviar(texto, imagenes) {
      registro = ''
      olvida()
      lector.empezar()
      const parts = [{ type: 'text', text: texto }, ...imagenes.map((i) => ({ type: 'file', mime: i.mime, filename: i.nombre, url: `data:${i.mime};base64,${i.datos}` }))]
      await pedir('POST', `/session/${lector.sesion}/prompt_async`, { model: { providerID, modelID: resto.join('/') }, system: o.instruye, parts })
    },
    permiso(id, si) {
      if (largos.delete(id)) si = false
      contesta(id, si ? 'once' : 'reject')
    },
    cerrar: () => matar(h),
  }
}

// ---------- las conversaciones ----------

interface Turno {
  turno: number
  empezo: number
  archivos: Set<string>
  costo: number
  silencio: number
  /** hay a la vista un «lo estoy intentando de nuevo» */
  insiste?: boolean
}
interface Vivo {
  app: string
  conv: string
  agente: AgentName
  modelo: string
  permisos: Permisos
  /** las reglas de la persona con que se abrió: si cambian, se abre de nuevo y la conversación sigue */
  reglas: string
  /** con una IA de este computador: si puede bajar paquetes. Si la persona lo cambia, se abre de nuevo */
  paquetes: boolean
  /** el correo que podía usar al abrirse: si la persona da o quita el acceso, se abre de nuevo */
  correo: string
  prog: Programa | null
  abriendo: Promise<Programa> | null
  turno: Turno | null
  reposo?: ReturnType<typeof setTimeout>
  latido?: ReturnType<typeof setInterval>
}

export class Chats {
  private vivos = new Map<string, Vivo>()
  private oyentes = new Map<string, Set<(l: string) => void>>()
  private memoria = new Map<string, Conversacion>()
  constructor(
    readonly t: Taller,
    public g: Ganchos = {},
  ) {}

  private carpeta(app: string) {
    this.t.ver(app) // existe y es una app
    const d = carpetaDe(this.t.raiz, app)
    if (!existsSync(d) || lstatSync(d).isSymbolicLink()) throw new Aviso(tr('chat.app.no_existe'))
    return realpathSync(d)
  }
  private dirChats(app: string) {
    const d = join(this.t.raiz, '.puzel', 'chats', app)
    mkdirSync(d, { recursive: true, mode: 0o700 })
    return d
  }
  private archivo(app: string, conv: string) {
    if (!/^c[a-f0-9]{12}$/.test(conv)) throw new Aviso(tr('chat.conversacion.no_existe'))
    return join(this.dirChats(app), `${conv}.json`)
  }
  private leer(app: string, conv: string): Conversacion {
    const k = `${app}/${conv}`
    const m = this.memoria.get(k)
    if (m) return m
    const f = this.archivo(app, conv)
    if (!existsSync(f)) throw new Aviso(tr('chat.conversacion.no_existe'))
    const c = JSON.parse(readFileSync(f, 'utf8')) as Conversacion
    this.memoria.set(k, c)
    return c
  }
  private guardar(app: string, c: Conversacion) {
    const f = this.archivo(app, c.id)
    writeFileSync(`${f}.tmp`, JSON.stringify(c), { mode: 0o600 })
    renameSync(`${f}.tmp`, f)
  }

  programas() {
    return this.t.opciones().constructores.map((q) => ({ ...q, cobro: cobroDe(q.agente, q.modelo), queEs: QUE_ES_EL_COBRO[cobroDe(q.agente, q.modelo)] }))
  }
  lista(app: string) {
    this.carpeta(app)
    const d = this.dirChats(app)
    const convs = readdirSync(d)
      .filter((f) => /^c[a-f0-9]{12}\.json$/.test(f))
      .map((f) => {
        try {
          const c = this.leer(app, f.slice(0, -5))
          return { id: c.id, titulo: c.titulo, cambiado: c.cambiado, agente: c.agente, modelo: c.modelo, costo: c.costo, ...(c.local ? { local: c.local } : {}), ...(c.cuentas ? { cuentas: c.cuentas } : {}) }
        } catch {
          return null
        }
      })
      .filter((x) => x !== null)
      .sort((a, b) => b.cambiado.localeCompare(a.cambiado))
    return { conversaciones: convs, programas: this.programas(), trabajando: this.ocupado(app) }
  }
  /** La conversación que tiene un mensaje en curso en esta app, si hay. */
  ocupado(app: string): string | null {
    const v = this.vivos.get(app)
    return v?.turno ? v.conv : null
  }
  nueva(app: string, x: Record<string, unknown>): Conversacion {
    this.carpeta(app)
    const { agente, modelo } = this.elegido(x)
    const ahora = new Date().toISOString()
    const c: Conversacion = { id: nuevoId('c'), titulo: 'Conversación nueva', agente, modelo, permisos: this.permisos(x.permisos), creado: ahora, cambiado: ahora, sesion: '', costo: 0, turno: 0, n: 0, eventos: [] }
    this.memoria.set(`${app}/${c.id}`, c)
    this.guardar(app, c)
    return c
  }
  ver(app: string, conv: string) {
    this.carpeta(app)
    return { ...this.leer(app, conv), trabajando: this.ocupado(app) === conv }
  }
  borrar(app: string, conv: string) {
    this.carpeta(app)
    if (this.ocupado(app) === conv) throw new Aviso(tr('chat.borrar.primero_deten'))
    this.leer(app, conv)
    const v = this.vivos.get(app)
    if (v?.conv === conv) this.cerrarVivo(app)
    rmSync(this.archivo(app, conv), { force: true })
    rmSync(join(this.dirChats(app), `${conv}.deshacer`), { recursive: true, force: true })
    this.memoria.delete(`${app}/${conv}`)
    return this.lista(app)
  }
  /**
   * Borra estos chats y lo que guardaron estos asistentes sobre la app: ahí queda, junto con lo demás, lo que leyeron de una
   * cuenta (lecturas.ts). Los otros chats se siguen viendo, pero el asistente parte sin recordarlos.
   */
  readonly alBorrarLeidas: Borrador = {
    preparar: async (app) => {
      if (this.ocupado(app)) throw new Aviso(tr('chat.borrar.hay_abierto', { app: this.nombre(app) }))
      this.cerrarVivo(app)
      // sin el programa de escritorio, la vista de la app también queda atenta a la marca (taller.ts)
      if (!process.env.PUZEL_ESCRITORIO) await this.t.cerrar(app)
      // el del chat se acaba de cerrar: se le da un momento
      for (let i = 0; i < 30 && hayAbiertos(this.t.raiz, app); i++) await new Promise((ok) => setTimeout(ok, 100))
      this.alBorrarLeidas.quieta(app)
    },
    // una terminal abierta seguiría con lo leído en la memoria, y lo volvería a guardar
    quieta: (app) => {
      if (this.ocupado(app) || hayAbiertos(this.t.raiz, app)) throw new Aviso(tr('chat.borrar.hay_abierto', { app: this.nombre(app) }))
    },
    borrar: (app, convs, agentes) => this.borrarLeidas(app, convs, agentes),
  }
  private nombre(app: string): string {
    try {
      return this.t.ver(app).nombre
    } catch {
      return app
    }
  }
  private borrarLeidas(app: string, convs: string[], agentes: AgentName[]) {
    for (const id of convs) if (existsSync(join(this.t.raiz, '.puzel', 'chats', app, `${id}.json`))) this.borrar(app, id)
    for (const a of agentes) rmSync(conversacionDe(this.t.raiz, app, a), { recursive: true, force: true })
    if (!existsSync(join(this.t.raiz, '.puzel', 'chats', app))) return
    for (const { id } of this.lista(app).conversaciones) {
      const c = this.leer(app, id)
      if (!c.sesion || !agentes.includes(c.agente) || esLocal(c.modelo)) continue
      c.sesion = ''
      this.guardar(app, c)
    }
  }
  private permisos(p: unknown): Permisos {
    return p === 'preguntar' || p === 'todo' ? p : 'cambios'
  }
  private elegido(x: Record<string, unknown>): { agente: AgentName; modelo: string } {
    const ps = this.programas()
    const q = ps.find((p) => p.agente === x.agente && p.modelo === x.modelo) ?? (x.agente === undefined && x.modelo === undefined ? ps[0] : undefined)
    if (!q) throw new Aviso(ps.length ? tr('chat.elegido.sin_ia') : tr('chat.elegido.falta_instalar'))
    return { agente: q.agente as AgentName, modelo: q.modelo }
  }

  /** Escuchar una conversación en vivo: primero llega todo lo que hay, después cada novedad. */
  escuchar(app: string, conv: string, f: (l: string) => void): () => void {
    f(JSON.stringify({ tipo: 'todo', conversacion: this.ver(app, conv) }))
    const k = `${app}/${conv}`
    const s = this.oyentes.get(k) ?? new Set()
    this.oyentes.set(k, s.add(f))
    return () => void s.delete(f)
  }
  private emitir(app: string, c: Conversacion, cuerpo: Cuerpo, turno = c.turno) {
    const ev = { ...cuerpo, n: ++c.n, turno } as Evento
    const evs = c.eventos
    const igual = 'id' in cuerpo ? evs.findLastIndex((x) => x.tipo === cuerpo.tipo && x.turno === turno && 'id' in x && x.id === cuerpo.id) : -1
    if (igual >= 0 && cuerpo.tipo === 'texto') (evs[igual] as Extract<Evento, { tipo: 'texto' }>).texto += cuerpo.texto
    else if (igual >= 0) evs[igual] = { ...evs[igual], ...ev } as Evento
    else evs.push(ev)
    c.cambiado = new Date().toISOString()
    for (const f of this.oyentes.get(`${app}/${c.id}`) ?? []) f(JSON.stringify(ev))
  }

  async enviar(app: string, conv: string, x: Record<string, unknown>) {
    const dir = this.carpeta(app)
    const c = this.leer(app, conv)
    const texto = String(x.texto ?? '').trim().slice(0, 20_000)
    const adjuntos = this.adjuntos(dir, x.adjuntos)
    if (!texto && !adjuntos.length) throw new Aviso(tr('chat.enviar.vacio'))
    const fase = this.t.ver(app).fase
    if (fase === 'trabajando' || fase === 'probando') throw new Aviso(tr('chat.enviar.trabajando'))
    const otra = this.ocupado(app)
    if (otra) throw new Aviso(otra === conv ? tr('chat.enviar.respondiendo_mismo') : tr('chat.enviar.respondiendo_otra'))
    let sinLoLeido = false
    // cambiar de IA en medio de una conversación: el programa nuevo no sabe lo anterior, así que se parte de nuevo
    if (x.agente !== undefined || x.modelo !== undefined) {
      const q = this.elegido(x)
      this.anotarLeido(app, c)
      const otroModelo = q.agente !== c.agente || q.modelo !== c.modelo
      sinLoLeido = otroModelo && !!c.leyo && !!c.sesion
      // y lo dicho a la IA de este computador no se le manda después a una de internet; lo leído de una cuenta, a ninguna otra
      if (q.agente !== c.agente || esLocal(q.modelo) !== esLocal(c.modelo) || sinLoLeido) c.sesion = ''
      Object.assign(c, q)
    }
    if (x.permisos !== undefined) c.permisos = this.permisos(x.permisos)
    if (this.g.puedeGastar && pagaPorUso(c.agente, c.modelo) && !this.g.puedeGastar(app)) throw new Aviso(tr('chat.enviar.tope_gasto'))
    this.reglasDe(app)
    await this.g.antesDeMensaje?.(app)
    // mientras se guardaba el punto de regreso pudo llegar otro mensaje (la pantalla y el celular a la vez)
    if (this.ocupado(app)) throw new Aviso(tr('chat.enviar.respondiendo_mismo'))
    c.turno++
    if (c.titulo === 'Conversación nueva') c.titulo = corto(texto || tr('chat.enviar.solo_imagen'), 60)
    const v = this.vivoPara(app, c)
    const t: Turno = { turno: c.turno, empezo: Date.now(), archivos: new Set(), costo: 0, silencio: 0 }
    v.turno = t
    if (esLocal(c.modelo)) c.local = true
    if (v.correo) c.cuentas = true
    this.emitir(app, c, { tipo: 'usuario', texto, adjuntos: adjuntos.map((a) => ({ tipo: a.tipo, nombre: a.tipo === 'imagen' ? a.nombre : a.tipo === 'renglones' ? `${a.ruta}:${a.desde}-${a.hasta}` : a.ruta, ...(a.tipo === 'imagen' && a.mini ? { mini: a.mini } : {}) })) })
    if (sinLoLeido) this.emitir(app, c, { tipo: 'paso', id: `otra-ia-${c.turno}`, frase: tr('chat.otra_ia_sin_lo_leido'), estado: 'listo' })
    this.guardar(app, c)
    clearTimeout(v.reposo)
    v.latido = setInterval(() => {
      t.silencio += 5000
      // una IA en el propio computador puede tardar mucho en decir la primera palabra
      if (t.silencio >= (this.g.silencio ?? (esLocal(c.modelo) ? 30 : 10) * 60_000)) this.cortar(app, tr('chat.error.silencio'))
    }, Math.min(5000, this.g.silencio ?? 5000))
    try {
      const prog = await this.programa(app, v, dir)
      if (v.turno !== t) return { ok: true }
      await prog.enviar(armar(texto, adjuntos), adjuntos.filter((a) => a.tipo === 'imagen'))
    } catch (e) {
      if (v.turno === t) {
        this.emitir(app, c, { tipo: 'error', texto: e instanceof Error ? e.message : String(e) })
        await this.terminar(app, v, false)
      }
    }
    return { ok: true }
  }
  private adjuntos(dir: string, x: unknown): Adjunto[] {
    if (!Array.isArray(x)) return []
    if (x.length > 8) throw new Aviso(tr('chat.adjuntos.demasiados'))
    return x.map((a: any): Adjunto => {
      if (a?.tipo === 'imagen') {
        if (!/^image\/(png|jpeg|webp|gif)$/.test(String(a.mime)) || typeof a.datos !== 'string' || a.datos.length > 7_000_000 || !/^[A-Za-z0-9+/=]+$/.test(a.datos)) throw new Aviso(tr('chat.adjuntos.imagen_no_sirve'))
        // la miniatura es solo para mirar: si no es una imagen chica, se deja fuera
        const mini = typeof a.mini === 'string' && a.mini.length <= 200_000 && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(a.mini) ? a.mini : undefined
        return { tipo: 'imagen', nombre: corto(a.nombre, 80) || 'imagen', mime: a.mime, datos: a.datos, ...(mini ? { mini } : {}) }
      }
      const ruta = String(a?.ruta ?? '')
      if (!ruta || ruta.length > 300) throw new Aviso(tr('chat.adjuntos.no_entendi'))
      safeTarget(dir, ruta) // dentro de la app y sin enlaces
      if (a.tipo === 'renglones') return { tipo: 'renglones', ruta, desde: Math.max(1, Number(a.desde) || 1), hasta: Math.max(1, Number(a.hasta) || 1), texto: String(a.texto ?? '').slice(0, 20_000) }
      return { tipo: 'archivo', ruta }
    })
  }
  private reglasDe(app: string): string {
    try {
      return misReglasPara(this.t.raiz, app)
    } catch (e) {
      // el archivo de reglas está dañado: seguir sin ellas sería romperlas callado
      throw e instanceof NoSeGuarda ? new Aviso(e.message) : e
    }
  }
  private anotarLeido(app: string, c: Conversacion) {
    if (!c.leyo && c.sesion && leyoCorreo(this.t.raiz, app)) c.leyo = true
  }
  private vivoPara(app: string, c: Conversacion): Vivo {
    const v = this.vivos.get(app)
    const reglas = this.reglasDe(app)
    // también cuando la app ya lo leyó y se le quitó el acceso: se abre con cuidado (puente-servicios.ts)
    const correo = cuentasDe(this.t.raiz).personalesDe(app).map((x) => `${x.id}${JSON.stringify(cuentasDe(this.t.raiz).cuenta(x.id)?.google?.permisos ?? '')}`).join() || (leyoCorreo(this.t.raiz, app) ? 'leido' : '')
    const paquetes = esLocal(c.modelo) && iaLocalDe(this.t.raiz).conPaquetes
    if (v && v.conv === c.id && v.agente === c.agente && v.modelo === c.modelo && v.permisos === c.permisos && v.reglas === reglas && v.paquetes === paquetes && v.correo === correo) return v
    if (v) this.cerrarVivo(app)
    const nuevo: Vivo = { app, conv: c.id, agente: c.agente, modelo: c.modelo, permisos: c.permisos, reglas, paquetes, correo, prog: null, abriendo: null, turno: null }
    this.vivos.set(app, nuevo)
    return nuevo
  }
  private async programa(app: string, v: Vivo, dir: string): Promise<Programa> {
    if (v.prog) return v.prog
    v.abriendo ??= (async () => {
      const c = this.leer(app, v.conv)
      // en las apps de Puzel se borra lo que la app pudo dejar escrito para darle permisos o programas al asistente.
      // Las carpetas de la persona («abiertas») no se tocan: igual no se obedece (ver abrirClaude, abrirOpencode y configCodex)
      if (!abiertaDe(this.t.raiz, app)) for (const f of CONFIG) rmSync(safeTarget(dir, f), { recursive: true, force: true })
      let mcpConfig: string | undefined
      // las cuentas de servicios llegan por el puente de Puzel (sin encierro no hay red propia: no van)
      // y a una IA de este computador no se le dan: serían una salida a internet
      const p0 = process.env.PUZEL_SIN_ENCIERRO ? null : await import('./puente-servicios')
      const cuidado = p0?.cuidadoDelCorreo(this.t.raiz, app, c.id, v.agente) ?? null
      const servicios = (esLocal(v.modelo) ? null : await p0?.paraEncierro(this.t.raiz, app, { conv: c.id, gratis: cobroDe(v.agente, v.modelo) === 'gratis' ? 'si' : 'no', ia: v.agente === 'opencode' ? v.modelo : v.agente, vigilada: !!cuidado }).catch(() => null)) ?? null
      if (this.g.mcp || servicios) {
        const [command, ...args] = this.g.mcp ?? []
        mcpConfig = join(this.dirChats(app), 'mcp.json')
        writeFileSync(mcpConfig, JSON.stringify({ mcpServers: { ...(command ? { puzel: { command, args } } : {}), ...(servicios ? { servicios: servicios.mcp } : {}) } }), { mode: 0o600 })
      }
      // lo conversado con la IA de este computador se guarda aparte: las otras, que son de internet, no lo ven
      const local = esLocal(v.modelo) ? await iaLocalDe(this.t.raiz).preparar(v.modelo) : undefined
      const guardada = conversacionDe(this.t.raiz, app, v.agente, !!local)
      mkdirSync(guardada, { recursive: true, mode: 0o700 })
      const o: Abrir = {
        dir, app: { raiz: this.t.raiz, id: app }, agente: v.agente, modelo: v.modelo, permisos: v.permisos, sesion: c.sesion, guardada, mcp: this.g.mcp, mcpConfig, instruye: [PIDE, menuParaIa(!!abiertaDe(this.t.raiz, app)), v.reglas].filter(Boolean).join('\n\n'), ...(servicios ? { servicios } : {}), ...(local ? { local } : {}), cuidado,
        alSalir: (s) => this.alSalir(app, v, s),
        alCerrar: (cola) => this.alCerrar(app, v, cola),
      }
      const p = await { claude: abrirClaude, opencode: abrirOpencode, codex: abrirCodex }[v.agente](o)
      if (this.vivos.get(app) !== v) {
        p.cerrar()
        throw new Error(tr('chat.programa.conversacion_cerrada'))
      }
      v.prog = p
      return p
    })().finally(() => (v.abriendo = null))
    return v.abriendo
  }
  private alSalir(app: string, v: Vivo, s: Salida) {
    if (this.vivos.get(app) !== v) return
    const c = this.leer(app, v.conv)
    const t = v.turno
    if (t) t.silencio = 0
    if (s.sesion && s.sesion !== c.sesion) (c.sesion = s.sesion, this.guardar(app, c))
    if (!t) return
    if (s.insiste) {
      // OpenCode insiste sin fin y no lo dice: la persona lo ve, y al rato se detiene con la causa
      const { veces, dice, falta, agotado } = s.insiste
      // una de este computador puede estar cargando el modelo, y eso toma minutos: ahí manda el tope del turno
      const seRinde = agotado || (!esLocal(c.modelo) && (veces >= MAX_INSISTE || falta > ESPERA_INSISTE))
      if (!seRinde || t.insiste) this.emitir(app, c, { tipo: 'paso', id: `insiste-${c.turno}`, frase: tr(seRinde ? 'chat.insistio' : 'chat.insiste', { veces }), detalle: dice || undefined, estado: seRinde ? 'fallo' : 'andando' })
      t.insiste = !seRinde
      if (seRinde) this.cortar(app, agotado ? tr('chat.error.uso_agotado') : tr('chat.error.no_contesta', { causa: dice }))
      return
    }
    if (t.insiste && (s.ev || s.fin || s.error)) {
      t.insiste = false
      this.emitir(app, c, { tipo: 'paso', id: `insiste-${c.turno}`, frase: tr('chat.insistio'), estado: s.error ? 'fallo' : 'listo' })
    }
    if (s.ev?.tipo === 'paso') this.anotarLeido(app, c)
    if (s.ev) this.emitir(app, c, s.ev)
    if (s.cambio) this.cambio(app, c, t, s.cambio)
    if (s.toca) t.archivos.add(s.toca)
    if (s.error) this.emitir(app, c, { tipo: 'error', texto: limiteAgotado(s.error) ? tr('chat.error.uso_agotado') : s.error })
    if (s.costo) {
      t.costo += s.costo
      c.costo += s.costo
      this.g.anotarGasto?.(app, s.costo)
      if (this.g.puedeGastar && pagaPorUso(c.agente, c.modelo) && !this.g.puedeGastar(app) && !s.fin) return this.cortar(app, tr('chat.error.tope_gasto_detenido'))
    }
    if (s.fin) void this.terminar(app, v, false)
  }
  private cambio(app: string, c: Conversacion, t: Turno, x: NonNullable<Salida['cambio']>) {
    const dir = realpathSync(carpetaDe(this.t.raiz, app))
    const archivo = relDe(dir, x.archivo)
    if (!archivo) return
    let despues: string | null = null
    let borrado = false
    try {
      const f = safeTarget(dir, archivo)
      borrado = !existsSync(f)
      if (x.despues !== undefined) despues = x.despues
      else if (existsSync(f) && statSync(f).isFile() && statSync(f).size < 2_000_000) despues = readFileSync(f, 'utf8')
    } catch {
      return
    }
    const antes = x.antes !== undefined ? x.antes : despues !== null && x.patch ? revertir(despues, x.patch) : undefined
    const h = hunks(x.patch)
    const deshacible = !x.sinVuelta && antes !== undefined && (despues !== null || (borrado && antes !== null))
    if (deshacible) {
      const d = join(this.dirChats(app), `${c.id}.deshacer`)
      mkdirSync(d, { recursive: true, mode: 0o700 })
      writeFileSync(join(d, `${x.id.replace(/[^\w-]/g, '')}.json`), JSON.stringify({ archivo, antes, despues }), { mode: 0o600 })
    }
    t.archivos.add(archivo)
    this.emitir(app, c, { tipo: 'cambio', id: x.id.replace(/[^\w-]/g, ''), archivo, diff: h.diff, mas: h.mas, menos: h.menos, nuevo: antes === null, deshacible })
  }
  private alCerrar(app: string, v: Vivo, cola: string) {
    if (this.vivos.get(app) !== v) return
    v.prog = null
    if (!v.turno) return
    const c = this.leer(app, v.conv)
    const { texto } = explicarFalla({ error: '', registro: cola })
    const ultima = loUltimo(cola)
    this.emitir(app, c, { tipo: 'error', texto: limiteAgotado(cola) ? tr('chat.error.uso_agotado') : texto || `${tr('chat.error.ia_cerrada')}${ultima ? tr('chat.error.ia_cerrada_dijo', { detalle: corto(ultima, 200) }) : ''}` })
    void this.terminar(app, v, false)
  }
  private async terminar(app: string, v: Vivo, detenido: boolean) {
    const t = v.turno
    if (!t) return
    v.turno = null
    clearInterval(v.latido)
    const c = this.leer(app, v.conv)
    // los permisos que quedaron sin contestar ya no sirven
    for (const e of c.eventos) if (e.tipo === 'permiso' && e.turno === t.turno && !e.respuesta) this.emitir(app, c, { tipo: 'permiso', id: e.id, frase: e.frase, detalle: e.detalle, respuesta: 'no' }, t.turno)
    this.emitir(app, c, { tipo: 'fin', archivos: [...t.archivos], costo: t.costo, segundos: Math.round((Date.now() - t.empezo) / 1000), ...(detenido ? { detenido: true } : {}) }, t.turno)
    this.guardar(app, c)
    v.reposo = setTimeout(() => this.vivos.get(app) === v && !v.turno && this.cerrarVivo(app), this.g.reposo ?? 15 * 60_000)
    try {
      await this.g.despuesDeMensaje?.(app, { archivos: [...t.archivos], costo: t.costo })
    } catch {}
  }
  private cortar(app: string, porQue: string) {
    const v = this.vivos.get(app)
    if (!v?.turno) return
    this.emitir(app, this.leer(app, v.conv), { tipo: 'error', texto: porQue })
    void this.detener(app, v.conv)
  }
  async detener(app: string, conv: string) {
    this.carpeta(app)
    const v = this.vivos.get(app)
    if (!v || v.conv !== conv || !v.turno) return this.ver(app, conv)
    // se suelta antes de esperar: lo que ese programa alcance a decir ya no cuenta, y el mensaje que sigue abre otro
    this.vivos.delete(app)
    v.prog?.cerrar()
    v.prog = null
    await this.terminar(app, v, true)
    clearTimeout(v.reposo)
    return this.ver(app, conv)
  }
  permiso(app: string, conv: string, x: Record<string, unknown>) {
    this.carpeta(app)
    const c = this.leer(app, conv)
    const v = this.vivos.get(app)
    const p = c.eventos.findLast((e): e is Extract<Evento, { tipo: 'permiso' }> => e.tipo === 'permiso' && e.id === x.permiso)
    if (!p || p.respuesta || !v?.turno || v.conv !== conv) throw new Aviso(tr('chat.permiso.ya_no_espera'))
    const si = x.si === true
    v.prog?.permiso(p.id, si)
    this.emitir(app, c, { tipo: 'permiso', id: p.id, frase: p.frase, detalle: p.detalle, respuesta: si ? 'si' : 'no' }, p.turno)
    return { ok: true }
  }
  /** Vuelve un archivo a como estaba antes de un cambio, si nadie lo tocó después. */
  deshacer(app: string, conv: string, x: Record<string, unknown>) {
    const dir = this.carpeta(app)
    const c = this.leer(app, conv)
    if (this.ocupado(app) === conv) throw new Aviso(tr('chat.deshacer.espera'))
    const id = String(x.cambio ?? '').replace(/[^\w-]/g, '')
    const ev = c.eventos.findLast((e): e is Extract<Evento, { tipo: 'cambio' }> => e.tipo === 'cambio' && e.id === id)
    const f = join(this.dirChats(app), `${conv}.deshacer`, `${id}.json`)
    if (!ev || !id || !existsSync(f)) throw new Aviso(tr('chat.deshacer.no_puede'))
    if (ev.deshecho) throw new Aviso(tr('chat.deshacer.ya_deshecho'))
    const d = JSON.parse(readFileSync(f, 'utf8')) as { archivo: string; antes: string | null; despues: string | null }
    const destino = safeTarget(dir, d.archivo)
    const ahora = existsSync(destino) ? readFileSync(destino, 'utf8') : null
    if (ahora !== d.despues) throw new Aviso(tr('chat.deshacer.cambio_despues', { archivo: d.archivo }))
    if (d.antes === null) rmSync(destino, { force: true })
    else {
      mkdirSync(dirname(destino), { recursive: true })
      writeFileSync(destino, d.antes)
    }
    this.emitir(app, c, { ...ev, deshecho: true, deshacible: false }, ev.turno)
    this.guardar(app, c)
    rmSync(f, { force: true })
    return { ok: true, archivo: d.archivo }
  }
  private cerrarVivo(app: string) {
    const v = this.vivos.get(app)
    if (!v) return
    this.vivos.delete(app)
    clearTimeout(v.reposo)
    clearInterval(v.latido)
    v.prog?.cerrar()
  }
  /** La app se va: se cierra lo que esté corriendo y no queda nada en la memoria. */
  olvidar(app: string) {
    this.cerrar(app)
    for (const k of [...this.memoria.keys()]) if (k.startsWith(`${app}/`)) this.memoria.delete(k)
  }
  /** Cierra todo (al cerrar Puzel o si el taller va a trabajar en la app). */
  cerrar(app?: string) {
    for (const a of app ? [app] : [...this.vivos.keys()]) {
      const v = this.vivos.get(a)
      if (v?.turno) void this.terminar(a, v, true)
      this.cerrarVivo(a)
    }
  }
}

/** El mensaje como lo recibe la IA: lo escrito, más los adjuntos como texto (las imágenes van aparte). */
export function armar(texto: string, adjuntos: Adjunto[]): string {
  const extra = adjuntos.map((a) =>
    a.tipo === 'archivo' ? `(Archivo de la app para mirar: ${a.ruta})` : a.tipo === 'renglones' ? `Renglones ${a.desde} a ${a.hasta} de ${a.ruta}:\n\`\`\`\n${a.texto}\n\`\`\`` : `(Te adjunto una imagen: ${a.nombre})`,
  )
  return [texto, ...extra].filter(Boolean).join('\n\n')
}

// ---------- rutas HTTP ----------

const chats = new WeakMap<Taller, Chats>()
/** Los chats de un taller (se crean la primera vez). */
export function chatsDe(t: Taller): Chats {
  let c = chats.get(t)
  if (!c) chats.set(t, (c = new Chats(t)))
  return c
}
/** Conecta los ganchos (puntos de regreso, vigía, tope de gasto, MCP). Se puede llamar de nuevo. */
export function configurarChat(t: Taller, g: Ganchos): Chats {
  const c = chatsDe(t)
  c.g = { ...c.g, ...g }
  return c
}
async function leerCuerpo(req: IncomingMessage, tope: number): Promise<Record<string, unknown>> {
  const p: Buffer[] = []
  let n = 0
  for await (const c of req) {
    n += (c as Buffer).length
    if (n > tope) throw new Aviso(tr('chat.cuerpo.demasiado_grande'))
    p.push(c as Buffer)
  }
  const j = p.length ? JSON.parse(Buffer.concat(p).toString('utf8')) : {}
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Aviso(tr('chat.cuerpo.no_entendi'))
  return j
}
/**
 * Las rutas del chat. Devuelve false si la ruta no es del chat. Enchufe en servirTaller, después de revisar la llave:
 *   if (/^\/apps\/[a-z0-9-]+\/chat(\/|$)/.test(ruta)) return void rutasChat(t, req, res, ruta)
 *
 *   GET  /apps/:id/chat                     conversaciones, programas (con su cobro) y cuál está trabajando
 *   POST /apps/:id/chat/nueva               {agente, modelo, permisos}
 *   GET  /apps/:id/chat/:conv               la conversación entera
 *   GET  /apps/:id/chat/:conv/eventos       en vivo: un JSON por renglón (application/x-ndjson); primero {tipo:'todo'}
 *   POST /apps/:id/chat/:conv/enviar        {texto, adjuntos, agente?, modelo?, permisos?}
 *   POST /apps/:id/chat/:conv/detener
 *   POST /apps/:id/chat/:conv/permiso       {permiso, si}
 *   POST /apps/:id/chat/:conv/deshacer      {cambio}
 *   POST /apps/:id/chat/:conv/borrar
 */
export async function rutasChat(t: Taller, req: IncomingMessage, res: ServerResponse, ruta: string): Promise<boolean> {
  const m = /^\/apps\/([a-z0-9-]+)\/chat(?:\/(nueva|c[a-f0-9]{12}))?(?:\/([a-z]+))?$/.exec(ruta)
  if (!m) return false
  const json = (s: number, x: unknown) => void res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(x))
  const c = chatsDe(t)
  const [, app, conv, accion] = m as unknown as [string, string, string | undefined, string | undefined]
  const GET = req.method === 'GET'
  const POST = req.method === 'POST'
  try {
    if (GET && !conv) return (json(200, c.lista(app)), true)
    if (POST && conv === 'nueva' && !accion) return (json(201, c.nueva(app, await leerCuerpo(req, 10_000))), true)
    if (!conv || conv === 'nueva') return (json(404, { error: tr('chat.rutas.no_existe') }), true)
    if (GET && !accion) return (json(200, c.ver(app, conv)), true)
    if (GET && accion === 'eventos') {
      c.ver(app, conv)
      res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
      const soltar = c.escuchar(app, conv, (l) => void res.write(`${l}\n`))
      const latido = setInterval(() => res.write('{"tipo":"latido"}\n'), 15_000)
      const fin = () => (soltar(), clearInterval(latido))
      req.on('close', fin)
      res.on('close', fin)
      return true
    }
    if (POST) {
      const hacer: Record<string, () => Promise<unknown> | unknown> = {
        enviar: async () => c.enviar(app, conv, await leerCuerpo(req, 30_000_000)),
        detener: () => c.detener(app, conv),
        permiso: async () => c.permiso(app, conv, await leerCuerpo(req, 10_000)),
        deshacer: async () => c.deshacer(app, conv, await leerCuerpo(req, 10_000)),
        borrar: () => c.borrar(app, conv),
      }
      if (accion && Object.hasOwn(hacer, accion)) return (json(200, await hacer[accion]!()), true)
    }
    json(404, { error: tr('chat.rutas.no_existe') })
  } catch (e) {
    const aviso = e instanceof Aviso || e instanceof SyntaxError
    if (!res.headersSent) json(aviso ? 400 : 500, { error: e instanceof Aviso ? e.message : aviso ? tr('chat.cuerpo.no_entendi') : tr('chat.rutas.algo_fallo'), ...(aviso ? {} : { detalle: String(e).slice(0, 300) }) })
  }
  return true
}
