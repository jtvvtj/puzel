/**
 * Lo que se puede hacer desde el celular: elegir una app, conversar con la IA de su chat, ver cómo va, detenerla, mirar lo
 * que cambió y deshacerlo. Usa el mismo motor del chat, con el mismo encierro, y siempre en el modo que pregunta. No hay
 * órdenes para publicar, borrar apps ni tocar cuentas. Quién escribe ya lo comprobó el canal.
 */
import { randomBytes } from 'node:crypto'
import { chatsDe, corto, largos, type Chats, type Evento } from '../chat'
import { sinSecretos } from '../falla-asistente'
import { plata } from '../gasto'
import { idiomaActual, t as tr } from '../idioma'
import { Aviso, type Taller } from '../taller'
import { esLocal } from '../ia-local'
import type { Boton, Canal, Carta, Memoria, Pedido } from './canal'
import { archivoLimpio, limpiador, reservado, type Limpiador } from './limpio'
import { appReservada } from './reservada'

const VENCE_PERMISO = 5 * 60_000
const VENCE_BOTON = 15 * 60_000
/** Un pedido con más renglones no se puede revisar bien en un teléfono. */
const RENGLONES = 80
const T = (k: string, v?: Record<string, string | number>) => tr(`celular.${k}`, v)

/** Las órdenes, en el idioma de la persona. Se aceptan todas siempre. */
const ORDENES = { apps: ['apps'], estado: ['estado', 'status'], cambios: ['cambios', 'changes'], detener: ['detener', 'stop'], archivo: ['archivo', 'file'], nueva: ['nueva', 'new'], ayuda: ['ayuda', 'help', 'start'] } as const
type Orden = keyof typeof ORDENES
const nombreDe = (o: Orden) => ORDENES[o][idiomaActual() === 'es' ? 0 : 1] ?? ORDENES[o][0]
export const listaOrdenes = () => (Object.keys(ORDENES) as Orden[]).map((o) => ({ command: nombreDe(o), description: T(`orden.${o}`) }))

type Ev<K extends Evento['tipo']> = Extract<Evento, { tipo: K }>
type Hacer = () => unknown
/** Lo que dice, lo que hace y, si se quiere, lo que queda anotado en el mensaje. */
type Opcion = [texto: string, hacer: Hacer, nota?: string]
/** Los botones de un mensaje: al apretar uno, o al vencer, dejan de servir todos. */
interface Grupo { fichas: string[]; carta: Carta; id: Promise<number | null>; reloj?: NodeJS.Timeout }
interface Turno {
  app: string
  conv: string
  nombre: string
  limpio: () => Limpiador
  turno: number
  textos: Map<string, string>
  errores: string[]
  cambios: Map<string, Ev<'cambio'>>
  /** el mensaje de cada permiso que espera, por su id */
  permisos: Map<string, Grupo>
  avance: { id: number | null; dicho: string; cuando: number; enviando: boolean }
  soltar: Hacer[]
  /** la app es de las reservadas: vale hasta el final del mensaje, aunque entretanto deje de serlo */
  reservada: boolean
}

/** La frase de un paso o permiso: primero se tapa entera y después se acorta. A ciegas no se dice. */
const enCorto = (l: Limpiador, e: { frase: string; entera?: string }) => (l.ciego ? '' : corto(l.texto(e.entera ?? e.frase), 200))

export class Mesa {
  private chats: Chats
  private fichas = new Map<string, { hacer: Hacer; nota?: string; vence: number; grupo: Grupo }>()
  private turno: Turno | null = null
  private cerrada = false
  /** cerrada porque desemparejaron o apagaron, no porque se cierra Puzel */
  private cortada = false
  private n = 0
  /** los valores de .env que se han visto en cada app: siguen tapados aunque el archivo cambie o se borre */
  private vistos = new Map<string, Set<string>>()
  pedido: Pedido | null = null
  constructor(
    private t: Taller,
    private canal: Canal,
    private memoria: { leer(): Memoria; guardar(x: Memoria): void },
    private o: { vencePermiso?: number; venceBoton?: number } = {},
  ) {
    this.chats = chatsDe(t)
  }
  get trabajando() {
    return !!this.turno
  }

  private vistosDe(app: string): Set<string> {
    const v = this.vistos.get(app) ?? new Set<string>()
    this.vistos.set(app, v)
    return v
  }
  /** Se pide cada vez: la IA pudo crear o cambiar un .env recién. */
  private limpiador = (app: string) => limpiador(this.t.ver(app).carpeta, this.vistosDe(app))

  /** De esta app no sale nada: ni lo que dice la IA, ni archivos, ni cambios (reservada.ts). */
  private reservada(app: string): boolean {
    try {
      const suya = this.memoria.leer().convs?.[app]
      if (appReservada(this.t.raiz, app, { modelo: this.t.ver(app).modelo, convs: this.chats.lista(app).conversaciones, suya })) {
        if (this.turno?.app === app) this.turno.reservada = true
        return true
      }
      return this.turno?.app === app && this.turno.reservada
    } catch {
      return true
    }
  }
  /** Si es reservada, lo dice y no hay más que hacer. */
  private avisoReservada(app: string): boolean {
    if (!this.reservada(app)) return false
    this.decir(`${this.nombre(app)}: ${T('reservada.aviso')}`)
    return true
  }
  /** Mientras Puzel (o dos IA) trabaja en la app, el celular no la toca. */
  private exigeLibre(app: string) {
    const p = this.t.ver(app)
    if (p.equipo?.andando) throw new Aviso(T('equipo', { app: this.nombre(app), detener: `/${nombreDe('detener')}` }))
    if (p.fase === 'trabajando' || p.fase === 'probando') throw new Aviso(tr('chat.enviar.trabajando'))
  }

  // ---------- mandar ----------

  private decir(texto: string, botones?: Opcion[][], x: { codigo?: string; pie?: string; vence?: number; alVencer?: () => string } = {}): Grupo {
    const carta: Carta = { texto }
    if (x.codigo) Object.assign(carta, { texto: `${texto}\n\n${x.codigo}`, codigo: { desde: texto.length + 2, largo: x.codigo.length } })
    if (x.pie) carta.texto += `\n\n${x.pie}`
    const g: Grupo = { fichas: [], carta, id: Promise.resolve(null) }
    if (this.cerrada) return g
    const vence = x.vence ?? this.o.venceBoton ?? VENCE_BOTON
    const filas = botones?.map((f) => f.map(([nombre, hacer, nota]): Boton => {
      const ficha = randomBytes(18).toString('base64url')
      g.fichas.push(ficha)
      this.fichas.set(ficha, { hacer, nota, vence: this.canal.ahora() + vence, grupo: g })
      return { texto: corto(nombre, 48), ficha }
    }))
    if (filas?.length) g.reloj = setTimeout(() => this.gastar(g, x.alVencer?.()), vence).unref()
    g.id = this.canal.mandar({ ...carta, ...(filas?.length ? { botones: filas } : {}) })
    return g
  }
  /** Sus botones dejan de servir en el acto; en el mensaje quedan quitados y, si se quiere, con lo que pasó. */
  private gastar(g: Grupo, nota = '') {
    clearTimeout(g.reloj)
    if (!g.fichas.length) return
    for (const f of g.fichas.splice(0)) this.fichas.delete(f)
    if (nota) g.carta = { ...g.carta, texto: `${g.carta.texto}\n\n${nota}` }
    void g.id.then((id) => id !== null && !this.cerrada && void this.canal.cambiar(id, g.carta))
  }
  private aviso(que: Pedido['que'], app: string, conv: string, texto = '') {
    this.pedido = { n: ++this.n, que, app, conv, nombre: this.nombre(app), texto: corto(texto, 160) }
  }
  private nombre = (app: string) => corto(this.t.lista().find((p) => p.id === app)?.nombre ?? app, 60).replace(/[\p{Cf}\p{Cc}]/gu, '')
  /** Lo que falla se dice con las palabras de Puzel; lo inesperado, sin detalles. */
  private async intentar(f: () => unknown) {
    if (this.cerrada) return
    try {
      await f()
    } catch (e) {
      this.decir(e instanceof Aviso ? sinSecretos(e.message) : T('falla'))
    }
  }

  // ---------- lo que llega ----------

  texto(x: string): Promise<void> {
    return this.intentar(() => {
      const m = /^\/(\w{1,32})(?:@\w+)?(?:\s+([\s\S]*))?$/.exec(x.trim())
      if (!m) return this.conversar(x)
      const o = (Object.keys(ORDENES) as Orden[]).find((k) => (ORDENES[k] as readonly string[]).includes(m[1]!.toLowerCase()))
      if (!o) return void this.decir(T('no_conozco', { ayuda: `/${nombreDe('ayuda')}` }))
      return this[o]((m[2] ?? '').trim())
    })
  }
  /** Un botón: de un solo uso, del mensaje donde se mandó y mientras no venza. Devuelve lo que se muestra al apretarlo. */
  async boton(ficha: string, mensaje: number): Promise<string> {
    const f = this.fichas.get(ficha)
    if (!f || this.cerrada) return T('boton.viejo')
    if (f.vence <= this.canal.ahora()) return (this.gastar(f.grupo), T('boton.viejo'))
    // se gasta antes de esperar nada: dos toques seguidos no lo hacen dos veces
    const { id } = f.grupo
    this.gastar(f.grupo, f.nota)
    const suyo = await Promise.race([id, new Promise<null>((ok) => setTimeout(() => ok(null), 50))])
    if (suyo !== null && suyo !== mensaje) return T('boton.viejo')
    await this.intentar(f.hacer)
    return ''
  }
  /** Mensajes que llegaron con el computador apagado o suspendido: no se hace ninguno sin preguntar. */
  viejos(ultimo: string, cuantos: number, minutos: number) {
    this.decir(T(cuantos > 1 ? 'viejos.varios' : 'viejos.uno', { n: cuantos, minutos }), [[[T('viejos.hacer'), () => this.texto(ultimo)], [T('viejos.dejar'), () => {}]]], { codigo: corto(ultimo, 1000) })
  }
  /** Al encender: si quedó algo a la mitad, se dice. No se retoma solo, porque gasta. */
  volver() {
    const { enCurso, ...x } = this.memoria.leer()
    if (!enCurso) return
    this.memoria.guardar(x)
    this.decir(T('a_medias', { app: this.nombre(enCurso) }))
  }
  hola(nombre: string) {
    this.decir(`${T('hola', { nombre })}\n\n${this.textoAyuda()}`)
    this.apps('')
  }

  // ---------- órdenes ----------

  private textoAyuda = () => [T('ayuda'), ...listaOrdenes().map((o) => `/${o.command}: ${o.description}`), '', T('privacidad'), '', T('reservada.saber')].join('\n')
  private ayuda(_: string) {
    this.decir(this.textoAyuda())
  }
  private app(): string | null {
    const ps = this.t.lista()
    const { app } = this.memoria.leer()
    return ps.find((p) => p.id === app)?.id ?? (ps.length === 1 ? ps[0]!.id : null)
  }
  private apps(filtro: string) {
    const todas = this.t.lista()
    const ps = todas.filter((p) => p.nombre.toLowerCase().includes(filtro.toLowerCase()))
    if (!ps.length) return void this.decir(T(todas.length ? 'apps.ninguna' : 'apps.sin'))
    const actual = this.app()
    const mas = ps.length > 20 ? `\n${T('apps.mas', { n: ps.length - 20, orden: `/${nombreDe('apps')}` })}` : ''
    this.decir(T('apps.elige') + mas, ps.slice(0, 20).map((p) => [[`${p.id === actual ? '• ' : ''}${this.nombre(p.id)}`, () => this.elegir(p.id)]]))
  }
  private elegir(app: string) {
    this.t.ver(app) // sigue ahí
    this.memoria.guardar({ ...this.memoria.leer(), app })
    this.decir(T('apps.elegida', { app: this.nombre(app) }))
  }
  private nueva(_: string) {
    const app = this.app()
    if (!app) return this.apps('')
    if (this.turno) return void this.decir(T('ocupado', { app: this.turno.nombre, detener: `/${nombreDe('detener')}` }))
    const m = this.memoria.leer()
    const { [app]: _vieja, ...convs } = m.convs ?? {}
    this.memoria.guardar({ ...m, convs })
    this.decir(T('nueva', { app: this.nombre(app) }))
  }
  private estado(_: string) {
    const app = this.turno?.app ?? this.app()
    if (!app) return this.apps('')
    const p = this.t.ver(app)
    const reservada = this.reservada(app)
    const como = `${this.nombre(app)}: ${T(this.chats.ocupado(app) || p.fase === 'trabajando' || p.fase === 'probando' ? 'estado.trabajando' : 'estado.quieta')}`
    if (reservada) return void this.decir(`${como}\n${T('reservada.aviso')}`)
    const conv = this.turno?.conv ?? this.conversacion(app)
    const c = conv ? this.chats.ver(app, conv) : null
    const q = this.chats.programas().find((x) => (c ? x.agente === c.agente && x.modelo === c.modelo : true))
    const l = this.limpiador(app)
    const ultimo = c?.eventos.findLast((e): e is Ev<'paso'> => e.tipo === 'paso')
    this.decir([
      como,
      this.turno && ultimo ? enCorto(l, ultimo) : '',
      q ? T('estado.ia', { ia: q.titulo }) : '',
      // solo se sabe lo que cuesta: ningún programa informa aquí cuánto cupo queda
      q ? (q.cobro === 'uso' ? T('estado.gasto', { costo: plata(p.costo), tope: plata(p.tope) }) : q.queEs) : '',
    ].filter(Boolean).join('\n'))
    // lo que espera respuesta se muestra de nuevo, con botones nuevos
    if (this.turno && c) for (const e of c.eventos) if (e.tipo === 'permiso' && !e.respuesta && e.turno === this.turno.turno) this.permiso(this.turno, e)
  }
  private async detener(_: string) {
    const app = this.turno?.app ?? this.app()
    const conv = app && this.chats.ocupado(app)
    if (app && conv) {
      this.aviso('detener', app, conv)
      return void (await this.chats.detener(app, conv))
    }
    if (app && /^(trabajando|probando)$/.test(this.t.ver(app).fase)) {
      this.aviso('detener', app, '')
      this.t.detener(app)
      return void this.decir(T('detenido'))
    }
    this.decir(T('nada_que_detener'))
  }
  private archivo(ruta: string) {
    const app = this.app()
    if (!app) return this.apps('')
    if (!ruta) return void this.decir(T('archivo.cual', { orden: `/${nombreDe('archivo')}` }))
    if (this.avisoReservada(app)) return
    const r = archivoLimpio(this.t.ver(app).carpeta, ruta, this.vistosDe(app))
    if (typeof r === 'string') return void this.decir(T(`archivo.${r}`))
    this.aviso('archivo', app, '', r.rel)
    // termina en .txt: en el teléfono se lee, no se ejecuta
    this.canal.archivo(`${r.rel.split('/').pop()}.txt`, r.texto)
  }
  private conversacion(app: string): string | null {
    const id = this.memoria.leer().convs?.[app]
    return id && this.chats.lista(app).conversaciones.some((c) => c.id === id) ? id : null
  }
  private cambios(_: string) {
    const app = this.app()
    const conv = app && this.conversacion(app)
    if (!app) return this.apps('')
    if (this.avisoReservada(app)) return
    const evs = conv ? this.chats.ver(app, conv).eventos : []
    const turno = evs.findLast((e) => e.tipo === 'cambio')?.turno
    // del último al primero: así se deshacen
    const cs = evs.filter((e): e is Ev<'cambio'> => e.tipo === 'cambio' && e.turno === turno).reverse()
    if (!conv || !cs.length) return void this.decir(T('cambios.nada', { app: this.nombre(app) }))
    const l = this.limpiador(app)
    const vistos = cs.slice(0, 10)
    const lista = vistos.map((c, i) => `${i + 1}. ${l.texto(c.archivo)} (+${c.mas} −${c.menos})${c.deshecho ? `, ${T('cambios.deshecho')}` : ''}`)
    if (cs.length > vistos.length) lista.push(T('cambios.mas', { n: cs.length - vistos.length }))
    this.decir(`${T('cambios.titulo', { app: this.nombre(app) })}\n${lista.join('\n')}`, vistos.map((c, i) => [
      [T('cambios.ver', { n: i + 1 }), () => this.verCambio(app, c)] as Opcion,
      ...(c.deshacible && !c.deshecho ? [[T('cambios.deshacer', { n: i + 1 }), () => this.deshacer(app, conv, c)] as Opcion] : []),
    ]))
  }
  private verCambio(app: string, c: Ev<'cambio'>) {
    // pudo pasar a reservada después de mandar el botón
    if (this.avisoReservada(app)) return
    const l = this.limpiador(app)
    const nombre = l.texto(c.archivo)
    if (reservado(c.archivo)) return void this.decir(T('archivo.reservado'))
    if (!c.diff) return void this.decir(T('cambios.sin_texto', { archivo: nombre }))
    const d = l.codigo(c.diff)
    if (d === null) return void this.decir(T('archivo.ciego'))
    const cabe = this.canal.largo - 400
    this.decir(nombre, undefined, { codigo: d.slice(0, cabe), ...(d.length > cabe ? { pie: T('sigue_en_puzel') } : {}) })
  }
  private deshacer(app: string, conv: string, c: Ev<'cambio'>) {
    if (this.avisoReservada(app)) return
    this.exigeLibre(app)
    const l = this.limpiador(app)
    try {
      this.chats.deshacer(app, conv, { cambio: c.id })
    } catch (e) {
      // el aviso nombra el archivo
      throw e instanceof Aviso ? new Aviso(l.ciego ? T('ciego') : l.texto(e.message)) : e
    }
    this.aviso('deshacer', app, conv, c.archivo)
    this.decir(T('cambios.listo', { archivo: l.texto(c.archivo) }))
  }

  // ---------- conversar ----------

  private async conversar(texto: string) {
    const app = this.app()
    if (!app) return this.apps('')
    if (this.turno) return void this.decir(T('ocupado', { app: this.turno.nombre, detener: `/${nombreDe('detener')}` }))
    this.exigeLibre(app)
    const t: Turno = { app, conv: '', nombre: this.nombre(app), limpio: () => this.limpiador(app), turno: 0, textos: new Map(), errores: [], cambios: new Map(), permisos: new Map(), avance: { id: null, dicho: '', cuando: 0, enviando: false }, soltar: [], reservada: false }
    // lo que hay en los .env antes de que la IA los toque
    t.limpio()
    // desde aquí, otro mensaje encuentra ocupado
    this.turno = t
    try {
      t.conv = this.conversacion(app) ?? this.abrirConversacion(app)
      const m = this.memoria.leer()
      this.memoria.guardar({ ...m, app, enCurso: app, convs: { ...m.convs, [app]: t.conv } })
      this.aviso('mensaje', app, t.conv, texto)
      t.soltar.push(this.chats.escuchar(app, t.conv, (l) => this.novedad(t, JSON.parse(l) as Evento | { tipo: 'todo' })))
      await this.avisarServicios(t)
      if (this.turno !== t) return
      void this.decir(T('trabajando', { app: t.nombre })).id.then((id) => (t.avance.id = id))
      t.avance.cuando = this.canal.ahora()
      // siempre el modo que pregunta, aunque en Puzel esta conversación esté en otro. No se espera: abrir la IA puede tardar,
      // y «detener» tiene que llegar igual
      void this.intentar(() => this.chats.enviar(app, t.conv, { texto, permisos: 'preguntar' }).then(
        // desemparejaron justo mientras partía
        async () => void (this.cortada && (await this.chats.detener(app, t.conv))),
        (e) => {
          this.soltar(t)
          throw e
        },
      ))
    } catch (e) {
      this.soltar(t)
      throw e
    }
  }
  /** Una conversación propia, con la IA que la persona usó por última vez en esa app. En Puzel sale en la lista del chat. */
  private abrirConversacion(app: string): string {
    const l = this.chats.lista(app)
    const hay = (c: { agente: string; modelo: string }) => l.programas.some((p) => p.agente === c.agente && p.modelo === c.modelo)
    // la última fue de este computador y ahora no está: no se manda la app a una de internet sin que la persona lo elija
    const ultima = l.conversaciones[0] ?? this.t.ver(app)
    if (esLocal(ultima.modelo) && !hay(ultima)) throw new Aviso(T('reservada.sin_local'))
    const u = l.conversaciones.find(hay) ?? (hay(ultima) ? ultima : undefined)
    return this.chats.nueva(app, { ...(u ? { agente: u.agente, modelo: u.modelo } : {}), permisos: 'preguntar' }).id
  }
  /**
   * Lo que la IA quiera hacer con tus servicios se contesta solo en Puzel: aquí se avisa. Si trae `tipo` (leer, enviar o
   * escribir en tus cuentas, lo que pregunta Google, salir a un sitio), sin decir nada de lo que pide.
   */
  private async avisarServicios(t: Turno) {
    const { puenteDe } = await import('../puente-servicios')
    const vistos = new Set<string>()
    t.soltar.push(puenteDe(this.t.raiz).escuchar((ps) => {
      for (const p of ps) if (p.app === t.app && !vistos.has(p.id)) (vistos.add(p.id), this.decir(p.tipo || this.reservada(t.app) ? T('reservada.pide', { app: t.nombre }) : T('servicio', { servicio: corto(t.limpio().texto(p.servicio), 60) })))
    }))
  }
  private soltar(t: Turno) {
    for (const f of t.soltar.splice(0)) f()
    for (const g of t.permisos.values()) this.gastar(g)
    if (this.turno !== t) return
    this.turno = null
    if (this.cerrada) return
    const { enCurso: _, ...m } = this.memoria.leer()
    this.memoria.guardar(m)
  }
  private novedad(t: Turno, e: Evento | { tipo: 'todo' }) {
    if (e.tipo === 'todo' || this.turno !== t) return
    if (e.tipo === 'usuario' && !t.turno) t.turno = e.turno
    if (e.turno !== t.turno) return
    if (e.tipo !== 'texto' && !t.reservada) this.reservada(t.app)
    if (e.tipo === 'texto') t.textos.set(e.id, (t.textos.get(e.id) ?? '') + e.texto)
    if (e.tipo === 'error') t.errores.push(e.texto)
    if (e.tipo === 'cambio') t.cambios.set(e.id, e)
    if (e.tipo === 'paso' && e.estado === 'andando') this.avanzar(t, e)
    if (e.tipo === 'permiso') {
      if (!e.respuesta) this.permiso(t, e)
      else {
        const g = t.permisos.get(e.id)
        if (g) this.gastar(g, T(e.respuesta === 'si' ? 'permiso.dijiste_si' : 'permiso.dijiste_no'))
        t.permisos.delete(e.id)
      }
    }
    if (e.tipo === 'fin') this.fin(t, e)
  }
  /** Un solo mensaje que se va actualizando, cada 6 segundos como mucho. */
  private avanzar(t: Turno, e: Ev<'paso'>) {
    if (t.reservada) return
    // si el anterior todavía no sale (sin red), este se salta: no se juntan avances viejos
    if (t.avance.id === null || t.avance.enviando || this.canal.ahora() - t.avance.cuando < 6000) return
    const dicho = `${T('trabajando', { app: t.nombre })}\n${enCorto(t.limpio(), e)}`
    if (dicho === t.avance.dicho) return
    Object.assign(t.avance, { dicho, cuando: this.canal.ahora(), enviando: true })
    void this.canal.cambiar(t.avance.id, { texto: dicho }).then(() => (t.avance.enviando = false))
  }
  private permiso(t: Turno, e: Ev<'permiso'>) {
    const antes = t.permisos.get(e.id)
    if (antes) this.gastar(antes)
    // sin botones: se contesta en Puzel
    if (this.reservada(t.app)) return void t.permisos.set(e.id, this.decir(T('reservada.pide', { app: t.nombre })))
    const no: Opcion = [T('permiso.no'), () => this.responder(t, e, false), T('permiso.dijiste_no')]
    const l = t.limpio()
    const frase = enCorto(l, e)
    const vence = this.o.vencePermiso ?? VENCE_PERMISO
    const x = { vence, alVencer: () => T('permiso.vencio', { estado: `/${nombreDe('estado')}` }) }
    // «largos»: lo que el chat ya recortó. Lo recortado cabría aquí, pero no es todo lo que se pide
    const cabe = !largos.has(e.id) && e.detalle.length + frase.length < this.canal.largo - 500 && e.detalle.split('\n').length <= RENGLONES
    const detalle = cabe && l.permitible(e) ? l.exacto(e.detalle) : null
    t.permisos.set(e.id, detalle === null
      ? this.decir(`${T('permiso.titulo', { app: t.nombre })}\n${T('permiso.generico')}\n\n${T(l.ciego ? 'permiso.ciego' : cabe ? 'permiso.escondido' : 'permiso.no_cabe')}`, [[no]], x)
      : this.decir(`${T('permiso.titulo', { app: t.nombre })}\n${frase}`, [[[T('permiso.si'), () => this.responder(t, e, true), T('permiso.dijiste_si')], no]], { ...x, codigo: detalle, pie: T('permiso.una_vez', { minutos: Math.max(1, Math.round(vence / 60_000)) }) }))
  }
  private responder(t: Turno, e: Ev<'permiso'>, si: boolean) {
    // el mismo pedido que se mostró: ni otro con el mismo número, ni uno que ya se contestó
    const hoy = this.turno === t ? this.chats.ver(t.app, t.conv).eventos.findLast((x): x is Ev<'permiso'> => x.tipo === 'permiso' && x.id === e.id) : undefined
    if (!hoy || hoy.respuesta || hoy.turno !== e.turno || hoy.frase !== e.frase || hoy.detalle !== e.detalle) throw new Aviso(T('boton.viejo'))
    // pasó a reservada después de mostrar el botón: decir que no, siempre se puede
    if (si && this.reservada(t.app)) throw new Aviso(T('reservada.pide', { app: t.nombre }))
    this.chats.permiso(t.app, t.conv, { permiso: e.id, si })
  }
  private fin(t: Turno, e: Ev<'fin'>) {
    if (this.reservada(t.app)) {
      // siempre el mismo aviso: ni errores, ni cuántos archivos, ni cuánto demoró
      this.decir(`${T('reservada.fin', { app: t.nombre })}\n\n${T('reservada.aviso')}`)
      return this.soltar(t)
    }
    const titulo = T(e.detenido ? 'detenido' : t.errores.length ? 'fin_con_error' : 'fin', { app: t.nombre, segundos: e.segundos })
    const largo = this.canal.largo
    const l = t.limpio()
    if (l.ciego) {
      // no se sabe qué tapar: ni lo que dijo la IA, ni errores, ni nombres de archivos
      this.decir(`${titulo}\n\n${T('ciego')}`)
      return this.soltar(t)
    }
    const texto = l.texto([...t.textos.values()].map((x) => x.trim()).filter(Boolean).join('\n\n'))
    const partes = partir(texto, largo).slice(0, 3)
    for (const p of partes) this.decir(p)
    if (partes.join('').length < texto.length - 10) this.decir(T('sigue_en_puzel'))
    for (const x of t.errores.slice(-2)) this.decir(corto(l.texto(x), 600))
    const archivos = [...new Set([...t.cambios.values()].map((c) => c.archivo))]
    const cuales = archivos.slice(0, 8).map((a) => `• ${l.texto(a)}`)
    if (archivos.length > cuales.length) cuales.push(T('cambios.mas', { n: archivos.length - cuales.length }))
    this.decir([titulo, ...cuales].join('\n'), archivos.length ? [[[T('cambios.boton'), () => this.cambios('')]]] : undefined)
    this.soltar(t)
  }

  /** Se borró la app. Los botones de antes podían ser de ella: ninguno sirve ya. */
  async olvidar(app: string) {
    for (const g of new Set([...this.fichas.values()].map((f) => f.grupo))) this.gastar(g)
    this.vistos.delete(app)
    if (this.pedido?.app === app) this.pedido = null
    const t = this.turno
    if (t?.app !== app) return
    this.soltar(t)
    await this.chats.detener(app, t.conv).catch(() => {})
  }
  /** Corta todo en el acto: los botones dejan de servir y la IA que trabajaba para el celular se detiene. */
  async cerrar(detener = true) {
    this.cerrada = true
    this.cortada = detener
    for (const f of this.fichas.values()) clearTimeout(f.grupo.reloj)
    this.fichas.clear()
    const t = this.turno
    if (!t) return
    this.turno = null
    for (const f of t.soltar.splice(0)) f()
    if (detener) await this.chats.detener(t.app, t.conv).catch(() => {})
  }
}

/** Parte un texto por párrafos o renglones cuando se puede, sin cortar una letra por la mitad. */
export function partir(x: string, largo: number): string[] {
  const r: string[] = []
  let s = x.trim()
  while (s.length > largo) {
    const zona = s.slice(0, largo)
    let i = Math.max(zona.lastIndexOf('\n\n'), zona.lastIndexOf('\n'), zona.lastIndexOf(' '))
    if (i < largo / 2) i = /[\uD800-\uDBFF]$/.test(zona) ? largo - 1 : largo
    r.push(s.slice(0, i).trim())
    s = s.slice(i).trim()
  }
  if (s) r.push(s)
  return r
}
