/**
 * Varios trabajando a la vez sobre la misma app: tú en Archivos, el chat, una IA en la terminal, VS Code… La vigía mira la
 * carpeta y, cuando queda quieta unos segundos después de un cambio, guarda un punto de regreso diciendo quién estaba
 * trabajando. Si nadie de Puzel trabajaba, fue «Afuera». Si eran dos, no se puede saber cuál: se dicen los dos.
 */
import { watch, type FSWatcher } from 'node:fs'

const IGNORA = /(^|[\\/])(node_modules|\.git|dist|\.next|\.turbo|\.puzel|\.venv|venv|__pycache__|datos)([\\/]|$)/
/** Lo de Puzel y de las IA en la raíz (no es de la app: no entra en los puntos de regreso). */
const INTERNO = /^(\.opencode|\.claude|\.codex)([\\/]|$)|^(opencode\.json|\.mcp\.json)$/
export interface Turno { quien: string; desde: number; hasta: number | null }

export class Vigia {
  private turnos = new Map<string, Turno[]>()
  private mirando = new Map<string, { w: FSWatcher | null; t: NodeJS.Timeout | null; poll: NodeJS.Timeout | null; visto: number }>()
  constructor(private alQuieta: (id: string, quien: string) => void, private quieta = 4000) {}

  /** Alguien empieza o termina de trabajar en la app. Al empezar devuelve true: es momento de un punto de regreso. */
  marcar(id: string, quien: string, trabajando: boolean): boolean {
    const l = (this.turnos.get(id) ?? []).filter((t) => t.hasta === null || Date.now() - t.hasta < 60_000)
    const abierto = l.find((t) => t.quien === quien && t.hasta === null)
    this.turnos.set(id, l)
    if (trabajando && !abierto) return void l.push({ quien, desde: Date.now(), hasta: null }), true
    if (!trabajando && abierto) abierto.hasta = Date.now()
    return false
  }
  /** Quiénes de Puzel están trabajando ahora en esa app. */
  ocupada = (id: string, menos = ''): string[] => (this.turnos.get(id) ?? []).filter((t) => t.hasta === null && t.quien !== menos).map((t) => t.quien)
  /** Quién pudo hacer lo que cambió entre `desde` y ahora. */
  quien(id: string, desde: number): string {
    const q = [...new Set((this.turnos.get(id) ?? []).filter((t) => t.hasta === null || t.hasta >= desde - 2000).map((t) => t.quien))]
    return q.length ? q.join(' o ') : 'Afuera'
  }

  /** Empieza a mirar la carpeta. En las de Windows (/mnt/…) no llegan avisos desde Linux: se revisa cada tanto. */
  vigilar(id: string, dir: string, revisar: () => boolean) {
    const m = this.mirando.get(id)
    if (m) return void (m.visto = Date.now())
    const x = { w: null as FSWatcher | null, t: null as NodeJS.Timeout | null, poll: null as NodeJS.Timeout | null, visto: Date.now(), desde: 0 }
    const toca = () => {
      if (!x.desde) x.desde = Date.now()
      if (x.t) clearTimeout(x.t)
      x.t = setTimeout(() => {
        x.t = null
        const desde = x.desde
        x.desde = 0
        this.alQuieta(id, this.quien(id, desde))
      }, this.quieta)
    }
    if (dir.startsWith('/mnt/')) {
      x.poll = setInterval(() => {
        try {
          if (revisar()) this.alQuieta(id, this.quien(id, Date.now() - 10_000))
        } catch {}
      }, 8000)
    } else {
      try {
        x.w = watch(dir, { recursive: true }, (_, f) => f && !IGNORA.test(String(f)) && !INTERNO.test(String(f)) && toca())
        x.w.on('error', () => {})
      } catch {}
    }
    this.mirando.set(id, x)
    // las que nadie mira hace rato se dejan de vigilar
    for (const [k, v] of this.mirando) if (Date.now() - v.visto > 15 * 60_000) this.soltar(k)
  }
  soltar(id: string) {
    const m = this.mirando.get(id)
    if (!m) return
    m.w?.close()
    if (m.t) clearTimeout(m.t)
    if (m.poll) clearInterval(m.poll)
    this.mirando.delete(id)
  }
  cerrar = () => [...this.mirando.keys()].forEach((k) => this.soltar(k))
}
