/**
 * Las herramientas que miden el código (Lizard, Ruff, jscpd, ESLint). No vienen con Puzel: se bajan la primera vez que
 * la persona prende el paso, a una carpeta propia (~/.cache/puzel/herramientas), con versiones fijas. Se corren sin
 * shell, con la lista de argumentos, sobre la carpeta de la app, con tiempo máximo y sin leer la configuración de la
 * app (podría apagar reglas o pedir que se ejecute algo).
 */
import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export const VERSIONES = {
  npm: { eslint: '10.17.0', 'typescript-eslint': '8.76.0', typescript: '6.0.3', jscpd: '5.4.4' },
  py: { lizard: '1.26.2', ruff: '0.17.8' },
} as const

export const carpetaHerramientas = () => process.env.PUZEL_HERRAMIENTAS ?? join(homedir(), '.cache', 'puzel', 'herramientas')

export interface Herramientas {
  node: string
  /** null si no se pudieron bajar. */
  eslint: string | null
  eslintConfig: string | null
  jscpd: string | null
  jscpdConfig: string | null
  python: string | null
  ruff: string | null
  /** Para que las herramientas no lean configuración de la persona. */
  casa: string
  avisos: string[]
}

export interface Corrida { codigo: number | null; salida: string; error: string; vencido: boolean }
/** Corre un programa sin shell. Nunca rechaza: devuelve lo que pasó. */
export function correr(bin: string, args: string[], opc: { cwd: string; timeout: number; casa?: string }): Promise<Corrida> {
  const env: NodeJS.ProcessEnv = { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: opc.casa ?? carpetaHerramientas(), LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', NO_COLOR: '1', FORCE_COLOR: '0' }
  return new Promise((ok) => {
    execFile(bin, args, { cwd: opc.cwd, env, timeout: opc.timeout, killSignal: 'SIGKILL', maxBuffer: 128 * 1024 * 1024, encoding: 'utf8', windowsHide: true }, (e, salida, error) => {
      const err = e as (NodeJS.ErrnoException & { killed?: boolean; code?: number | string }) | null
      ok({ codigo: err ? (typeof err.code === 'number' ? err.code : null) : 0, salida: String(salida ?? ''), error: String(error ?? '') || (err && typeof err.code !== 'number' ? err.message : ''), vencido: Boolean(err?.killed) })
    })
  })
}

/** Reglas de ESLint de Puzel: solo las de la guía, sin plugins de la app. */
export const CONFIG_ESLINT = `import tseslint from 'typescript-eslint'
export default [
  {
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { '@typescript-eslint': tseslint.plugin },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { args: 'after-used', ignoreRestSiblings: true, varsIgnorePattern: '^_', argsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-unreachable': 'error',
      'max-depth': ['error', 4],
      eqeqeq: ['error', 'smart'],
      'no-empty': ['error', { allowEmptyCatch: false }],
    },
  },
  { files: ['**/*.{ts,tsx,mts,cts}'], rules: { '@typescript-eslint/no-explicit-any': 'error' } },
]
`

const npmCli = () => {
  const junto = join(dirname(process.execPath), '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js')
  return existsSync(junto) ? { bin: process.execPath, pre: [junto] } : { bin: 'npm', pre: [] as string[] }
}
const listo = (carpeta: string, versiones: object) => {
  try {
    return readFileSync(join(carpeta, 'listo.json'), 'utf8') === JSON.stringify(versiones)
  } catch {
    return false
  }
}
/** Arma en una carpeta aparte y la pone en su lugar solo si salió bien: nunca queda una instalación a medias. */
async function armar(final: string, versiones: object, hacer: (tmp: string) => Promise<string | null>): Promise<string | null> {
  if (listo(final, versiones)) return null
  const tmp = `${final}.${process.pid}.${randomBytes(4).toString('hex')}`
  mkdirSync(tmp, { recursive: true })
  try {
    const error = await hacer(tmp)
    if (error) return error
    writeFileSync(join(tmp, 'listo.json'), JSON.stringify(versiones))
    rmSync(final, { recursive: true, force: true })
    renameSync(tmp, final)
    return null
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}
const SIN_RED = 'No pude bajar las herramientas que miden el código. Revisa que haya internet y vuelve a intentarlo.'

async function armarNpm(c: string): Promise<string | null> {
  return armar(join(c, 'npm'), VERSIONES.npm, async (tmp) => {
    writeFileSync(join(tmp, 'package.json'), JSON.stringify({ name: 'puzel-herramientas', private: true, dependencies: VERSIONES.npm }, null, 2))
    const npm = npmCli()
    const r = await correr(npm.bin, [...npm.pre, 'install', '--prefix', tmp, '--no-audit', '--no-fund', '--ignore-scripts', '--omit=dev', '--loglevel=error', '--update-notifier=false'], { cwd: tmp, timeout: 300_000, casa: process.env.HOME })
    return r.codigo === 0 ? null : r.codigo == null && /ENOENT/.test(r.error) ? 'Para revisar el código necesito npm y no lo encontré.' : SIN_RED
  })
}

async function armarPy(c: string): Promise<string | null> {
  return armar(join(c, 'py'), VERSIONES.py, async (tmp) => {
    const paquetes = Object.entries(VERSIONES.py).map(([n, v]) => `${n}==${v}`)
    const casa = process.env.HOME
    const uv = await correr('uv', ['venv', '--quiet', tmp], { cwd: tmp, timeout: 120_000, casa })
    if (uv.codigo === 0) {
      const r = await correr('uv', ['pip', 'install', '--quiet', '--python', join(tmp, 'bin', 'python'), ...paquetes], { cwd: tmp, timeout: 300_000, casa })
      return r.codigo === 0 ? null : SIN_RED
    }
    const v = await correr('python3', ['-m', 'venv', tmp], { cwd: tmp, timeout: 120_000, casa })
    if (v.codigo !== 0) return v.codigo == null && /ENOENT/.test(v.error) ? 'Para medir el largo de las funciones necesito Python 3, y no está en este computador. Lo demás se revisó igual.' : 'Para medir el largo de las funciones necesito Python 3 con «venv», y no pude prepararlo. Lo demás se revisó igual.'
    const r = await correr(join(tmp, 'bin', 'python'), ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', ...paquetes], { cwd: tmp, timeout: 300_000, casa })
    return r.codigo === 0 ? null : SIN_RED
  })
}

const enCurso = new Map<string, Promise<Herramientas>>()
/** Deja listas las herramientas (las baja si faltan). Lo que no se pudo queda en null, con su aviso. */
export function prepararHerramientas(c = carpetaHerramientas()): Promise<Herramientas> {
  let p = enCurso.get(c)
  if (!p) {
    p = (async () => {
      mkdirSync(c, { recursive: true })
      const [eNpm, ePy] = await Promise.all([armarNpm(c), armarPy(c)])
      const nm = join(c, 'npm', 'node_modules')
      const hay = (f: string) => (existsSync(f) ? f : null)
      const eslint = eNpm ? null : hay(join(nm, 'eslint', 'bin', 'eslint.js'))
      const jscpd = eNpm ? null : hay(join(nm, 'jscpd', 'run-jscpd.js'))
      const eslintConfig = eslint ? join(c, 'npm', 'eslint.config.mjs') : null
      if (eslintConfig && (!existsSync(eslintConfig) || readFileSync(eslintConfig, 'utf8') !== CONFIG_ESLINT)) writeFileSync(eslintConfig, CONFIG_ESLINT)
      const jscpdConfig = jscpd ? join(c, 'jscpd.json') : null
      if (jscpdConfig) writeFileSync(jscpdConfig, JSON.stringify({ gitignore: false }))
      const python = ePy ? null : hay(join(c, 'py', 'bin', 'python'))
      const ruff = ePy ? null : hay(join(c, 'py', 'bin', 'ruff'))
      return { node: process.execPath, eslint, eslintConfig, jscpd, jscpdConfig, python, ruff, casa: c, avisos: [...new Set([eNpm, ePy].filter((x): x is string => Boolean(x)))] }
    })().finally(() => enCurso.delete(c))
    enCurso.set(c, p)
  }
  return p
}
