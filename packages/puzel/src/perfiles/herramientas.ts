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
  tipo: 'tgz' | 'bin' | 'zip'
  /** El programa, dentro de su carpeta. */
  bin: string
  /** El archivo trae todo dentro de una sola carpeta (con el nombre de la plataforma): se saca de ahí. */
  aplanar?: boolean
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
  /** Lee código de cualquier lenguaje por su forma (no por texto suelto). Un solo programa, sin nada más. */
  'ast-grep': {
    version: '0.51.4', licencia: 'MIT', tipo: 'zip', bin: 'ast-grep',
    url: {
      'linux-x64': [`${GH}/ast-grep/ast-grep/releases/download/0.51.4/app-x86_64-unknown-linux-gnu.zip`, 'd45e3e09868fe7feda84a8d3ea507529c651b5a251e4a39b628a4030180b02e1'],
      'linux-arm64': [`${GH}/ast-grep/ast-grep/releases/download/0.51.4/app-aarch64-unknown-linux-gnu.zip`, 'f69f77886e2facaf1ef953566f2dc50cbdc8a6ee0f491d77bbb213443fc7113b'],
    },
  },
  /** Instala paquetes de Python y, si el computador no tiene Python, baja uno propio (ver pythonPropio). */
  uv: {
    version: '0.14.0', licencia: 'MIT/Apache-2.0', tipo: 'tgz', bin: 'uv', aplanar: true,
    url: {
      'linux-x64': [`${GH}/astral-sh/uv/releases/download/0.14.0/uv-x86_64-unknown-linux-gnu.tar.gz`, '5ef099434875a9c9178db4c6d058b829f9b0619aaf9258ee38dec848acc216b9'],
      'linux-arm64': [`${GH}/astral-sh/uv/releases/download/0.14.0/uv-aarch64-unknown-linux-gnu.tar.gz`, '8c02faed8eca1fba99194a9ee56c4795ff78d894bb28559cc2898257d7a88fef'],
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
    const archivo = join(tmp, d.tipo === 'tgz' ? 'bajado.tgz' : d.tipo === 'zip' ? 'bajado.zip' : d.bin)
    await bajarArchivo(u[0], u[1], archivo, nombre)
    if (d.tipo !== 'bin') {
      const r =
        d.tipo === 'tgz'
          ? await correrSimple('tar', ['-xzf', archivo, '-C', tmp, '--no-same-owner', '--no-same-permissions'], { PATH: '/usr/bin:/bin' }, 300_000)
          : await correrSimple('unzip', ['-q', '-o', archivo, '-d', tmp], { PATH: '/usr/bin:/bin' }, 300_000)
      rmSync(archivo, { force: true })
      if (r.codigo !== 0) throw new SinHerramienta(`No pude abrir lo que bajé de ${nombre}.`)
      if ('aplanar' in d && d.aplanar) {
        const dentro = readdirSync(tmp, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.isSymbolicLink())
        if (dentro.length !== 1) throw new SinHerramienta(`Lo que bajé de ${nombre} no trae lo que esperaba.`)
        const c = join(tmp, dentro[0]!.name)
        for (const x of readdirSync(c)) renameSync(join(c, x), join(tmp, x))
        rmSync(c, { recursive: true, force: true })
      }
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

/**
 * Un Python propio (con uv), para cuando el computador no tiene uno o la app pide otra versión. Queda en la carpeta de
 * las herramientas. Devuelve la ruta del programa python.
 */
export async function pythonPropio(version = '3.12'): Promise<string> {
  if (!/^3\.\d{1,2}$/.test(version)) throw new SinHerramienta('Esa versión de Python no la conozco.')
  const uv = await herramienta('uv')
  const final = join(raizPerfiles(), `python-${version}`)
  await armar(final, `uv ${DESCARGAS.uv.version} python ${version}`, async (tmp) => {
    const env = { PATH: '/usr/bin:/bin', HOME: tmp, UV_PYTHON_INSTALL_DIR: join(tmp, 'p'), UV_CACHE_DIR: join(tmp, 'cache'), UV_NO_CONFIG: '1' }
    const r = await correrSimple(uv, ['python', 'install', version, '--no-bin', '--quiet'], env, 900_000)
    if (r.codigo !== 0) throw new SinHerramienta(SIN_RED('Python'))
    rmSync(join(tmp, 'cache'), { recursive: true, force: true })
  })
  const dentro = readdirSync(join(final, 'p')).find((x) => x.startsWith(`cpython-${version}`))
  if (!dentro) throw new SinHerramienta(SIN_RED('Python'))
  return join(final, 'p', dentro, 'bin', 'python3')
}

// ---------------------------------------------------------------- leer código por su forma (ast-grep)

export interface Hallazgo {
  /** «archivo:renglón», relativo a la carpeta de la app. */
  donde: string
  /** El código encontrado (recortado). */
  texto: string
}
/** Los lenguajes que entiende ast-grep con los nombres que usa Puzel. */
const LENGUAJE_SG: Record<string, string> = { javascript: 'javascript', typescript: 'typescript', tsx: 'tsx', python: 'python', go: 'go', rust: 'rust', php: 'php', ruby: 'ruby', java: 'java', kotlin: 'kotlin', c: 'c', 'c++': 'cpp', cpp: 'cpp', csharp: 'csharp', lua: 'lua', shell: 'bash', bash: 'bash', swift: 'swift' }
/**
 * Busca un patrón de código (con la forma de ast-grep, como `eval($X)`) en la carpeta. Lee sin correr nada de la app y,
 * si se puede, encerrado. Devuelve archivo:renglón de cada lugar. Falla con SinHerramienta si no pudo bajar ast-grep.
 */
export async function buscar(dir: string, patron: string, lenguaje: string, o: { tope?: number } = {}): Promise<Hallazgo[]> {
  const lang = LENGUAJE_SG[lenguaje]
  if (!lang) return []
  const sg = await herramienta('ast-grep')
  const args = ['run', '--pattern', patron, '--lang', lang, '--json=stream', '--globs', '!node_modules', '--globs', '!.venv', '--globs', '!.puzel-*', '.']
  const x = puedeEncerrar()
    ? await encerrado(dir, [sg, ...args], { timeout: 120_000, tope: 16 * 1024 * 1024 })
    : await new Promise<Salida>((ok) => {
        const t0 = performance.now()
        execFile(sg, args, { cwd: dir, env: { PATH: '/usr/bin:/bin' }, timeout: 120_000, maxBuffer: 16 * 1024 * 1024 }, (e, salida, error) =>
          ok({ codigo: e ? 1 : 0, senal: null, salida: String(salida), error: String(error), ms: performance.now() - t0, vencido: false, cortada: false }),
        )
      })
  const fuera: Hallazgo[] = []
  for (const l of x.salida.split('\n')) {
    if (!l.trim()) continue
    try {
      const j = JSON.parse(l) as { file?: string; text?: string; range?: { start?: { line?: number } } }
      if (!j.file || /(^|\/)\.\.(\/|$)/.test(j.file)) continue
      fuera.push({ donde: `${j.file.replace(/^\.\//, '')}:${(j.range?.start?.line ?? 0) + 1}`, texto: String(j.text ?? '').slice(0, 300) })
      if (fuera.length >= (o.tope ?? 200)) break
    } catch {}
  }
  return fuera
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
