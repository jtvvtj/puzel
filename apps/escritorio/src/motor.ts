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
/** Windows demora un instante en ver un servidor recién encendido en WSL: se espera a que los dos contesten. */
async function responde(m: Motor, idioma: Idioma = 'es') {
  for (let i = 0; i < 100; i++) {
    const r = await Promise.all([m.studio, m.taller].map((p) => fetch(p.url, { headers: { 'x-puzel-llave': p.llave } }).then(() => true, () => false)))
    if (r.every(Boolean)) return
    await new Promise((x) => setTimeout(x, 100))
  }
  throw new Error(noAlcanza(idioma)[sistema()])
}
export class Encendido {
  private h: ChildProcess | null = null
  motor: Promise<Motor> | null = null
  /** antes: lo que hay que hacer primero (en Mac, encender la máquina Linux) */
  constructor(private donde: Donde, private alCaerse: () => void, private lima?: Lima, private antes: () => Promise<void> = async () => {}) {}
  /** paso: avisa cuándo parte el motor y cuándo ya dijo dónde escucha (desde ahí se espera que responda). */
  enciende(idioma: Idioma = 'es', paso: (que: 'encender' | 'esperar') => void = () => {}): Promise<Motor> {
    return (this.motor ??= this.antes().then(() => new Promise((ok, mal) => {
      paso('encender')
      const [cmd, args] = comandoMotor(this.donde, sistema(), this.lima)
      const h = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true })
      this.h = h
      let dicho = ''
      let listo = false
      h.stderr!.on('data', (d) => (dicho = (dicho + String(d).replace(/\0/g, '')).slice(-1500)))
      const reloj = setTimeout(() => mal(new Error(texto(idioma, 'motor.demorando'))), 60_000)
      createInterface({ input: h.stdout! }).on('line', (l) => {
        // la configuración de la persona puede escribir cosas antes: se espera la línea de Puzel
        if (listo || !/^\{"(puzel|error)":/.test(l)) return
        listo = true
        clearTimeout(reloj)
        const m = JSON.parse(l) as Motor & { error?: string }
        if (m.error) mal(new Error(m.error))
        else {
          paso('esperar')
          void responde(m, idioma).then(() => ok(m), mal)
        }
      })
      h.on('error', (e) => mal(e))
      h.on('exit', () => {
        clearTimeout(reloj)
        if (this.h === h) this.h = this.motor = null
        if (listo) this.alCaerse()
        else mal(new Error(dicho.trim().split('\n').slice(-3).join(' ') || texto(idioma, 'motor.no_partio')))
      })
    })))
  }
  apaga() {
    this.alCaerse = () => {}
    this.h?.stdin?.end()
  }
}
