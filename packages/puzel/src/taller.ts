/**
 * El taller: crear una app sin saber programar. La página «Crear» del Studio le habla a este proceso (solo en esta
 * máquina) y él arma el pedido con las respuestas, lanza el agente que la persona ya tiene, cuenta el avance en palabras
 * simples, muestra la app andando con correos y pagos de mentira, y explica cómo publicarla. Publicar nunca lo hace él.
 *
 * Cada app es una carpeta normal en ~/Puzel (o PUZEL_TALLER). Su avance vive en `.puzel/taller.json`.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { safeTarget } from './add'
import { abrirPuente, ADMIN, App, comando, entornoLimpio, puedeEncerrar, Servicios } from './comprobar/arnes'
import { codigoDe, sinEnlaces } from './comprobar/codigo'
import { CIERRE, CONTRATOS, pedidoDe } from './contratos'
import { encerrarAgente, NO_AISLA, sePuedeAislar, sinEncerrar, type Encerrado } from './encierro-agente'
import { readEstado, updateEstado } from './estado'
import { fold } from './lexicon'
import { AGENT_LABEL, detectAgents, prepareProject, type AgentName } from './open'
import { comprobar, reglas, TIPOS } from './reglas'

type Tipo = (typeof TIPOS)[number] | 'pagina'
export const QUE_HACER: Record<Tipo, { titulo: string; ejemplo: string; frase: string }> = {
  pagina: { titulo: 'Una página para mostrar mi negocio', ejemplo: 'Quién eres, qué ofreces, dónde estás y cómo contactarte', frase: 'página web de presentación' },
  tienda: { titulo: 'Vender productos', ejemplo: 'Catálogo, carrito, pagos y pedidos', frase: 'tienda en línea' },
  reservas: { titulo: 'Que reserven hora', ejemplo: 'Peluquería, dentista, clases, entradas a eventos', frase: 'reservas de horas y entradas para eventos, en Santiago de Chile' },
  aprendizaje: { titulo: 'Enseñar algo', ejemplo: 'Cursos, tarjetas, pruebas y certificados', frase: 'aprender con cursos, tarjetas, pruebas y certificados' },
  contenido: { titulo: 'Publicar noticias o un blog', ejemplo: 'Artículos, secciones y boletín por correo', frase: 'diario digital con artículos y boletín por correo' },
  chat: { titulo: 'Conversar en comunidad', ejemplo: 'Mensajes, publicaciones y avisos', frase: 'red social con chat' },
  suscripciones: { titulo: 'Cobrar un servicio todos los meses', ejemplo: 'Planes, equipos y permisos', frase: 'servicio por suscripción para ordenar los proyectos de una empresa' },
  archivos: { titulo: 'Guardar y compartir archivos', ejemplo: 'Fotos, documentos, papelera y enlaces', frase: 'guardar archivos y fotos, y compartirlos' },
  ia: { titulo: 'Un asistente que responda solo', ejemplo: 'Contesta con tus documentos y deriva a una persona', frase: 'asistente con IA para atender a la clientela' },
  salud: { titulo: 'Fichas de pacientes', ejemplo: 'Historial, permisos y registro de accesos', frase: 'fichas de pacientes para una clínica' },
  contabilidad: { titulo: 'Llevar las cuentas', ejemplo: 'Asientos, saldos y pagos a proveedores', frase: 'contabilidad con pagos a proveedores, en pesos chilenos' },
  delivery: { titulo: 'Repartir a domicilio', ejemplo: 'Pedidos, mapa en vivo, repartidoras y zonas', frase: 'delivery de comida a domicilio con mapa, en Santiago de Chile' },
  juego: { titulo: 'Un juego entre dos personas', ejemplo: 'Partidas por turnos, ranking y premios', frase: 'juego de batalla naval por turnos entre dos personas' },
  video: { titulo: 'Publicar videos', ejemplo: 'Subir, ver, subtítulos y privacidad', frase: 'videos: subirlos, verlos y compartirlos' },
  celular: { titulo: 'Una app para el celular', ejemplo: 'Notas con fotos que funcionan sin señal', frase: 'app de celular para tomar notas con fotos, con su servidor y una página web para crear la cuenta' },
}
export const ESTILOS = {
  claro: { titulo: 'Claro y tranquilo', pedido: 'Estilo claro y tranquilo: fondo claro, mucho aire, un solo color de acento.' },
  alegre: { titulo: 'Alegre y colorido', pedido: 'Estilo alegre y colorido, con buen contraste y letra grande.' },
  elegante: { titulo: 'Elegante y oscuro', pedido: 'Estilo elegante, con fondo oscuro, letra clara y detalles finos.' },
} as const

/** Modelos que se ofrecen, del más barato al más fuerte. Solo los baratos que se probaron con las reglas. */
const MODELOS: Partial<Record<AgentName, { id: string; titulo: string }[]>> = {
  opencode: [
    { id: 'opencode/muse-ember-1.1-free', titulo: 'Muse, gratis' },
    { id: 'opencode/hy4-flash-free', titulo: 'Hy4, gratis' },
    { id: 'opencode-go/muse-ember-1.1', titulo: 'Muse, con tu plan OpenCode Go' },
    { id: 'opencode-go/hy4-flash', titulo: 'Hy4, con tu plan OpenCode Go' },
  ],
  claude: [
    { id: 'haiku', titulo: 'Haiku, con tu cuenta de Claude' },
    { id: 'sonnet', titulo: 'Sonnet, con tu cuenta de Claude' },
  ],
}

export const PASOS = ['Preparo la base', 'Escribo el servidor', 'Hago las páginas', 'Reviso que funcione', 'La pruebo como si la usara mucha gente'] as const
export type Fase = 'trabajando' | 'probando' | 'lista' | 'con_pendientes' | 'detenida' | 'fallo'
export interface Proyecto {
  id: string
  nombre: string
  tipo: Tipo
  agente: AgentName
  modelo: string
  creado: string
  fase: Fase
  /** último paso empezado (índice de PASOS) */
  paso: number
  /** qué está haciendo, en una frase */
  ahora: string
  reglas: { cumple: number; total: number } | null
  costo: number
  tokens: number
  cambios: string[]
  error: string
  /** alguna vez compiló: se puede abrir y cambiar aunque el último cambio haya quedado a medias */
  hecha: boolean
  /** el cambio pedido que todavía no termina bien */
  aMedias: string
  /** el asistente lleva rato sin dar señales */
  lento: boolean
}
export interface NuevaApp {
  tipo: Tipo
  nombre: string
  descripcion: string
  estilo: keyof typeof ESTILOS
  funciones: string[]
  agente: AgentName
  modelo: string
}

const limpio = (x: unknown, largo: number) => String(x ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, largo)
export const slug = (nombre: string) => fold(nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'mi-app'

export class Aviso extends Error {}
export function validar(x: Record<string, unknown>): NuevaApp {
  const tipo = x.tipo as Tipo
  if (!Object.hasOwn(QUE_HACER, tipo)) throw new Aviso('Elige qué quieres hacer.')
  const nombre = limpio(x.nombre, 60).replace(/[«»`$\n]/g, '')
  if (!nombre) throw new Aviso('Ponle un nombre.')
  const agente = x.agente as AgentName
  const modelo = String(x.modelo ?? '')
  if (!Object.hasOwn(MODELOS, agente) || !MODELOS[agente]!.some((m) => m.id === modelo)) throw new Aviso('Elige quién la construye.')
  return {
    tipo,
    nombre,
    agente,
    modelo,
    descripcion: limpio(x.descripcion, 2000),
    estilo: Object.hasOwn(ESTILOS, String(x.estilo)) ? (x.estilo as keyof typeof ESTILOS) : 'claro',
    funciones: (Array.isArray(x.funciones) ? x.funciones : []).slice(0, 12).map((f) => limpio(f, 80)).filter(Boolean),
  }
}
/** El pedido completo que recibe el agente. */
export function armarPedido(n: NuevaApp): string {
  const suyo = [
    n.descripcion && `En palabras de quien la pide: ${n.descripcion}`,
    n.funciones.length && `Además tiene que tener: ${n.funciones.join(', ')}.`,
    ESTILOS[n.estilo].pedido,
  ].filter(Boolean).join('\n')
  if (n.tipo === 'pagina') {
    return `Crea ${QUE_HACER.pagina.frase} «${n.nombre}» en esta carpeta (está vacía). Una sola página, sin backend ni base de datos, con textos en español que se puedan cambiar fácil, que se vea bien en el celular y en el computador. Sin bajar la pantalla se tiene que entender qué ofrece y cómo contactar; sin grandes espacios vacíos ni cosas encimadas, y con un mismo color para todos los botones. Si falta un dato (teléfono, precio, dirección), no lo inventes: deja un texto que diga qué poner ahí.\n${suyo}\n${CIERRE.trim()}`
  }
  return pedidoDe(n.tipo, `${QUE_HACER[n.tipo].frase}, «${n.nombre}».`).replace(CIERRE, `${suyo}\n${CIERRE}`)
}
const pedidoCambio = (texto: string, antes = '') => `La app de esta carpeta ya existe y funciona. Haz solo este cambio, sin rehacer lo demás:\n${texto}\n\n${antes && `Antes quedó a medias otro cambio, que ya no se pide. Si dejó algo roto o sin terminar, arréglalo o quítalo: ${antes}\n\n`}Cuando compile (npm run build), si la app tiene servidor llama puzel_reglas con comprobar: true y corrige lo que falle.`
const CONTINUAR = 'La app de esta carpeta quedó a medias. Mira qué falta de lo pedido (puzel_mapa), termínalo, haz que compile (npm run build) y, si tiene servidor, llama puzel_reglas con comprobar: true y corrige hasta que cumpla todas.'

const terminarCambio = (texto: string) => `La app de esta carpeta ya existía y funcionaba, y quedó un cambio a medias. Mira qué alcanzó a hacerse y termina solo este cambio, sin rehacer lo demás:\n${texto}\n\nCuando compile (npm run build), si la app tiene servidor llama puzel_reglas con comprobar: true y corrige lo que falle.`

/**
 * ¿Se acabó el uso del asistente (gratis, del plan o de la cuenta)? OpenCode lo reintenta sin fin y solo lo anota en sus
 * registros. Un «espera un momento» (rate limit, 429, sobrecarga) no cuenta: ese se pasa solo. Tampoco el del modelo
 * chico que le pone título a la conversación (small=true).
 */
export const limiteAgotado = (linea: string): boolean =>
  !/\bsmall=true\b/.test(linea) && /usage limit (has been )?(reached|exceeded)|(hit|reached) your (\w+[ -]){0,2}limit|insufficient (balance|credits?|quota)|out of credits|credit balance is too low|exceeded your current quota/i.test(linea)
function avisoLimite(agente: AgentName, modelo: string): string {
  const nombre = MODELOS[agente]?.find((m) => m.id === modelo)?.titulo.split(',')[0] ?? modelo
  const que = agente === 'claude' ? 'el uso de tu cuenta de Claude' : modelo.endsWith('-free') ? `el uso gratis de ${nombre}` : 'el uso de tu plan OpenCode Go'
  return `Se acabó ${que} por ahora. Espera unas horas o sigue con otro asistente${modelo.endsWith('-free') ? ' (los gratis suelen compartir el límite)' : ''}. Lo que llevaba hecho quedó guardado.`
}

/** Un evento del agente (OpenCode o Claude Code) → qué paso es y una frase que entiende cualquiera. */
export function traducir(linea: string): { paso?: number; ahora?: string; costo?: number; tokens?: number; reglas?: { cumple: number; total: number }; error?: string } {
  let ev: any
  try {
    ev = JSON.parse(linea)
  } catch {
    return {}
  }
  if (!ev || typeof ev !== 'object') return {}
  if (ev.type === 'error') return { error: limpio(ev.error?.data?.message ?? ev.error?.message ?? ev.error?.name, 300) }
  if (ev.type === 'step_finish') {
    const t = ev.part?.tokens ?? {}
    return { costo: Number(ev.part?.cost) || 0, tokens: [t.input, t.output, t.reasoning, t.cache?.read, t.cache?.write].reduce((a, x) => a + (Number(x) || 0), 0) }
  }
  if (ev.type === 'result') return { costo: Number(ev.total_cost_usd) || 0, ...(ev.is_error ? { error: limpio(ev.result, 300) } : {}) }
  const usos: { nombre: string; entrada: any; salida: string }[] = []
  if (ev.type === 'tool_use') usos.push({ nombre: String(ev.part?.tool ?? ''), entrada: ev.part?.state?.input ?? {}, salida: String(ev.part?.state?.output ?? '') })
  for (const b of Array.isArray(ev.message?.content) ? ev.message.content : []) {
    if (b?.type === 'tool_use') usos.push({ nombre: String(b.name), entrada: b.input ?? {}, salida: '' })
    if (b?.type === 'tool_result') usos.push({ nombre: '', entrada: {}, salida: typeof b.content === 'string' ? b.content : JSON.stringify(b.content ?? '') })
  }
  const r: ReturnType<typeof traducir> = {}
  for (const u of usos) {
    const archivo = String(u.entrada.filePath ?? u.entrada.file_path ?? '')
    const orden = String(u.entrada.command ?? '')
    const todas = /Cumple las (\d+) reglas/.exec(u.salida)
    const parte = /(\d+) de (\d+) reglas cumplen/.exec(u.salida)
    if (todas) r.reglas = { cumple: Number(todas[1]), total: Number(todas[1]) }
    else if (parte) r.reglas = { cumple: Number(parte[1]), total: Number(parte[2]) }
    if (/puzel_reglas$/.test(u.nombre)) Object.assign(r, { paso: 4, ahora: 'Pruebo pagos repetidos, claves equivocadas, mucha gente a la vez…' })
    else if (/puzel_(plan|add|base)$/.test(u.nombre)) Object.assign(r, { paso: 0, ahora: 'Preparo la carpeta y lo que necesita la app' })
    else if (/\bbuild\b|\btsc\b/.test(orden)) Object.assign(r, { paso: 3, ahora: 'Reviso que todo calce' })
    else if (/(^|\/)(servidor|server)\//.test(archivo)) Object.assign(r, { paso: 1, ahora: 'Escribo lo que guarda los datos y cuida las cuentas' })
    else if (/\.(tsx|css|html)$/.test(archivo)) Object.assign(r, { paso: 2, ahora: 'Dibujo las páginas' })
  }
  return r
}

interface Vista {
  app: App | null
  proceso: ChildProcess | null
  serv: Servicios | null
  url: string
}

export class Taller {
  private trabajos = new Map<string, ChildProcess>()
  private vistas = new Map<string, Vista>()
  private ocupados = new Set<string>()
  readonly raiz: string
  constructor(
    raiz = process.env.PUZEL_TALLER ?? join(homedir(), 'Puzel'),
    private readonly mcp: string[] = [],
    /** sin señales del asistente: cuándo se avisa y cuándo se detiene. En 28 apps reales, el silencio más largo fue de 4 minutos */
    private readonly espera = { avisa: 5 * 60_000, corta: 10 * 60_000, cada: 5000 },
  ) {
    this.raiz = resolve(raiz)
  }

  opciones() {
    const agentes = detectAgents().filter((a) => MODELOS[a])
    return {
      tipos: Object.entries(QUE_HACER).map(([id, t]) => ({ id, titulo: t.titulo, ejemplo: t.ejemplo, funciones: FUNCIONES()[id]?.funciones.map(([n]) => n) ?? [], grandes: FUNCIONES()[id]?.apps.map(([n]) => n) ?? [] })),
      estilos: Object.entries(ESTILOS).map(([id, e]) => ({ id, titulo: e.titulo })),
      // primero lo gratis: es lo que queda elegido si la persona solo aprieta «Crear»
      constructores: (['opencode', 'claude'] as const).filter((a) => agentes.includes(a)).flatMap((a) => MODELOS[a]!.map((m) => ({ agente: a, programa: AGENT_LABEL[a], modelo: m.id, titulo: m.titulo }))),
      pasos: PASOS,
      carpeta: this.raiz,
      // sin aislar no se lanza: la página lo dice antes de que la persona responda todo
      impedimento: sePuedeAislar() ? '' : NO_AISLA,
    }
  }

  private dir(id: string): string {
    if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(id)) throw new Aviso('Esa app no existe.')
    const d = join(this.raiz, id)
    if (!existsSync(join(d, '.puzel', 'taller.json')) || lstatSync(d).isSymbolicLink()) throw new Aviso('Esa app no existe.')
    return d
  }
  private leer(id: string): Proyecto {
    const p = JSON.parse(readFileSync(join(this.dir(id), '.puzel', 'taller.json'), 'utf8')) as Proyecto
    p.id = id
    Object.assign(p, this.elegido(id, p))
    // si el computador se apagó a mitad de camino, no hay nadie trabajando
    if ((p.fase === 'trabajando' || p.fase === 'probando') && !this.trabajos.has(id) && !this.ocupados.has(id)) Object.assign(p, { fase: 'detenida', lento: false })
    // apps de una versión anterior
    p.hecha ??= existsSync(join(this.dir(id), 'dist'))
    p.aMedias ??= ''
    p.lento ??= false
    return p
  }
  /**
   * Qué asistente y modelo eligió la persona. Se guarda fuera de la carpeta de la app: el asistente escribe en ella y
   * podría cambiarlo para recibir otra clave o gastar de otra cuenta.
   */
  private elegido(id: string, p: Pick<Proyecto, 'agente' | 'modelo'>): Pick<Proyecto, 'agente' | 'modelo'> {
    const f = join(this.raiz, '.puzel', `${id}.json`)
    if (!existsSync(f)) {
      // app de una versión anterior: lo que dice su carpeta no es de fiar, así que sigue con un modelo gratis
      const gratis = MODELOS.opencode!.filter((m) => m.id.endsWith('-free'))
      mkdirSync(dirname(f), { recursive: true })
      writeFileSync(f, JSON.stringify({ agente: 'opencode', modelo: (gratis.find((m) => m.id === p.modelo) ?? gratis[0]!).id }))
    }
    const { agente, modelo } = JSON.parse(readFileSync(f, 'utf8')) as Proyecto
    return { agente, modelo }
  }
  /** La persona elige otro asistente para seguir. Solo de la lista, y solo desde la página. */
  private elegir(id: string, x: Record<string, unknown>) {
    if (x.modelo === undefined) return
    const agente = x.agente as AgentName
    const modelo = String(x.modelo)
    if (!Object.hasOwn(MODELOS, agente) || !MODELOS[agente]!.some((m) => m.id === modelo)) throw new Aviso('Elige quién la construye.')
    if (!detectAgents().includes(agente)) throw new Aviso(`${AGENT_LABEL[agente]} no está instalado.`)
    this.leer(id)
    writeFileSync(join(this.raiz, '.puzel', `${id}.json`), JSON.stringify({ agente, modelo }))
  }
  private guardar(id: string, cambio: Partial<Proyecto>): Proyecto {
    const p = { ...this.leer(id), ...cambio }
    const d = join(this.raiz, id)
    const tmp = safeTarget(d, '.puzel/taller.json.tmp')
    writeFileSync(tmp, JSON.stringify(p, null, 2))
    renameSync(tmp, safeTarget(d, '.puzel/taller.json'))
    return p
  }
  lista(): Proyecto[] {
    if (!existsSync(this.raiz)) return []
    return readdirSync(this.raiz)
      .flatMap((id) => {
        try {
          return [this.leer(id)]
        } catch {
          return []
        }
      })
      .sort((a, b) => b.creado.localeCompare(a.creado))
  }
  ver(id: string) {
    const p = this.leer(id)
    const v = this.vistas.get(id)
    const est = readEstado(this.dir(id))
    const porN = new Map(reglas().map((r) => [r.n, r.regla]))
    return {
      ...p,
      carpeta: join(this.raiz, id),
      pendientes: Object.entries(est?.reglas ?? {}).filter(([, r]) => r.estado !== 'cumple').map(([n, r]) => ({ n: Number(n), regla: porN.get(Number(n)) ?? '', falta: r.estado === 'falta' })),
      vista: v && {
        url: v.url,
        admin: v.app ? ADMIN : null,
        correos: (v.serv?.correos ?? []).slice(-20).reverse(),
      },
    }
  }

  crear(datos: Record<string, unknown>): Proyecto {
    const n = validar(datos)
    if (!sePuedeAislar()) throw new Aviso(NO_AISLA)
    if (!detectAgents().includes(n.agente)) throw new Aviso(`${AGENT_LABEL[n.agente]} no está instalado.`)
    mkdirSync(this.raiz, { recursive: true })
    let id = slug(n.nombre)
    for (let i = 2; existsSync(join(this.raiz, id)); i++) id = `${slug(n.nombre)}-${i}`
    const d = join(this.raiz, id)
    mkdirSync(join(d, '.puzel'), { recursive: true })
    const p: Proyecto = { id, nombre: n.nombre, tipo: n.tipo, agente: n.agente, modelo: n.modelo, creado: new Date().toISOString(), fase: 'trabajando', paso: 0, ahora: 'Empiezo', reglas: null, costo: 0, tokens: 0, cambios: [], error: '', hecha: false, aMedias: '', lento: false }
    writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify(p, null, 2))
    mkdirSync(join(this.raiz, '.puzel'), { recursive: true })
    writeFileSync(join(this.raiz, '.puzel', `${id}.json`), JSON.stringify({ agente: n.agente, modelo: n.modelo }))
    const pedido = armarPedido(n)
    updateEstado(d, (e) => void (e.pedidos = [pedido]))
    void this.lanzar(id, pedido)
    return p
  }
  cambiar(id: string, texto: unknown, quien: Record<string, unknown> = {}) {
    const t = limpio(texto, 2000)
    if (!t) throw new Aviso('Cuéntame qué quieres cambiar.')
    this.libre(id)
    this.elegir(id, quien)
    const antes = this.leer(id)
    const p = this.guardar(id, { cambios: [...antes.cambios, t].slice(-50), aMedias: t, paso: 2, ahora: 'Leo lo que pediste' })
    void this.lanzar(id, pedidoCambio(t, antes.aMedias))
    return p
  }
  continuar(id: string, quien: Record<string, unknown> = {}) {
    this.libre(id)
    this.elegir(id, quien)
    const { aMedias } = this.leer(id)
    void this.lanzar(id, aMedias ? terminarCambio(aMedias) : existsSync(join(this.dir(id), 'package.json')) ? CONTINUAR : (readEstado(this.dir(id))?.pedidos[0] ?? CONTINUAR))
    return this.leer(id)
  }
  private libre(id: string) {
    if (this.trabajos.has(id) || this.ocupados.has(id)) throw new Aviso('Todavía estoy trabajando en esa app. Espera a que termine.')
    if (this.trabajos.size >= 2) throw new Aviso('Ya estoy haciendo dos apps a la vez. Espera a que termine una.')
  }
  detener(id: string) {
    this.dir(id)
    const h = this.trabajos.get(id)
    this.trabajos.delete(id)
    if (h) matar(h)
    return this.guardar(id, { fase: 'detenida', ahora: '', lento: false })
  }

  private async lanzar(id: string, pedido: string) {
    const d = this.dir(id)
    void this.cerrar(id) // nunca la app andando mientras el agente trabaja en su carpeta
    const { agente, modelo } = this.leer(id)
    // la app que se probó puede escribir en su carpeta: la configuración del agente se hace de nuevo cada vez, para que
    // no le agregue permisos ni programas propios
    for (const f of ['opencode.json', 'opencode.jsonc', '.opencode', '.mcp.json', '.claude', 'CLAUDE.md', 'AGENTS.md']) rmSync(safeTarget(d, f), { recursive: true, force: true })
    prepareProject(d, agente, this.mcp)
    this.guardar(id, { fase: 'trabajando', error: '', lento: false })
    const args =
      agente === 'claude'
        ? ['-p', pedido, '--agent', 'puzel', '--model', modelo, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits', '--mcp-config', join(d, '.mcp.json'), '--strict-mcp-config', '--allowedTools', 'Bash,Read,Write,Edit,Glob,Grep,mcp__puzel']
        : ['run', pedido, '--format', 'json', '--model', modelo, '--auto', '--agent', 'puzel', '--dir', d, '--print-logs', '--log-level', 'ERROR']
    let e: Encerrado
    this.ocupados.add(id)
    try {
      e = process.env.PUZEL_SIN_ENCIERRO ? sinEncerrar(agente, args, entornoAgente()) : await encerrarAgente(d, agente, modelo, args)
    } catch (x) {
      return void this.guardar(id, { fase: 'fallo', ahora: '', error: x instanceof Error ? x.message : String(x) })
    } finally {
      this.ocupados.delete(id)
    }
    // la persona la detuvo mientras se preparaba el encierro
    if ((JSON.parse(readFileSync(join(d, '.puzel', 'taller.json'), 'utf8')) as Proyecto).fase !== 'trabajando') return e.limpiar()
    // con sus propios procesos: un «pkill node» del agente no cierra el Studio, y al detenerlo se cierra todo lo suyo
    const h = spawn(e.cmd, e.args, {
      cwd: d,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...e.env, PWD: d, PUZEL_ROOT: d, OPENCODE_CONFIG_CONTENT: JSON.stringify({ permission: { external_directory: 'deny' } }) },
    })
    this.trabajos.set(id, h)
    let cola = ''
    let error = ''
    // por qué lo detuvo Puzel, si lo detuvo
    let razon = ''
    const cortar = (por: string) => {
      razon ||= por
      matar(h)
    }
    const tope = setTimeout(() => cortar('El asistente tardó demasiado y lo detuve. Lo que llevaba hecho quedó guardado.'), 75 * 60_000)
    // se cuenta de a pasos y no con la hora: si el computador se suspende, ese rato no es silencio
    let quieto = 0
    const reloj = setInterval(() => {
      if (this.trabajos.get(id) !== h) return
      quieto += this.espera.cada
      if (quieto >= this.espera.corta) cortar('El asistente dejó de responder y lo detuve. Puedes seguir desde donde quedó, o hacerlo con otro asistente.')
      else if (quieto >= this.espera.avisa && !this.leer(id).lento) this.guardar(id, { lento: true })
    }, this.espera.cada)
    const lineas = (f: (l: string) => void) => {
      let resto = ''
      return (x: Buffer) => {
        resto += String(x)
        const ls = resto.split('\n')
        resto = (ls.pop() ?? '').slice(-1_000_000)
        if (this.trabajos.get(id) === h) ls.forEach(f)
      }
    }
    h.stdout!.on('data', lineas((l) => {
      const t = traducir(l)
      if (t.error) error = limiteAgotado(t.error) ? avisoLimite(agente, modelo) : t.error
      else if (t.tokens) error = '' // siguió trabajando después del tropiezo
      quieto = 0
      const p = this.leer(id)
      if (!Object.keys(t).length && !p.lento) return
      this.guardar(id, { lento: false, paso: Math.max(p.paso, t.paso ?? 0), ahora: t.ahora ?? p.ahora, reglas: t.reglas ?? p.reglas, costo: p.costo + (t.costo ?? 0), tokens: p.tokens + (t.tokens ?? 0) })
    }))
    h.stderr!.on('data', lineas((l) => {
      if (agente === 'opencode' && /\blevel=ERROR\b/.test(l)) return void (limiteAgotado(l) && cortar(avisoLimite(agente, modelo)))
      cola = `${cola}${l}\n`.slice(-600)
    }))
    h.on('error', (x) => (error = x.message))
    h.on('close', (codigo) => {
      clearTimeout(tope)
      clearInterval(reloj)
      e.limpiar()
      if (this.trabajos.get(id) !== h) return // la detuvo la persona
      this.trabajos.delete(id)
      error = razon || error
      if (!existsSync(join(d, 'package.json'))) return void this.guardar(id, { fase: 'fallo', ahora: '', lento: false, error: error || limpio(cola, 300) || `El asistente terminó sin crear nada (código ${codigo}).` })
      if (!error && codigo !== 0) error = 'El asistente se cerró antes de terminar.'
      // una app nueva sin terminar también puede compilar: es la base vacía, y no hay que decir que está lista
      if (error && !this.leer(id).hecha) return void this.guardar(id, { fase: 'detenida', ahora: '', lento: false, error })
      void this.revisar(id, error)
    })
  }

  /** Al terminar el agente no se le cree: se compila y se prueba aquí. `fallo`: por qué no terminó el asistente ('' si terminó bien). */
  async revisar(id: string, fallo?: string): Promise<Proyecto> {
    this.libre(id)
    this.ocupados.add(id)
    const d = this.dir(id)
    // si el cambio no terminó, la app puede seguir funcionando, pero se dice que el cambio quedó a medias
    const cierre = { ahora: '', lento: false, ...(fallo === undefined ? {} : { error: fallo, ...(fallo ? {} : { aMedias: '' }) }) }
    try {
      this.guardar(id, { fase: 'probando', lento: false, paso: 4, ahora: 'Compruebo el resultado por mi cuenta' })
      const [c, a] = comando(d, ['npm', 'run', 'build', '--silent'], { red: false })
      const b = await correr(c, a, d)
      if (b.codigo !== 0) return this.guardar(id, { ...cierre, fase: 'con_pendientes', error: fallo || `No compila: ${limpio(b.salida.split('\n').filter((l) => /error/i.test(l)).slice(0, 3).join(' · '), 400)}` })
      this.guardar(id, { hecha: true })
      if (this.leer(id).tipo === 'pagina') return this.guardar(id, { ...cierre, fase: 'lista' })
      // lo que escribió el asistente se prueba sin red: solo ve los servicios de mentira
      App.aislar = true
      const r = (await comprobar(d)).resultados
      const cumple = r.filter((x) => x.estado === 'cumple').length
      return this.guardar(id, { error: '', ...cierre, fase: cumple === r.length ? 'lista' : 'con_pendientes', reglas: { cumple, total: r.length } })
    } catch (e) {
      return this.guardar(id, { ...cierre, fase: 'con_pendientes', error: fallo || limpio(e instanceof Error ? e.message : e, 400) })
    } finally {
      this.ocupados.delete(id)
    }
  }

  /** Abre la app para mirarla: con correos, pagos e IA de mentira, y sus datos guardados en .puzel/vista. */
  async abrir(id: string) {
    const d = this.dir(id)
    if (this.vistas.has(id)) return this.ver(id)
    if (this.trabajos.has(id) || this.ocupados.has(id)) throw new Aviso('Todavía estoy trabajando en esa app. Espera a que termine.')
    if (!existsSync(join(d, 'dist'))) throw new Aviso('Todavía no hay nada que mostrar.')
    if (this.leer(id).tipo === 'pagina') {
      const { puertoLibre } = await import('./comprobar/arnes')
      const puerto = await puertoLibre()
      const ver = ['node', 'node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(puerto), '--strictPort', '--configLoader', 'runner']
      const puente = puedeEncerrar() ? await abrirPuente(puerto, 0) : null
      const [c, a] = puente ? comando(d, ['node', '--input-type=module', '-e', puente.programa, String(puerto), '0', ...ver], { red: false }) : comando(d, ver)
      const datos = safeTarget(d, '.puzel/vista')
      mkdirSync(datos, { recursive: true })
      const h = spawn(c, a, { cwd: d, detached: true, stdio: 'ignore', env: entornoLimpio(puente ? { PUZEL_PUENTE: puente.carpeta, PUZEL_DATOS: datos } : {}) })
      h.on('close', () => puente?.cerrar())
      const url = `http://127.0.0.1:${puerto}`
      this.vistas.set(id, { app: null, proceso: h, serv: null, url })
      h.on('exit', () => this.vistas.delete(id))
      for (let i = 0; i < 80 && this.vistas.has(id); i++) {
        if (await fetch(url).then((r) => r.ok, () => false)) return this.ver(id)
        await new Promise((ok) => setTimeout(ok, 150))
      }
      await this.cerrar(id)
      throw new Aviso('La página no abrió.')
    }
    const serv = await new Servicios().abrir()
    const datos = safeTarget(d, '.puzel/vista')
    const app = new App(d, serv, {}, { datos } as App)
    app.aislada = true
    serv.alPagar = async (c, crudo, firma) => {
      await fetch(`${app.url}/api/pagos/aviso`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-firma': firma }, body: crudo, signal: AbortSignal.timeout(10_000) }).catch(() => {})
      return c.estado === 'aprobado' ? app.url : `${app.url}/?pago=rechazado`
    }
    serv.extra['POST /ia'] = () => ({ texto: 'Esta es una respuesta de prueba. Cuando publiques, aquí contestará la IA de verdad.', tokens: 20 })
    serv.extra['POST /push'] = serv.extra['POST /sms'] = () => ({ ok: true })
    serv.extra['POST /convertidor'] = () => ({ estado: 'listo', duracion: 60 })
    serv.extra['POST /transferencias'] = () => ({ estado: 'pagada' })
    this.vistas.set(id, { app, proceso: null, serv, url: '' })
    try {
      await app.iniciar()
    } catch (e) {
      await this.cerrar(id)
      throw new Aviso(this.leer(id).aMedias ? 'La app no abrió, porque quedó un cambio a medias. Termínalo y vuelve a abrirla.' : `La app no abrió: ${limpio(e instanceof Error ? e.message : e, 300)}`)
    }
    this.vistas.get(id)!.url = app.url
    return this.ver(id)
  }
  async cerrar(id: string) {
    const v = this.vistas.get(id)
    this.vistas.delete(id)
    await v?.app?.detener()
    if (v?.proceso) matar(v.proceso)
    v?.serv?.cerrar()
  }
  async cerrarTodo() {
    for (const h of this.trabajos.values()) matar(h)
    this.trabajos.clear()
    for (const id of [...this.vistas.keys()]) await this.cerrar(id)
  }

  async comparar(id: string): Promise<string> {
    const { comparar, escribirComparacion } = await import('./comparar')
    const d = this.dir(id)
    sinEnlaces(d)
    return readFileSync(await escribirComparacion(d, await comparar(d, this.leer(id).tipo === 'pagina' ? undefined : `${CONTRATOS[this.leer(id).tipo as keyof typeof CONTRATOS].intro} servidor`), false), 'utf8')
  }

  /** Qué falta para publicarla y dónde. Solo informa: crear cuentas, pagar y publicar lo hace la persona. */
  async publicar(id: string) {
    const d = this.dir(id)
    sinEnlaces(d)
    const { loadInfraData, recommend } = await import('./infra')
    const p = this.ver(id)
    const faltan = p.pendientes.filter((x) => x.falta).length
    const conServidor = p.tipo !== 'pagina'
    return {
      lista: p.fase === 'lista',
      avisos: [...(p.fase !== 'lista' ? ['La última prueba no terminó bien: termina la app antes de publicarla.'] : []), ...(faltan ? [`Quedan ${faltan} reglas sin cumplir.`] : [])],
      opciones: recommend(d, loadInfraData()).picks.map((k) => ({ nombre: / en (.+)$/.exec(k.arquetipo.nombre)?.[1] ?? k.arquetipo.nombre, desde: k.precio.administrada.total[0], vps: k.precio.vps.total[0], como: k.arquetipo.ejemplos.slice(0, 2).map((e) => e.repo) })),
      pasos: [
        { titulo: 'Elige dónde va a vivir', detalle: 'Es un computador que está siempre encendido. Arriba tienes lugares que usan apps parecidas, con su precio aproximado. La cuenta la creas tú.' },
        ...(conServidor
          ? [
              { titulo: 'Sube la carpeta', detalle: `Está en ${join(this.raiz, id)}. Trae un Dockerfile: casi todos esos lugares lo reconocen solos.` },
              { titulo: 'Guarda los datos en un disco fijo', detalle: 'Pide un «disco» o «volumen» y conéctalo a la carpeta datos. Sin eso, los datos se borran cada vez que publiques.' },
              { titulo: 'Escribe las claves', detalle: 'APP_SECRETO (una clave larga inventada), APP_URL (la dirección de tu app), ADMIN_EMAIL y ADMIN_CLAVE (tu cuenta), y PROXY_CONFIABLE=1 (esos lugares ponen un intermediario delante). Van en la sección «variables» del lugar que elegiste, nunca en un correo ni en el código.' },
              { titulo: 'Conecta los correos', detalle: 'En la prueba son de mentira. Crea una cuenta en resend.com, verifica tu dominio y escribe dos variables: RESEND_API_KEY y CORREO_DESDE. Sin esto nadie puede confirmar su cuenta.' },
              ...(codigoDe(join(d, 'servidor')).some((f) => !f.archivo.startsWith('base/') && f.texto.includes('PAGO_URL')) ? [{ titulo: 'Conecta los pagos', detalle: 'La app ya sabe cobrar con Mercado Pago: crea una aplicación solo para ella y escribe MP_ACCESS_TOKEN y MP_WEBHOOK_SECRETO. Parte con las credenciales de prueba y compra algo tú antes de poner las reales. El paso a paso está en OPERACION.md.' }] : []),
              ...(p.tipo === 'ia' ? [{ titulo: 'Conecta la IA', detalle: 'En la prueba responde una de mentira. Elige un servicio y pídelo aquí mismo como un cambio, diciendo cuál.' }] : []),
            ]
          : [{ titulo: 'Sube la página', detalle: `La carpeta lista es ${join(this.raiz, id, 'dist')}. En la mayoría de los lugares basta con arrastrarla.` }]),
        { titulo: 'Pruébala antes de compartirla', detalle: `Entra desde tu celular con datos móviles${conServidor ? ', crea una cuenta y úsala como lo haría tu clientela' : ' y revisa que los teléfonos, precios y horarios estén bien'}.` },
        ...(conServidor ? [{ titulo: 'Cuida los respaldos', detalle: 'La app guarda una copia diaria. En OPERACION.md está cómo volver atrás y cómo recuperar los datos.' }] : []),
      ],
    }
  }
}

let funciones: Record<string, { apps: [string, string][]; funciones: [string, string][] }> | undefined
const FUNCIONES = () => (funciones ??= JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', '..', 'data', 'reglas', 'referencias.json'), 'utf8')) as NonNullable<typeof funciones>)

/** Lo que el agente necesita para partir con la cuenta de la persona, y nada más: otras claves de su terminal no pasan. */
export const entornoAgente = (env: NodeJS.ProcessEnv = process.env): Record<string, string> =>
  Object.fromEntries(Object.entries(env).filter((x): x is [string, string] => x[1] !== undefined && /^(PATH|HOME|USER|LOGNAME|SHELL|LANG|LC_\w+|TZ|TERM|TMPDIR|XDG_\w+|NVM_DIR|npm_config_cache|https?_proxy|no_proxy|HTTPS?_PROXY|NO_PROXY|OPENCODE_\w+|ANTHROPIC_\w+|CLAUDE_CONFIG_DIR|CLAUDE_CODE_OAUTH_TOKEN)$/.test(x[0])))

function matar(h: ChildProcess) {
  if (!h.pid || h.exitCode !== null) return
  try {
    process.kill(-h.pid, 'SIGKILL')
  } catch {}
}
function correr(cmd: string, args: string[], cwd: string): Promise<{ codigo: number; salida: string }> {
  return new Promise((ok) => {
    const h = spawn(cmd, args, { cwd, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: entornoLimpio() })
    let salida = ''
    const junta = (x: Buffer) => (salida = (salida + String(x)).slice(-50_000))
    h.stdout!.on('data', junta)
    h.stderr!.on('data', junta)
    const t = setTimeout(() => matar(h), 5 * 60_000)
    h.on('error', (e) => (salida += e.message))
    h.on('close', (c) => (clearTimeout(t), ok({ codigo: c ?? 1, salida })))
  })
}

const igual = (a: string, b: string) => {
  const [x, y] = [Buffer.from(a), Buffer.from(b)]
  return x.length === y.length && timingSafeEqual(x, y)
}
async function cuerpo(req: IncomingMessage): Promise<Record<string, unknown>> {
  const p: Buffer[] = []
  let n = 0
  for await (const c of req) {
    n += (c as Buffer).length
    if (n > 50_000) throw new Aviso('Es demasiado texto.')
    p.push(c as Buffer)
  }
  const j = p.length ? JSON.parse(Buffer.concat(p).toString('utf8')) : {}
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Aviso('No entendí el pedido.')
  return j
}
/** Sirve el taller en 127.0.0.1. Solo responde a quien trae la llave (el Studio la recibe al lanzarlo). */
export function servirTaller(t: Taller, llave = randomBytes(24).toString('base64url')): Promise<{ url: string; llave: string; server: Server }> {
  const server = createServer((req, res) => {
    const json = (s: number, x: unknown) => res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(x))
    if (!igual(String(req.headers['x-puzel-llave'] ?? ''), llave)) return void json(401, { error: 'Falta la llave.' })
    const ruta = new URL(req.url ?? '/', 'http://x').pathname
    const m = /^\/apps\/([a-z0-9-]+)(?:\/([a-z]+))?$/.exec(ruta)
    void (async () => {
      const GET = req.method === 'GET'
      if (GET && ruta === '/opciones') return json(200, t.opciones())
      if (GET && ruta === '/apps') return json(200, t.lista())
      if (req.method === 'POST' && ruta === '/apps') return json(201, t.crear(await cuerpo(req)))
      if (GET && m && !m[2]) return json(200, t.ver(m[1]!))
      if (GET && m?.[2] === 'publicar') return json(200, await t.publicar(m[1]!))
      if (GET && m?.[2] === 'comparar') return json(200, { html: await t.comparar(m[1]!) })
      if (req.method === 'POST' && m?.[2]) {
        const id = m[1]!
        const hacer: Record<string, () => unknown> = {
          cambiar: async () => {
            const x = await cuerpo(req)
            return t.cambiar(id, x.texto, x)
          },
          continuar: async () => t.continuar(id, await cuerpo(req)),
          detener: () => t.detener(id),
          revisar: () => t.revisar(id),
          abrir: () => t.abrir(id),
          cerrar: async () => (await t.cerrar(id), t.ver(id)),
        }
        if (Object.hasOwn(hacer, m[2])) return json(200, await hacer[m[2]]!())
      }
      json(404, { error: 'No existe.' })
    })().catch((e) => json(e instanceof Aviso || e instanceof SyntaxError ? 400 : 500, { error: e instanceof Aviso ? e.message : 'Algo falló. Intenta de nuevo.', ...(e instanceof Aviso ? {} : { detalle: String(e).slice(0, 300) }) }))
  })
  return new Promise((ok, no) => {
    server.once('error', no)
    server.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${(server.address() as import('node:net').AddressInfo).port}`, llave, server }))
  })
}
