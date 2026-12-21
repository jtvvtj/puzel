/**
 * Lee lo que dicen las herramientas (Lizard, jscpd, ESLint, Ruff) y lo pasa a problemas en palabras simples. Todo
 * aquí es puro: recibe el texto que escribió la herramienta y la lista de archivos que se revisan.
 */
import { isAbsolute, relative, sep } from 'node:path'
import { t } from '../idioma'
import { esPantalla } from './cuales'
import type { Hallazgo } from './tipos'

/** Ruta como la usa Puzel (relativa a la app, con «/»), o null si queda fuera de la app. */
export function rutaDe(dir: string, p: string): string | null {
  const r = (isAbsolute(p) ? relative(dir, p) : p).split(sep).join('/').replace(/^(\.\/)+/, '')
  return !r || r.startsWith('../') || r === '..' || isAbsolute(r) ? null : r
}

/** CSV simple con comillas dobles (lo que escribe Lizard). */
export function leerCsv(texto: string): string[][] {
  const filas: string[][] = []
  let fila: string[] = []
  let campo = ''
  let comillas = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') (campo += '"'), i++
      else if (c === '"') comillas = false
      else campo += c
    } else if (c === '"') comillas = true
    else if (c === ',') fila.push(campo), (campo = '')
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++
      fila.push(campo), filas.push(fila), (fila = []), (campo = '')
    } else campo += c
  }
  if (campo || fila.length) fila.push(campo), filas.push(fila)
  return filas.filter((f) => f.length > 1 || f[0])
}

const nombreDe = (f: string) => (!f || f === '(anonymous)' || f === '<lambda>' ? t('partir-limpio.medir.funcion_sin_nombre') : `«${f}»`)

export interface LimitesLizard { largo: number; largoPantallas: number; caminos: number; datos: number }
/** Lizard --csv: NLOC, CCN, token, PARAM, length, location, file, function, long_name, start, end. */
export function leerLizard(csv: string, dir: string, revisar: Set<string>, lim: LimitesLizard): Hallazgo[] {
  const out: Hallazgo[] = []
  for (const f of leerCsv(csv)) {
    if (f.length < 11) continue
    const [nloc, ccn, , param] = f.slice(0, 4).map(Number) as [number, number, number, number]
    const archivo = rutaDe(dir, f[6]!)
    if (!archivo || !revisar.has(archivo) || !Number.isFinite(nloc)) continue
    const linea = Number(f[9]) || 1
    const quien = nombreDe(f[7]!)
    const tope = esPantalla(archivo) ? lim.largoPantallas : lim.largo
    if (nloc > tope) out.push({ regla: 'funciones-cortas', archivo, linea, explicacion: t('partir-limpio.medir.funciones_largas', { quien, n: nloc, tope }) })
    if (ccn > lim.caminos) out.push({ regla: 'pocos-caminos', archivo, linea, explicacion: t('partir-limpio.medir.caminos', { quien, n: ccn, tope: lim.caminos }) })
    if (param > lim.datos) out.push({ regla: 'pocos-datos-de-entrada', archivo, linea, explicacion: t('partir-limpio.medir.datos_entrada', { quien, n: param, tope: lim.datos }) })
  }
  return out
}

interface Lado { name: string; start: number; end: number; startLoc?: { line: number }; endLoc?: { line: number } }
/** jscpd -r json: cada par de trozos iguales es un problema en el archivo revisado. */
export function leerCopias(json: string, dir: string, revisar: Set<string>): Hallazgo[] {
  const d = JSON.parse(json) as { duplicates?: { lines: number; firstFile: Lado; secondFile: Lado }[] }
  const out: Hallazgo[] = []
  for (const c of d.duplicates ?? []) {
    const a = rutaDe(dir, c.firstFile.name)
    const b = rutaDe(dir, c.secondFile.name)
    const [aqui, alla, otro] = b && revisar.has(b) ? [c.secondFile, c.firstFile, a] : a && revisar.has(a) ? [c.firstFile, c.secondFile, b] : []
    if (!aqui || !alla) continue
    const archivo = rutaDe(dir, aqui.name)!
    const desde = aqui.startLoc?.line ?? aqui.start
    const hasta = aqui.endLoc?.line ?? aqui.end
    const linea = alla.startLoc?.line ?? alla.start
    const donde = otro === archivo ? t('partir-limpio.medir.copias.mismo_archivo', { linea }) : t('partir-limpio.medir.copias.otro_archivo', { otro: otro ?? t('partir-limpio.medir.copias.otro'), linea })
    out.push({ regla: 'sin-copiar-pegar', archivo, linea: desde, explicacion: t('partir-limpio.medir.copias', { n: c.lines, desde, hasta, donde }) })
  }
  return out
}

interface Muerto { category: string; path: string; name?: string; confidence?: number; start?: { line: number } }
/** jscpd --dead-code: archivos, exportaciones y nombres que nadie usa. Solo lo seguro (confianza 80 o más). */
export function leerSinUsar(json: string, dir: string, revisar: Set<string>, confianza = 80): Hallazgo[] {
  const d = JSON.parse(json) as { findings?: Muerto[] }
  const out: Hallazgo[] = []
  for (const m of d.findings ?? []) {
    const archivo = rutaDe(dir, m.path)
    if (!archivo || !revisar.has(archivo) || (m.confidence ?? 0) < confianza) continue
    const n = m.name ? `«${m.name}»` : t('partir-limpio.medir.sin_usar.esto')
    const explicacion =
      m.category === 'unused-file' ? t('partir-limpio.medir.sin_usar.archivo')
      : m.category === 'unused-export' ? t('partir-limpio.medir.sin_usar.exporta', { nombre: n })
      : m.category === 'unused-symbol' ? t('partir-limpio.medir.sin_usar.simbolo', { nombre: n })
      : m.category === 'unused-import' ? t('partir-limpio.medir.sin_usar.importa', { nombre: n })
      : null
    if (explicacion) out.push({ regla: 'sin-codigo-sin-usar', archivo, linea: m.start?.line || 1, explicacion })
  }
  return out
}

const comillado = (msg: string) => /['`"«]([^'`"»]+)['`"»]/.exec(msg)?.[1]
const ESLINT: Record<string, { regla: string; dice: (msg: string) => string }> = {
  '@typescript-eslint/no-unused-vars': { regla: 'sin-codigo-sin-usar', dice: (m) => t('partir-limpio.medir.sin_usar.simbolo', { nombre: `«${comillado(m) ?? '?'}»` }) },
  'no-unused-vars': { regla: 'sin-codigo-sin-usar', dice: (m) => t('partir-limpio.medir.sin_usar.simbolo', { nombre: `«${comillado(m) ?? '?'}»` }) },
  'no-unreachable': { regla: 'sin-codigo-sin-usar', dice: () => t('partir-limpio.medir.eslint.no_reachable') },
  'max-depth': { regla: 'poca-sangria', dice: (m) => t('partir-limpio.medir.eslint.poca_sangria', { niveles: /\((\d+)\)/.exec(m)?.[1] ?? 'demasiados' }) },
  eqeqeq: { regla: 'comparar-exacto', dice: () => t('partir-limpio.medir.eslint.comparar_exacto') },
  'no-empty': { regla: 'no-esconder-errores', dice: () => t('partir-limpio.medir.eslint.no_esconder') },
  '@typescript-eslint/no-explicit-any': { regla: 'tipos-concretos', dice: () => t('partir-limpio.medir.eslint.tipos_concretos') },
}
export const REGLAS_ESLINT = Object.keys(ESLINT)
/** eslint -f json */
export function leerEslint(json: string, dir: string, revisar: Set<string>): Hallazgo[] {
  const d = JSON.parse(json) as { filePath: string; messages: { ruleId: string | null; message: string; line?: number }[] }[]
  const out: Hallazgo[] = []
  for (const f of d) {
    const archivo = rutaDe(dir, f.filePath)
    if (!archivo || !revisar.has(archivo)) continue
    for (const m of f.messages) {
      const r = m.ruleId ? ESLINT[m.ruleId] : undefined
      if (r) out.push({ regla: r.regla, archivo, linea: m.line ?? 1, explicacion: r.dice(m.message) })
    }
  }
  return out
}

const RUFF: Record<string, { regla: string; dice: (msg: string) => string }> = {
  F401: { regla: 'sin-codigo-sin-usar', dice: (m) => t('partir-limpio.medir.sin_usar.importa', { nombre: `«${comillado(m) ?? '?'}»` }) },
  F811: { regla: 'sin-codigo-sin-usar', dice: (m) => t('partir-limpio.medir.ruff.no_redefinida', { nombre: `«${comillado(m) ?? '?'}»` }) },
  F841: { regla: 'sin-codigo-sin-usar', dice: (m) => t('partir-limpio.medir.sin_usar.simbolo', { nombre: `«${comillado(m) ?? '?'}»` }) },
  E711: { regla: 'comparar-exacto', dice: () => t('partir-limpio.medir.ruff.comparar_none') },
  E712: { regla: 'comparar-exacto', dice: () => t('partir-limpio.medir.ruff.comparar_true') },
  E722: { regla: 'no-esconder-errores', dice: () => t('partir-limpio.medir.ruff.except_amplio') },
  S110: { regla: 'no-esconder-errores', dice: () => t('partir-limpio.medir.ruff.except_vacio') },
  B006: { regla: 'sin-valores-compartidos', dice: () => t('partir-limpio.medir.ruff.valor_compartido') },
  PLR1702: { regla: 'poca-sangria', dice: (m) => t('partir-limpio.medir.eslint.poca_sangria', { niveles: /\((\d+)/.exec(m)?.[1] ?? 'demasiados' }) },
}
export const REGLAS_RUFF = Object.keys(RUFF)
/** ruff check --output-format json */
export function leerRuff(json: string, dir: string, revisar: Set<string>): Hallazgo[] {
  const d = JSON.parse(json) as { code: string | null; filename: string; message: string; location?: { row: number } }[]
  const out: Hallazgo[] = []
  for (const m of d) {
    const archivo = rutaDe(dir, m.filename)
    const r = m.code ? RUFF[m.code] : undefined
    if (r && archivo && revisar.has(archivo)) out.push({ regla: r.regla, archivo, linea: m.location?.row ?? 1, explicacion: r.dice(m.message) })
  }
  return out
}

/** Archivos con más renglones con algo escrito que el límite. */
export function archivosGrandes(textos: { archivo: string; texto: string }[], limite: number): Hallazgo[] {
  return textos.flatMap(({ archivo, texto }) => {
    const n = texto.split('\n').filter((l) => l.trim()).length
    return n > limite ? [{ regla: 'archivos-medianos', archivo, linea: 1, explicacion: t('partir-limpio.medir.archivo_grande', { n, limite }) }] : []
  })
}

/** Sin repetidos (dos herramientas pueden ver lo mismo), en orden de archivo y renglón. */
export function sinRepetir<T extends Hallazgo>(xs: T[]): T[] {
  const vistos = new Set<string>()
  return xs
    .filter((x) => {
      const k = `${x.regla}\0${x.archivo}\0${x.linea}`
      return !vistos.has(k) && vistos.add(k)
    })
    .sort((a, b) => a.archivo.localeCompare(b.archivo) || a.linea - b.linea || a.regla.localeCompare(b.regla))
}
