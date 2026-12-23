/**
 * Lleva a cabo lo que dice el director, una cosa a la vez: lanza a la IA que toca, mide lo que hizo y lo anota en el
 * cuaderno. Lanzar encerrado, compilar, probar y guardar versiones es del Taller (`Manos`): aquí no se repite nada de eso.
 */
import { t as tr } from '../idioma'
import { anotarAgente, loLlevaOtro, soltarCandado, tomarCandado } from './candado'
import { CuadernoDanado, guardarCuaderno, leerCuaderno, nuevoCuaderno, olvidarCuaderno, type Cuaderno, type Final, type IA, type Intento, type Medida, type Motivo, type Papel, type Tarea } from './cuaderno'
import type { Cuidado } from './cuidado'
import { delAvisoClaude, leerCupo, type LeerCupo } from './cupo'
import { aplicar, decidir, disponible, empeoro, type Evento, type Orden, tramosDe } from './director'
import { archivosDe, leerPlan, leerTareas, leerVeredicto, leerVeredictos, pedidoCorregir, pedidoHacer, pedidoPlan, pedidoRevisar, pedidoRevisarVarias, prohibidos, type Veredicto } from './pedidos'

/** Cómo terminó el programa de una IA. `corte`: '' si terminó solo y sin error. */
export interface FinTurno { corte: '' | 'cupo' | 'gasto' | 'falla' | 'persona'; error: string; dijo: string }
export interface AppEquipo { nombre: string; hecha: boolean; /** lo que quedó a medias o falta arreglar, dicho como un pedido ('' si no hay). Sin eso, una app sin terminar no se puede seguir así */ pendiente: () => string; abierta: boolean; /** qué está haciendo, en una frase */ ahora: string; costo: number; tokens: number; medida: Medida }
/** Lo que el equipo le pide al Taller. */
export interface Manos {
  raiz: string
  app(id: string): AppEquipo
  /** la IA está en la lista, instalada y encendida; si no, lanza un Aviso */
  exigir(x: unknown): IA
  mismoCupo(a: IA, b: IA): boolean
  nombreIA(x: IA): string
  topeNormal(): number
  /** nadie más la está cambiando: ni Puzel, ni el chat, ni una terminal */
  libre(id: string): boolean
  /** mientras dura, solo el equipo la cambia. Al soltarla, la ficha queda como corresponde */
  tomar(id: string): void
  soltar(id: string, /** no lo llevaba este Puzel: la ficha no se toca */ ajeno: boolean): void
  /** lo anota en la app; un Aviso si Puzel ya tiene otras dos trabajando. `dijo`: lo que escribió la persona, si escribió */
  empezar(id: string, dijo: string): void
  lanzar(id: string, ia: IA, pedido: string, o: { soloLeer: boolean; /** partes de la app que no puede cambiar */ noTocar: string[]; queda: number; alPartir: (pid: number) => void; /** cada renglón que escribe la IA */ alDecir: (linea: string) => void }): Promise<FinTurno>
  cortar(id: string): void
  /** guarda cómo está ahora, con su autor */
  version(id: string, texto: string, quien: string): string
  /** la IA puede escribir en el Git de la app: si movió el último punto de Puzel, se repone. true: lo había movido */
  reponerPunto(id: string, version: string): boolean
  /** borra los enlaces que dejó la IA (podrían llevar a otra carpeta) y dice cuáles eran */
  quitarEnlaces(id: string): string[]
  /** lo que no se debe tocar y no está en esa versión (datos, claves): se cuida aparte. Cierra la app si estaba abierta */
  cuidar(id: string, version: string, noTocar: string[]): Promise<Cuidado>
  /** lo mismo, con lo que se anotó antes de que se apagara. null: no hay con qué comparar */
  retomarCuidado(id: string, version: string, noTocar: string[]): Cuidado | null
  existe(id: string, ruta: string): boolean
  archivos(id: string, a: string, b: string): string[]
  diferencia(id: string, a: string, b: string): string
  compilar(id: string): Promise<{ compila: boolean; error: string }>
  /** las mismas comprobaciones que hace el Taller al terminar un cambio */
  comprobar(id: string, tarea: string): Promise<{ compila: boolean; error: string; medida: Medida }>
  regresar(id: string, version: string, medida: Medida): Promise<void>
  /** quita solo lo que cambió entre esas dos versiones. false: lo de después se apoya en eso */
  deshacer(id: string, desde: string, hasta: string): Promise<boolean>
  decir(id: string, texto: string): void
}
/** Algo que se le dice a la persona tal cual. */
export class NoSePuede extends Error {}

type Quiere = { que: 'pausa' } | { que: 'pasar'; a: Papel; delicadasConB?: boolean } | { que: 'detener' }
/** Lo que la persona pidió, una vez que la IA paró. */
const eventoDe = (q: Quiere): Evento => (q.que === 'pasar' ? { tipo: 'pasar', a: q.a, ...(q.delicadasConB === undefined ? {} : { delicadasConB: q.delicadasConB }) } : q.que === 'detener' ? { tipo: 'detener' } : { tipo: 'parar', motivo: 'persona' })
const MAX_NOTA = 4000
const conEnlaces = (ls: string[]) => `Creaste enlaces simbólicos, y no se permiten: ${ls.join(', ')}. Se deshizo todo el intento.`
/** Lo que se crea solo al compilar no es un cambio de la IA. Los de instrucciones los saca Puzel al lanzarla. */
const DE_PASO = /(\.tsbuildinfo|^(CLAUDE|AGENTS)\.md)$/

/** Las de este turno: ninguna al planificar, varias si se revisan juntas. */
const lasDe = (c: Cuaderno, o: { tarea?: number; tareas?: number[] }) => c.tareas.filter((t) => t.id === o.tarea || !!o.tareas?.includes(t.id))
const noTocarDe = (ts: Tarea[]) => [...new Set(ts.flatMap((t) => t.noTocar))]
/** `parar`: algo que la persona tiene que ver antes de seguir. */
interface Medido { intento: Intento; tareas?: Tarea[]; veredicto?: Veredicto; veredictos?: Record<number, Veredicto>; parar?: { motivo: Motivo; tarea?: number; nota?: string } }

export class MotorEquipo {
  private corriendo = new Map<string, Promise<void>>()
  private quiere = new Map<string, Quiere>()
  /** las que corta Puzel porque se acabó el plan, y no la persona */
  private cortando = new Set<string>()
  private reloj: ReturnType<typeof setInterval> | null = null
  private cerrado = false
  constructor(private m: Manos, private cupo: LeerCupo = leerCupo, private o = { ahora: () => Date.now(), cada: 30_000, cupo: 5 * 60_000 }) {}

  // ---- lo que pide la pantalla
  private leer(id: string): Cuaderno | null {
    try {
      return leerCuaderno(this.m.raiz, id)
    } catch (e) {
      throw e instanceof CuadernoDanado ? new NoSePuede(tr('equipo.aviso.danado', { archivo: e.message })) : e
    }
  }
  private exige(id: string): Cuaderno {
    const c = this.leer(id)
    if (!c) throw new NoSePuede(tr('equipo.aviso.no_hay'))
    return c
  }
  private anotar(id: string, e: Evento): Cuaderno {
    const c = aplicar(this.exige(id), e, this.o.ahora())
    guardarCuaderno(this.m.raiz, c)
    return c
  }
  trabajando = (id: string) => this.corriendo.has(id)
  ver(id: string) {
    const c = this.leer(id)
    if (!c) return { equipo: null }
    const ahora = this.o.ahora()
    const ia = (p: Papel) => ({ ...c[p], nombre: this.m.nombreIA(c[p]), cupo: c.cupo[p], disponible: disponible(c, p, ahora) })
    return {
      equipo: {
        ...c, a: ia('a'), b: ia('b'),
        // anotado como andando, pero este motor no lo lleva: se apagó el computador o lo lleva otro Puzel
        andando: this.corriendo.has(id),
        ahora: this.corriendo.has(id) ? this.m.app(id).ahora : '',
        parando: this.quiere.get(id)?.que ?? null,
        porque: this.porque(c),
        porRevisar: c.tareas.filter((t) => t.estado === 'sin_revisar').length,
        tareas: c.tareas.map((t) => ({ ...t, archivos: archivosDe(t), intentos: t.intentos.map((i) => ({ ...i, resultado: tr(`equipo.final.${i.final}`) })) })),
      },
    }
  }
  /** Lo que la persona eligió: se revisa antes de crear nada. */
  elegido(x: Record<string, unknown>) {
    const forma = x.forma ?? 'rotacion'
    if (forma !== 'rotacion' && forma !== 'orquestacion') throw new NoSePuede(tr('equipo.aviso.forma'))
    const [a, b] = [this.m.exigir(x.a), this.m.exigir(x.b)]
    if (this.m.mismoCupo(a, b)) throw new NoSePuede(tr('equipo.aviso.misma_cuenta'))
    const tope = x.tope === undefined ? this.m.topeNormal() : Number(x.tope)
    if (!(tope >= 0.2 && tope <= 100)) throw new NoSePuede(tr('equipo.aviso.tope'))
    return { forma: forma as Cuaderno['forma'], a, b, opciones: { tope, delicadasConB: typeof x.delicadasConB === 'boolean' ? x.delicadasConB : forma === 'orquestacion', retomarSola: x.retomarSola === true } }
  }
  /** `seguir: true`: en vez de un pedido nuevo, lo que quedó a medias. */
  async empezar(id: string, x: Record<string, unknown>) {
    const app = this.m.app(id)
    if (app.abierta) throw new NoSePuede(tr('equipo.aviso.carpeta_tuya'))
    const de = this.leer(id)
    if (this.corriendo.has(id) || (de && !['terminada', 'detenida'].includes(de.estado))) throw new NoSePuede(tr('equipo.aviso.ya_hay'))
    const elegido = this.elegido(x)
    const dijo = typeof x.pedido === 'string' ? x.pedido.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 12_000) : ''
    // una app sin terminar solo se puede terminar: un cambio encima no tendría de dónde partir
    const pedido = app.hecha && x.seguir !== true ? dijo : app.pendiente().slice(0, 12_000)
    if (!app.hecha && !pedido) throw new NoSePuede(tr('equipo.aviso.primero_terminar'))
    if (!pedido) throw new NoSePuede(tr(x.seguir === true ? 'equipo.aviso.nada_pendiente' : 'equipo.aviso.sin_pedido'))
    if (!this.m.libre(id)) throw new NoSePuede(tr('equipo.aviso.ocupada'))
    if (loLlevaOtro(this.m.raiz, id)) throw new NoSePuede(tr('equipo.aviso.otro_puzel'))
    this.m.empezar(id, pedido === dijo ? dijo : '')
    guardarCuaderno(this.m.raiz, nuevoCuaderno({ app: id, pedido, nueva: !app.hecha, ...elegido, buena: app.medida, ahora: this.o.ahora() }))
    this.andar(id)
    return this.ver(id)
  }
  /** La persona vio la lista. Puede devolverla cambiada, y ahí lo que diga de «delicada» vale. */
  aprobar(id: string, x: Record<string, unknown>) {
    if (this.exige(id).estado !== 'por_aprobar') throw new NoSePuede(tr('equipo.aviso.nada_que_aprobar'))
    const tareas = x.tareas === undefined ? undefined : leerTareas(x.tareas, true, (r) => this.m.existe(id, r))
    if (tareas === null) throw new NoSePuede(tr('equipo.aviso.tareas_mal'))
    this.puede(id)
    this.anotar(id, { tipo: 'aprobado', ...(tareas ? { tareas } : {}) })
    this.andar(id)
    return this.ver(id)
  }
  private puede(id: string) {
    if (this.corriendo.has(id)) throw new NoSePuede(tr('equipo.aviso.andando'))
    this.mio(id)
    if (!this.m.libre(id)) throw new NoSePuede(tr('equipo.aviso.ocupada'))
  }
  private mio(id: string) {
    if (loLlevaOtro(this.m.raiz, id)) throw new NoSePuede(tr('equipo.aviso.otro_puzel'))
  }
  seguir(id: string) {
    const c = this.exige(id)
    if (['terminada', 'detenida', 'por_aprobar'].includes(c.estado)) throw new NoSePuede(tr('equipo.aviso.nada_que_seguir'))
    this.puede(id)
    // anotado como andando y nadie lo lleva: retomar es lo mismo que seguir
    if (c.estado === 'pausada' || c.estado === 'esperando') this.anotar(id, { tipo: 'seguir' })
    this.andar(id)
    return this.ver(id)
  }
  /** Lo que pide la persona: si hay una IA trabajando se corta y se anota cuando ya paró; si no, al tiro. */
  private pedir(id: string, q: Quiere) {
    const c = this.exige(id)
    if (['terminada', 'detenida'].includes(c.estado)) throw new NoSePuede(tr('equipo.aviso.nada_que_seguir'))
    if (this.corriendo.has(id)) {
      this.quiere.set(id, q)
      this.m.cortar(id)
      return this.ver(id)
    }
    if (q.que === 'pasar') this.puede(id)
    else this.mio(id)
    if (decidir(this.anotar(id, eventoDe(q)), this.o.ahora()).hacer !== 'nada') this.andar(id)
    return this.ver(id)
  }
  pausar = (id: string) => this.pedir(id, { que: 'pausa' })
  detener = (id: string) => this.pedir(id, { que: 'detener' })
  /** A la otra ahora mismo: sin decir cuál, a la que no está trabajando. */
  pasar(id: string, x: Record<string, unknown>) {
    const c = this.exige(id)
    const a: Papel = x.a === 'a' || x.a === 'b' ? x.a : c.enCurso ? (c.enCurso.quien === 'a' ? 'b' : 'a') : c.forzada ? 'a' : 'b'
    return this.pedir(id, { que: 'pasar', a, ...(typeof x.delicadasConB === 'boolean' ? { delicadasConB: x.delicadasConB } : {}) })
  }
  /** La persona da por buena una tarea que se trabó, o pide hacerla de nuevo. */
  marcar(id: string, x: Record<string, unknown>) {
    const c = this.exige(id)
    this.puede(id)
    const n = Number(x.tarea)
    if (!c.tareas.some((t) => t.id === n) || (x.como !== 'aprobada' && x.como !== 'por_hacer' && x.como !== 'mia') || ['terminada', 'detenida'].includes(c.estado)) throw new NoSePuede(tr('equipo.aviso.tareas_mal'))
    this.anotar(id, { tipo: 'marcar', tarea: n, como: x.como, ...(typeof x.delicada === 'boolean' ? { delicada: x.delicada } : {}) })
    return this.conEso(id)
  }
  /** La persona cambia lo que pide una tarea que todavía falta. */
  cambiar(id: string, x: Record<string, unknown>) {
    const c = this.exige(id)
    this.puede(id)
    const t = c.tareas.find((y) => y.id === Number(x.tarea))
    // la misma revisión que la lista entera, con esta sola (de qué depende no cambia)
    const [como] = leerTareas([{ ...x, necesita: [] }], true, (r) => this.m.existe(id, r)) ?? []
    if (!t || !como || t.mia || !['por_hacer', 'devuelta'].includes(t.estado) || ['terminada', 'detenida', 'por_aprobar'].includes(c.estado)) throw new NoSePuede(tr('equipo.aviso.tareas_mal'))
    const { titulo, que, noTocar, comoSeSabe, delicada } = como
    this.anotar(id, { tipo: 'cambiar', tarea: t.id, como: { titulo, que, noTocar, comoSeSabe, delicada } })
    return this.conEso(id)
  }
  /** Si estaba esperando a que alguien pudiera seguir, con lo que cambió la persona quizás ya se puede. */
  private conEso(id: string) {
    const c = this.exige(id)
    if (c.estado === 'esperando' || c.motivo?.clave === 'te_toca') {
      this.anotar(id, { tipo: 'seguir', sola: true })
      this.andar(id)
    }
    return this.ver(id)
  }
  /** Lo que se ve en la lista de apps y en la barra de abajo. null: esta app no tiene uno que siga vivo o recién terminado. */
  resumen(id: string) {
    try {
      const c = leerCuaderno(this.m.raiz, id)
      if (!c) return null
      const hechas = c.tareas.filter((t) => t.estado === 'aprobada' || t.estado === 'sin_revisar').length
      return { estado: c.estado, andando: this.corriendo.has(id), hechas, de: c.tareas.length, motivo: c.motivo?.clave ?? null, porque: this.porque(c), espera: c.espera, retomarSola: c.opciones.retomarSola }
    } catch {
      return null // dañado: se dice al abrirlo
    }
  }
  private porque = (c: Cuaderno) =>
    c.motivo ? tr(`equipo.motivo.${c.motivo.clave}`, { tarea: c.tareas.find((t) => t.id === c.motivo!.tarea)?.titulo ?? '' }) : c.estado === 'esperando' ? tr(`equipo.espera.${disponible(c, 'b', this.o.ahora()) ? 'principal' : 'ninguna'}${c.espera ? '' : '_sin_hora'}`) : ''
  /** El botón «Detener» de siempre cortó a la IA: el equipo se pausa, no sigue con otra. */
  alDetener(id: string) {
    if (this.corriendo.has(id) && !this.quiere.has(id) && !this.cortando.has(id)) this.quiere.set(id, { que: 'pausa' })
  }
  /** Se borró la app. */
  async olvidar(id: string) {
    if (this.corriendo.has(id)) {
      this.quiere.set(id, { que: 'detener' })
      this.m.cortar(id)
      await this.corriendo.get(id)
    }
    olvidarCuaderno(this.m.raiz, id)
  }

  // ---- al prender Puzel, y las esperas
  /** Lo que quedó andando cuando se apagó: se mide, y sigue solo si la persona lo dejó dicho. */
  retomar(ids: string[]) {
    for (const id of ids) {
      let c: Cuaderno | null = null
      try {
        c = leerCuaderno(this.m.raiz, id)
      } catch {}
      if (c && (c.enCurso || c.estado === 'planificando' || c.estado === 'trabajando')) this.andar(id, true)
      else if (c?.estado === 'esperando') this.esperar()
    }
    this.vigilados = ids
  }
  private vigilados: string[] = []
  /** Se mira la hora cada tanto en vez de esperar un plazo: si el computador se durmió, el plazo se atrasaría. */
  private esperar() {
    if (this.reloj || this.cerrado) return
    this.reloj = setInterval(() => this.mirarHoras(), this.o.cada)
    this.reloj.unref()
  }
  private mirarHoras() {
    let quedan = 0
    for (const id of new Set([...this.vigilados, ...this.esperando])) {
      try {
        const c = leerCuaderno(this.m.raiz, id)
        if (c?.estado !== 'esperando' || !c.opciones.retomarSola || c.espera === null) {
          this.esperando.delete(id)
          continue
        }
        quedan++
        // si justo la está usando alguien, se prueba en la vuelta siguiente
        if (c.espera <= this.o.ahora() && !this.corriendo.has(id) && this.m.libre(id) && !loLlevaOtro(this.m.raiz, id)) {
          this.anotar(id, { tipo: 'seguir', sola: true })
          this.andar(id)
        }
      } catch {
        this.esperando.delete(id)
      }
    }
    if (!quedan && this.reloj) {
      clearInterval(this.reloj)
      this.reloj = null
    }
  }
  private esperando = new Set<string>()
  /** Se cierra Puzel: no se lanza nada más. Lo que estaba en curso queda anotado así, y se retoma al abrir. */
  cerrar() {
    this.cerrado = true
    if (this.reloj) clearInterval(this.reloj)
    this.reloj = null
    for (const id of this.llevados) soltarCandado(this.m.raiz, id)
  }

  // ---- el trabajo
  private andar(id: string, reinicio = false) {
    if (this.corriendo.has(id) || this.cerrado) return
    const p = this.vueltas(id, reinicio)
      .catch((e: unknown) => {
        if (this.cerrado) return
        try {
          this.anotar(id, { tipo: 'parar', motivo: 'error', nota: String(e instanceof Error ? e.message : e).slice(0, 500) })
        } catch {} // se borró la app, o el cuaderno no se puede escribir: no hay dónde anotarlo
      })
      .finally(() => {
        this.corriendo.delete(id)
        const q = this.quiere.get(id)
        this.quiere.delete(id)
        const ajeno = !this.llevados.delete(id)
        if (this.cerrado) return
        if (!ajeno) soltarCandado(this.m.raiz, id)
        try {
          this.m.soltar(id, ajeno)
          // lo pidió cuando ya estaba terminando
          if (q && !['terminada', 'detenida'].includes(this.exige(id).estado)) this.pedir(id, q)
        } catch {}
      })
    this.corriendo.set(id, p)
  }
  /** los que lleva este proceso, con su candado */
  private llevados = new Set<string>()
  private async vueltas(id: string, reinicio: boolean) {
    this.m.tomar(id)
    // otro Puzel abierto ya lo lleva: no se toca ni el cuaderno
    if (!(await tomarCandado(this.m.raiz, id))) return
    this.llevados.add(id)
    let c = this.exige(id)
    if (c.enCurso) {
      // se apagó a la mitad: la IA ya no está, y de lo que alcanzó a hacer se cree solo lo que se mide
      const { enCurso } = c
      const cuidado = this.m.retomarCuidado(id, enCurso.antes, noTocarDe(lasDe(c, enCurso)))
      const r = await this.medir(id, c, { corte: 'persona', error: '', dijo: '' }, cuidado, 'reinicio')
      if (this.cerrado) return
      c = this.fin(id, r, cuidado)
    }
    if (reinicio && !c.opciones.retomarSola && (c.estado === 'planificando' || c.estado === 'trabajando')) this.anotar(id, { tipo: 'parar', motivo: 'reinicio' })
    for (;;) {
      if (this.cerrado) return
      const q = this.quiere.get(id)
      if (q) {
        this.quiere.delete(id)
        this.anotar(id, eventoDe(q))
      }
      c = this.exige(id)
      if (c.estado === 'planificando' || c.estado === 'trabajando') c = await this.mirarCupo(id, c)
      if (this.cerrado) return
      // lo pidió mientras se preguntaba el cupo
      if (this.quiere.has(id)) continue
      if (!(await this.cumplir(id, c, decidir(c, this.o.ahora())))) return
    }
  }
  private async mirarCupo(id: string, c: Cuaderno): Promise<Cuaderno> {
    for (const quien of ['a', 'b'] as const) {
      const cupo = await this.cupo(c[quien].agente, c[quien].modelo).catch(() => ({ seguro: false }))
      if (cupo.seguro && !this.cerrado) c = this.anotar(id, { tipo: 'cupo', quien, cupo })
    }
    return c
  }
  /** Hace una cosa. false: por ahora no hay nada más que hacer. */
  private async cumplir(id: string, c: Cuaderno, o: Orden): Promise<boolean> {
    const tarea = 'tarea' in o ? c.tareas.find((t) => t.id === o.tarea) : undefined
    switch (o.hacer) {
      case 'nada':
        return false
      case 'esperar':
        this.anotar(id, { tipo: 'espera', hasta: o.hasta })
        this.esperando.add(id)
        this.esperar()
        return false
      case 'parar':
        this.anotar(id, { tipo: 'parar', motivo: o.motivo, ...(o.tarea ? { tarea: o.tarea } : {}) })
        return true // puede quedar algo malo que sacar
      case 'terminar':
        this.anotar(id, { tipo: 'terminar' })
        this.m.decir(id, tr('equipo.chat.termine', { n: c.tareas.length }))
        return false
      case 'regresar':
        await this.m.regresar(id, o.version, c.buena)
        if (!this.cerrado) this.anotar(id, { tipo: 'regresado', tarea: o.tarea })
        return true
      case 'deshacer': {
        const bien = !!tarea && (await this.quitar(id, tramosDe(tarea), c.buena))
        if (!this.cerrado) this.anotar(id, { tipo: 'deshecho', tarea: o.tarea, bien })
        return true
      }
      case 'lanzar':
        return this.turno(id, c, o, tarea)
    }
  }
  private difDe = (id: string, t: Tarea) => tramosDe(t).map(([x, y]) => this.m.diferencia(id, x, y)).join('\n')
  /** Saca una tarea. Si sin ella la app no compila, todo vuelve a como estaba y se corrige encima. */
  private async quitar(id: string, tramos: [string, string][], buena: Medida): Promise<boolean> {
    if (!tramos.length) return false
    const antes = this.m.version(id, tr('equipo.version.antes_deshacer'), '')
    // lo último primero, y solo lo suyo: lo que otras tareas hicieron en medio se queda
    let bien = true
    let saco = false
    for (const [desde, hasta] of tramos.toReversed()) {
      if (!(bien = await this.m.deshacer(id, desde, hasta))) break
      saco = true
    }
    if (bien && (await this.m.compilar(id)).compila) return true
    if (!bien && !saco) return false
    await this.m.regresar(id, antes, buena)
    return false
  }
  private async turno(id: string, c: Cuaderno, o: Extract<Orden, { hacer: 'lanzar' }>, tarea?: Tarea): Promise<boolean> {
    if (!this.m.libre(id)) {
      this.anotar(id, { tipo: 'parar', motivo: 'ocupada' })
      return true
    }
    const ia = this.m.exigir(c[o.quien])
    const nombre = this.m.nombreIA(ia)
    const app = this.m.app(id)
    const suyas = lasDe(c, o)
    const antes = this.m.version(id, tr('equipo.version.antes', { nombre, tarea: suyas.map((t) => t.titulo).join(', ') || tr('equipo.version.el_plan') }), '')
    const mala = (que: string) => (c.plan.concat(tarea?.intentos ?? []).findLast((i) => i.que === que)?.final === 'respuesta_mala' ? 'no era el JSON pedido, le faltaba algo, o en "noTocar" había una ruta que no se entiende (solo * y **, y nombres de archivos que existen)' : '')
    const pedido =
      o.que === 'planificar' ? pedidoPlan(c, mala('planificar'))
      : o.tareas ? pedidoRevisarVarias(suyas.map((t) => ({ t, diferencia: this.difDe(id, t) })))
      : o.que === 'revisar' ? pedidoRevisar(tarea!, this.difDe(id, tarea!), mala('revisar'))
      : o.que === 'corregir' ? pedidoCorregir(c, tarea!)
      : pedidoHacer(c, tarea!)
    const cuidado = await this.m.cuidar(id, antes, noTocarDe(suyas))
    if (this.cerrado) return false
    // lo pidió mientras se preparaba: todavía no hay nada que cortar, así que no se lanza
    if (this.quiere.has(id)) {
      cuidado.olvidar()
      return true
    }
    // primero se anota y después se lanza: si se corta la luz justo aquí, se sabe que pudo haber alguien trabajando
    c = this.anotar(id, { tipo: 'lanzado', que: o.que, quien: o.quien, ...(tarea ? { tarea: tarea.id } : {}), ...(o.tareas ? { tareas: o.tareas } : {}), antes, costo: app.costo, tokens: app.tokens })
    // se acabó el plan y el servicio sigue contestando, pero cobrando aparte (saldo, uso extra): eso no se dio permiso de gastar
    let sinPlan = false
    let terminado = false
    const cortar = () => {
      // también si la persona pidió algo a la vez: lo que se cobra aparte se corta igual, y después manda lo que pidió
      if (sinPlan) return
      sinPlan = true
      this.cortando.add(id)
      this.m.cortar(id)
    }
    const alDecir = (l: string) => {
      const x = delAvisoClaude(l)
      if (x?.cobra) cortar()
      try {
        if (x?.cupo.seguro) this.anotar(id, { tipo: 'cupo', quien: o.quien, cupo: x.cupo })
      } catch {} // no se pudo escribir: que el aviso se pierda no puede botar a Puzel; al terminar el turno se verá
    }
    // en medio de una tarea solo se corta si el servicio dice que ya no queda
    const mira = setInterval(() => void this.cupo(ia.agente, ia.modelo).then((q) => {
      if (terminado || this.cerrado || !q.seguro) return
      this.anotar(id, { tipo: 'cupo', quien: o.quien, cupo: q })
      if ((q.usado ?? 0) >= 100) cortar()
    }).catch(() => {}), this.o.cupo)
    const f = await this.m.lanzar(id, ia, pedido, { soloLeer: o.que === 'planificar' || o.que === 'revisar', noTocar: o.que === 'revisar' ? [] : cuidado.montar, queda: c.hastaCosto - c.costo, alPartir: (pid) => anotarAgente(this.m.raiz, id, pid), alDecir })
    terminado = true
    clearInterval(mira)
    if (this.cerrado) return false
    this.cortando.delete(id)
    // si alcanzó a terminar, vale; y si la persona pidió algo mientras tanto, manda ella
    if (sinPlan && f.corte === 'persona' && !this.quiere.has(id)) f.corte = 'cupo'
    anotarAgente(this.m.raiz, id, null)
    if (f.corte === 'persona' && !this.quiere.has(id)) this.quiere.set(id, { que: 'pausa' })
    const r = await this.medir(id, c, f, cuidado)
    if (this.cerrado) return false
    this.fin(id, r, cuidado)
    return true
  }
  private fin(id: string, { parar, ...r }: Medido, cuidado: Cuidado | null): Cuaderno {
    let c = this.anotar(id, { tipo: 'fin', ...r })
    if (parar) {
      // «pasar a la otra» seguiría sin que la persona lo viera
      if (this.quiere.get(id)?.que === 'pasar') this.quiere.delete(id)
      c = this.anotar(id, { tipo: 'parar', ...parar })
    }
    // recién ahora: si se apaga antes, al volver se compara de nuevo
    cuidado?.olvidar()
    return c
  }
  /**
   * Qué pasó de verdad. Primero, y pase lo que pase después: se sacan los enlaces y se compara lo que Git no guarda. Si eso
   * cambió, el intento no vale aunque todo lo demás falle o salga bien.
   */
  private async medir(id: string, c: Cuaderno, f: FinTurno, cuidado: Cuidado | null, porque?: Final): Promise<Medido> {
    const suyas = lasDe(c, c.enCurso!)
    const noTocar = noTocarDe(suyas)
    const suya = suyas[0] ? { tarea: suyas[0].id } : {}
    const enlaces: string[] = []
    let visto = { cambio: [] as string[], perdido: [] as string[], aparte: '' }
    let sinSaber = ''
    let comparo = !!cuidado
    const prueba = (f: () => void) => {
      try {
        f()
        return true
      } catch (x) {
        sinSaber ||= String(x instanceof Error ? x.message : x)
        return false
      }
    }
    // se mira al terminar la IA y otra vez después de compilar y probar, que corren código que ella escribió
    const mirar = () => {
      prueba(() => enlaces.push(...this.m.quitarEnlaces(id)))
      if (cuidado && !prueba(() => (visto = cuidado.revisar(!!porque)))) comparo = false
    }
    mirar()
    const r: Medido = sinSaber ? { intento: this.vacio(id, c, f) } : await this.medirGit(id, c, f, enlaces, () => (mirar(), visto.cambio), porque)
    // también si medir falló a la mitad
    mirar()
    const i = r.intento
    if (sinSaber) Object.assign(i, { compila: false, final: i.final === 'bien' ? 'falla' : i.final, nota: sinSaber.slice(0, MAX_NOTA) })
    const { cambio, perdido, aparte } = visto
    const faltaBase = !!noTocar.length && !comparo
    const toco = cambio.length + perdido.length > 0
    if (toco || (enlaces.length && i.final !== 'toco_prohibido')) {
      const cuales = [...new Set([...prohibidos(i.archivos, noTocar), ...cambio, ...perdido])]
      Object.assign(i, {
        final: 'toco_prohibido', archivos: [...new Set([...i.archivos, ...cambio, ...perdido])].sort(),
        nota: (toco ? `Cambiaste archivos que no se podían tocar: ${cuales.join(', ')}. Se deshizo todo el intento${perdido.length ? `, menos esto, que Puzel no pudo reponer: ${perdido.join(', ')}` : ''}.` : conEnlaces(enlaces)).slice(0, MAX_NOTA),
      })
    }
    if (toco || enlaces.length || faltaBase) {
      // no se da por bueno: ni la tarea, ni lo que dijo al revisar o al planificar
      i.compila = false
      if (i.final === 'bien') i.final = 'falla'
      delete r.tareas
      delete r.veredicto
      delete r.veredictos
    }
    // pudo cambiarlo la persona mientras estaba apagado, no volvió a como estaba, o no se sabe: que lo mire
    if (faltaBase || perdido.length || (toco && porque)) {
      const copias = cuidado && (faltaBase || perdido.length) ? cuidado.dejarCopias() : ''
      const dice = [faltaBase && !toco ? noTocar.join(', ') : cambio.join(', '), perdido.length ? tr('equipo.datos.perdido', { archivos: perdido.join(', ') }) : '', aparte ? tr('equipo.datos.aparte', { carpeta: aparte }) : '', copias ? tr('equipo.datos.copias', { carpeta: copias }) : '']
      r.parar = { motivo: faltaBase ? 'sin_base' : 'datos_repuestos', ...suya, nota: dice.filter(Boolean).join('\n') }
    }
    return r
  }
  private vacio(id: string, c: Cuaderno, f: FinTurno): Intento {
    const e = c.enCurso!
    const app = this.m.app(id)
    return { que: e.que, quien: e.quien, ia: e.ia, empezo: e.empezo, termino: this.o.ahora(), antes: e.antes, despues: e.antes, archivos: [], compila: null, medida: null, costo: Math.max(0, app.costo - e.costoAntes), tokens: Math.max(0, app.tokens - e.tokensAntes), final: 'falla', nota: f.error.slice(0, MAX_NOTA) }
  }
  /** Lo que se ve en las versiones, y si compila y pasa las pruebas. Lo que la IA dijo solo sirve para el plan y para la revisión, y si calza. */
  private async medirGit(id: string, c: Cuaderno, f: FinTurno, enlaces: string[], /** saca los enlaces, compara otra vez y dice lo que ha cambiado */ mirar: () => string[], porque?: Final): Promise<Medido> {
    const e = c.enCurso!
    const tarea = c.tareas.find((t) => t.id === e.tarea)
    const nombre = this.m.nombreIA(e.ia)
    const i = this.vacio(id, c, f)
    const listo = (final: Final, nota = i.nota) => (Object.assign(i, { final, nota: nota.slice(0, MAX_NOTA) }), { intento: i })
    const cortes: Record<Exclude<FinTurno['corte'], ''>, Final> = { cupo: 'sin_cupo', gasto: 'gasto', falla: 'falla', persona: 'pausa' }
    const corte = porque ?? (f.corte && cortes[f.corte])
    try {
      // tras un reinicio, el punto lo pudo mover Puzel mismo mientras nadie trabajaba
      const movio = !porque && this.m.reponerPunto(id, e.antes)
      i.despues = this.m.version(id, tr(corte ? 'equipo.version.a_medias' : 'equipo.version.hizo', { tarea: tarea?.titulo ?? tr('equipo.version.el_plan') }), nombre)
      const ver = (cambio: string[]) => (i.archivos = [...new Set([...this.m.archivos(id, e.antes, i.despues).filter((a) => !DE_PASO.test(a)), ...cambio])].sort())
      ver(mirar())
      const leia = e.que === 'planificar' || e.que === 'revisar'
      if (leia) {
        // solo tenía que mirar (el encierro ya no la deja escribir; sin encierro, se deshace)
        if (i.archivos.length) await this.m.regresar(id, e.antes, c.buena)
        if (corte) return listo(corte)
        if (i.archivos.length) return listo('toco_prohibido', i.archivos.join('\n'))
        if (e.que === 'planificar') {
          const tareas = leerPlan(f.dijo, (r) => this.m.existe(id, r), c.forma === 'orquestacion')
          return tareas ? { ...listo('bien'), tareas } : listo('respuesta_mala')
        }
        if (e.tareas) {
          const veredictos = leerVeredictos(f.dijo, e.tareas)
          return veredictos ? { ...listo('bien', ''), veredictos } : listo('respuesta_mala')
        }
        const veredicto = leerVeredicto(f.dijo)
        return veredicto ? { ...listo('bien', veredicto.porque), veredicto } : listo('respuesta_mala')
      }
      const movido = () => {
        i.compila = false
        return listo('toco_prohibido', 'Cambiaste el historial de Git de la app (.git). No lo toques.')
      }
      const malo = () => {
        const toco = prohibidos(i.archivos, tarea!.noTocar)
        if (!toco.length && !enlaces.length) return null
        // también si solo dejó enlaces: el intento entero se deshace
        i.compila = false
        return listo('toco_prohibido', enlaces.length ? conEnlaces(enlaces) : `Cambiaste archivos que no se podían tocar: ${toco.join(', ')}. Se deshizo todo el intento.`)
      }
      // lo que quedó después de correr su código: se guarda y se mira de nuevo
      const otraVez = (texto: string) => {
        const cambio = mirar()
        // también su código pudo mover los puntos de Puzel
        const otro = this.m.reponerPunto(id, i.despues)
        i.despues = this.m.version(id, tr(texto, { tarea: tarea!.titulo }), nombre)
        ver(cambio)
        return otro ? movido() : malo()
      }
      if (movio) return movido()
      const ya = malo()
      if (ya) return ya
      if (corte) {
        if (i.archivos.length) {
          const b = await this.m.compilar(id)
          i.compila = b.compila
          if (!i.nota) i.nota = b.error.slice(0, MAX_NOTA)
          const mal = otraVez('equipo.version.a_medias')
          if (mal) return mal
        }
        return listo(corte)
      }
      // dijo «listo» y no cambió nada: no cuenta, salvo que terminara de mirar algo que ya estaba empezado
      const deAntes = tarea!.empezada && tramosDe({ ...tarea!, hasta: tarea!.hasta ?? i.despues }).some(([x, y]) => this.m.archivos(id, x, y).some((a) => !DE_PASO.test(a)))
      if (!i.archivos.length && !(e.que === 'hacer' && deAntes)) return listo('sin_cambios', 'No cambiaste ningún archivo. Si la tarea parece ya hecha, revisa cómo se sabe que quedó bien y completa lo que falte.')
      const r = await this.m.comprobar(id, tarea!.titulo)
      Object.assign(i, { compila: r.compila, medida: r.compila ? r.medida : null })
      // al probar pudieron cambiar cosas que se arman solas: la versión de después las incluye
      const mal = otraVez('equipo.version.hizo')
      if (mal) return mal
      if (!r.compila) return listo('no_compila', r.error)
      // una app nueva crece por partes: cada una trae reglas y páginas que recién las siguientes completan
      if (!c.nueva && empeoro(c.buena, r.medida)) return listo('empeora', r.error || 'La app compila, pero quedó peor que antes en las reglas o en las páginas.')
      return listo('bien')
    } catch (x) {
      // no se pudo medir: no se sabe cómo quedó, así que se vuelve a la versión de antes
      const nota = String(x instanceof Error ? x.message : x)
      i.compila = false
      return listo(corte || 'falla', nota)
    }
  }
}
