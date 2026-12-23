/**
 * Leer la carpeta de una app con cuidado: no sigue enlaces, no sale de la carpeta, no lee `.env` (solo sus ejemplos),
 * con topes de archivos y bytes. Da también la huella (ruta+tamaño+fecha) para la caché, y ayudas para la evidencia.
 */
import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { safeTarget } from '../add'
import type { Evidencia, Origen } from './tipos'

export const SALTAR = /^(node_modules|dist|build|out|coverage|\.next|\.nuxt|\.output|\.svelte-kit|\.turbo|\.vercel|\.netlify|\.git|\.puzel|\.opencode|\.claude|\.terraform|\.serverless|cdk\.out|vendor|venv|\.venv|env|__pycache__|target|\.cache|\.idea|\.vscode|storage|public\/build|tmp|\.expo|Pods)$/
const EXT = /\.(tsx?|jsx?|mjs|cjs|mts|cts|svelte|vue|astro|prisma|tf|hcl|ya?ml|toml|json|jsonc|sql|py|go|rb|php|graphql|gql|conf)$/
const NOMBRE = /^(Dockerfile(\..+)?|.+\.dockerfile|Procfile|Gemfile|Pipfile|Caddyfile|go\.mod|requirements[\w.-]*\.txt|\.env\.(example|ejemplo|sample|template|dist|defaults|local\.example|development\.example|production\.example))$/i
export const MAX_ARCHIVOS = 5000
export const MAX_BYTES = 400_000
export const MAX_TOTAL = 40_000_000

export interface Archivo { ruta: string; texto: string; lineas?: number[] }
export interface Lectura { archivos: Archivo[]; enlaces: string[]; cortado: boolean; huella: string }

/** El archivo se puede leer: código/configuración, nunca un `.env` de verdad ni un lockfile. */
export const seLee = (nombre: string) => (EXT.test(nombre) || NOMBRE.test(nombre)) && !/^\.env$|^\.env\.(local|production|development|test|prod|dev|staging)$/i.test(nombre) && !/(^|[-.])lock(\.|$)|lock\.json$|\.lock$|^package-lock|^yarn\.lock|^pnpm-lock|\.min\.js$|\.map$/i.test(nombre)

export function leerCarpeta(dir: string): Lectura {
  const archivos: Archivo[] = []
  const enlaces: string[] = []
  const h = createHash('sha1')
  let vistos = 0
  let bytes = 0
  let cortado = false
  const ver = (d: string, rel: string, hondo: number) => {
    if (hondo > 14 || cortado) return
    let es
    try {
      es = readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
    } catch {
      return
    }
    for (const e of es) {
      if (vistos >= MAX_ARCHIVOS || bytes >= MAX_TOTAL) {
        cortado = true
        return
      }
      const r = rel ? `${rel}/${e.name}` : e.name
      if (e.isSymbolicLink()) {
        enlaces.push(r)
        continue
      }
      if (e.isDirectory()) {
        // plantillas de un generador (create-x-app/templates, scaffolds): no son la app
        if (!SALTAR.test(e.name) && !SALTAR.test(r) && !(/^templates?$|^boilerplates?$|^scaffolds?$/.test(e.name) && /(^|\/)(create-[\w-]+|[\w-]*(generator|cli|scaffold)[\w-]*)(\/|$)/.test(rel))) ver(join(d, e.name), r, hondo + 1)
      } else if (e.isFile() && seLee(e.name)) {
        vistos++
        try {
          const f = join(d, e.name)
          const st = lstatSync(f)
          if (!st.isFile()) continue
          h.update(`${r}\0${st.size}\0${st.mtimeMs}\n`)
          if (st.size <= MAX_BYTES) {
            bytes += st.size
            archivos.push({ ruta: r, texto: readFileSync(f, 'utf8') })
          }
        } catch {}
      }
    }
  }
  ver(dir, '', 0)
  return { archivos, enlaces, cortado, huella: h.digest('hex').slice(0, 16) }
}

/** Un archivo suelto de la carpeta (sin enlaces, tampoco en las carpetas del camino, ni subir de carpeta), o null. */
export function uno(dir: string, rel: string, max = MAX_BYTES): string | null {
  if (rel.includes('..') || rel.startsWith('/')) return null
  try {
    const f = safeTarget(dir, rel)
    const st = lstatSync(f)
    if (!st.isFile() || st.size > max) return null
    return readFileSync(f, 'utf8')
  } catch {
    return null
  }
}

/** Escribe lo de Puzel en la carpeta de la app. Un `.puzel` que sea un enlace no sirve para pisar archivos de afuera. */
export function escribirEnApp(dir: string, rel: string, texto: string) {
  const f = safeTarget(dir, rel)
  mkdirSync(dirname(f), { recursive: true })
  writeFileSync(safeTarget(dir, rel), texto)
}

// ---------------------------------------------------------------- evidencia
export const lineasDe = (a: Archivo): number[] => {
  if (a.lineas) return a.lineas
  const xs = [0]
  for (let i = 0; i < a.texto.length; i++) if (a.texto.charCodeAt(i) === 10) xs.push(i + 1)
  a.lineas = xs
  return xs
}
/** Línea (1-based) de una posición del texto. */
export function lineaDe(a: Archivo, pos: number): number {
  const xs = lineasDe(a)
  let lo = 0
  let hi = xs.length - 1
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1
    if (xs[m]! <= pos) lo = m
    else hi = m - 1
  }
  return lo + 1
}
export function textoLinea(a: Archivo, linea: number): string {
  const xs = lineasDe(a)
  const ini = xs[linea - 1] ?? 0
  const fin = xs[linea] ?? a.texto.length
  return a.texto.slice(ini, fin).replace(/\r?\n$/, '')
}
/** Tapa lo que podría ser un secreto: claves de servicios conocidos, valores largos de variables con nombre secreto, cuentas de AWS en ARNs, contraseñas en URLs. */
export function tapar(s: string): string {
  return s
    .replace(/\b(sk|rk|pk)_(live|test)_[A-Za-z0-9]{6,}/g, '$1_$2_•••')
    .replace(/\b(AKIA|ASIA)[A-Z0-9]{12,}/g, '$1•••')
    .replace(/-{5}BEGIN [A-Z ]*PRIVATE KEY-{5}(?:\\[nr]|[^"'`\\])*/g, '(llave privada) •••')
    .replace(/\bAIza[A-Za-z0-9_-]{20,}/g, 'AIza•••')
    .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/-]{16,}/g, '$1•••')
    .replace(/\b(re|SG|xox[abeprs]|gh[opsur]|github_pat|glpat|npm|hf|sk-ant|sk-proj|sk-or|whsec|APP_USR|TEST)[-_.][A-Za-z0-9_.-]{10,}/g, '$1_•••')
    .replace(/\bsk-[A-Za-z0-9]{16,}/g, 'sk-•••')
    .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g, 'eyJ•••')
    .replace(/(arn:aws[\w-]*:[\w-]+:[\w-]*:)(\d{12})/g, '$1••••••••••••')
    .replace(/(\w+:\/\/[^:/\s'"@]*:)([^@\s'"]+)@/g, '$1•••@')
    .replace(/((?:secret|password|passwd|pwd|token|api[_-]?key|private[_-]?key|access[_-]?key)\w*["']?\s*[:=]\s*["'`])([^"'`\s]{6,})(["'`])/gi, '$1•••$3')
    .replace(/^(\s*(?:export\s+)?[A-Z0-9_]*(?:SECRET|PASSWORD|TOKEN|KEY|PRIVATE)[A-Z0-9_]*\s*=\s*)(\S{6,})/i, '$1•••')
    // sin comillas y en medio del renglón: `ENV DB_PASSWORD=x` (Dockerfile), `- POSTGRES_PASSWORD=x` y `password: x` (YAML)
    .replace(/((?:^|[\s"'-])[A-Z][A-Z0-9_]*(?:SECRET|PASSWORD|PASSWD|TOKEN|KEY|PRIVATE)[A-Z0-9_]*\s*[=:]\s*)(?!process\.|import\.|os\.|env\b|[${])[^\s"'`\\,;]{6,}/g, '$1•••')
    .replace(/^(\s*(?:-\s+)?[\w.-]*(?:secret|password|passwd|token|api[_-]?key|private[_-]?key|access[_-]?key)[\w-]*:\s+)[^\s"'`(){}[\],;$!&*.•][^\s"'`(){},;]{5,}\s*$/i, '$1•••')
}
export function evidencia(a: Archivo, pos: number, origen?: Origen): Evidencia {
  // las regexps con ^\s* en modo multilínea empiezan en el salto anterior: la evidencia va donde empieza el código
  while (pos < a.texto.length - 1 && /\s/.test(a.texto[pos]!)) pos++
  const linea = lineaDe(a, pos)
  const entera = textoLinea(a, linea)
  // se tapa ANTES de cortar: un secreto partido por el corte ya no se reconocería (de renglones enormes, solo lo de cerca)
  const lejos = Math.max(0, pos - (lineasDe(a)[linea - 1] ?? 0) - 4000)
  const cerca = entera.slice(lejos, lejos + 8000)
  let ex = tapar(cerca).trim()
  if (ex.length > 160) {
    const col = tapar(cerca.slice(0, pos - (lineasDe(a)[linea - 1] ?? 0) - lejos)).trimStart().length
    const ini = Math.max(0, Math.min(col - 40, ex.length - 158))
    ex = `${ini ? '…' : ''}${ex.slice(ini, ini + 158)}${ini + 158 < ex.length ? '…' : ''}`
  }
  return { archivo: a.ruta, linea, extracto: ex, ...(origen ? { origen } : {}) }
}
export const evArchivo = (ruta: string, origen?: Origen): Evidencia => ({ archivo: ruta, linea: 0, extracto: ruta, ...(origen ? { origen } : {}) })
/** Evidencia de la primera coincidencia, o null. */
export function buscar(a: Archivo, re: RegExp, origen?: Origen): Evidencia | null {
  const r = new RegExp(re.source, re.flags.replace('g', ''))
  const m = r.exec(a.texto)
  return m ? evidencia(a, m.index, origen) : null
}
export function todas(a: Archivo, re: RegExp): RegExpMatchArray[] {
  return [...a.texto.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`))]
}
