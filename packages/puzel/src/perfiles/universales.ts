/**
 * Reglas para todo software, en cualquier lenguaje (docs/reglas/universales.md). Gratis y sin IA: leen archivos, y lo
 * que necesita herramientas o correr la app llega ya medido en `Medidas` (ver index.ts). Cada función es pura respecto
 * de lo que recibe, así se prueban con carpetas falsas.
 *
 * Nunca se leen ni se muestran valores de .env ni las claves encontradas: solo nombres de variables y dónde están.
 */
import YAML from 'yaml'
import { t } from '../idioma'
import { leer, seccion, toml } from './detectar'
import type { EstadoPerfil, FichaArranque, Perfil, ReglaPerfil } from './tipos'

const BP = 'https://www.bestpractices.dev/es/criteria/0'
const SC = (c: string) => `https://github.com/ossf/scorecard/blob/main/docs/checks.md#${c}`
export const META: Record<string, { regla: string; porque: string; enlace: string }> = {
  'UNI-01': { get regla() { return t('perfiles-universales.meta.uni01.regla') }, get porque() { return t('perfiles-universales.meta.uni01.porque') }, enlace: `${BP}#0.no_leaked_credentials` },
  'UNI-02': { get regla() { return t('perfiles-universales.meta.uni02.regla') }, get porque() { return t('perfiles-universales.meta.uni02.porque') }, enlace: 'https://github.com/gitleaks/gitleaks#scanning-modes' },
  'UNI-03': { get regla() { return t('perfiles-universales.meta.uni03.regla') }, get porque() { return t('perfiles-universales.meta.uni03.porque') }, enlace: 'https://12factor.net/es/config' },
  'UNI-06': { get regla() { return t('perfiles-universales.meta.uni06.regla') }, get porque() { return t('perfiles-universales.meta.uni06.porque') }, enlace: SC('pinned-dependencies') },
  'UNI-08': { get regla() { return t('perfiles-universales.meta.uni08.regla') }, get porque() { return t('perfiles-universales.meta.uni08.porque') }, enlace: SC('vulnerabilities') },
  'UNI-09': { get regla() { return t('perfiles-universales.meta.uni09.regla') }, get porque() { return t('perfiles-universales.meta.uni09.porque') }, enlace: `${BP}#0.vulnerabilities_fixed_60_days` },
  'UNI-11': { get regla() { return t('perfiles-universales.meta.uni11.regla') }, get porque() { return t('perfiles-universales.meta.uni11.porque') }, enlace: SC('pinned-dependencies') },
  'UNI-12': { get regla() { return t('perfiles-universales.meta.uni12.regla') }, get porque() { return t('perfiles-universales.meta.uni12.porque') }, enlace: SC('dependency-update-tool') },
  'UNI-13': { get regla() { return t('perfiles-universales.meta.uni13.regla') }, get porque() { return t('perfiles-universales.meta.uni13.porque') }, enlace: `${BP}#0.floss_license` },
  'UNI-14': { get regla() { return t('perfiles-universales.meta.uni14.regla') }, get porque() { return t('perfiles-universales.meta.uni14.porque') }, enlace: 'https://spdx.org/licenses/' },
  'UNI-15': { get regla() { return t('perfiles-universales.meta.uni15.regla') }, get porque() { return t('perfiles-universales.meta.uni15.porque') }, enlace: 'https://github.com/google/osv-scanner' },
  'UNI-16': { get regla() { return t('perfiles-universales.meta.uni16.regla') }, get porque() { return t('perfiles-universales.meta.uni16.porque') }, enlace: 'https://reuse.software/' },
  'UNI-17': { get regla() { return t('perfiles-universales.meta.uni17.regla') }, get porque() { return t('perfiles-universales.meta.uni17.porque') }, enlace: `${BP}#0.build` },
  'UNI-18': { get regla() { return t('perfiles-universales.meta.uni18.regla') }, get porque() { return t('perfiles-universales.meta.uni18.porque') }, enlace: `${BP}#0.build` },
  'UNI-19': { get regla() { return t('perfiles-universales.meta.uni19.regla') }, get porque() { return t('perfiles-universales.meta.uni19.porque') }, enlace: 'https://clig.dev/#the-basics' },
  'UNI-22': { get regla() { return t('perfiles-universales.meta.uni22.regla') }, get porque() { return t('perfiles-universales.meta.uni22.porque') }, enlace: `${BP}#0.test` },
  'UNI-23': { get regla() { return t('perfiles-universales.meta.uni23.regla') }, get porque() { return t('perfiles-universales.meta.uni23.porque') }, enlace: `${BP}#0.test_invocation` },
  'UNI-27': { get regla() { return t('perfiles-universales.meta.uni27.regla') }, get porque() { return t('perfiles-universales.meta.uni27.porque') }, enlace: `${BP}#0.documentation_basics` },
  'UNI-29': { get regla() { return t('perfiles-universales.meta.uni29.regla') }, get porque() { return t('perfiles-universales.meta.uni29.porque') }, enlace: 'https://github.com/lycheeverse/lychee' },
  'UNI-30': { get regla() { return t('perfiles-universales.meta.uni30.regla') }, get porque() { return t('perfiles-universales.meta.uni30.porque') }, enlace: SC('security-policy') },
  'UNI-31': { get regla() { return t('perfiles-universales.meta.uni31.regla') }, get porque() { return t('perfiles-universales.meta.uni31.porque') }, enlace: SC('ci-tests') },
  'UNI-32': { get regla() { return t('perfiles-universales.meta.uni32.regla') }, get porque() { return t('perfiles-universales.meta.uni32.porque') }, enlace: SC('dangerous-workflow') },
  'UNI-33': { get regla() { return t('perfiles-universales.meta.uni33.regla') }, get porque() { return t('perfiles-universales.meta.uni33.porque') }, enlace: SC('token-permissions') },
  'UNI-34': { get regla() { return t('perfiles-universales.meta.uni34.regla') }, get porque() { return t('perfiles-universales.meta.uni34.porque') }, enlace: SC('pinned-dependencies') },
  'UNI-35': { get regla() { return t('perfiles-universales.meta.uni35.regla') }, get porque() { return t('perfiles-universales.meta.uni35.porque') }, enlace: SC('binary-artifacts') },
  'UNI-36': { get regla() { return t('perfiles-universales.meta.uni36.regla') }, get porque() { return t('perfiles-universales.meta.uni36.porque') }, enlace: 'https://docs.docker.com/build/building/best-practices/' },
  'UNI-39': { get regla() { return t('perfiles-universales.meta.uni39.regla') }, get porque() { return t('perfiles-universales.meta.uni39.porque') }, enlace: `${BP}#0.version_unique` },
  'UNI-40': { get regla() { return t('perfiles-universales.meta.uni40.regla') }, get porque() { return t('perfiles-universales.meta.uni40.porque') }, enlace: `${BP}#0.release_notes` },
  'UNI-43': { get regla() { return t('perfiles-universales.meta.uni43.regla') }, get porque() { return t('perfiles-universales.meta.uni43.porque') }, enlace: SC('maintained') },
  'UNI-44': { get regla() { return t('perfiles-universales.meta.uni44.regla') }, get porque() { return t('perfiles-universales.meta.uni44.porque') }, enlace: 'https://scorecard.dev/' },
}
export const regla = (id: string, estado: EstadoPerfil, detalle: string, donde?: string[]): ReglaPerfil => ({ id, ...META[id]!, estado, detalle, ...(donde?.length ? { donde: donde.slice(0, 30) } : {}) })

// ---------------------------------------------------------------- lo que llega medido

export interface Hallazgo { archivo: string; linea: number; tipo: string; commit?: string }
export interface Paquete { nombre: string; version: string; ecosistema: string; licencias: string[]; fallas: { ids: string[]; grave: boolean; severidad: string; arreglo: string | null; resumen: string }[] }
export interface PasoCorrido { cmd: string[]; codigo: number | null; vencido: boolean; ms: number; cola: string }
export interface Medidas {
  /** null: no se pudo (con el motivo en `porQue`). */
  claves?: Hallazgo[] | null
  historial?: Hallazgo[] | null
  paquetes?: Paquete[] | null
  /** Archivos guardados en git (git ls-files); null si no hay git. */
  enGit?: string[] | null
  ultimoCambio?: number | null
  etiqueta?: string | null
  /** Lo que respondió el programa a --version (si es de terminal). */
  version?: string | null
  instalar?: PasoCorrido[] | null
  compilar?: PasoCorrido[] | null
  probar?: PasoCorrido[] | null
  ayuda?: PasoCorrido | null
  scorecard?: { puntaje: number; ceros: string[] } | null
  archivado?: boolean
  porQue: Record<string, string>
}

const PRUEBA = /(^|\/)(tests?|spec|specs|__tests__|fixtures?|testdata|test_data|examples?|samples?|mocks?)\//i
const sinPrueba = (h: Hallazgo[]) => h.filter((x) => !PRUEBA.test(x.archivo))

// ---------------------------------------------------------------- gitleaks y osv-scanner (lectores puros)

/** Lee el JSON de gitleaks (con --redact). Solo se guardan archivo, renglón y tipo: nunca la clave. */
export function leerGitleaks(texto: string): Hallazgo[] {
  const j = JSON.parse(texto.trim()) as { File?: string; StartLine?: number; RuleID?: string; Commit?: string }[]
  return (Array.isArray(j) ? j : []).map((x) => ({ archivo: String(x.File ?? '').replace(/^\.?\//, ''), linea: Number(x.StartLine) || 0, tipo: String(x.RuleID ?? t('perfiles-universales.hallazgo.tipo_clave')), ...(x.Commit ? { commit: String(x.Commit).slice(0, 8) } : {}) }))
}

interface OsvVuln { id: string; summary?: string; aliases?: string[]; affected?: { package?: { name?: string }; ranges?: { events?: { fixed?: string }[] }[] }[]; database_specific?: { severity?: string } }
/** Lee el JSON de OSV-Scanner v2. */
export function leerOsv(texto: string): Paquete[] {
  const j = JSON.parse(texto || '{}') as { results?: { packages?: { package?: { name?: string; version?: string; ecosystem?: string }; vulnerabilities?: OsvVuln[]; groups?: { ids?: string[]; max_severity?: string }[]; licenses?: string[] }[] }[] }
  const fuera: Paquete[] = []
  for (const r of j.results ?? [])
    for (const p of r.packages ?? []) {
      const vulns = p.vulnerabilities ?? []
      const grupos = p.groups?.length ? p.groups : vulns.map((v) => ({ ids: [v.id], max_severity: '' }))
      fuera.push({
        nombre: String(p.package?.name ?? ''),
        version: String(p.package?.version ?? ''),
        ecosistema: String(p.package?.ecosystem ?? ''),
        licencias: (p.licenses ?? []).map(String),
        fallas: grupos.map((g) => {
          const ids = (g.ids ?? []).map(String)
          const vs = vulns.filter((v) => ids.includes(v.id))
          const sevTexto = vs.map((v) => v.database_specific?.severity ?? '').find(Boolean) ?? ''
          const num = Number(g.max_severity)
          const arreglos = vs.flatMap((v) => (v.affected ?? []).filter((a) => !a.package?.name || a.package.name === p.package?.name).flatMap((a) => (a.ranges ?? []).flatMap((rr) => (rr.events ?? []).map((e) => e.fixed).filter((x): x is string => Boolean(x)))))
          return { ids, grave: num >= 7 || /^(high|critical)$/i.test(sevTexto), severidad: g.max_severity || sevTexto, arreglo: mayor(arreglos), resumen: String(vs[0]?.summary ?? '').slice(0, 160) }
        }),
      })
    }
  return fuera
}
const partes = (v: string) => v.replace(/^v/, '').split(/[.+-]/).map((x) => (/^\d+$/.test(x) ? Number(x) : x))
export function compararVersiones(a: string, b: string): number {
  const x = partes(a)
  const y = partes(b)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const p = x[i] ?? 0
    const q = y[i] ?? 0
    if (p === q) continue
    if (typeof p === 'number' && typeof q === 'number') return p - q
    return String(p) < String(q) ? -1 : 1
  }
  return 0
}
const mayor = (vs: string[]) => (vs.length ? vs.reduce((a, b) => (compararVersiones(a, b) >= 0 ? a : b)) : null)

// ---------------------------------------------------------------- A. secretos

export function uni01(m: Medidas): ReglaPerfil {
  if (!m.claves) return regla('UNI-01', 'sin-medir', m.porQue.claves ?? t('perfiles-universales.porque.claves'))
  const malas = sinPrueba(m.claves)
  return malas.length
    ? regla('UNI-01', 'falta', t('perfiles-universales.uni01.falta', { n: malas.length }), malas.map((h) => t('perfiles-universales.hallazgo.donde', { archivo: h.archivo, linea: h.linea, version: '', tipo: h.tipo })))
    : regla('UNI-01', 'cumple', m.claves.length ? t('perfiles-universales.uni01.cumple.con_ejemplos', { n: m.claves.length }) : t('perfiles-universales.uni01.cumple.sin_claves'))
}
export function uni02(m: Medidas): ReglaPerfil {
  if (!m.historial) return regla('UNI-02', 'sin-medir', m.porQue.historial ?? t('perfiles-universales.porque.historial'))
  const malas = sinPrueba(m.historial)
  return malas.length
    ? regla('UNI-02', 'falta', t('perfiles-universales.uni02.falta', { n: malas.length }), malas.map((h) => t('perfiles-universales.hallazgo.donde', { archivo: h.archivo, linea: h.linea, version: h.commit ? t('perfiles-universales.hallazgo.version', { commit: h.commit }) : '', tipo: h.tipo })))
    : regla('UNI-02', 'cumple', t('perfiles-universales.uni02.cumple'))
}

const VAR_COMUNES = new Set(['PATH', 'HOME', 'NODE_ENV', 'CI', 'DEBUG', 'TERM', 'NO_COLOR', 'FORCE_COLOR', 'CLICOLOR', 'CLICOLOR_FORCE', 'LANG', 'LC_ALL', 'USER', 'USERNAME', 'SHELL', 'PWD', 'TMPDIR', 'TEMP', 'TMP', 'EDITOR', 'VISUAL', 'PAGER', 'COLUMNS', 'LINES', 'TZ', 'RUST_LOG', 'RUST_BACKTRACE', 'GOPATH', 'GOROOT', 'GOOS', 'GOARCH', 'PORT', 'HOST', 'HOSTNAME', 'APPDATA', 'LOCALAPPDATA', 'USERPROFILE', 'PYTHONPATH', 'VIRTUAL_ENV', 'GITHUB_ACTIONS', 'COLORTERM', 'NODE_DEBUG', 'BROWSER', 'DISPLAY', 'WAYLAND_DISPLAY', 'SSH_AUTH_SOCK', 'OUT_DIR', 'PROFILE', 'TARGET', 'HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY', 'ALL_PROXY', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_CACHE_HOME', 'XDG_STATE_HOME', 'XDG_RUNTIME_DIR'])
const LEE_ENV = [/process\.env\.([A-Z][A-Z0-9_]{2,})/g, /process\.env\[\s*['"]([A-Z][A-Z0-9_]{2,})['"]/g, /os\.environ(?:\.get)?[[(]\s*['"]([A-Z][A-Z0-9_]{2,})['"]/g, /\b(?:os\.Getenv|getenv|os\.LookupEnv)\(\s*['"]([A-Z][A-Z0-9_]{2,})['"]/g, /env::var(?:_os)?\(\s*"([A-Z][A-Z0-9_]{2,})"/g, /\$_ENV\[\s*['"]([A-Z][A-Z0-9_]{2,})['"]/g, /\bENV\[\s*['"]([A-Z][A-Z0-9_]{2,})['"]/g, /import\.meta\.env\.([A-Z][A-Z0-9_]{2,})/g, /env\(\s*['"]([A-Z][A-Z0-9_]{2,})['"]/g]
const CODIGO = /\.(js|mjs|cjs|jsx|ts|tsx|mts|py|go|rs|php|rb|java|kt|cs)$/
export const ES_EJEMPLO = /(^|\/)(\.env\.(example|sample|template|dist|defaults?)|example\.env|env\.example|sample\.env|\.env\.local\.example)$/i
export const SECRETO_ARCHIVO = /(^|\/)(\.env(\.[\w-]+)?|[^/]+\.pem|[^/]+\.key|id_rsa|id_ed25519|id_ecdsa|credentials\.json|secrets?\.(json|ya?ml|toml|env)|service-account[^/]*\.json|\.npmrc|\.pypirc|\.netrc)$/i

/** Nombres de variables de entorno que lee el código (nunca sus valores). */
export function variablesQueLee(dir: string, lista: string[]): Map<string, string> {
  const fuera = new Map<string, string>()
  for (const f of lista.filter((x) => CODIGO.test(x) && !PRUEBA.test(x)).slice(0, 4000)) {
    const t = leer(dir, f, 512 * 1024) ?? ''
    for (const re of LEE_ENV) for (const m of t.matchAll(re)) if (!VAR_COMUNES.has(m[1]!) && !m[1]!.startsWith('npm_') && !fuera.has(m[1]!)) fuera.set(m[1]!, f)
  }
  return fuera
}
export function uni03(dir: string, lista: string[], m: Medidas): ReglaPerfil {
  const guardados = m.enGit ?? []
  const subidos = guardados.filter((f) => SECRETO_ARCHIVO.test(f) && !ES_EJEMPLO.test(f) && !PRUEBA.test(f))
  if (subidos.length) return regla('UNI-03', 'falta', t('perfiles-universales.uni03.falta.subidos'), subidos)
  const vars = variablesQueLee(dir, lista)
  const ejemplos = lista.filter((f) => ES_EJEMPLO.test(f) || /(^|\/)config\.example\.\w+$/i.test(f))
  // solo los nombres: del ejemplo, del README y de la documentación (nunca se lee el .env de verdad)
  const docs = [...ejemplos, ...lista.filter((f) => /^(readme[^/]*|docs\/[^/]+\.(md|mkd)|[^/]*\.(md|mkd))$/i.test(f)).slice(0, 50)].map((f) => leer(dir, f, 512 * 1024) ?? '').join('\n')
  const sinNombrar = [...vars].filter(([v]) => !docs.includes(v))
  if (sinNombrar.length) return regla('UNI-03', 'falta', sinNombrar.length === 1 ? t('perfiles-universales.uni03.falta.una_variable') : t('perfiles-universales.uni03.falta.varias_variables', { n: sinNombrar.length }), sinNombrar.map(([v, f]) => t('perfiles-universales.uni03.donde', { variable: v, archivo: f })))
  const nota = m.enGit ? '' : t('perfiles-universales.uni03.nota.sin_git')
  return regla('UNI-03', 'cumple', `${vars.size ? t('perfiles-universales.uni03.cumple.con_variables', { n: vars.size }) : t('perfiles-universales.uni03.cumple.sin_variables')}${nota}`)
}

// ---------------------------------------------------------------- B. dependencias

const BLOQUEOS: [RegExp, string[], string][] = [
  [/^package\.json$/, ['package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lock', 'bun.lockb'], 'perfiles-universales.uni06.bloqueo.package_lock'],
  [/^Cargo\.toml$/, ['Cargo.lock'], 'perfiles-universales.uni06.bloqueo.cargo_lock'],
  [/^go\.mod$/, ['go.sum'], 'perfiles-universales.uni06.bloqueo.go_sum'],
  [/^composer\.json$/, ['composer.lock'], 'perfiles-universales.uni06.bloqueo.composer_lock'],
  [/^Gemfile$/, ['Gemfile.lock'], 'perfiles-universales.uni06.bloqueo.gemfile_lock'],
  [/^Pipfile$/, ['Pipfile.lock'], 'perfiles-universales.uni06.bloqueo.pipfile_lock'],
]
export function uni06(dir: string, lista: string[], perfil: Perfil, m: Medidas): ReglaPerfil {
  const guardados = new Set(m.enGit ?? lista)
  const faltan: string[] = []
  const vistos: string[] = []
  for (const [re, locks, nombreClave] of BLOQUEOS) {
    if (!lista.some((f) => re.test(f))) continue
    if (re.source.includes('package') && !/"(dependencies|devDependencies)"\s*:\s*\{\s*"/.test(leer(dir, 'package.json') ?? '')) continue
    if (re.source.includes('go\\.mod') && !/^require\b/m.test(leer(dir, 'go.mod') ?? '')) continue
    if (re.source.includes('Cargo') && !perfil.terminal && !lista.includes('src/main.rs')) {
      vistos.push(t('perfiles-universales.uni06.visto.cargo_biblioteca'))
      continue
    }
    const nombre = t(nombreClave)
    const hay = locks.find((l) => guardados.has(l))
    if (hay) vistos.push(hay)
    else faltan.push(locks.some((l) => lista.includes(l)) ? t('perfiles-universales.uni06.falta.existe', { nombre }) : t('perfiles-universales.uni06.falta.falta', { nombre }))
  }
  const py = lista.includes('pyproject.toml') || lista.includes('setup.py') || lista.includes('requirements.txt')
  if (py && !lista.includes('Pipfile')) {
    const locks = ['uv.lock', 'poetry.lock', 'pdm.lock', 'pylock.toml'].filter((l) => guardados.has(l))
    const fijos = lista.filter((f) => /^requirements[\w.-]*\.txt$/.test(f)).some((f) => /^[\w.[\]-]+==/m.test(leer(dir, f) ?? ''))
    const esApp = perfil.terminal || perfil.web
    if (locks.length || fijos) vistos.push(locks[0] ?? t('perfiles-universales.uni06.visto.requirements'))
    else if (esApp) faltan.push(t('perfiles-universales.uni06.falta.python_app'))
    else vistos.push(t('perfiles-universales.uni06.visto.python_biblioteca'))
  }
  if (faltan.length) return regla('UNI-06', 'falta', t('perfiles-universales.uni06.falta.general'), faltan)
  return vistos.length ? regla('UNI-06', 'cumple', t('perfiles-universales.uni06.cumple.con_lista', { lista: vistos.join(', ') })) : regla('UNI-06', 'cumple', t('perfiles-universales.uni06.cumple.sin_paquetes'))
}

export function uni08(m: Medidas): ReglaPerfil {
  if (!m.paquetes) return regla('UNI-08', 'sin-medir', m.porQue.paquetes ?? t('perfiles-universales.porque.paquetes'))
  const graves = m.paquetes.flatMap((p) => p.fallas.filter((f) => f.grave).map((f) => ({ p, f })))
  const leves = m.paquetes.reduce((n, p) => n + p.fallas.filter((f) => !f.grave).length, 0)
  if (graves.length) return regla('UNI-08', 'falta', t('perfiles-universales.uni08.falta', { n: graves.length, menores: leves ? t('perfiles-universales.uni08.menores', { n: leves }) : '' }), graves.map(({ p, f }) => t('perfiles-universales.uni08.donde', { nombre: p.nombre, version: p.version, id: f.ids[0], resumen: f.resumen ? t('perfiles-universales.uni08.resumen', { resumen: f.resumen }) : '' })))
  if (!m.paquetes.length) return regla('UNI-08', 'cumple', t('perfiles-universales.uni08.cumple.sin_paquetes'))
  return regla('UNI-08', 'cumple', t('perfiles-universales.uni08.cumple.con_paquetes', { n: m.paquetes.length, menores: leves ? t('perfiles-universales.uni08.cumple.menores', { n: leves }) : '' }))
}
export function uni09(m: Medidas): ReglaPerfil {
  if (!m.paquetes) return regla('UNI-09', 'sin-medir', m.porQue.paquetes ?? t('perfiles-universales.porque.paquetes'))
  const graves = m.paquetes.flatMap((p) => p.fallas.filter((f) => f.grave).map((f) => ({ p, f })))
  const conArreglo = graves.filter((x) => x.f.arreglo)
  if (!graves.length) return regla('UNI-09', 'cumple', t('perfiles-universales.uni09.cumple.sin_fallas'))
  if (!conArreglo.length) return regla('UNI-09', 'cumple', t('perfiles-universales.uni09.cumple.sin_arreglo'), graves.map(({ p, f }) => t('perfiles-universales.uni09.donde.sin_arreglo', { nombre: p.nombre, version: p.version, id: f.ids[0] ?? '' })))
  return regla('UNI-09', 'falta', t('perfiles-universales.uni09.falta'), conArreglo.map(({ p, f }) => t('perfiles-universales.uni09.donde.subir', { nombre: p.nombre, desde: p.version, hasta: f.arreglo ?? '', id: f.ids[0] ?? '' })))
}

export function uni11(dir: string, lista: string[]): ReglaPerfil {
  const malos: string[] = []
  const pkgs = lista.filter((f) => f.endsWith('package.json') && f.split('/').length <= 3)
  for (const f of pkgs) {
    try {
      const j = JSON.parse(leer(dir, f) ?? '{}') as Record<string, Record<string, string> | undefined>
      for (const k of ['dependencies', 'devDependencies', 'optionalDependencies'])
        for (const [n, v] of Object.entries(j[k] ?? {})) {
          const s = String(v)
          if (/^(git\+|git:|https?:|github:|gitlab:|bitbucket:)/.test(s) || /^[\w.-]+\/[\w.-]+(#.*)?$/.test(s) || /^(file|link):\.\.\//.test(s)) malos.push(t('perfiles-universales.uni11.donde.registro', { archivo: f, paquete: n, origen: s.slice(0, 80) }))
        }
    } catch {}
  }
  const cargo = leer(dir, 'Cargo.toml') ?? ''
  for (const m of cargo.matchAll(/^\s*([\w-]+)\s*=\s*\{([^}\n]*)\}/gm)) {
    const d = m[2]!
    if (/\bgit\s*=/.test(d) && !/\brev\s*=/.test(d)) malos.push(t('perfiles-universales.uni11.donde.git_sin_version', { paquete: m[1]!, rama: /\bbranch\s*=/.test(d) ? t('perfiles-universales.uni11.donde.de_una_rama') : '' }))
    if (/\bpath\s*=\s*"\.\.\//.test(d)) malos.push(t('perfiles-universales.uni11.donde.carpeta_fuera', { paquete: m[1]! }))
  }
  for (const m of (leer(dir, 'go.mod') ?? '').matchAll(/^\s*(?:replace\s+)?(\S+)(?:\s+\S+)?\s*=>\s*(\.\.\/\S*)/gm)) malos.push(t('perfiles-universales.uni11.donde.go_reemplazo', { paquete: m[1]!, carpeta: m[2]! }))
  try {
    const c = JSON.parse(leer(dir, 'composer.json') ?? '{}') as Record<string, Record<string, string> | undefined>
    for (const k of ['require', 'require-dev']) for (const [n, v] of Object.entries(c[k] ?? {})) if (/^dev-|@dev$/.test(String(v))) malos.push(t('perfiles-universales.uni11.donde.composer_dev', { paquete: n, version: v }))
  } catch {}
  for (const f of lista.filter((x) => /^requirements[\w.-]*\.txt$/.test(x) || x === 'pyproject.toml'))
    for (const l of (leer(dir, f) ?? '').split('\n')) if (/(git\+|https?:\/\/)[^\s"']+/.test(l) && !/@[0-9a-f]{40}\b/.test(l) && !/^\s*#/.test(l) && !/^\s*(homepage|repository|documentation|url|source|changelog|issues|tracker)\s*=/i.test(l) && !/^\s*"?[\w ]+"?\s*=\s*"https?:/i.test(l)) malos.push(t('perfiles-universales.uni11.donde.requirements_url', { archivo: f, linea: l.trim().slice(0, 90) }))
  for (const m of (leer(dir, 'Gemfile') ?? '').matchAll(/^\s*gem\s+['"]([\w-]+)['"][^\n]*\b(git|github):[^\n]*$/gm)) if (!/\bref:/.test(m[0])) malos.push(t('perfiles-universales.uni11.donde.gemfile_git', { paquete: m[1]! }))
  return malos.length ? regla('UNI-11', 'falta', t('perfiles-universales.uni11.falta'), malos) : regla('UNI-11', 'cumple', t('perfiles-universales.uni11.cumple'))
}

export function uni12(lista: string[]): ReglaPerfil {
  const robot = lista.find((f) => /^(\.github\/dependabot\.ya?ml|renovate\.json5?|\.renovaterc(\.json5?)?|\.github\/renovate\.json5?|\.gitlab\/renovate\.json5?)$/.test(f))
  return robot ? regla('UNI-12', 'cumple', t('perfiles-universales.uni12.cumple', { robot })) : regla('UNI-12', 'falta', t('perfiles-universales.uni12.falta'))
}

// ---------------------------------------------------------------- C. licencias

const LICENCIAS: [string, (t: string) => boolean][] = [
  ['AGPL-3.0', (t) => /GNU AFFERO GENERAL PUBLIC LICENSE/i.test(t)],
  ['LGPL-3.0', (t) => /GNU LESSER GENERAL PUBLIC LICENSE/i.test(t) && /Version 3/i.test(t)],
  ['LGPL-2.1', (t) => /GNU LESSER GENERAL PUBLIC LICENSE/i.test(t) || /GNU LIBRARY GENERAL PUBLIC LICENSE/i.test(t)],
  ['GPL-3.0', (t) => /GNU GENERAL PUBLIC LICENSE/i.test(t) && /Version 3/i.test(t)],
  ['GPL-2.0', (t) => /GNU GENERAL PUBLIC LICENSE/i.test(t) && /Version 2/i.test(t)],
  ['Apache-2.0', (t) => /Apache License/i.test(t) && /Version 2\.0/i.test(t)],
  ['MPL-2.0', (t) => /Mozilla Public License,? (Version|v\.?) ?2\.0/i.test(t)],
  ['MIT', (t) => /Permission is hereby granted, free of charge/i.test(t)],
  ['ISC', (t) => /Permission to use, copy, modify, and\/?o?r? distribute this software for any purpose/i.test(t)],
  ['BSD-3-Clause', (t) => /Redistribution and use in source and binary forms/i.test(t) && /(Neither the name|names of its contributors)/i.test(t)],
  ['BSD-2-Clause', (t) => /Redistribution and use in source and binary forms/i.test(t)],
  ['Unlicense', (t) => /free and unencumbered software released into the public domain/i.test(t)],
  ['CC0-1.0', (t) => /CC0 1\.0 Universal/i.test(t)],
  ['BSL-1.0', (t) => /Boost Software License/i.test(t)],
  ['Zlib', (t) => /This software is provided ['‘]as-is['’], without any express or implied/i.test(t)],
  ['EUPL-1.2', (t) => /European Union Public Licen[cs]e/i.test(t)],
]
export const archivosLicencia = (lista: string[]) => lista.filter((f) => /^(LICEN[CS]E|COPYING|UNLICENSE)([.-][\w.-]*)?$/i.test(f))
/** Qué licencias son los archivos LICENSE de la raíz (identificadores SPDX). */
export function licenciasDe(dir: string, lista: string[]): { archivo: string; id: string | null }[] {
  return archivosLicencia(lista).map((f) => {
    const t = leer(dir, f, 256 * 1024) ?? ''
    return { archivo: f, id: LICENCIAS.find(([, ok]) => ok(t))?.[0] ?? null }
  })
}
export function uni13(dir: string, lista: string[]): ReglaPerfil {
  const ls = licenciasDe(dir, lista)
  if (!ls.length) return regla('UNI-13', 'falta', t('perfiles-universales.uni13.falta.sin_archivo'))
  const raras = ls.filter((l) => !l.id)
  if (raras.length === ls.length) return regla('UNI-13', 'falta', t('perfiles-universales.uni13.falta.no_reconocida'), raras.map((l) => l.archivo))
  const ids = [...new Set(ls.map((l) => l.id).filter(Boolean))]
  const copyleft = ids.filter((x) => /GPL|MPL|EUPL/.test(x!))
  return regla('UNI-13', 'cumple', t('perfiles-universales.uni13.cumple', { licencias: ids.join(' y '), aviso: copyleft.length ? t('perfiles-universales.uni13.aviso_copyleft') : '' }), ls.map((l) => t('perfiles-universales.uni13.donde', { archivo: l.archivo, licencia: l.id ?? t('perfiles-universales.uni13.licencia_no_reconocida') })))
}
const normalLic = (x: string) => x.replace(/-(only|or-later)$/i, '').replace(/\+$/, '').replace(/^Apache 2(\.0)?$/i, 'Apache-2.0').replace(/^Apache Software License$/i, 'Apache-2.0').replace(/^MIT License$/i, 'MIT').replace(/^BSD License$/i, 'BSD').replace(/^GPLv3$/i, 'GPL-3.0').replace(/^GPLv2$/i, 'GPL-2.0').toUpperCase()
/** La licencia que dice el archivo de paquetes (package.json, Cargo.toml, pyproject.toml, composer.json). */
export function licenciaDelManifiesto(dir: string, lista: string[]): { archivo: string; texto: string } | null {
  try {
    const j = JSON.parse(leer(dir, 'package.json') ?? 'null') as { license?: unknown } | null
    if (j && typeof j.license === 'string') return { archivo: 'package.json', texto: j.license }
  } catch {}
  const cargo = seccion(toml(leer(dir, 'Cargo.toml') ?? ''), 'package')?.license
  if (cargo) return { archivo: 'Cargo.toml', texto: cargo }
  const py = leer(dir, 'pyproject.toml') ?? ''
  const t = toml(py)
  const pl = seccion(t, 'project')?.license ?? seccion(t, 'tool.poetry')?.license
  if (pl) return { archivo: 'pyproject.toml', texto: /text\s*=\s*"([^"]+)"/.exec(pl)?.[1] ?? pl.replace(/^\{.*file.*\}$/, '') }
  const clas = /License :: OSI Approved :: ([^"'\n]+?)["'\n]/.exec(`${py}\n${leer(dir, 'setup.py') ?? ''}\n${leer(dir, 'setup.cfg') ?? ''}`)?.[1]
  if (clas) return { archivo: lista.includes('pyproject.toml') ? 'pyproject.toml' : 'setup.py', texto: clas.trim() }
  try {
    const c = JSON.parse(leer(dir, 'composer.json') ?? 'null') as { license?: unknown } | null
    if (c?.license) return { archivo: 'composer.json', texto: Array.isArray(c.license) ? c.license.join(' OR ') : String(c.license) }
  } catch {}
  return null
}
export function uni14(dir: string, lista: string[]): ReglaPerfil {
  const ls = licenciasDe(dir, lista).filter((l) => l.id)
  const man = licenciaDelManifiesto(dir, lista)
  if (!man?.texto) return regla('UNI-14', 'sin-medir', t('perfiles-universales.uni14.sin_medir.sin_licencia'))
  if (!ls.length) return regla('UNI-14', 'sin-medir', t('perfiles-universales.uni14.sin_medir.sin_archivo', { archivo: man.archivo, licencia: man.texto }))
  const enMan = man.texto.split(/\s+(?:OR|AND|WITH)\s+|[()/,]|\s+or\s+/).map((x) => normalLic(x.trim())).filter(Boolean)
  const enArchivo = ls.map((l) => normalLic(l.id!))
  const coincide = enArchivo.every((a) => enMan.some((m) => m === a || (m === 'BSD' && a.startsWith('BSD')) || m.startsWith(a)))
  return coincide ? regla('UNI-14', 'cumple', t('perfiles-universales.uni14.cumple', { archivo: man.archivo, licencia: man.texto })) : regla('UNI-14', 'falta', t('perfiles-universales.uni14.falta', { archivo: man.archivo, licencia: man.texto, otras: ls.map((l) => l.id).join(' y ') }))
}
const COPYLEFT = /\b(A?GPL|LGPL|MPL|EPL|CDDL|EUPL|OSL|SSPL|CPAL)\b/i
export function uni15(m: Medidas): ReglaPerfil {
  if (!m.paquetes) return regla('UNI-15', 'sin-medir', m.porQue.paquetes ?? t('perfiles-universales.porque.paquetes'))
  if (!m.paquetes.length) return regla('UNI-15', 'cumple', t('perfiles-universales.uni06.cumple.sin_paquetes'))
  const sin = m.paquetes.filter((p) => !p.licencias.length || p.licencias.every((l) => /^(UNKNOWN|NOASSERTION|NONE|)$/i.test(l)))
  const obligan = m.paquetes.filter((p) => p.licencias.some((l) => COPYLEFT.test(l)))
  const marca = obligan.map((p) => t('perfiles-universales.uni15.marca', { paquete: p.nombre, licencias: p.licencias.join(', ') }))
  if (sin.length) return regla('UNI-15', 'falta', t('perfiles-universales.uni15.falta', { n: sin.length, ademas: obligan.length ? t('perfiles-universales.uni15.ademas', { n: obligan.length }) : '' }), [...sin.map((p) => t('perfiles-universales.uni15.donde.desconocida', { paquete: p.nombre, version: p.version })), ...marca])
  return regla('UNI-15', 'cumple', t('perfiles-universales.uni15.cumple', { n: m.paquetes.length, aviso: obligan.length ? t('perfiles-universales.uni15.aviso_obligan', { n: obligan.length }) : '' }), marca)
}
export function uni16(dir: string, carpetas: string[], lista: string[]): ReglaPerfil {
  if (!carpetas.length) return regla('UNI-16', 'cumple', t('perfiles-universales.uni16.cumple.sin_codigo'))
  const aviso = lista.some((f) => /^(NOTICE|COPYRIGHT|ATTRIBUTIONS?|THIRD[-_]PARTY[\w.-]*|CREDITS)(\.\w+)?$/i.test(f))
  const sin = carpetas.filter((c) => !lista.some((f) => f.startsWith(`${c}/`) && /(^|\/)(LICEN[CS]E|COPYING|NOTICE)[^/]*$/i.test(f)))
  if (!sin.length || aviso) return regla('UNI-16', 'cumple', t('perfiles-universales.uni16.cumple.con_aviso', { aviso: aviso ? t('perfiles-universales.uni16.aviso_raiz') : '' }))
  return regla('UNI-16', 'falta', t('perfiles-universales.uni16.falta'), sin)
}

// ---------------------------------------------------------------- D/E. instala, compila, arranca, pruebas

const cola = (p: PasoCorrido) => (p.vencido ? t('perfiles-universales.pasos.tardo') : p.cola || t('perfiles-universales.pasos.codigo', { codigo: p.codigo ?? '' }))
const enSimple = (p: PasoCorrido) => p.cmd.map((x) => (/\s/.test(x) ? `"${x}"` : x)).join(' ')
const NO_ESTA = /ENOENT|command not found|not found|No such file or directory|exec: .*: not found|executable file not found/i
function pasos(id: string, corridos: PasoCorrido[] | null | undefined, porQue: string | undefined, queClave: string, cumpleClave: string): ReglaPerfil {
  const que = t(queClave)
  if (!corridos) return regla(id, 'sin-medir', porQue ?? t('perfiles-universales.pasos.sin_saber', { que }))
  if (!corridos.length) return regla(id, 'sin-medir', t('perfiles-universales.pasos.sin_saber', { que }))
  const malo = corridos.find((p) => p.codigo !== 0)
  if (!malo) return regla(id, 'cumple', t(cumpleClave, { comandos: corridos.map(enSimple).join(' · '), segundos: Math.round(corridos.reduce((s, p) => s + p.ms, 0) / 1000) }))
  if (malo.codigo === 127 || (malo.codigo == null && NO_ESTA.test(malo.cola))) return regla(id, 'sin-medir', t('perfiles-universales.pasos.sin_programa', { que, programa: malo.cmd[0] ?? '' }))
  return regla(id, 'falta', t('perfiles-universales.pasos.falla', { comando: enSimple(malo), cola: cola(malo) }))
}
export const uni17 = (m: Medidas) => pasos('UNI-17', m.instalar, m.porQue.instalar, 'perfiles-universales.paso.instalar', 'perfiles-universales.pasos.cumple.instalar')
export function uni18(m: Medidas): ReglaPerfil {
  if (m.instalar?.some((p) => p.codigo !== 0)) return regla('UNI-18', 'sin-medir', t('perfiles-universales.uni18.sin_instalar'))
  return pasos('UNI-18', m.compilar, m.porQue.compilar, 'perfiles-universales.paso.compilar', 'perfiles-universales.pasos.cumple.compilar')
}
export function uni19(perfil: Perfil, m: Medidas): ReglaPerfil {
  if (!perfil.terminal) return regla('UNI-19', 'sin-medir', perfil.web ? t('perfiles-universales.uni19.sin_medir.web') : t('perfiles-universales.uni19.sin_medir.sin_saber'))
  if (m.compilar?.some((p) => p.codigo !== 0)) return regla('UNI-19', 'sin-medir', t('perfiles-universales.uni19.sin_medir.no_compilo'))
  if (!m.ayuda) return regla('UNI-19', 'sin-medir', m.porQue.ayuda ?? t('perfiles-universales.porque.ayuda'))
  return m.ayuda.codigo === 0 ? regla('UNI-19', 'cumple', t('perfiles-universales.uni19.cumple', { comando: enSimple(m.ayuda), ms: Math.round(m.ayuda.ms) })) : regla('UNI-19', 'falta', t('perfiles-universales.uni19.falta', { comando: enSimple(m.ayuda), cola: cola(m.ayuda) }))
}
const PATRON_PRUEBA = /(^|\/)(test_[^/]+\.py|[^/]+_test\.py|[^/]+_test\.go|[^/]+\.(test|spec)\.[cm]?[jt]sx?|[^/]+Test\.(php|java|kt)|[^/]+_spec\.rb|test_[^/]+\.rb)$|(^|\/)tests\/[^/]+\.rs$|(^|\/)src\/test\/|(^|\/)(__tests__|tests?)\/[^/]+\.[cm]?[jt]sx?$/
export function archivosDePrueba(dir: string, lista: string[]): { archivos: string[]; casos: number } {
  const archivos = lista.filter((f) => PATRON_PRUEBA.test(f))
  const conTestRs = lista.filter((f) => f.endsWith('.rs') && !archivos.includes(f) && /#\[(tokio::)?test\]/.test(leer(dir, f, 512 * 1024) ?? ''))
  const todos = [...archivos, ...conTestRs]
  let casos = 0
  for (const f of todos.slice(0, 2000)) {
    const t = leer(dir, f, 512 * 1024) ?? ''
    casos += (t.match(/^\s*(async\s+)?def test_|^func Test[A-Z_]|#\[(tokio::)?test\]|^\s*(it|test)\(\s*['"`]|@Test\b|public function test\w+/gm) ?? []).length
  }
  return { archivos: todos, casos }
}
export function uni22(dir: string, lista: string[]): ReglaPerfil {
  const { archivos, casos } = archivosDePrueba(dir, lista)
  return archivos.length ? regla('UNI-22', 'cumple', t('perfiles-universales.uni22.cumple', { n: archivos.length, casos: casos ? t('perfiles-universales.uni22.casos', { n: casos }) : '' })) : regla('UNI-22', 'falta', t('perfiles-universales.uni22.falta'))
}
/** Cuántas pasaron y fallaron, según lo que imprime cada herramienta. */
export function contarPruebas(texto: string): { pasan: number; fallan: number } | null {
  const py = /(?:(\d+) failed)?[, ]*(\d+) passed|(\d+) failed/.exec(texto)
  const rs = [...texto.matchAll(/test result: \w+\. (\d+) passed; (\d+) failed/g)]
  if (rs.length) return { pasan: rs.reduce((s, m) => s + Number(m[1]), 0), fallan: rs.reduce((s, m) => s + Number(m[2]), 0) }
  if (/^(ok|FAIL|---)\s/m.test(texto) && /(^ok\s|^FAIL\s)/m.test(texto)) return { pasan: (texto.match(/^ok\s/gm) ?? []).length, fallan: (texto.match(/^FAIL\s/gm) ?? []).length }
  if (py) return { pasan: Number(py[2] ?? 0), fallan: Number(py[1] ?? py[3] ?? 0) }
  const jest = /Tests:\s+(?:(\d+) failed, )?(?:\d+ skipped, )?(\d+) passed/.exec(texto)
  if (jest) return { pasan: Number(jest[2]), fallan: Number(jest[1] ?? 0) }
  return null
}
export function uni23(m: Medidas): ReglaPerfil {
  if (m.instalar?.some((p) => p.codigo !== 0)) return regla('UNI-23', 'sin-medir', t('perfiles-universales.uni23.sin_instalar'))
  if (m.compilar?.some((p) => p.codigo !== 0)) return regla('UNI-23', 'sin-medir', t('perfiles-universales.uni23.no_compilo'))
  if (!m.probar?.length) return regla('UNI-23', 'sin-medir', m.porQue.probar ?? t('perfiles-universales.porque.probar'))
  const r = m.probar[m.probar.length - 1]!
  if (r.codigo === 127 || (r.codigo == null && NO_ESTA.test(r.cola))) return regla('UNI-23', 'sin-medir', t('perfiles-universales.uni23.sin_programa', { programa: r.cmd[0] ?? '' }))
  const c = contarPruebas(r.cola)
  const n = c ? t('perfiles-universales.uni23.resultado', { pasan: c.pasan, fallan: c.fallan ? t('perfiles-universales.uni23.fallan', { n: c.fallan }) : '' }) : ''
  if (r.vencido) return regla('UNI-23', 'falta', t('perfiles-universales.uni23.tardaron'))
  return r.codigo === 0 ? regla('UNI-23', 'cumple', t('perfiles-universales.uni23.cumple', { resultado: n, segundos: Math.round(r.ms / 1000) })) : regla('UNI-23', 'falta', t('perfiles-universales.uni23.falta', { resultado: n }), r.cola.split('\n').filter((l) => /FAIL|Error|error|failed|panicked/.test(l)).slice(0, 8))
}

// ---------------------------------------------------------------- F. documentación

export function uni27(dir: string, lista: string[]): ReglaPerfil {
  const f = lista.find((x) => /^readme(\.(md|markdown|mkd|mdown|rst|txt|adoc|org))?$/i.test(x))
  if (!f) return regla('UNI-27', 'falta', t('perfiles-universales.uni27.falta.sin_readme'))
  const contenido = leer(dir, f, 1024 * 1024) ?? ''
  const titulos = contenido.split('\n').filter((l) => /^(#{1,6}\s|[=-]{3,}\s*$|\.\.\s)/.test(l) || /^\*\*[^*]+\*\*\s*$/.test(l)).join('\n')
  const prev = contenido.split('\n').map((l, i, a) => (/^[=-]{3,}\s*$/.test(l) ? a[i - 1] : '')).join('\n')
  const encabezados = `${titulos}\n${prev}`
  const bloques = (contenido.match(/```[\s\S]*?```|^ {4}\S.*$|^\$ .*$/gm) ?? []).join('\n')
  const parrafo = contenido.split(/\n\s*\n/).some((p) => !/^\s*(#|!\[|\[!\[|<|```|\||[-=]{3})/.test(p) && p.replace(/\s+/g, ' ').trim().length >= 40)
  const que: [string, boolean][] = [
    ['perfiles-universales.uni27.que.es', parrafo],
    ['perfiles-universales.uni27.que.instalar', /instal|setup|getting started|empezar|primeros pasos|build|compil|download|descarga/i.test(encabezados) || /\b(npm (i|install)|pnpm (add|install)|yarn add|pip install|pipx install|uv (tool )?install|cargo install|go install|brew install|apt(-get)? install|composer (require|install)|gem install|docker (run|compose))\b/.test(bloques)],
    ['perfiles-universales.uni27.que.usar', /usage|\buso\b|\buse\b|how to|ejemplo|example|quick ?start|running|\brun\b|tutorial|getting started|cómo usar|como usar/i.test(encabezados)],
    ['perfiles-universales.uni27.que.probar', /test|prueba/i.test(encabezados) || /\b(pytest|cargo test|go test|npm (run )?test|pnpm (run )?test|yarn test|phpunit|rspec|make test|tox|nox)\b/.test(contenido)],
  ]
  const faltan = que.filter(([, ok]) => !ok).map(([n]) => t(n))
  return faltan.length ? regla('UNI-27', 'falta', t('perfiles-universales.uni27.falta.sin_secciones', { archivo: f, faltan: faltan.join(', ') })) : regla('UNI-27', 'cumple', t('perfiles-universales.uni27.cumple', { archivo: f }))
}
export function uni29(dir: string, lista: string[], existe: (rel: string) => boolean): ReglaPerfil {
  const docs = lista.filter((f) => /\.(md|markdown|mkd)$/i.test(f) && (f.split('/').length === 1 || /^(docs?|documentation|\.github)\//i.test(f))).slice(0, 300)
  if (!docs.length) return regla('UNI-29', 'sin-medir', t('perfiles-universales.uni29.sin_documentacion'))
  const rotos: string[] = []
  let vistos = 0
  for (const f of docs) {
    const contenido = (leer(dir, f, 1024 * 1024) ?? '').replace(/```[\s\S]*?```/g, '')
    const base = f.split('/').slice(0, -1)
    for (const m of contenido.matchAll(/!?\[[^\]\n]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
      const destino = m[1]!
      if (/^([a-z][\w+.-]*:|#|\/\/|\{\{|\$)/i.test(destino)) continue
      const limpio = decodeURIComponent(destino.split(/[#?]/)[0]!.replace(/\\/g, '/'))
      if (!limpio) continue
      vistos++
      const partes = limpio.startsWith('/') ? limpio.slice(1).split('/') : [...base, ...limpio.split('/')]
      const pila: string[] = []
      for (const p of partes) p === '..' ? pila.pop() : p && p !== '.' && pila.push(p)
      const rel = pila.join('/')
      if (!rel || existe(rel)) continue
      const linea = contenido.slice(0, m.index).split('\n').length
      rotos.push(t('perfiles-universales.uni29.donde.roto', { archivo: f, linea, destino: destino.slice(0, 80) }))
    }
  }
  if (!vistos) return regla('UNI-29', 'cumple', t('perfiles-universales.uni29.cumple.sin_enlaces'))
  return rotos.length ? regla('UNI-29', 'falta', t('perfiles-universales.uni29.falta', { n: rotos.length }), rotos) : regla('UNI-29', 'cumple', t('perfiles-universales.uni29.cumple.con_enlaces', { n: vistos }))
}
export function uni30(dir: string, lista: string[]): ReglaPerfil {
  const f = lista.find((x) => /^(\.github\/|docs\/)?security(\.(md|txt|rst|adoc))?$/i.test(x) || /^\.well-known\/security\.txt$/i.test(x))
  if (!f) return regla('UNI-30', 'falta', t('perfiles-universales.uni30.falta.sin_canal'))
  const contenido = leer(dir, f, 256 * 1024) ?? ''
  return /@[\w-]+\.[\w.]+|https?:\/\/|security advisor|report a vulnerability|private vulnerability|contact:/i.test(contenido) ? regla('UNI-30', 'cumple', t('perfiles-universales.uni30.cumple', { archivo: f })) : regla('UNI-30', 'falta', t('perfiles-universales.uni30.falta.sin_destino', { archivo: f }))
}

// ---------------------------------------------------------------- G. CI y cadena de suministro

const WF = /^\.github\/workflows\/[^/]+\.ya?ml$/
const OTROS_CI = /^(\.gitlab-ci\.ya?ml|\.circleci\/config\.ya?ml|\.travis\.ya?ml|azure-pipelines\.ya?ml|Jenkinsfile|\.woodpecker\.ya?ml|\.woodpecker\/[^/]+\.ya?ml|bitbucket-pipelines\.ya?ml|\.drone\.ya?ml|\.buildkite\/[^/]+\.ya?ml)$/
const CORRE_PRUEBAS = /\b(test|tests|pytest|tox|nox|cargo (test|nextest)|go test|npm (run )?test|pnpm (run )?test|yarn test|bun test|phpunit|pest|rspec|mvn\b.*\b(test|verify)|gradlew?\b.*\b(test|check|build)|ctest|make (test|check)|just test|vitest|jest|unittest)\b/i
type Wf = { archivo: string; texto: string; datos: Record<string, unknown> | null }
export function workflows(dir: string, lista: string[]): Wf[] {
  return lista.filter((f) => WF.test(f)).map((f) => {
    const texto = leer(dir, f, 512 * 1024) ?? ''
    let datos: Record<string, unknown> | null = null
    try {
      const d = YAML.parse(texto) as unknown
      datos = d && typeof d === 'object' ? (d as Record<string, unknown>) : null
    } catch {}
    return { archivo: f, texto, datos }
  })
}
const eventos = (on: unknown): string[] => (typeof on === 'string' ? [on] : Array.isArray(on) ? on.map(String) : on && typeof on === 'object' ? Object.keys(on) : [])
export function uni31(dir: string, lista: string[]): ReglaPerfil {
  const wfs = workflows(dir, lista)
  const otros = lista.filter((f) => OTROS_CI.test(f))
  if (!wfs.length && !otros.length) return regla('UNI-31', 'falta', t('perfiles-universales.uni31.falta.sin_ci'))
  const buenos = [...wfs.filter((w) => eventos(w.datos?.on).some((e) => /^(push|pull_request|pull_request_target|merge_group)$/.test(e)) && CORRE_PRUEBAS.test(w.texto.replace(/^\s*name:.*$/gm, ''))).map((w) => w.archivo), ...otros.filter((f) => CORRE_PRUEBAS.test(leer(dir, f) ?? ''))]
  return buenos.length ? regla('UNI-31', 'cumple', t('perfiles-universales.uni31.cumple', { workflows: buenos.slice(0, 3).join(', ') })) : regla('UNI-31', 'falta', t('perfiles-universales.uni31.falta.sin_pruebas'), [...wfs.map((w) => w.archivo), ...otros])
}
const lineaDe = (texto: string, i: number) => texto.slice(0, i).split('\n').length
const INYECCION = /\$\{\{\s*(github\.event\.(issue|pull_request|comment|review|review_comment|discussion|discussion_comment|head_commit|commits|pages|workflow_run)[\w.[\]*-]*\.(title|body|message|name|label|ref|email|head_ref|default_branch|page_name)|github\.head_ref)\s*\}\}/
export function uni32(dir: string, lista: string[]): ReglaPerfil {
  const wfs = workflows(dir, lista)
  if (!wfs.length) return regla('UNI-32', 'sin-medir', t('perfiles-universales.uni32.no_aplica'))
  const malos: string[] = []
  for (const w of wfs) {
    const ev = eventos(w.datos?.on)
    if (ev.some((e) => e === 'pull_request_target' || e === 'workflow_run')) {
      const m = /ref:\s*\$\{\{\s*github\.(event\.pull_request\.head\.(sha|ref)|head_ref|event\.workflow_run\.head_(sha|branch))\s*\}\}/.exec(w.texto)
      if (m) malos.push(t('perfiles-universales.uni32.donde.codigo_desconocido', { archivo: w.archivo, linea: lineaDe(w.texto, m.index), evento: ev.includes('workflow_run') ? 'workflow_run' : 'pull_request_target' }))
    }
    const lineas = w.texto.split('\n')
    let enRun = false
    let sangria = 0
    lineas.forEach((l, i) => {
      const run = /^(\s*)(-\s+)?run:\s*(.*)$/.exec(l)
      if (run) {
        enRun = true
        sangria = run[1]!.length + (run[2]?.length ?? 0)
      } else if (enRun && l.trim() && l.search(/\S/) <= sangria) enRun = false
      if ((run || enRun) && INYECCION.test(l)) malos.push(t('perfiles-universales.uni32.donde.inyeccion', { archivo: w.archivo, linea: i + 1 }))
    })
  }
  return malos.length ? regla('UNI-32', 'falta', t('perfiles-universales.uni32.falta'), malos) : regla('UNI-32', 'cumple', t('perfiles-universales.uni32.cumple', { n: wfs.length }))
}
const esEscritura = (p: unknown) => p === 'write-all' || (p && typeof p === 'object' && Object.values(p as Record<string, unknown>).some((v) => v === 'write'))
export function uni33(dir: string, lista: string[]): ReglaPerfil {
  const wfs = workflows(dir, lista)
  if (!wfs.length) return regla('UNI-33', 'sin-medir', t('perfiles-universales.uni32.no_aplica'))
  const malos: string[] = []
  for (const w of wfs) {
    const raiz = w.datos?.permissions
    const jobs = Object.values((w.datos?.jobs ?? {}) as Record<string, { permissions?: unknown }>)
    if (raiz === undefined && !(jobs.length && jobs.every((j) => j && j.permissions !== undefined))) malos.push(t('perfiles-universales.uni33.donde.sin_permisos', { archivo: w.archivo }))
    else if (esEscritura(raiz)) malos.push(t('perfiles-universales.uni33.donde.escritura', { archivo: w.archivo }))
  }
  return malos.length ? regla('UNI-33', 'falta', t('perfiles-universales.uni33.falta'), malos) : regla('UNI-33', 'cumple', t('perfiles-universales.uni33.cumple'))
}
export function dockerfiles(lista: string[]) {
  return lista.filter((f) => /(^|\/)(Dockerfile|Containerfile)(\.[\w.-]+)?$|\.dockerfile$/i.test(f))
}
export function uni34(dir: string, lista: string[]): ReglaPerfil {
  const wfs = workflows(dir, lista)
  const dfs = dockerfiles(lista)
  if (!wfs.length && !dfs.length) return regla('UNI-34', 'sin-medir', t('perfiles-universales.uni34.no_aplica'))
  const malos: string[] = []
  for (const w of wfs)
    w.texto.split('\n').forEach((l, i) => {
      const u = /^\s*(?:-\s+)?uses:\s*['"]?([^\s'"#]+)/.exec(l)
      if (!u || u[1]!.startsWith('./') || u[1]!.startsWith('docker://')) return
      const ref = u[1]!.split('@')[1] ?? ''
      if (!/^[0-9a-f]{40}$/.test(ref)) malos.push(t('perfiles-universales.uni34.donde.sin_huella', { archivo: w.archivo, linea: i + 1, accion: u[1]! }))
    })
  for (const f of dfs) {
    const etapas = new Set<string>()
    ;(leer(dir, f) ?? '').split('\n').forEach((l, i) => {
      const m = /^\s*FROM\s+(?:--platform=\S+\s+)?(\S+)(?:\s+AS\s+(\S+))?/i.exec(l)
      if (!m) return
      if (m[2]) etapas.add(m[2].toLowerCase())
      const img = m[1]!
      if (img === 'scratch' || etapas.has(img.toLowerCase()) || img.includes('$') || img.includes('@sha256:')) return
      const tag = img.split('/').pop()!.split(':')[1]
      if (!tag || tag === 'latest') malos.push(t('perfiles-universales.uni34.donde.imagen_sin_version', { archivo: f, linea: i + 1, imagen: img }))
    })
  }
  return malos.length ? regla('UNI-34', 'falta', t('perfiles-universales.uni34.falta', { n: malos.length }), malos) : regla('UNI-34', 'cumple', t('perfiles-universales.uni34.cumple'))
}
const EXT_BIN = /\.(exe|dll|so(\.\d+)*|dylib|jar|war|ear|class|pyc|pyo|o|a|lib|obj|apk|aab|ipa|msi|dmg|deb|rpm|bin|elf)$/i
const DATOS_PRUEBA = /(^|\/)(tests?|testdata|test_data|fixtures?|__fixtures__|samples?|examples?|benches|assets\/test)\//i
export function uni35(dir: string, lista: string[], m: Medidas, primeros: (rel: string) => Buffer | null): ReglaPerfil {
  const ver = m.enGit ? lista.filter((f) => m.enGit!.includes(f)) : lista
  const malos: string[] = []
  for (const f of ver) {
    if (DATOS_PRUEBA.test(f) || /(^|\/)gradle-wrapper\.jar$|(^|\/)\.mvn\/wrapper\/[^/]+\.jar$/.test(f)) continue
    if (EXT_BIN.test(f)) {
      malos.push(f)
      continue
    }
    const b = primeros(f)
    if (!b || b.length < 4) continue
    const elf = b[0] === 0x7f && b[1] === 0x45 && b[2] === 0x4c && b[3] === 0x46
    const macho = [0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe].includes(b.readUInt32BE(0))
    const pe = b[0] === 0x4d && b[1] === 0x5a && b.length >= 64 && (() => {
      const o = b.readUInt32LE(60)
      return o + 4 <= b.length && b.toString('latin1', o, o + 4) === 'PE\0\0'
    })()
    if (elf || macho || pe) malos.push(t('perfiles-universales.uni35.donde.compilado', { archivo: f }))
  }
  return malos.length ? regla('UNI-35', 'falta', t('perfiles-universales.uni35.falta'), malos) : regla('UNI-35', 'cumple', t('perfiles-universales.uni35.cumple'))
}
export function uni36(dir: string, lista: string[]): ReglaPerfil {
  const dfs = dockerfiles(lista)
  if (!dfs.length) return regla('UNI-36', 'sin-medir', t('perfiles-universales.uni36.no_aplica'))
  const malos: string[] = []
  for (const f of dfs) {
    const contenido = leer(dir, f) ?? ''
    const usuarios = [...contenido.matchAll(/^\s*USER\s+(\S+)/gim)].map((x) => x[1]!)
    const ultimo = usuarios[usuarios.length - 1]
    if (!ultimo || /^(0|root)(:|$)/.test(ultimo)) malos.push(t('perfiles-universales.uni36.donde.administrador', { archivo: f }))
    contenido.split('\n').forEach((l, i) => {
      if (/^\s*ADD\s+(--\S+\s+)*https?:\/\//i.test(l)) malos.push(t('perfiles-universales.uni36.donde.add_internet', { archivo: f, linea: i + 1 }))
      if (/^\s*(ENV|ARG)\s+[\w]*(PASSWORD|PASSWD|SECRET|TOKEN|API_?KEY|PRIVATE_KEY|ACCESS_KEY)[\w]*(\s*=\s*|\s+)\S+/i.test(l)) malos.push(t('perfiles-universales.uni36.donde.clave_imagen', { archivo: f, linea: i + 1 }))
    })
  }
  return malos.length ? regla('UNI-36', 'falta', t('perfiles-universales.uni36.falta'), malos) : regla('UNI-36', 'cumple', t('perfiles-universales.uni36.cumple'))
}

// ---------------------------------------------------------------- H/I. versiones y salud

export function versionDelManifiesto(dir: string): { archivo: string; version: string } | null {
  try {
    const j = JSON.parse(leer(dir, 'package.json') ?? 'null') as { version?: unknown } | null
    if (j && typeof j.version === 'string' && j.version) return { archivo: 'package.json', version: j.version }
  } catch {}
  const c = seccion(toml(leer(dir, 'Cargo.toml') ?? ''), 'package')?.version
  if (c && !c.includes('workspace')) return { archivo: 'Cargo.toml', version: c }
  const t = toml(leer(dir, 'pyproject.toml') ?? '')
  const p = seccion(t, 'project')?.version ?? seccion(t, 'tool.poetry')?.version
  if (p) return { archivo: 'pyproject.toml', version: p }
  const sp = /version\s*=\s*['"]([\d][\w.+-]*)['"]/.exec(leer(dir, 'setup.py') ?? '')?.[1] ?? /^version\s*=\s*([\d][\w.+-]*)/m.exec(leer(dir, 'setup.cfg') ?? '')?.[1]
  if (sp) return { archivo: 'setup.py', version: sp }
  try {
    const j = JSON.parse(leer(dir, 'composer.json') ?? 'null') as { version?: unknown } | null
    if (j && typeof j.version === 'string') return { archivo: 'composer.json', version: j.version }
  } catch {}
  return null
}
const VERSION = /\bv?(\d+\.\d+(?:\.\d+)?(?:[-+][\w.]+)?)\b/
export function uni39(dir: string, m: Medidas): ReglaPerfil {
  const man = versionDelManifiesto(dir)
  const tag = m.etiqueta ? VERSION.exec(m.etiqueta)?.[1] ?? null : null
  const imp = m.version ? VERSION.exec(m.version)?.[1] ?? null : null
  const vistas = [man && t('perfiles-universales.uni39.vista.manifiesto', { archivo: man.archivo, version: man.version }), tag && t('perfiles-universales.uni39.vista.etiqueta', { etiqueta: m.etiqueta ?? '' }), imp && t('perfiles-universales.uni39.vista.programa', { version: imp })].filter((x): x is string => Boolean(x))
  if (!vistas.length && /^\s*dynamic\s*=.*["']version["']/m.test(leer(dir, 'pyproject.toml') ?? '')) return regla('UNI-39', 'sin-medir', t('perfiles-universales.uni39.sin_medir.dinamica'))
  if (!vistas.length) return regla('UNI-39', 'falta', t('perfiles-universales.uni39.falta.sin_version'))
  const malas: string[] = []
  if (man && tag && compararVersiones(man.version, tag) < 0) malas.push(t('perfiles-universales.uni39.mala.vieja', { archivo: man.archivo, version: man.version, etiqueta: tag }))
  if (man && imp && compararVersiones(man.version, imp) !== 0) malas.push(t('perfiles-universales.uni39.mala.programa_manifiesto', { version_programa: imp, archivo: man.archivo, version_archivo: man.version }))
  if (!man && tag && imp && compararVersiones(tag, imp) > 0) malas.push(t('perfiles-universales.uni39.mala.programa_etiqueta', { version_programa: imp, etiqueta: tag }))
  return malas.length ? regla('UNI-39', 'falta', t('perfiles-universales.uni39.falta.distinta'), [...malas, ...vistas]) : regla('UNI-39', 'cumple', t('perfiles-universales.uni39.cumple', { version: man?.version ?? tag ?? imp ?? '' }), vistas)
}
export function uni40(dir: string, lista: string[]): ReglaPerfil {
  const f = lista.find((x) => /^(docs\/)?(CHANGELOG|CHANGES|HISTORY|NEWS|RELEASES?|ChangeLog)(\.(md|rst|txt|adoc))?$/i.test(x))
  if (!f) return regla('UNI-40', 'falta', t('perfiles-universales.uni40.falta.sin_archivo'))
  const v = versionDelManifiesto(dir)?.version
  if (!v) return regla('UNI-40', 'cumple', t('perfiles-universales.uni40.cumple', { archivo: f }))
  const contenido = leer(dir, f, 2 * 1024 * 1024) ?? ''
  return contenido.includes(v) ? regla('UNI-40', 'cumple', t('perfiles-universales.uni40.cumple.con_version', { archivo: f, version: v })) : regla('UNI-40', 'falta', t('perfiles-universales.uni40.falta.sin_version', { archivo: f, version: v }))
}
export function uni43(m: Medidas, ahora = Date.now()): ReglaPerfil {
  if (m.archivado) return regla('UNI-43', 'falta', t('perfiles-universales.uni43.archivado'))
  if (m.ultimoCambio == null) return regla('UNI-43', 'sin-medir', m.porQue.ultimoCambio ?? t('perfiles-universales.porque.ultimo_cambio'))
  const dias = Math.floor((ahora - m.ultimoCambio * 1000) / 86_400_000)
  return dias <= 90 ? regla('UNI-43', 'cumple', dias <= 1 ? t('perfiles-universales.uni43.hoy_ayer') : t('perfiles-universales.uni43.hace_dias', { n: dias })) : regla('UNI-43', 'falta', t('perfiles-universales.uni43.abandonado', { n: dias }))
}
export function uni44(m: Medidas): ReglaPerfil {
  if (!m.scorecard) return regla('UNI-44', 'sin-medir', m.porQue.scorecard ?? t('perfiles-universales.porque.scorecard'))
  const s = m.scorecard
  return s.puntaje >= 5 ? regla('UNI-44', 'cumple', t('perfiles-universales.uni44.puntaje', { n: s.puntaje }), s.ceros.map((c) => t('perfiles-universales.uni44.donde.cero', { control: c }))) : regla('UNI-44', 'falta', t('perfiles-universales.uni44.puntaje', { n: s.puntaje }), s.ceros.map((c) => t('perfiles-universales.uni44.donde.cero', { control: c })))
}

/** Las reglas universales, en el orden de la guía. */
export function reglasUniversales(c: { dir: string; lista: string[]; perfil: Perfil; ficha: FichaArranque; m: Medidas; vendidas: string[]; existe: (rel: string) => boolean; listaVendidas?: string[]; primeros: (rel: string) => Buffer | null }): ReglaPerfil[] {
  const { dir, lista, perfil, m } = c
  return [
    uni01(m), uni02(m), uni03(dir, lista, m), uni06(dir, lista, perfil, m), uni08(m), uni09(m), uni11(dir, lista), uni12(lista),
    uni13(dir, lista), uni14(dir, lista), uni15(m), uni16(dir, c.vendidas, c.listaVendidas ?? lista),
    uni17(m), uni18(m), uni19(perfil, m), uni22(dir, lista), uni23(m),
    uni27(dir, lista), uni29(dir, lista, c.existe), uni30(dir, lista),
    uni31(dir, lista), uni32(dir, lista), uni33(dir, lista), uni34(dir, lista), uni35(dir, lista, m, c.primeros), uni36(dir, lista),
    uni39(dir, m), uni40(dir, lista), uni43(m), uni44(m),
  ]
}
