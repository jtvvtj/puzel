/**
 * Herramientas para revisar cualquier software: gitleaks (claves), OSV-Scanner (fallas y licencias de los paquetes) y,
 * cuando la app las necesita, Go y Rust. No vienen con Puzel: se bajan la primera vez, con versión y suma sha256 fijas,
 * a ~/.cache/puzel/herramientas/perfiles. Nada se instala en el sistema.
 *
 * Todo lo que mira o corre la app va encerrado (comprobar/encierro.sh): ve solo su carpeta y, en solo lectura, la
 * carpeta de estas herramientas (o la de Node, si la app es de JavaScript). Nunca ve tu carpeta personal ni tus claves.
 * Las herramientas GPL/AGPL (si algún día se suman) se corren igual: como programas aparte, sin mezclarlas con Puzel.
 */
import { execFile, spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { carpetaDeNode, puedeEncerrar } from '../comprobar/arnes'
import { carpetaHerramientas } from '../limpio/herramientas'

const AQUI = dirname(fileURLToPath(import.meta.url))
const ENCIERRO = join(AQUI, '..', '..', 'comprobar', 'encierro.sh')
/** Solo herramientas bajadas por Puzel: se presta entera, en solo lectura, a los programas encerrados. */
export const raizPerfiles = () => join(carpetaHerramientas(), 'perfiles')
const PLATAFORMA = `${process.platform}-${process.arch}`

interface Descarga {
  version: string
  licencia: string
  tipo: 'tgz' | 'bin'
  /** El programa, dentro de su carpeta. */
  bin: string
  url: Partial<Record<string, [string, string]>>
}
const GH = 'https://github.com'
export const DESCARGAS = {
  gitleaks: {
    version: '8.30.1', licencia: 'MIT', tipo: 'tgz', bin: 'gitleaks',
    url: {
      'linux-x64': [`${GH}/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz`, '551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb'],
      'linux-arm64': [`${GH}/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_arm64.tar.gz`, 'e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080'],
    },
  },
  'osv-scanner': {
    version: '2.8.0', licencia: 'Apache-2.0', tipo: 'bin', bin: 'osv-scanner',
    url: {
      'linux-x64': [`${GH}/google/osv-scanner/releases/download/v2.8.0/osv-scanner_linux_amd64`, '8ef2f8645e489d8801cfa658c6e7baca2a51e8972170a09e80bedd4ccb768494'],
      'linux-arm64': [`${GH}/google/osv-scanner/releases/download/v2.8.0/osv-scanner_linux_arm64`, 'ec0fa80a543d7d932b9dbc2e8dab5ccf683a10ca236dde51070509bb04a43f63'],
    },
  },
  go: {
    version: '1.27.5', licencia: 'BSD-3-Clause', tipo: 'tgz', bin: 'go/bin/go',
    url: {
      'linux-x64': ['https://go.dev/dl/go1.27.5.linux-amd64.tar.gz', '174b28eaedab04ef98bf14ee72d24122d14f66fcde618c76028b61d9f88fff91'],
      'linux-arm64': ['https://go.dev/dl/go1.27.5.linux-arm64.tar.gz', '6646f0fca41f88090aef3ebbfc2b93a80b33c329f16f8a140302809eea0ebbdb'],
    },
  },
} satisfies Record<string, Descarga>
/** Rust se arma con rustup (versión fija), solo con lo mínimo (rustc, cargo y su biblioteca). */
export const RUST = {
  rustup: '1.29.4', toolchain: '1.100.1', licencia: 'MIT/Apache-2.0',
  url: {
    'linux-x64': ['https://static.rust-lang.org/rustup/archive/1.29.4/x86_64-unknown-linux-gnu/rustup-init', 'dd881cd289f588cae10e098b675fe77e2dc66cba7246a2ef2381f33a0f363c13'],
    'linux-arm64': ['https://static.rust-lang.org/rustup/archive/1.29.4/aarch64-unknown-linux-gnu/rustup-init', '62688ed6e38d7331725d3d7d6029811188350be85d74f07f6edf22929a8a9125'],
  } as Partial<Record<string, [string, string]>>,
}
export type NombreHerramienta = keyof typeof DESCARGAS | 'rust'

export class SinHerramienta extends Error {}
const SIN_RED = (n: string) => `No pude bajar ${n}. Revisa que haya internet y vuelve a intentarlo.`

/** Corre un programa de confianza (tar, rustup) sin shell. */
const correrSimple = (bin: string, args: string[], env: NodeJS.ProcessEnv, timeout: number) =>
  new Promise<{ codigo: number | null; error: string }>((ok) => {
    execFile(bin, args, { env, timeout, killSignal: 'SIGKILL', maxBuffer: 16 * 1024 * 1024 }, (e, _o, err) => ok({ codigo: e ? (typeof (e as { code?: unknown }).code === 'number' ? ((e as { code: number }).code) : null) : 0, error: String(err ?? '') }))
  })

async function bajarArchivo(url: string, sha: string, destino: string, nombre: string) {
  const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(600_000) }).catch(() => null)
  if (!r?.ok) throw new SinHerramienta(SIN_RED(nombre))
  const datos = Buffer.from(await r.arrayBuffer())
  if (createHash('sha256').update(datos).digest('hex') !== sha) throw new SinHerramienta(`Lo que bajé de ${nombre} no es lo que esperaba (la suma no coincide). No lo uso.`)
  writeFileSync(destino, datos)
}

/** Arma en una carpeta aparte y la pone en su lugar solo si salió bien: nunca queda una instalación a medias. */
async function armar(final: string, marca: string, hacer: (tmp: string) => Promise<void>) {
  try {
    if (readFileSync(join(final, 'listo.txt'), 'utf8') === marca) return
  } catch {}
  const tmp = `${final}.${process.pid}.${randomBytes(4).toString('hex')}`
  mkdirSync(tmp, { recursive: true })
  try {
    await hacer(tmp)
    writeFileSync(join(tmp, 'listo.txt'), marca)
    rmSync(final, { recursive: true, force: true })
    renameSync(tmp, final)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

const enCurso = new Map<string, Promise<string>>()
/** Deja lista una herramienta (la baja si falta) y devuelve la ruta del programa. Falla con SinHerramienta. */
export function herramienta(nombre: NombreHerramienta): Promise<string> {
  let p = enCurso.get(nombre)
  if (!p) {
    p = (nombre === 'rust' ? armarRust() : armarDescarga(nombre)).finally(() => enCurso.delete(nombre))
    enCurso.set(nombre, p)
  }
  return p
}

async function armarDescarga(nombre: keyof typeof DESCARGAS): Promise<string> {
  const d: Descarga = DESCARGAS[nombre]
  const u = d.url[PLATAFORMA]
  if (!u) throw new SinHerramienta(`Todavía no tengo ${nombre} para este computador.`)
  const final = join(raizPerfiles(), nombre)
  await armar(final, `${d.version} ${u[1]}`, async (tmp) => {
    const archivo = join(tmp, d.tipo === 'tgz' ? 'bajado.tgz' : d.bin)
    await bajarArchivo(u[0], u[1], archivo, nombre)
    if (d.tipo === 'tgz') {
      const r = await correrSimple('tar', ['-xzf', archivo, '-C', tmp, '--no-same-owner', '--no-same-permissions'], { PATH: '/usr/bin:/bin' }, 300_000)
      rmSync(archivo, { force: true })
      if (r.codigo !== 0) throw new SinHerramienta(`No pude abrir lo que bajé de ${nombre}.`)
    }
    chmodSync(join(tmp, d.bin), 0o755)
  })
  return join(final, d.bin)
}

async function armarRust(): Promise<string> {
  const u = RUST.url[PLATAFORMA]
  if (!u) throw new SinHerramienta('Todavía no tengo Rust para este computador.')
  const final = join(raizPerfiles(), 'rust')
  await armar(final, `${RUST.rustup} ${RUST.toolchain}`, async (tmp) => {
    const init = join(tmp, 'rustup-init')
    await bajarArchivo(u[0], u[1], init, 'Rust')
    chmodSync(init, 0o755)
    const env = { PATH: '/usr/bin:/bin', HOME: tmp, CARGO_HOME: join(tmp, 'c'), RUSTUP_HOME: join(tmp, 'r'), RUSTUP_INIT_SKIP_PATH_CHECK: 'yes' }
    const r = await correrSimple(init, ['-y', '--quiet', '--no-modify-path', '--profile', 'minimal', '--default-toolchain', RUST.toolchain], env, 900_000)
    if (r.codigo !== 0) throw new SinHerramienta(SIN_RED('Rust'))
    const tc = readdirSync(join(tmp, 'r', 'toolchains')).find((x) => x.startsWith(RUST.toolchain))
    if (!tc) throw new SinHerramienta(SIN_RED('Rust'))
    // solo queda el compilador (sin rustup ni sus atajos): se usa directo, sin red
    renameSync(join(tmp, 'r', 'toolchains', tc), join(tmp, 'tc'))
    for (const x of ['c', 'r', 'rustup-init']) rmSync(join(tmp, x), { recursive: true, force: true })
    for (const x of readdirSync(join(tmp, 'tc'))) renameSync(join(tmp, 'tc', x), join(tmp, x))
    rmSync(join(tmp, 'tc'), { recursive: true, force: true })
  })
  return join(final, 'bin', 'cargo')
}

// ---------------------------------------------------------------- encierro

export class SinEncierro extends Error {}
export const puedeUsarEncierro = () => puedeEncerrar()
export const SIN_ENCIERRO = 'En este computador no puedo encerrar el programa (solo se puede en Linux o WSL), y sin encierro no lo corro.'

export interface Salida {
  codigo: number | null
  /** Si terminó por una señal (SIGINT, SIGKILL…). */
  senal: string | null
  salida: string
  error: string
  ms: number
  vencido: boolean
  /** La salida era más larga que el tope y se cortó. */
  cortada: boolean
}
export interface OpcEncierro {
  /** Por defecto sin internet. Solo instalar paquetes la necesita. */
  red?: boolean
  /** milisegundos */
  timeout?: number
  env?: Record<string, string>
  /** Carpeta prestada en solo lectura: la de las herramientas (por defecto) o la de Node. */
  prestada?: 'herramientas' | 'node'
  /** Lo que recibe por la entrada estándar; null o sin dar: cerrada (/dev/null). */
  entrada?: string | null
  /** Tope de lo que se guarda de cada salida (bytes). */
  tope?: number
}

const carpetaNode = () => carpetaDeNode(dirname(dirname(process.execPath)))
/** El PATH dentro del encierro: lo del sistema y, si hay, Go, Rust y Node. */
export function caminoDentro(prestada: 'herramientas' | 'node' = 'herramientas'): string {
  const r = raizPerfiles()
  const propios = prestada === 'node' ? [join(carpetaNode(), 'bin')] : [join(r, 'go', 'go', 'bin'), join(r, 'rust', 'bin')]
  return [...propios, '/usr/local/bin', '/usr/bin', '/bin'].join(':')
}

/**
 * Corre un comando dentro de la carpeta `dir`, encerrado (sin la carpeta personal, sin terminales, por defecto sin red),
 * con un entorno limpio (ninguna clave tuya llega) y tiempo máximo. Nunca rechaza salvo que no se pueda encerrar.
 */
export function encerrado(dir: string, cmd: string[], o: OpcEncierro = {}): Promise<Salida> {
  if (!puedeEncerrar()) return Promise.reject(new SinEncierro(SIN_ENCIERRO))
  const prestada = o.prestada ?? 'herramientas'
  const solo = prestada === 'node' ? carpetaNode() : raizPerfiles()
  mkdirSync(solo, { recursive: true })
  const env: Record<string, string> = { PATH: caminoDentro(prestada), HOME: '/tmp/casa', LANG: 'C.UTF-8', TZ: 'UTC', TMPDIR: '/tmp', ...o.env }
  const args = ['-Urmpi', '--fork', '--kill-child', '--mount-proc', ...(o.red ? [] : ['-n']), ENCIERRO, dir, solo, '-', String(process.getuid!()), String(process.getgid!()), ...cmd]
  const tope = o.tope ?? 4 * 1024 * 1024
  return new Promise((ok) => {
    const t0 = performance.now()
    const hijo = spawn('unshare', args, { env, stdio: [o.entrada == null ? 'ignore' : 'pipe', 'pipe', 'pipe'] })
    const junta = () => {
      const partes: Buffer[] = []
      let largo = 0
      let cortada = false
      return {
        poner: (b: Buffer) => {
          if (largo >= tope) return void (cortada = true)
          partes.push(b)
          largo += b.length
        },
        texto: () => Buffer.concat(partes).subarray(0, tope).toString('utf8'),
        cortada: () => cortada || largo > tope,
      }
    }
    const s = junta()
    const e = junta()
    hijo.stdout!.on('data', s.poner)
    hijo.stderr!.on('data', e.poner)
    if (o.entrada != null) {
      hijo.stdin!.on('error', () => {})
      hijo.stdin!.end(o.entrada)
    }
    let vencido = false
    const reloj = setTimeout(() => {
      vencido = true
      hijo.kill('SIGKILL')
    }, o.timeout ?? 60_000)
    hijo.on('error', (err) => {
      clearTimeout(reloj)
      ok({ codigo: null, senal: null, salida: '', error: err.message, ms: performance.now() - t0, vencido: false, cortada: false })
    })
    hijo.on('close', (codigo, senal) => {
      clearTimeout(reloj)
      ok({ codigo, senal, salida: s.texto(), error: e.texto(), ms: performance.now() - t0, vencido, cortada: s.cortada() || e.cortada() })
    })
  })
}

/** Una carpeta de trabajo nueva y privada, al lado de las herramientas (nunca dentro de la app). */
export function carpetaDeTrabajo(): string {
  const base = join(dirname(carpetaHerramientas()), 'perfiles-tmp')
  mkdirSync(base, { recursive: true, mode: 0o700 })
  const d = join(base, randomBytes(8).toString('hex'))
  mkdirSync(d, { mode: 0o700 })
  return d
}
/** Borra la carpeta de trabajo, aunque Go deje archivos de solo lectura. */
export function borrarTrabajo(d: string) {
  const abrir = (p: string) => {
    try {
      chmodSync(p, 0o700)
      for (const e of readdirSync(p, { withFileTypes: true })) if (e.isDirectory() && !e.isSymbolicLink()) abrir(join(p, e.name))
    } catch {}
  }
  if (existsSync(d)) abrir(d)
  rmSync(d, { recursive: true, force: true })
}
