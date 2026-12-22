/**
 * Las filas de la vista «Control de código fuente», como el árbol de VS Code (scm/scmViewPane.ts): grupos (merge,
 * índice, cambios), y debajo sus archivos en lista (ordenados por ruta, nombre o estado) o en árbol (carpetas primero,
 * carpetas de un solo hijo compactadas «a/b», `scm.compactFolders`). Sin pantalla, para poder probarlo.
 */
import type { Cambio, Grupo } from './tipos'

/** Los grupos que se ven: «sinSeguir» va dentro de «Cambios» (git.untrackedChanges = "mixed"). */
export type GrupoVista = 'merge' | 'indice' | 'cambios'
export type Modo = 'lista' | 'arbol'
export type Orden = 'nombre' | 'ruta' | 'estado'
export type Fila =
  | { tipo: 'grupo'; clave: string; grupo: GrupoVista; n: number; nivel: 1; abierta: boolean; recursos: Cambio[] }
  | { tipo: 'carpeta'; clave: string; grupo: GrupoVista; ruta: string; nombre: string; nivel: number; abierta: boolean; recursos: Cambio[]; letra: Cambio['letra'] | null }
  | { tipo: 'archivo'; clave: string; grupo: GrupoVista; cambio: Cambio; nivel: number }

export const nombreDe = (r: string) => r.slice(r.lastIndexOf('/') + 1)
export const carpetaDe = (r: string) => (r.includes('/') ? r.slice(0, r.lastIndexOf('/')) : '')
const comparar = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare
/** compareFileNames / comparePaths de VS Code (base/common/comparers.ts), con números naturales. */
export const compararNombres = (a: string, b: string) => comparar(a, b) || (a < b ? -1 : a > b ? 1 : 0)
export function compararRutas(a: string, b: string) {
  const x = a.split('/')
  const y = b.split('/')
  for (let i = 0; ; i++) {
    // como VS Code: en la lista, un archivo va antes que las carpetas de su mismo nivel (en árbol, las carpetas primero)
    const ultX = i === x.length - 1
    const ultY = i === y.length - 1
    if (ultX && ultY) return compararNombres(x[i]!, y[i]!)
    if (ultX !== ultY) return ultX ? -1 : 1
    const p = x[i]!.toLowerCase()
    const q = y[i]!.toLowerCase()
    if (p !== q) return p < q ? -1 : 1
  }
}

export const claveGrupo = (g: GrupoVista) => `g:${g}`
export const claveArchivo = (g: GrupoVista, ruta: string) => `f:${g}:${ruta}`
export const claveCarpeta = (g: GrupoVista, ruta: string) => `d:${g}:${ruta}`

export interface Opciones {
  modo: Modo
  orden: Orden
  verInternos: boolean
  /** claves de grupos y carpetas plegados */
  plegadas: ReadonlySet<string>
  /** el texto de cada estado (para «ordenar por estado», que en VS Code compara el tooltip) */
  textoEstado?: (c: Cambio) => string
}

/** Los archivos de cada grupo visible, ya sin internos si no se piden. */
export function gruposVisibles(grupos: Record<Grupo, Cambio[]>, verInternos: boolean): { grupo: GrupoVista; recursos: Cambio[] }[] {
  const f = (xs: Cambio[]) => (verInternos ? xs : xs.filter((c) => !c.interno))
  const out: { grupo: GrupoVista; recursos: Cambio[] }[] = []
  // merge e índice se esconden vacíos (hideWhenEmpty); «Cambios» siempre se ve
  if (f(grupos.merge).length) out.push({ grupo: 'merge', recursos: f(grupos.merge) })
  if (f(grupos.indice).length) out.push({ grupo: 'indice', recursos: f(grupos.indice) })
  out.push({ grupo: 'cambios', recursos: f([...grupos.arbol, ...grupos.sinSeguir]) })
  return out
}

function ordenarLista(xs: Cambio[], o: Opciones): Cambio[] {
  const ys = [...xs]
  if (o.orden === 'nombre') return ys.sort((a, b) => compararNombres(nombreDe(a.ruta), nombreDe(b.ruta)) || compararRutas(a.ruta, b.ruta))
  if (o.orden === 'estado') {
    const te = o.textoEstado ?? ((c: Cambio) => c.estado)
    return ys.sort((a, b) => (te(a) !== te(b) ? (te(a) < te(b) ? -1 : 1) : compararRutas(a.ruta, b.ruta)))
  }
  return ys.sort((a, b) => compararRutas(a.ruta, b.ruta))
}

interface Nodo { nombre: string; ruta: string; hijos: Map<string, Nodo>; archivo: Cambio | null }
function armarArbol(xs: Cambio[]): Nodo {
  const raiz: Nodo = { nombre: '', ruta: '', hijos: new Map(), archivo: null }
  for (const c of xs) {
    const partes = c.ruta.split('/')
    let n = raiz
    partes.forEach((p, i) => {
      const ruta = partes.slice(0, i + 1).join('/')
      const hoja = i === partes.length - 1
      const k = hoja ? `f:${p}` : `d:${p}`
      let h = n.hijos.get(k)
      if (!h) n.hijos.set(k, (h = { nombre: p, ruta, hijos: new Map(), archivo: hoja ? c : null }))
      n = h
    })
  }
  return raiz
}
const recursosDe = (n: Nodo): Cambio[] => (n.archivo ? [n.archivo] : [...n.hijos.values()].flatMap(recursosDe))
/** La letra que muestra una carpeta: la de sus hijos, salvo borrados (VS Code `propagate`); si hay varias, la más seria. */
const PRIORIDAD: Cambio['letra'][] = ['!', 'D', 'M', 'T', 'R', 'C', 'A', 'U', 'I']
function letraCarpeta(xs: Cambio[]): Cambio['letra'] | null {
  const ls = new Set(xs.filter((c) => c.estado !== 'DELETED' && c.estado !== 'INDEX_DELETED').map((c) => c.letra))
  return PRIORIDAD.find((l) => ls.has(l)) ?? null
}

/** Las filas visibles, de arriba abajo. */
export function filas(grupos: Record<Grupo, Cambio[]>, o: Opciones): Fila[] {
  const out: Fila[] = []
  for (const { grupo, recursos } of gruposVisibles(grupos, o.verInternos)) {
    const kg = claveGrupo(grupo)
    const abierta = !o.plegadas.has(kg)
    out.push({ tipo: 'grupo', clave: kg, grupo, n: recursos.length, nivel: 1, abierta, recursos })
    if (!abierta) continue
    if (o.modo === 'lista') {
      for (const c of ordenarLista(recursos, o)) out.push({ tipo: 'archivo', clave: claveArchivo(grupo, c.ruta), grupo, cambio: c, nivel: 2 })
      continue
    }
    const recorrer = (n: Nodo, nivel: number) => {
      const hijos = [...n.hijos.values()].sort((a, b) => (!!a.archivo !== !!b.archivo ? (a.archivo ? 1 : -1) : compararNombres(a.nombre, b.nombre)))
      for (let h of hijos) {
        if (h.archivo) {
          out.push({ tipo: 'archivo', clave: claveArchivo(grupo, h.archivo.ruta), grupo, cambio: h.archivo, nivel })
          continue
        }
        // carpetas compactas: mientras tenga un solo hijo y sea carpeta, se juntan los nombres
        let nombre = h.nombre
        while (h.hijos.size === 1) {
          const unico = [...h.hijos.values()][0]!
          if (unico.archivo) break
          nombre += `/${unico.nombre}`
          h = unico
        }
        const kc = claveCarpeta(grupo, h.ruta)
        const abiertaC = !o.plegadas.has(kc)
        const rs = recursosDe(h)
        out.push({ tipo: 'carpeta', clave: kc, grupo, ruta: h.ruta, nombre, nivel, abierta: abiertaC, recursos: rs, letra: letraCarpeta(rs) })
        if (abiertaC) recorrer(h, nivel + 1)
      }
    }
    recorrer(armarArbol(recursos), 2)
  }
  return out
}

/** Selección como las listas de VS Code: clic, Ctrl+clic (alterna) y Mayús+clic (rango desde el ancla). */
export function seleccionar(orden: readonly string[], actual: ReadonlySet<string>, ancla: string | null, clave: string, m: { ctrl?: boolean; shift?: boolean }): { sel: Set<string>; ancla: string } {
  if (m.shift && ancla && orden.includes(ancla)) {
    const [a, b] = [orden.indexOf(ancla), orden.indexOf(clave)].sort((x, y) => x - y) as [number, number]
    const rango = orden.slice(a, b + 1)
    return { sel: new Set(m.ctrl ? [...actual, ...rango] : rango), ancla }
  }
  if (m.ctrl) {
    const s = new Set(actual)
    if (s.has(clave)) s.delete(clave)
    else s.add(clave)
    return { sel: s, ancla: clave }
  }
  return { sel: new Set([clave]), ancla: clave }
}

/** Los cambios sobre los que actúa una acción: los seleccionados si la fila tocada está en la selección; si no, esa. */
export function objetivo(fs: readonly Fila[], sel: ReadonlySet<string>, tocada: Fila): Cambio[] {
  const deFila = (f: Fila): Cambio[] => (f.tipo === 'archivo' ? [f.cambio] : f.recursos)
  const xs = sel.has(tocada.clave) ? fs.filter((f) => sel.has(f.clave) && f.grupo === tocada.grupo).flatMap(deFila) : deFila(tocada)
  const vistos = new Set<string>()
  return xs.filter((c) => !vistos.has(c.ruta) && vistos.add(c.ruta))
}
