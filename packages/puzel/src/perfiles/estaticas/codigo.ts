/**
 * Leer el código de una carpeta sin correr nada: archivos por extensión, comentarios fuera (sin mover los renglones),
 * búsquedas con expresiones regulares y cuerpos de funciones. Cada ayudante es chico y aislado para que después se
 * pueda cambiar por ast-grep sin tocar las reglas.
 */
import { lstatSync } from 'node:fs'
import { join } from 'node:path'
import { leer, listar } from '../detectar'
import type { EstadoPerfil, ReglaPerfil } from '../tipos'
import { t as tr } from '../../idioma'

export type Meta = Record<string, { regla: string; porque: string; enlace: string }>
/** Arma el constructor de reglas de un perfil a partir de su tabla de textos. */
export const constructor =
  (meta: Meta) =>
  (id: string, estado: EstadoPerfil, detalle: string, donde?: string[]): ReglaPerfil => ({ id, ...meta[id]!, estado, detalle, ...(donde?.length ? { donde: [...new Set(donde)].slice(0, 20) } : {}) })

export type Estilo = 'c' | 'py' | 'sh'
export interface Fuente {
  archivo: string
  texto: string
  /** El mismo texto sin comentarios (los comentarios quedan como espacios y los renglones no se mueven). */
  limpio: string
}
export interface Visto {
  archivo: string
  linea: number
  texto: string
}

const ESTILO: Record<string, Estilo> = { c: 'c', h: 'c', cc: 'c', cpp: 'c', cxx: 'c', hpp: 'c', hh: 'c', ino: 'c', js: 'c', mjs: 'c', cjs: 'c', jsx: 'c', ts: 'c', tsx: 'c', mts: 'c', cts: 'c', java: 'c', kt: 'c', cs: 'c', go: 'c', rs: 'c', php: 'c', swift: 'c', dart: 'c', py: 'py', gd: 'py', rb: 'sh', sh: 'sh', yaml: 'sh', yml: 'sh', toml: 'sh', ini: 'sh', conf: 'sh', cfg: 'sh', lua: 'c' }
export const extension = (f: string) => f.slice(f.lastIndexOf('.') + 1).toLowerCase()

/** Saca comentarios respetando los textos entre comillas. Lua usa «--», PHP también «#». */
export function sinComentarios(t: string, estilo: Estilo, lua = false): string {
  const out = t.split('')
  let i = 0
  const blanco = (a: number, b: number) => {
    for (let k = a; k < b && k < out.length; k++) if (out[k] !== '\n') out[k] = ' '
  }
  while (i < t.length) {
    const c = t[i]!
    if (estilo === 'py' && (t.startsWith('"""', i) || t.startsWith("'''", i))) {
      const fin = t.indexOf(t.slice(i, i + 3), i + 3)
      i = fin < 0 ? t.length : fin + 3
      continue
    }
    if (c === '"' || c === "'" || (c === '`' && estilo === 'c')) {
      let k = i + 1
      while (k < t.length && t[k] !== c && !(t[k] === '\n' && c !== '`')) k += t[k] === '\\' ? 2 : 1
      i = k + 1
      continue
    }
    if (estilo === 'c' && !lua && t.startsWith('//', i)) {
      const fin = t.indexOf('\n', i)
      blanco(i, fin < 0 ? t.length : fin)
      i = fin < 0 ? t.length : fin
      continue
    }
    if (estilo === 'c' && !lua && t.startsWith('/*', i)) {
      const fin = t.indexOf('*/', i + 2)
      const f = fin < 0 ? t.length : fin + 2
      blanco(i, f)
      i = f
      continue
    }
    if ((lua && t.startsWith('--', i)) || ((estilo === 'py' || estilo === 'sh') && c === '#' && (i === 0 || /\s/.test(t[i - 1]!)))) {
      const fin = t.indexOf('\n', i)
      blanco(i, fin < 0 ? t.length : fin)
      i = fin < 0 ? t.length : fin
      continue
    }
    i++
  }
  return out.join('')
}

/** Los archivos de la carpeta cuyo nombre cumple `re`, leídos (máx. `tope` archivos de hasta 512 KB). */
export function fuentes(dir: string, re: RegExp, lista = listar(dir), tope = 3000): Fuente[] {
  const fuera: Fuente[] = []
  for (const archivo of lista) {
    if (fuera.length >= tope) break
    if (!re.test(archivo)) continue
    const texto = leer(dir, archivo, 512 * 1024)
    if (texto == null || texto.includes('\0')) continue
    const ext = extension(archivo)
    const estilo = ESTILO[ext] ?? 'sh'
    fuera.push({ archivo, texto, limpio: /\.(md|txt|json|csv|po|tres|tscn|godot|import|cfg)$/i.test(archivo) && ext !== 'cfg' ? texto : sinComentarios(texto, estilo, ext === 'lua') })
  }
  return fuera
}

export const lineaDe = (t: string, idx: number) => {
  let n = 1
  for (let k = 0; k < idx && k < t.length; k++) if (t.charCodeAt(k) === 10) n++
  return n
}
const global = (re: RegExp) => (re.flags.includes('g') ? re : new RegExp(re.source, `${re.flags}g`))

/** Dónde aparece `re` (en el texto sin comentarios, salvo que se pida el original). */
export function buscar(fs: Fuente[], re: RegExp, original = false): Visto[] {
  const fuera: Visto[] = []
  for (const f of fs) {
    const t = original ? f.texto : f.limpio
    for (const m of t.matchAll(global(re))) fuera.push({ archivo: f.archivo, linea: lineaDe(t, m.index!), texto: m[0] })
  }
  return fuera
}
export const hay = (fs: Fuente[], re: RegExp, original = false) => fs.some((f) => (original ? f.texto : f.limpio).search(re) >= 0)
export const lugar = (v: Visto) => tr('motor-barrido.lugar.renglon', { archivo: v.archivo, linea: v.linea })

/** Desde `desde`, el bloque entre la primera «{» y su «}» (en texto sin comentarios). */
export function bloqueLlaves(t: string, desde: number): { inicio: number; fin: number } | null {
  const a = t.indexOf('{', desde)
  if (a < 0) return null
  let n = 0
  for (let k = a; k < t.length; k++) {
    const c = t[k]
    if (c === '"' || c === "'") {
      let j = k + 1
      while (j < t.length && t[j] !== c && t[j] !== '\n') j += t[j] === '\\' ? 2 : 1
      k = j
      continue
    }
    if (c === '{') n++
    else if (c === '}' && --n === 0) return { inicio: a, fin: k + 1 }
  }
  return null
}

export interface Funcion {
  nombre: string
  archivo: string
  linea: number
  /** Lo que va antes del nombre (tipo, IRAM_ATTR, static…). */
  antes: string
  cuerpo: string
}
const NO_FUNC = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'sizeof', 'else', 'do', 'defined'])
/** Funciones de C/C++/JS/TS con su cuerpo: `tipo nombre(args) {`. También ISR(VECTOR) de AVR. */
export function funcionesC(fs: Fuente[]): Funcion[] {
  const fuera: Funcion[] = []
  const re = /(^|[;}\n])([ \t]*(?:[\w:*&<>,]+[ \t*&]+)*)([A-Za-z_]\w*)[ \t]*\(([^;{}()]*(?:\([^()]*\)[^;{}()]*)*)\)[ \t]*(?:const[ \t]*)?(?:->[ \t]*[\w:<>]+[ \t]*)?\{/g
  for (const f of fs) {
    for (const m of f.limpio.matchAll(re)) {
      const nombre = m[3]!
      if (NO_FUNC.has(nombre)) continue
      const b = bloqueLlaves(f.limpio, m.index! + m[0].length - 1)
      if (!b) continue
      fuera.push({ nombre, archivo: f.archivo, linea: lineaDe(f.limpio, m.index! + m[1]!.length), antes: m[2]!.trim(), cuerpo: f.limpio.slice(b.inicio, b.fin) })
    }
  }
  return fuera
}

/** Funciones de Python o GDScript (`def x(`/`func x(`) con su cuerpo, por sangría. */
export function funcionesPy(fs: Fuente[]): Funcion[] {
  const fuera: Funcion[] = []
  for (const f of fs) {
    const ls = f.limpio.split('\n')
    ls.forEach((l, i) => {
      const m = /^(\s*)(?:async\s+)?(?:static\s+)?(def|func)\s+(\w+)\s*\(/.exec(l)
      if (!m) return
      const sangria = m[1]!.length
      let k = i + 1
      while (k < ls.length && (!ls[k]!.trim() || ls[k]!.search(/\S/) > sangria)) k++
      fuera.push({ nombre: m[3]!, archivo: f.archivo, linea: i + 1, antes: ls[i - 1]?.trim() ?? '', cuerpo: ls.slice(i, k).join('\n') })
    })
  }
  return fuera
}

/** El bloque con sangría que empieza en el renglón `i` (0-based) de un texto tipo Python. */
export function bloqueSangria(t: string, i: number): string {
  const ls = t.split('\n')
  const s = ls[i]!.search(/\S/)
  let k = i + 1
  while (k < ls.length && (!ls[k]!.trim() || ls[k]!.search(/\S/) > s)) k++
  return ls.slice(i, k).join('\n')
}

/** Primeros bytes de un archivo (para tamaños de imagen, cabeceras de WAV, ELF/PE). */
export { leer, listar }
export function tamano(dir: string, rel: string): number {
  try {
    const s = lstatSync(join(dir, rel))
    return s.isFile() ? s.size : 0
  } catch {
    return 0
  }
}
export function modo(dir: string, rel: string): number {
  try {
    return lstatSync(join(dir, rel)).mode
  } catch {
    return 0
  }
}
