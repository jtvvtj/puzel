/** El motor de Puzel corre en WSL (en Linux, directo). Se enciende con el programa y se apaga cuando se cierra su entrada. */
import { spawn, type ChildProcess } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'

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
export function comandoMotor(d: Donde, windows = process.platform === 'win32'): [string, string[]] {
  // con la configuración de la persona: ahí están OpenCode, Claude Code y sus rutas
  const dentro = ['bash', '-lic', 'exec "$0" "$@"', 'env', ...(d.taller ? [`PUZEL_TALLER=${d.taller}`] : []), d.node, d.puzel, 'escritorio', ...(d.studio ? ['--studio', d.studio] : [])]
  return windows ? ['wsl.exe', [...(d.distro ? ['-d', d.distro] : []), '--cd', '~', '--exec', ...dentro]] : [dentro[0]!, dentro.slice(1)]
}
/** Windows demora un instante en ver un servidor recién encendido en WSL: se espera a que los dos contesten. */
async function responde(m: Motor) {
  for (let i = 0; i < 100; i++) {
    const r = await Promise.all([m.studio, m.taller].map((p) => fetch(p.url, { headers: { 'x-puzel-llave': p.llave } }).then(() => true, () => false)))
    if (r.every(Boolean)) return
    await new Promise((x) => setTimeout(x, 100))
  }
  throw new Error('Windows no alcanza el motor de Puzel. Reinicia tu computador y vuelve a abrirlo.')
}
export class Encendido {
  private h: ChildProcess | null = null
  motor: Promise<Motor> | null = null
  constructor(private donde: Donde, private alCaerse: () => void) {}
  enciende(): Promise<Motor> {
    return (this.motor ??= new Promise((ok, mal) => {
      const [cmd, args] = comandoMotor(this.donde)
      const h = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true })
      this.h = h
      let dicho = ''
      let listo = false
      h.stderr!.on('data', (d) => (dicho = (dicho + String(d).replace(/\0/g, '')).slice(-1500)))
      const reloj = setTimeout(() => mal(new Error('Puzel está demorando demasiado en partir.')), 60_000)
      createInterface({ input: h.stdout! }).on('line', (l) => {
        // la configuración de la persona puede escribir cosas antes: se espera la línea de Puzel
        if (listo || !/^\{"(puzel|error)":/.test(l)) return
        listo = true
        clearTimeout(reloj)
        const m = JSON.parse(l) as Motor & { error?: string }
        if (m.error) mal(new Error(m.error))
        else void responde(m).then(() => ok(m), mal)
      })
      h.on('error', (e) => mal(e))
      h.on('exit', () => {
        clearTimeout(reloj)
        if (this.h === h) this.h = this.motor = null
        if (listo) this.alCaerse()
        else mal(new Error(dicho.trim().split('\n').slice(-3).join(' ') || 'El motor de Puzel no partió.'))
      })
    }))
  }
  apaga() {
    this.alCaerse = () => {}
    this.h?.stdin?.end()
  }
}
