/**
 * Docker encerrado para encender apps de empresa (web empresarial en vivo).
 *
 * - Solo imágenes oficiales con versión fija (nunca :latest) y nada de compilar imágenes.
 * - Todo lo de Puzel se llama «puzel-erp-<sistema>-…» y lleva la etiqueta puzel=erp: al terminar se borra SOLO eso
 *   (contenedores, volúmenes y la red) y las imágenes que se bajaron en esta corrida. Nunca se limpia nada global.
 * - Red interna (`--internal`): los contenedores no salen a internet; Puzel les habla por su IP desde este computador.
 *   No se publica ningún puerto.
 * - Contraseñas de prueba nuevas en cada corrida, solo en memoria.
 * - Antes de bajar una imagen se mira el disco: si después quedarían menos de `minimoMB`, no se baja.
 */
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, statfsSync } from 'node:fs'
import { t } from '../../idioma'

export interface SalidaDocker {
  codigo: number | null
  salida: Buffer
  error: string
}
export const ETIQUETA = 'puzel=erp'
export const PREFIJO = 'puzel-erp-'
/**
 * Blindaje de cada contenedor: no puede ganar permisos nuevos (setuid), ni crear procesos sin fin, ni comerse la
 * memoria del computador. (No se quitan todas las capacidades: las imágenes oficiales las usan al arrancar para
 * cambiar de usuario y de dueño de carpetas.)
 */
export const BLINDAJE = ['--security-opt', 'no-new-privileges', '--pids-limit', '2048', '--memory', '4g', '--memory-swap', '4g']

/** Corre `docker` sin shell. `entrada` va por la entrada estándar. */
export function docker(args: string[], o: { entrada?: Buffer | string; timeout?: number } = {}): Promise<SalidaDocker> {
  return new Promise((listo) => {
    const p = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'] })
    const out: Buffer[] = []
    let err = ''
    const t = setTimeout(() => p.kill('SIGKILL'), o.timeout ?? 120_000)
    p.stdout.on('data', (d: Buffer) => out.push(d))
    p.stderr.on('data', (d: Buffer) => void (err = (err + d.toString()).slice(-4000)))
    p.on('error', (e) => {
      clearTimeout(t)
      listo({ codigo: null, salida: Buffer.alloc(0), error: e.message })
    })
    p.on('close', (c) => {
      clearTimeout(t)
      listo({ codigo: c, salida: Buffer.concat(out), error: err })
    })
    p.stdin.on('error', () => {})
    p.stdin.end(o.entrada ?? '')
  })
}
const texto = (x: SalidaDocker) => x.salida.toString().trim()

/** ¿Hay Docker y responde? */
export async function hayDocker(): Promise<boolean> {
  const x = await docker(['version', '--format', '{{.Server.Version}}'], { timeout: 15_000 })
  return x.codigo === 0 && !!texto(x)
}

/** MB libres en el disco que importa: en WSL el de Windows (C:), que es donde crece el disco de Linux. */
export function libreMB(): number {
  const rutas = [existsSync('/mnt/c') ? '/mnt/c' : null, '/'].filter(Boolean) as string[]
  return Math.min(...rutas.map((r) => {
    try {
      const s = statfsSync(r)
      return Math.floor((s.bavail * s.bsize) / 1024 / 1024)
    } catch {
      return Number.POSITIVE_INFINITY
    }
  }))
}

export async function hayImagen(imagen: string) {
  return (await docker(['image', 'inspect', imagen], { timeout: 30_000 })).codigo === 0
}

export class SinEspacio extends Error {}

/** Una instalación de un sistema: sus contenedores, volúmenes y red, todos con el mismo prefijo. */
export class Instancia {
  readonly red: string
  /** Imágenes que bajó esta instancia (las que ya estaban no se tocan). */
  readonly bajadas: string[] = []
  constructor(
    readonly sistema: string,
    readonly o: { sinInternet?: boolean; minimoMB?: number; log?: (s: string) => void } = {},
  ) {
    if (!/^[a-z0-9-]+$/.test(sistema)) throw new Error(t('perfiles-empresa.docker.sistema_invalido'))
    this.red = `${PREFIJO}${sistema}`
  }
  nombre(parte: string) {
    return `${PREFIJO}${this.sistema}-${parte}`
  }
  log(s: string) {
    this.o.log?.(s)
  }

  /** Deja la imagen lista. Si falta, la baja, pero solo si queda espacio. */
  async imagen(imagen: string, tamanoMB: number) {
    if (!/:[\w][\w.-]*$/.test(imagen) || /:latest$/.test(imagen)) throw new Error(t('perfiles-empresa.docker.sin_version', { imagen }))
    if (await hayImagen(imagen)) return
    if (this.o.sinInternet) throw new SinEspacio(t('perfiles-empresa.docker.sin_internet', { imagen }))
    const libre = libreMB()
    const minimo = this.o.minimoMB ?? 2500
    if (libre - tamanoMB < minimo) throw new SinEspacio(t('perfiles-empresa.docker.sin_espacio', { imagen, tamano: tamanoMB, libres: libre - tamanoMB, minimo }))
    this.log(t('perfiles-empresa.docker.bajando', { imagen, libres: libre }))
    const x = await docker(['pull', '-q', imagen], { timeout: 30 * 60_000 })
    if (x.codigo !== 0) throw new Error(t('perfiles-empresa.docker.no_bajar', { imagen, error: x.error.slice(-200) }))
    this.bajadas.push(imagen)
  }

  async crearRed() {
    if ((await docker(['network', 'inspect', this.red])).codigo === 0) return
    const x = await docker(['network', 'create', '--internal', '--label', ETIQUETA, this.red])
    if (x.codigo !== 0) throw new Error(t('perfiles-empresa.docker.no_crear_red', { error: x.error.slice(-200) }))
  }
  async volumen(parte: string) {
    const n = this.nombre(parte)
    await docker(['volume', 'create', '--label', ETIQUETA, n])
    return n
  }
  /** Enciende un contenedor en la red interna. `args` va entre `run` y la imagen (sin puertos publicados). */
  async correr(parte: string, imagen: string, args: string[], cmd: string[] = []) {
    if (args.some((a) => a === '-p' || a.startsWith('--publish') || a === '--privileged' || a.startsWith('--network'))) throw new Error(t('perfiles-empresa.docker.opcion_no_permitida'))
    const x = await docker(['run', '-d', '--name', this.nombre(parte), '--label', ETIQUETA, '--network', this.red, '--network-alias', parte, ...BLINDAJE, ...args, imagen, ...cmd], { timeout: 120_000 })
    if (x.codigo !== 0) throw new Error(t('perfiles-empresa.docker.no_encender', { parte, error: x.error.slice(-300) }))
  }
  /** Corre un contenedor de una vez (sin -d) y espera a que termine; se borra solo. */
  async tarea(parte: string, imagen: string, args: string[], cmd: string[], timeout = 15 * 60_000, entrada?: Buffer) {
    if (args.some((a) => a === '-p' || a.startsWith('--publish') || a === '--privileged' || a.startsWith('--network'))) throw new Error(t('perfiles-empresa.docker.opcion_no_permitida'))
    return docker(['run', '--rm', ...(entrada ? ['-i'] : []), '--name', this.nombre(parte), '--label', ETIQUETA, '--network', this.red, ...BLINDAJE, ...args, imagen, ...cmd], { timeout, entrada })
  }
  async ejecutar(parte: string, cmd: string[], o: { entrada?: Buffer | string; timeout?: number; usuario?: string } = {}) {
    return docker(['exec', '-i', ...(o.usuario ? ['-u', o.usuario] : []), this.nombre(parte), ...cmd], { entrada: o.entrada, timeout: o.timeout ?? 300_000 })
  }
  async ip(parte: string): Promise<string> {
    const x = await docker(['inspect', '-f', '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}', this.nombre(parte)])
    const ip = texto(x)
    if (!/^\d+\.\d+\.\d+\.\d+$/.test(ip)) throw new Error(t('perfiles-empresa.docker.no_direccion', { parte }))
    return ip
  }
  async quitar(parte: string) {
    await docker(['rm', '-f', '-v', this.nombre(parte)], { timeout: 120_000 })
  }
  async quitarVolumen(parte: string) {
    await docker(['volume', 'rm', '-f', this.nombre(parte)])
  }
  /** ¿El contenedor sigue vivo? (para cortar la espera si se cayó) */
  async vivo(parte: string) {
    const x = await docker(['inspect', '-f', '{{.State.Running}}', this.nombre(parte)])
    return texto(x) === 'true'
  }
  async registro(parte: string, lineas = 30) {
    const x = await docker(['logs', '--tail', String(lineas), this.nombre(parte)])
    return `${texto(x)} ${x.error}`.replace(/[0-9a-f]{24,}/gi, '…').replace(/\s+/g, ' ').trim().slice(-600)
  }

  /** Borra todo lo de este sistema (y las imágenes que bajó, si `imagenes`). */
  async limpiar(o: { imagenes?: boolean } = {}) {
    const filtro = ['--filter', `label=${ETIQUETA}`, '--filter', `name=^/?${this.red}-`]
    const ids = texto(await docker(['ps', '-aq', ...filtro])).split(/\s+/).filter(Boolean)
    if (ids.length) await docker(['rm', '-f', '-v', ...ids], { timeout: 180_000 })
    const vols = texto(await docker(['volume', 'ls', '-q', '--filter', `name=${this.red}-`])).split(/\s+/).filter((v) => v.startsWith(`${this.red}-`))
    if (vols.length) await docker(['volume', 'rm', '-f', ...vols])
    await docker(['network', 'rm', this.red])
    if (o.imagenes) for (const i of this.bajadas.splice(0)) await docker(['image', 'rm', i], { timeout: 180_000 })
  }
}

/** Espera a que una dirección responda (cualquier cosa menor que 500). Devuelve ms o null si no llegó. */
export async function esperar(url: string, o: { hasta?: number; vivo?: () => Promise<boolean>; ok?: (estado: number, cuerpo: string) => boolean; cabeceras?: Record<string, string> } = {}): Promise<number | null> {
  const t0 = Date.now()
  const hasta = o.hasta ?? 5 * 60_000
  let n = 0
  while (Date.now() - t0 < hasta) {
    try {
      const r = await fetch(url, { redirect: 'manual', headers: o.cabeceras, signal: AbortSignal.timeout(10_000) })
      const cuerpo = await r.text()
      if (o.ok ? o.ok(r.status, cuerpo) : r.status < 500) return Date.now() - t0
    } catch {}
    if (o.vivo && ++n % 5 === 0 && !(await o.vivo())) return null
    await new Promise((s) => setTimeout(s, 2000))
  }
  return null
}

export const clave = () => randomBytes(12).toString('hex')
