/**
 * El canal de Telegram: la persona le escribe a SU bot y este computador pregunta por los mensajes (getUpdates, sin abrir
 * puertos ni recibir visitas). Aquí se decide quién puede hablar: una sola cuenta, emparejada con un código, y solo en su
 * chat privado con el bot. Todo lo demás se ignora sin responder.
 *
 * En <raíz>/.puzel/celular (0700, fuera de las apps), con archivos que solo lee tu usuario:
 *   telegram.json          la clave del bot, quién está emparejado y si está encendido
 *   telegram-memoria.json  por dónde va la lectura, el último uso y la app elegida
 *   telegram.candado       qué Puzel está leyendo: solo uno a la vez
 */
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { esIdioma, idiomaActual, ponerIdioma, t as tr } from '../idioma'
import { carpetaSegura, escribirSeguro } from '../servicios-cuentas'
import { Aviso, type Taller } from '../taller'
import type { Canal, Carta, Memoria } from './canal'
import { listaOrdenes, Mesa } from './mesa'
import { ApiTelegram, FallaTelegram, pareceClave } from './telegram-api'

interface Persona { id: number; nombre: string; usuario: string; desde: string }
interface Config { clave: string; bot: { id: number; nombre: string; usuario: string }; encendido: boolean; persona: Persona | null }
interface MemoriaT extends Memoria { sigue?: number; cuando?: number; ultimo?: string; idioma?: string }
interface Codigo { texto: string; vence: number; fallos: Map<number, number>; total: number }
export type EstadoTelegram = 'sin_bot' | 'apagado' | 'sin_persona' | 'conectando' | 'escuchando' | 'red' | 'clave' | 'otro' | 'otra_copia' | 'disco'

const T = (k: string, v?: Record<string, string | number>) => tr(`celular.${k}`, v)
/** Telegram acepta 4096; queda lugar para una nota al pie. */
const LARGO = 3800
const VENCE_CODIGO = 5 * 60_000
/** Más viejo que esto (el computador estaba apagado o suspendido): se pregunta antes de hacerlo. */
const VIEJO = 3 * 60_000
const FALLOS_CUENTA = 3
const FALLOS_CODIGO = 20
/** Tras una semana sin mensajes la numeración de Telegram salta a cualquier número: pasados 3 días no se usa la nuestra. */
const NUMERACION = 3 * 86_400_000
const CANDADO_VIEJO = 20_000
/** Sin letras que se confundan (0/O, 1/I/L). Ocho dan 31^8 combinaciones. */
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
/** Señales de que el mensaje no lo escribió ahora esa persona, a mano, en su chat con el bot. */
const AJENO = ['forward_origin', 'forward_from', 'forward_from_chat', 'forward_sender_name', 'forward_date', 'is_automatic_forward', 'edit_date', 'sender_chat', 'via_bot', 'sender_business_bot', 'business_connection_id', 'guest_query_id', 'guest_bot_caller_user', 'guest_bot_caller_chat', 'is_from_offline', 'receiver_user', 'ephemeral_message_id']

const huella = (x: string) => createHash('sha256').update(x).digest()
/** Nombres de otros: en un renglón, cortos y sin letras invisibles. */
const nombre = (x: unknown) => String(x ?? '').replace(/[\p{Cf}\p{Cc}\p{Co}\p{Cs}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60)
const dormir = (ms: number, corte: AbortSignal) =>
  new Promise<void>((ok) => {
    if (corte.aborted) return ok()
    const fin = () => (clearTimeout(r), corte.removeEventListener('abort', fin), ok())
    const r = setTimeout(fin, ms)
    corte.addEventListener('abort', fin)
  })

/** El chat privado de una persona con el bot, o null si el mensaje es de otra clase. */
function chatPropio(m: any): number | null {
  const id = m?.from?.id
  if (!m || typeof m !== 'object' || !Number.isSafeInteger(id) || m.from.is_bot !== false) return null
  if (m.chat?.type !== 'private' || m.chat.id !== id || AJENO.some((k) => m[k] !== undefined)) return null
  return id
}

interface Opciones { base?: string; vencePermiso?: number; vencerCodigo?: number; /** segundos que dura cada pregunta por mensajes */ larga?: number; /** el primer intento tras una falla de red (ms) */ reintento?: number; latido?: number }

export class Telegram implements Canal {
  readonly largo = LARGO
  private readonly carpeta: string
  private readonly yo = randomBytes(12).toString('hex')
  private api: ApiTelegram | null = null
  private corte: AbortController | null = null
  private mesa: Mesa | null = null
  private codigo: Codigo | null = null
  private estado: EstadoTelegram = 'sin_bot'
  private fila: Promise<unknown> = Promise.resolve()
  private entrada: Promise<unknown> = Promise.resolve()

  constructor(readonly t: Taller, private readonly o: Opciones = {}) {
    this.carpeta = join(t.raiz, '.puzel', 'celular')
  }

  // ---------- lo guardado ----------

  private f = (n: string) => join(this.carpeta, n)
  private leerArchivo<T>(n: string): T | null {
    try {
      if (lstatSync(this.f(n)).isSymbolicLink()) return null
      return JSON.parse(readFileSync(this.f(n), 'utf8')) as T
    } catch {
      return null
    }
  }
  /** Se lee cada vez: otra ventana de Puzel pudo desemparejar. */
  private config(): Config | null {
    const c = this.leerArchivo<Config>('telegram.json')
    return c && typeof c.clave === 'string' && pareceClave(c.clave) && c.bot ? c : null
  }
  private ponerConfig(c: Config) {
    escribirSeguro(this.f('telegram.json'), JSON.stringify(c))
  }
  /** Para desemparejar o apagar: si no se puede escribir (disco lleno), se olvida todo antes que seguir haciendo caso. */
  private cerrarConfig(c: Config) {
    try {
      this.ponerConfig(c)
    } catch {
      rmSync(this.f('telegram.json'), { force: true })
    }
  }
  private memoria = {
    leer: (): MemoriaT => this.leerArchivo<MemoriaT>('telegram-memoria.json') ?? {},
    guardar: (x: MemoriaT) => escribirSeguro(this.f('telegram-memoria.json'), JSON.stringify(x)),
  }
  private anotar(x: Partial<MemoriaT>) {
    this.memoria.guardar({ ...this.memoria.leer(), ...x })
  }
  /** Solo un Puzel lee los mensajes. El candado de uno que se cerró mal se toma cuando deja de latir. */
  private candado(): boolean {
    const f = this.f('telegram.candado')
    carpetaSegura(this.carpeta)
    for (let i = 0; i < 2; i++) {
      try {
        writeFileSync(f, this.yo, { flag: 'wx', mode: 0o600 })
        return true
      } catch {}
      try {
        if (readFileSync(f, 'utf8') === this.yo) return (utimesSync(f, new Date(), new Date()), true)
        if (Date.now() - statSync(f).mtimeMs < CANDADO_VIEJO) return false
        rmSync(f, { force: true })
      } catch {}
    }
    return false
  }
  private soltarCandado() {
    try {
      if (readFileSync(this.f('telegram.candado'), 'utf8') === this.yo) rmSync(this.f('telegram.candado'), { force: true })
    } catch {}
  }

  // ---------- lo que ve y hace la pantalla ----------

  ver() {
    const c = this.config()
    // si se encendió desde otra ventana, o se cayó, vuelve a escuchar
    if (this.estado !== 'clave') this.partir()
    const m = this.memoria.leer()
    try {
      if (c && m.idioma !== idiomaActual()) this.anotar({ idioma: idiomaActual() })
    } catch {
      // con el disco lleno igual se puede mirar, y sobre todo desemparejar
    }
    const k = this.codigo && this.codigo.vence > this.ahora() ? this.codigo : null
    return {
      bot: c && { nombre: c.bot.nombre, usuario: c.bot.usuario },
      encendido: !!c?.encendido,
      persona: c?.persona ?? null,
      estado: (!c ? 'sin_bot' : !c.encendido ? 'apagado' : this.corte ? this.estado : this.estado === 'clave' ? 'clave' : !c.persona ? 'sin_persona' : 'conectando') as EstadoTelegram,
      codigo: k && { texto: `${k.texto.slice(0, 4)}-${k.texto.slice(4)}`, vence: Math.max(0, Math.round((k.vence - this.ahora()) / 1000)), fallos: k.total },
      ultimo: m.ultimo ?? null,
      pedido: this.mesa?.pedido ?? null,
      trabajando: !!this.mesa?.trabajando,
    }
  }
  /** Revisa la clave con Telegram y la guarda. Ningún aviso la repite. */
  async conectar(x: unknown) {
    const clave = String(x ?? '').trim()
    if (!pareceClave(clave)) throw new Aviso(T('aviso.clave_forma'))
    const api = this.nuevaApi(clave)
    const { bot, web } = await (async () => ({
      bot: await api.pedir<any>('getMe'),
      web: await api.pedir<{ url?: string }>('getWebhookInfo'),
    }))().catch((e) => {
      throw new Aviso(T(e instanceof FallaTelegram && e.tipo === 'clave' ? 'aviso.clave_mala' : 'aviso.sin_red'))
    })
    if (!Number.isSafeInteger(bot?.id) || bot.is_bot !== true) throw new Aviso(T('aviso.clave_mala'))
    // ya lo usa otro programa: no se le quita
    if (web?.url) throw new Aviso(T('aviso.bot_ocupado'))
    await this.cortar()
    this.api = api
    const antes = this.config()
    const mismo = antes?.bot.id === bot.id
    if (!mismo) this.memoria.guardar({ idioma: idiomaActual() })
    this.ponerConfig({ clave, bot: { id: bot.id, nombre: nombre(bot.first_name), usuario: String(bot.username ?? '').replace(/\W/g, '') }, encendido: true, persona: (mismo && antes?.persona) || null })
    this.estado = 'conectando'
    this.partir()
    return this.ver()
  }
  /** Un código nuevo, de un solo uso. El anterior deja de servir. */
  async emparejar() {
    const c = this.config()
    if (!c) throw new Aviso(T('aviso.sin_bot'))
    if (c.persona) throw new Aviso(T('aviso.ya_emparejado'))
    if (!c.encendido) this.ponerConfig({ ...c, encendido: true })
    if (!this.candado()) throw new Aviso(T('aviso.otra_copia'))
    // de paso queda la hora de Telegram: con ella se mide cuándo vence el código
    this.api ??= this.nuevaApi(c.clave)
    await this.api.pedir('getMe').catch((e) => {
      throw new Aviso(T(e instanceof FallaTelegram && e.tipo === 'clave' ? 'aviso.clave_mala' : 'aviso.sin_red'))
    })
    this.codigo = { texto: Array.from({ length: 8 }, () => LETRAS[randomInt(LETRAS.length)]).join(''), vence: this.ahora() + (this.o.vencerCodigo ?? VENCE_CODIGO), fallos: new Map(), total: 0 }
    this.partir()
    return this.ver()
  }
  async encender(si: boolean) {
    const c = this.config()
    if (!c) throw new Aviso(T('aviso.sin_bot'))
    if (si) {
      this.ponerConfig({ ...c, encendido: true })
      this.partir()
    } else {
      this.cerrarConfig({ ...c, encendido: false })
      await this.cortar()
    }
    return this.ver()
  }
  /** Corta todo en el acto: nadie manda, los botones no sirven y lo que hacía la IA por el celular se detiene. */
  async desemparejar() {
    const c = this.config()
    if (c) this.cerrarConfig({ ...c, persona: null })
    await this.cortar()
    try {
      this.memoria.guardar({ ...this.memoria.leer(), app: undefined, convs: undefined, enCurso: undefined, ultimo: undefined })
    } catch {
      rmSync(this.f('telegram-memoria.json'), { force: true })
    }
    return this.ver()
  }
  /** Se borró una app: se detiene lo que hacía para el celular y se olvida lo que se recordaba de ella. */
  async olvidar(app: string) {
    await this.mesa?.olvidar(app)
    const m = this.memoria.leer()
    if (m.app !== app && m.enCurso !== app && !m.convs?.[app]) return
    const { [app]: _, ...convs } = m.convs ?? {}
    try {
      this.memoria.guardar({ ...m, convs, app: m.app === app ? undefined : m.app, enCurso: m.enCurso === app ? undefined : m.enCurso })
    } catch {
      // sin poder escribir queda solo un número de conversación que ya no existe
    }
  }
  /** Olvida el bot y su clave. */
  async quitar() {
    rmSync(this.f('telegram.json'), { force: true })
    await this.cortar()
    rmSync(this.f('telegram-memoria.json'), { force: true })
    return this.ver()
  }

  // ---------- escuchar ----------

  private nuevaApi(clave: string) {
    const a = new ApiTelegram(clave, this.o.base)
    a.desfase = this.api?.desfase ?? 0
    return a
  }
  ahora = () => Date.now() + (this.api?.desfase ?? 0)
  private codigoVigente = () => !!this.codigo && this.codigo.vence > this.ahora()

  /** Empieza a escuchar si hay a quién: alguien emparejado, o un código esperando. */
  partir() {
    const c = this.config()
    if (this.corte || !c?.encendido || !(c.persona || this.codigoVigente())) return
    const m = this.memoria.leer()
    // recién abierto, el motor todavía no sabe el idioma de la pantalla
    if (esIdioma(m.idioma) && idiomaActual() === 'es') ponerIdioma(m.idioma)
    this.corte = new AbortController()
    this.api = this.nuevaApi(c.clave)
    this.estado = 'conectando'
    if (c.persona) this.sentar(c.persona)
    const mio = this.corte
    // cada tanto: sigue siendo el que lee, y nadie desemparejó ni apagó desde otra ventana
    const latido = setInterval(() => {
      const h = this.config()
      if (!h?.encendido || h.clave !== c.clave || (this.mesa && !h.persona)) return void this.cortar()
      if (this.estado !== 'otra_copia') this.candado()
    }, this.o.latido ?? 3000).unref()
    mio.signal.addEventListener('abort', () => clearInterval(latido))
    void this.escuchar(this.api, mio.signal)
      .catch(() => {})
      .finally(() => this.corte === mio && this.cortar())
  }
  private sentar(p: Persona) {
    this.mesa = new Mesa(this.t, this, this.memoria, { vencePermiso: this.o.vencePermiso })
    void this.api!.pedir('setMyCommands', { commands: listaOrdenes(), scope: { type: 'chat', chat_id: p.id } }, { corte: this.corte!.signal }).catch(() => {})
  }
  private async cortar() {
    const { corte, mesa } = this
    this.corte = null
    this.mesa = null
    this.codigo = null
    this.fila = this.entrada = Promise.resolve()
    corte?.abort()
    this.soltarCandado()
    await mesa?.cerrar()
  }
  /** Al cerrar Puzel. Lo que estaba a la mitad queda anotado, para avisarlo al volver. */
  parar() {
    const { corte, mesa } = this
    this.corte = null
    this.mesa = null
    corte?.abort()
    this.soltarCandado()
    void mesa?.cerrar(false)
  }

  private async escuchar(api: ApiTelegram, corte: AbortSignal) {
    let fallas = 0
    let saludo = !!this.mesa
    while (!corte.aborted) {
      if (!this.mesa && !this.codigoVigente()) return
      if (!this.candado()) {
        this.estado = 'otra_copia'
        await dormir(5000, corte)
        continue
      }
      try {
        const m = this.memoria.leer()
        const sigue = m.sigue !== undefined && Date.now() - (m.cuando ?? 0) < NUMERACION ? m.sigue : undefined
        const larga = this.o.larga ?? 25
        const us = await api.pedir<any[]>('getUpdates', { ...(sigue === undefined ? {} : { offset: sigue }), limit: 50, timeout: larga, allowed_updates: ['message', 'callback_query'] }, { espera: larga * 1000 + 15_000, corte })
        fallas = 0
        this.estado = 'escuchando'
        if (saludo) (this.mesa?.volver(), (saludo = false))
        // otro Puzel tomó el turno mientras se esperaba: estos mensajes le tocan a él
        if (!this.candado()) continue
        if (Array.isArray(us) && us.length && !this.recibir(us, sigue)) await dormir(5000, corte)
      } catch (e) {
        if (corte.aborted) return
        const f = e instanceof FallaTelegram ? e : new FallaTelegram('red')
        if (f.tipo === 'clave') {
          // la clave ya no sirve (la cambiaron en BotFather): no se insiste
          this.estado = 'clave'
          return
        }
        this.estado = f.tipo === 'otro' ? 'otro' : f.tipo === 'espera' ? this.estado : 'red'
        await dormir(f.segundos ? f.segundos * 1000 : f.tipo === 'otro' ? 15_000 : Math.min(60_000, (this.o.reintento ?? 1000) * 2 ** Math.min(6, fallas++)), corte)
      }
    }
  }
  /** Anota por dónde va ANTES de hacer nada: si Puzel se cierra a la mitad, nada se hace dos veces. */
  private recibir(us: any[], sigue: number | undefined): boolean {
    const nuevos = us.filter((u) => Number.isSafeInteger(u?.update_id) && (sigue === undefined || u.update_id >= sigue))
    if (!nuevos.length) return true
    try {
      this.anotar({ sigue: Math.max(...nuevos.map((u) => u.update_id)) + 1, cuando: Date.now() })
    } catch {
      // sin poder anotarlo (disco lleno) se repetiría al volver: mejor no hacerlo
      this.estado = 'disco'
      return false
    }
    const viejos: any[] = []
    for (const u of nuevos) {
      const m = u.message
      if (m && this.esSuyo(chatPropio(m)) && typeof m.text === 'string' && !(Math.abs(this.ahora() - m.date * 1000) <= VIEJO)) viejos.push(m)
      else this.entrar(() => (m ? this.mensaje(m) : u.callback_query ? this.boton(u.callback_query) : undefined))
    }
    const v = viejos.at(-1)
    if (v) this.entrar(() => this.esSuyo(chatPropio(v)) && this.mesa?.viejos(v.text, viejos.length, Math.max(1, Math.round((this.ahora() - v.date * 1000) / 60_000))))
    return true
  }
  /** De a uno y en orden. Lo que falle no detiene lo que sigue ni deja rastro del contenido. */
  private entrar(f: () => unknown) {
    const mio = this.corte
    this.entrada = this.entrada.then(() => (this.corte === mio ? f() : undefined)).catch(() => {})
  }
  private esSuyo(id: number | null): boolean {
    return id !== null && !!this.mesa && this.config()?.persona?.id === id
  }
  private async mensaje(m: any) {
    const id = chatPropio(m)
    if (id === null) return
    if (!this.mesa) return this.probarCodigo(m, id)
    if (!this.esSuyo(id)) return
    this.anotar({ ultimo: new Date().toISOString() })
    if (typeof m.text !== 'string') return void this.mandar({ texto: T('solo_texto') })
    await this.mesa.texto(m.text)
  }
  private async boton(q: any) {
    const m = q?.message
    // el botón tiene que ser de un mensaje del bot en el chat privado de esa misma persona
    if (q?.from?.is_bot !== false || m?.chat?.type !== 'private' || m.chat.id !== q.from.id || !this.esSuyo(q.from.id) || typeof q.data !== 'string' || q.inline_message_id !== undefined) return
    this.anotar({ ultimo: new Date().toISOString() })
    const text = await this.mesa!.boton(q.data, m.message_id)
    // Telegram deja girando el botón hasta que se le contesta
    void this.api?.pedir('answerCallbackQuery', { callback_query_id: String(q.id), ...(text ? { text: text.slice(0, 200) } : {}) }, { corte: this.corte?.signal }).catch(() => {})
  }
  private probarCodigo(m: any, id: number) {
    const k = this.codigo
    if (!k || !this.codigoVigente() || typeof m.text !== 'string') return
    const dicho = m.text.replace(/^\/start(?:@\w+)?/i, '').replace(/[\s-]/g, '').toUpperCase()
    if (!dicho || (k.fallos.get(id) ?? 0) >= FALLOS_CUENTA) return
    if (!timingSafeEqual(huella(dicho), huella(k.texto))) {
      k.fallos.set(id, (k.fallos.get(id) ?? 0) + 1)
      // demasiados intentos entre todos: el código se quema
      if (++k.total >= FALLOS_CODIGO) this.codigo = null
      return
    }
    this.codigo = null
    const c = this.config()
    if (!c || c.persona || !c.encendido) return
    const persona = { id, nombre: nombre([m.from.first_name, m.from.last_name].filter(Boolean).join(' ')), usuario: String(m.from.username ?? '').replace(/\W/g, ''), desde: new Date().toISOString() }
    this.ponerConfig({ ...c, persona })
    this.anotar({ ultimo: persona.desde })
    this.sentar(persona)
    this.mesa!.hola(persona.nombre)
  }

  // ---------- mandar ----------

  private cuerpo(c: Carta, chat: number) {
    return {
      chat_id: chat,
      text: c.texto,
      link_preview_options: { is_disabled: true },
      ...(c.codigo ? { entities: [{ type: 'pre', offset: c.codigo.desde, length: c.codigo.largo }] } : {}),
      ...(c.botones ? { reply_markup: { inline_keyboard: c.botones.map((f) => f.map((b) => ({ text: b.texto, callback_data: b.ficha }))) } } : {}),
    }
  }
  /** En orden y de a uno. Con 429 se espera lo que pide Telegram; si se corta la red, se insiste unos minutos. */
  private enFila<T>(f: (api: ApiTelegram, chat: number, corte: AbortSignal) => Promise<T>): Promise<T | null> {
    const { corte, api } = this
    const chat = this.config()?.persona?.id
    if (!corte || !api || !chat) return Promise.resolve(null)
    const hasta = Date.now() + 10 * 60_000
    const r = this.fila.then(async () => {
      for (let i = 0; !corte.signal.aborted && this.config()?.persona?.id === chat; i++) {
        try {
          return await f(api, chat, corte.signal)
        } catch (e) {
          const x = e as FallaTelegram
          if (!/^(espera|red)$/.test(x.tipo) || Date.now() > hasta) return null
          await dormir(x.segundos ? x.segundos * 1000 : Math.min(30_000, (this.o.reintento ?? 1000) * 2 ** Math.min(5, i)), corte.signal)
        }
      }
      return null
    })
    this.fila = r.catch(() => {})
    return r.catch(() => null)
  }
  async mandar(c: Carta): Promise<number | null> {
    const r = await this.enFila((api, chat, corte) => api.pedir<{ message_id: number }>('sendMessage', this.cuerpo(c, chat), { corte }))
    return r?.message_id ?? null
  }
  async cambiar(id: number, c: Carta) {
    await this.enFila((api, chat, corte) => api.pedir('editMessageText', { ...this.cuerpo(c, chat), message_id: id }, { corte }))
  }
  archivo(n: string, texto: string) {
    void this.enFila((api, chat, corte) => {
      const d = new FormData()
      d.set('chat_id', String(chat))
      d.set('document', new Blob([texto], { type: 'text/plain' }), n)
      return api.pedir('sendDocument', d, { espera: 60_000, corte })
    })
  }
}

const todos = new WeakMap<Taller, Telegram>()
/** El de un taller (uno por raíz). `o` solo la primera vez: lo usan las pruebas. */
export function telegramDe(t: Taller, o?: Opciones): Telegram {
  let x = todos.get(t)
  if (!x) todos.set(t, (x = new Telegram(t, o)))
  return x
}
