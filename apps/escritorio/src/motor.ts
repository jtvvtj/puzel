/** El motor de Puzel corre en WSL (en Linux, directo; en Mac, en su máquina Linux). Se enciende con el programa y se apaga cuando se cierra su entrada. */
import { spawn, type ChildProcess } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { enLinux, sistema, type Lima, type Sistema } from './sistema'
import { texto, type Idioma } from './textos'

export interface Puerta { url: string; llave: string }
export interface Motor { taller: Puerta; studio: Puerta; carpeta: string; distro: string; nodo: string; bin: string }
/** Dónde está Puzel adentro de WSL. Lo deja escrito el instalador. */
export interface Donde { distro?: string; node: string; puzel: string; studio?: string; taller?: string; version?: string }
export const leerDonde = (f: string): Donde | null => {
  try {
    const d = JSON.parse(readFileSync(f, 'utf8')) as Donde
    return typeof d.node === 'string' && typeof d.puzel === 'string' ? d : null
  } catch {
    return null
  }
}
export function comandoMotor(d: Donde, s: Sistema = sistema(), lima?: Lima): [string, string[]] {
  // con la configuración de la persona: ahí están OpenCode, Claude Code y sus rutas
  const dentro = ['bash', '-lic', 'exec "$0" "$@"', 'env', ...(d.taller ? [`PUZEL_TALLER=${d.taller}`] : []), d.node, d.puzel, 'escritorio', ...(d.studio ? ['--studio', d.studio] : [])]
  return enLinux(s, dentro, { ...(d.distro ? { distro: d.distro } : {}), ...(lima ? { lima } : {}) })
}
const noAlcanza = (idioma: Idioma): Record<Sistema, string> => ({
  windows: texto(idioma, 'motor.no_alcanza.windows'),
  linux: texto(idioma, 'motor.no_alcanza.linux'),
  mac: texto(idioma, 'motor.no_alcanza.mac'),
})
const RESPONDER = 30_000
/** Windows demora un instante en ver un servidor recién encendido en WSL: se espera a que los dos contesten. */
async function responde(m: Motor, idioma: Idioma, sigue: () => boolean) {
  // con tope: un puerto que acepta y no contesta (la red de WSL a medio levantar) dejaría esto esperando para siempre
  const fin = Date.now() + RESPONDER
  for (let i = 0; i < 100 && Date.now() < fin && sigue(); i++) {
    const r = await Promise.all([m.studio, m.taller].map((p) => fetch(p.url, { headers: { 'x-puzel-llave': p.llave }, signal: AbortSignal.timeout(2_000) }).then(() => true, () => false)))
    if (r.every(Boolean)) return
    await new Promise((x) => setTimeout(x, 100))
  }
  throw new Error(noAlcanza(idioma)[sistema()])
}
/**
 * El motor anotado ya no está (se borró a mano o quedó a medias): vale la pena instalarlo de nuevo. Tiene que nombrar algo
 * suyo: la configuración de la terminal de la persona también puede quejarse de archivos que no existen.
 */
export function faltaMotor(dicho: string, d: Donde): boolean {
  const e = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const suya = d.puzel.split('/packages/')[0]!
  return (
    new RegExp(`(?:${e(d.node)}|${e(d.puzel)})['’"]?: (?:No such file or directory|No existe el (?:archivo|fichero) o el directorio)`).test(dicho) ||
    (suya.length > 1 && new RegExp(`ENOENT[^'"]{0,120}['"]${e(suya)}/`).test(dicho))
  )
}
/** Lo que demora el motor en guardar todo y salir cuando se cierra su entrada (él mismo se pone 8 segundos). */
const SALIR = 9_000
/**
 * Un motor encendido. Sirve para una sola vida: si se corta o no parte, se apaga y se hace otro. Así las direcciones y
 * llaves de uno viejo no quedan guardadas en ninguna parte.
 */
export class Encendido {
  private h: ChildProcess | null = null
  private salio: Promise<void> = Promise.resolve()
  private apagado = false
  /** El que está encendido o encendiéndose; null si no hay. Nunca queda aquí uno que falló. */
  motor: Promise<Motor> | null = null
  /** alCaerse: se cortó solo, ya estando listo. antes: lo que hay que hacer primero (en Mac, encender la máquina Linux) */
  constructor(private donde: Donde, private alCaerse: () => void, private lima?: Lima, private antes: () => Promise<void> = async () => {}, private lanza: typeof spawn = spawn) {}
  /** paso: avisa cuándo parte el motor y cuándo ya dijo dónde escucha (desde ahí se espera que responda). */
  enciende(idioma: Idioma = 'es', paso: (que: 'encender' | 'esperar') => void = () => {}): Promise<Motor> {
    if (this.motor) return this.motor
    const m: Promise<Motor> = this.parte(idioma, paso).catch((e: unknown) => {
      if (this.motor === m) this.motor = null
      // uno que no alcanzó a quedar listo puede seguir corriendo: no se deja suelto
      void this.termina()
      throw e
    })
    return (this.motor = m)
  }
  private async parte(idioma: Idioma, paso: (que: 'encender' | 'esperar') => void): Promise<Motor> {
    await this.antes()
    // el anterior, si lo hubo, tiene que haber salido
    await this.salio
    if (this.apagado) throw new Error(texto(idioma, 'motor.no_partio'))
    return new Promise((ok, mal) => {
      paso('encender')
      const [cmd, args] = comandoMotor(this.donde, sistema(), this.lima)
      const h = this.lanza(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true })
      this.h = h
      let sale = () => {}
      this.salio = new Promise((x) => (sale = x))
      let dicho = ''
      let hablo = false
      let listo = false
      h.stdin!.on('error', () => {})
      h.stderr!.on('data', (d) => (dicho = (dicho + String(d).replace(/\0/g, '')).slice(-1500)))
      const reloj = setTimeout(() => mal(new Error(texto(idioma, 'motor.demorando'))), 60_000)
      createInterface({ input: h.stdout! }).on('line', (l) => {
        // la configuración de la persona puede escribir cosas antes: se espera la línea de Puzel
        if (hablo || !/^\{"(puzel|error)":/.test(l)) return
        hablo = true
        clearTimeout(reloj)
        const m = JSON.parse(l) as Motor & { error?: string }
        if (m.error) return mal(new Error(m.error))
        paso('esperar')
        responde(m, idioma, () => this.h === h).then(() => {
          // si salió mientras contestaba, no está listo
          if (this.h !== h || this.apagado) return mal(new Error(texto(idioma, 'motor.no_partio')))
          listo = true
          ok(m)
        }, mal)
      })
      const fin = (e?: Error) => {
        clearTimeout(reloj)
        sale()
        if (this.h !== h) return
        this.h = null
        // si no llegó a estar listo, falla el encendido; si ya andaba, se cayó
        if (!listo) return mal(e ?? new Error(dicho.trim().split('\n').slice(-3).join(' ') || texto(idioma, 'motor.no_partio')))
        this.motor = null
        if (!this.apagado) this.alCaerse()
      }
      // «error» también llega sin que el proceso haya salido (no se pudo cerrar): solo cuenta si nunca partió
      h.on('error', (e) => h.pid === undefined && fin(e))
      h.on('exit', () => fin())
    })
  }
  /** Le cierra la entrada, que es como se le pide salir, y espera. Si no hace caso, se corta. */
  private async termina(): Promise<void> {
    const h = this.h
    if (!h) return
    h.stdin?.end()
    const reloj = setTimeout(() => h.kill('SIGKILL'), SALIR)
    // no retiene al programa si se está cerrando
    reloj.unref?.()
    await this.salio
    clearTimeout(reloj)
  }
  /** Lo apaga a propósito: no avisa que se cayó, y este ya no vuelve a encender. Termina cuando el motor salió. */
  apaga(): Promise<void> {
    this.apagado = true
    return this.termina()
  }
}
