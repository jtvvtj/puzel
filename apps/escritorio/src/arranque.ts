/**
 * Los pasos que se ven al abrir Puzel. Son los que el programa hace de verdad: revisar el computador, (en Mac) encender
 * Linux, (la primera vez o al actualizar) dejar el motor, encender el motor, esperar que responda y abrir la pantalla.
 * Aquí solo se lleva la cuenta; la página de arranque recibe una «foto» y la dibuja.
 */
export type PasoId = 'revisar' | 'linux' | 'copiar' | 'encender' | 'esperar' | 'abrir'
export type EstadoPaso = 'falta' | 'ahora' | 'hecho' | 'mal'
export interface Paso { id: PasoId; estado: EstadoPaso; ms?: number; parte?: number }
export interface Fallo { paso: PasoId; simple?: string; detalle?: string }
/** vez: cuenta cada foto, para que la página no pinte una vieja encima de una nueva. aviso: por qué se está encendiendo otra vez. */
export interface Foto { pasos: Paso[]; version: string; motor: string; sistema: string; vez: number; fallo?: Fallo; aviso?: string }

const ORDEN: PasoId[] = ['revisar', 'linux', 'copiar', 'encender', 'esperar', 'abrir']

export class Arranque {
  private pasos: (Paso & { desde?: number })[]
  fallo: Fallo | undefined
  motor = ''
  private vez: number
  private readonly aviso: string
  /** desde: la última foto del arranque anterior; la página, que sigue abierta, solo pinta las que vienen después */
  constructor(o: { linux?: boolean; copiar?: boolean; version: string; sistema: string; aviso?: string; desde?: number }, private avisa: (f: Foto) => void = () => {}, private reloj: () => number = Date.now) {
    this.version = o.version
    this.sistema = o.sistema
    this.aviso = o.aviso ?? ''
    this.vez = o.desde ?? 0
    this.pasos = ORDEN.filter((id) => (id === 'linux' ? !!o.linux : id === 'copiar' ? !!o.copiar : true)).map((id) => ({ id, estado: 'falta' }))
  }
  readonly version: string
  readonly sistema: string
  private busca = (id: PasoId) => this.pasos.find((p) => p.id === id)
  /** La primera vez o al actualizar se suma el paso de dejar el motor. */
  conCopia() {
    if (this.busca('copiar')) return
    const i = this.pasos.findIndex((p) => p.id === 'encender')
    this.pasos.splice(i, 0, { id: 'copiar', estado: 'falta' })
    this.manda()
  }
  /** Empieza un paso; los anteriores que quedaron sin cerrar se dan por hechos. Uno ya hecho no vuelve a empezar. */
  empieza(id: PasoId) {
    const p = this.busca(id)
    if (!p || p.estado === 'hecho' || p.estado === 'ahora' || this.fallo) return
    for (const q of this.pasos) {
      if (q === p) break
      if (q.estado !== 'hecho') this.cierra(q)
    }
    p.estado = 'ahora'
    p.desde = this.reloj()
    this.manda()
  }
  private cierra(p: Paso & { desde?: number }) {
    p.ms = p.desde !== undefined ? Math.max(0, this.reloj() - p.desde) : undefined
    p.estado = 'hecho'
    delete p.parte
  }
  termina(id: PasoId) {
    const p = this.busca(id)
    if (!p || p.estado === 'hecho' || this.fallo) return
    if (p.estado === 'falta') this.empieza(id)
    this.cierra(p)
    this.manda()
  }
  /** Cuánto lleva el paso, de 0 a 1 (solo el de dejar el motor sabe cuánto lleva). */
  avance(id: PasoId, n: number) {
    const p = this.busca(id)
    if (!p || p.estado !== 'ahora' || !Number.isFinite(n)) return
    const x = Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000
    if (x === p.parte) return
    p.parte = x
    this.manda()
  }
  /** Falla el paso que iba (o el siguiente que faltaba). */
  falla(f: Omit<Fallo, 'paso'>, id?: PasoId) {
    if (this.fallo) return
    const p = (id && this.busca(id)) || this.pasos.find((q) => q.estado === 'ahora') || this.pasos.find((q) => q.estado === 'falta') || this.pasos.at(-1)!
    // los de antes ya pasaron (sin tiempo si no se midieron)
    for (const q of this.pasos) {
      if (q === p) break
      if (q.estado !== 'hecho') (q.estado = 'hecho'), (q.ms = q.desde !== undefined ? Math.max(0, this.reloj() - q.desde) : undefined), delete q.parte
    }
    p.estado = 'mal'
    p.ms = p.desde !== undefined ? Math.max(0, this.reloj() - p.desde) : undefined
    delete p.parte
    this.fallo = { paso: p.id, ...f }
    this.manda()
  }
  /** Para intentar de nuevo desde el paso que falló. */
  reintenta() {
    if (!this.fallo) return
    const i = this.pasos.findIndex((p) => p.id === this.fallo!.paso)
    for (const p of this.pasos.slice(i)) (p.estado = 'falta'), delete p.ms, delete p.desde, delete p.parte
    this.fallo = undefined
    this.manda()
  }
  /** Sigue en camino: ni falló ni terminó. */
  sigue = () => !this.fallo && this.pasos.some((p) => p.estado !== 'hecho')
  foto(): Foto {
    return { pasos: this.pasos.map(({ id, estado, ms, parte }) => ({ id, estado, ...(ms !== undefined ? { ms } : {}), ...(parte !== undefined ? { parte } : {}) })), version: this.version, motor: this.motor, sistema: this.sistema, vez: this.vez, ...(this.aviso && !this.fallo ? { aviso: this.aviso } : {}), ...(this.fallo ? { fallo: { ...this.fallo } } : {}) }
  }
  private manda() {
    this.vez++
    this.avisa(this.foto())
  }
}

/** Cuánto va de 0 a 1, contando los pasos hechos, la parte que lleva el actual (o la mitad si no se sabe). */
export function cuantoVa(f: Pick<Foto, 'pasos'>): number {
  const n = f.pasos.length
  if (!n) return 0
  let v = 0
  for (const p of f.pasos) v += p.estado === 'hecho' ? 1 : p.estado === 'ahora' ? (p.parte ?? 0.5) : 0
  return Math.min(1, v / n)
}

/**
 * Un error que el programa ya dice en simple se muestra tal cual; uno técnico (lo último que dijo el motor) va a «Ver
 * detalles» y en su lugar la página dice una frase simple según el paso. Los textos con {x} son simples hasta la {x}.
 */
export function separaError(msg: string, simples: string[]): { simple?: string; detalle?: string } {
  const m = msg.trim().slice(0, 1500)
  for (const s of simples) {
    if (!s.includes('{x}')) {
      if (m === s) return { simple: m }
      continue
    }
    const antes = s.slice(0, s.indexOf('{x}'))
    if (!antes || !m.startsWith(antes)) continue
    const t = antes.replace(/[\s:：,，]+$/, '')
    return { simple: /[.。!?]$/.test(t) ? t : t + (/[\u3400-\u9fff]/.test(t) ? '。' : '.'), detalle: m }
  }
  return m ? { detalle: m } : {}
}

/** Lo que sale abajo a la derecha: dónde corre el motor. */
export const dondeCorre = (s: 'windows' | 'linux' | 'mac') => (s === 'windows' ? 'WSL' : s === 'mac' ? 'Lima' : 'Linux')
