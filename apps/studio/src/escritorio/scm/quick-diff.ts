/**
 * «Quick Diff» de VS Code (las marcas del margen del editor y el «peek» de cada cambio), sin nada de la pantalla:
 * el cálculo de diferencias por renglón, el modelo con sus dos fuentes y qué marca va en qué renglón.
 *
 * Copiado del código de VS Code (Code - OSS, MIT, © Microsoft):
 * - diferencias: src/vs/editor/common/diff/defaultLinesDiffComputer/ (defaultLinesDiffComputer.ts, lineSequence.ts,
 *   algorithms/dynamicProgrammingDiffing.ts, algorithms/myersDiffAlgorithm.ts, heuristicSequenceOptimizations.ts).
 *   Es la parte por renglones del algoritmo «advanced» (el que usa el Quick Diff); el refinado por caracteres no cambia
 *   qué renglones quedan marcados, así que no se copia.
 * - modelo: src/vs/workbench/contrib/scm/browser/quickDiffModel.ts y common/quickDiff.ts (IChange, getChangeType…).
 * - marcas: src/vs/workbench/contrib/scm/browser/quickDiffDecorator.ts (QuickDiffDecorator.onDidChange).
 * - revertir: extensions/git/src/staging.ts (applyLineChanges) y commands.ts (revertChange).
 *
 * Las dos fuentes son las de la extensión git de VS Code (extensions/git/src/quickDiffProvider.ts):
 * - 'arbol' (principal, «Cambios locales de Git (árbol de trabajo)»): lo que escribes contra el ÍNDICE (lo almacenado
 *   provisionalmente; si no hay nada almacenado, el índice es igual al último commit). Los archivos sin seguir no tienen.
 * - 'indice' (secundaria, «Cambios locales de Git (índice)»): lo que escribes contra el último commit (HEAD), solo si el
 *   archivo tiene algo almacenado. Se pinta más tenue y solo donde no hay un cambio de la principal.
 */

/** Renglones [desde, hasta), contados desde 1, como LineRange de VS Code. */
export interface Renglones { desde: number; hasta: number }
/** Un bloque de diferencia: qué renglones del original pasan a cuáles del modificado (LineRangeMapping). */
export interface Mapeo { original: Renglones; modificado: Renglones }
/**
 * El mismo bloque al estilo viejo de VS Code (IChange): fines inclusivos y 0 cuando el lado está vacío.
 * Agregado: oFin = 0 (oInicio = renglón después del cual se agregó). Borrado: mFin = 0 (mInicio = renglón después del
 * cual se borró; 0 si fue al principio).
 */
export interface Cambio { oInicio: number; oFin: number; mInicio: number; mFin: number }
export type Tipo = 'agregado' | 'modificado' | 'borrado'
export type Fuente = 'arbol' | 'indice'

// ───────────────────────────── diferencias por renglón (DefaultLinesDiffComputer) ─────────────────────────────

/** [inicio, fin) contados desde 0, como OffsetRange. */
interface Tramo { s: number; e: number }
interface Dif { a: Tramo; b: Tramo }
const vacio = (t: Tramo) => t.s === t.e
const mover = (d: Dif, n: number): Dif => ({ a: { s: d.a.s + n, e: d.a.e + n }, b: { s: d.b.s + n, e: d.b.e + n } })
const unir = (x: Dif, y: Dif): Dif => ({ a: { s: Math.min(x.a.s, y.a.s), e: Math.max(x.a.e, y.a.e) }, b: { s: Math.min(x.b.s, y.b.s), e: Math.max(x.b.e, y.b.e) } })

class Secuencia {
  constructor(readonly hash: Int32Array, readonly lineas: string[]) {}
  get length() {
    return this.hash.length
  }
  el(i: number) {
    return this.hash[i]!
  }
  /** LineSequence.getBoundaryScore: mejor cortar donde hay menos sangría. */
  borde(n: number) {
    const antes = n === 0 ? 0 : sangria(this.lineas[n - 1]!)
    const despues = n === this.lineas.length ? 0 : sangria(this.lineas[n]!)
    return 1000 - (antes + despues)
  }
  igualDeVerdad(i: number, j: number) {
    return this.lineas[i] === this.lineas[j]
  }
  texto(t: Tramo) {
    return this.lineas.slice(t.s, t.e).join('\n')
  }
}
function sangria(s: string) {
  let i = 0
  while (i < s.length && (s.charCodeAt(i) === 32 || s.charCodeAt(i) === 9)) i++
  return i
}
const trivial = (a: Secuencia, b: Secuencia): Dif[] => (a.length === 0 && b.length === 0 ? [] : [{ a: { s: 0, e: a.length }, b: { s: 0, e: b.length } }])

/** DynamicProgrammingDiffing.compute, con su puntaje (los renglones iguales largos pesan más; los vacíos casi nada). */
function programacionDinamica(a: Secuencia, b: Secuencia, puntaje: (i: number, j: number) => number, hasta: number): Dif[] | null {
  if (a.length === 0 || b.length === 0) return trivial(a, b)
  const n = a.length
  const m = b.length
  const lcs = new Float64Array(n * m)
  const dir = new Uint8Array(n * m)
  const largo = new Int32Array(n * m)
  for (let s1 = 0; s1 < n; s1++) {
    if ((s1 & 63) === 0 && Date.now() > hasta) return null
    for (let s2 = 0; s2 < m; s2++) {
      const k = s1 * m + s2
      const horizontal = s1 === 0 ? 0 : lcs[k - m]!
      const vertical = s2 === 0 ? 0 : lcs[k - 1]!
      let diagonal: number
      if (a.el(s1) === b.el(s2)) {
        diagonal = s1 === 0 || s2 === 0 ? 0 : lcs[k - m - 1]!
        if (s1 > 0 && s2 > 0 && dir[k - m - 1] === 3) diagonal += largo[k - m - 1]!
        diagonal += puntaje(s1, s2)
      } else diagonal = -1
      const v = Math.max(horizontal, vertical, diagonal)
      if (v === diagonal) {
        largo[k] = (s1 > 0 && s2 > 0 ? largo[k - m - 1]! : 0) + 1
        dir[k] = 3
      } else if (v === horizontal) {
        largo[k] = 0
        dir[k] = 1
      } else {
        largo[k] = 0
        dir[k] = 2
      }
      lcs[k] = v
    }
  }
  const out: Dif[] = []
  let ultA = n
  let ultB = m
  const reportar = (s1: number, s2: number) => {
    if (s1 + 1 !== ultA || s2 + 1 !== ultB) out.push({ a: { s: s1 + 1, e: ultA }, b: { s: s2 + 1, e: ultB } })
    ultA = s1
    ultB = s2
  }
  let s1 = n - 1
  let s2 = m - 1
  while (s1 >= 0 && s2 >= 0) {
    const d = dir[s1 * m + s2]
    if (d === 3) {
      reportar(s1, s2)
      s1--
      s2--
    } else if (d === 1) s1--
    else s2--
  }
  reportar(-1, -1)
  return out.reverse()
}

/** MyersDiffAlgorithm.compute (O(ND)), para archivos grandes. */
function myers(a: Secuencia, b: Secuencia, hasta: number): Dif[] | null {
  if (a.length === 0 || b.length === 0) return trivial(a, b)
  interface Serpiente { prev: Serpiente | null; x: number; y: number; n: number }
  const trasSerpiente = (x: number, y: number) => {
    while (x < a.length && y < b.length && a.el(x) === b.el(y)) (x++, y++)
    return x
  }
  const V = new Map<number, number>()
  const caminos = new Map<number, Serpiente | null>()
  const v0 = trasSerpiente(0, 0)
  V.set(0, v0)
  caminos.set(0, v0 === 0 ? null : { prev: null, x: 0, y: 0, n: v0 })
  let d = 0
  let k = 0
  fuera: while (true) {
    d++
    if ((d & 31) === 0 && Date.now() > hasta) return null
    const abajo = -Math.min(d, b.length + (d % 2))
    const arriba = Math.min(d, a.length + (d % 2))
    for (k = abajo; k <= arriba; k += 2) {
      const xArriba = k === arriba ? -1 : (V.get(k + 1) ?? 0)
      const xIzq = k === abajo ? -1 : (V.get(k - 1) ?? 0) + 1
      const x = Math.min(Math.max(xArriba, xIzq), a.length)
      const y = x - k
      if (x > a.length || y > b.length) continue
      const nx = trasSerpiente(x, y)
      V.set(k, nx)
      const ultimo = x === xArriba ? (caminos.get(k + 1) ?? null) : (caminos.get(k - 1) ?? null)
      caminos.set(k, nx !== x ? { prev: ultimo, x, y, n: nx - x } : ultimo)
      if (V.get(k) === a.length && V.get(k)! - k === b.length) break fuera
    }
  }
  let camino = caminos.get(k) ?? null
  const out: Dif[] = []
  let ultA = a.length
  let ultB = b.length
  while (true) {
    const fx = camino ? camino.x + camino.n : 0
    const fy = camino ? camino.y + camino.n : 0
    if (fx !== ultA || fy !== ultB) out.push({ a: { s: fx, e: ultA }, b: { s: fy, e: ultB } })
    if (!camino) break
    ultA = camino.x
    ultB = camino.y
    camino = camino.prev
  }
  return out.reverse()
}

/** joinSequenceDiffsByShifting. */
function juntarCorriendo(a: Secuencia, b: Secuencia, ds: Dif[]): Dif[] {
  if (ds.length === 0) return ds
  const r: Dif[] = [ds[0]!]
  for (let i = 1; i < ds.length; i++) {
    const prev = r[r.length - 1]!
    let cur = ds[i]!
    if (vacio(cur.a) || vacio(cur.b)) {
      const largo = cur.a.s - prev.a.e
      let d: number
      for (d = 1; d <= largo; d++) if (a.el(cur.a.s - d) !== a.el(cur.a.e - d) || b.el(cur.b.s - d) !== b.el(cur.b.e - d)) break
      d--
      if (d === largo) {
        r[r.length - 1] = { a: { s: prev.a.s, e: cur.a.e - largo }, b: { s: prev.b.s, e: cur.b.e - largo } }
        continue
      }
      cur = mover(cur, -d)
    }
    r.push(cur)
  }
  const r2: Dif[] = []
  for (let i = 0; i < r.length - 1; i++) {
    const sig = r[i + 1]!
    let cur = r[i]!
    if (vacio(cur.a) || vacio(cur.b)) {
      const largo = sig.a.s - cur.a.e
      let d: number
      for (d = 0; d < largo; d++) if (!a.igualDeVerdad(cur.a.s + d, cur.a.e + d) || !b.igualDeVerdad(cur.b.s + d, cur.b.e + d)) break
      if (d === largo) {
        r[i + 1] = { a: { s: cur.a.s + largo, e: sig.a.e }, b: { s: cur.b.s + largo, e: sig.b.e } }
        continue
      }
      if (d > 0) cur = mover(cur, d)
    }
    r2.push(cur)
  }
  if (r.length > 0) r2.push(r[r.length - 1]!)
  return r2
}

/** shiftSequenceDiffs + shiftDiffToBetterPosition: un agregado o borrado puro se corre a donde corta mejor. */
function correrAMejorLugar(a: Secuencia, b: Secuencia, ds: Dif[]): Dif[] {
  const correr = (d: Dif, s1: Secuencia, s2: Secuencia, va: Tramo, vb: Tramo): Dif => {
    const tope = 100
    let antes = 1
    while (d.a.s - antes >= va.s && d.b.s - antes >= vb.s && s2.igualDeVerdad(d.b.s - antes, d.b.e - antes) && antes < tope) antes++
    antes--
    let despues = 0
    while (d.a.s + despues < va.e && d.b.e + despues < vb.e && s2.igualDeVerdad(d.b.s + despues, d.b.e + despues) && despues < tope) despues++
    if (antes === 0 && despues === 0) return d
    let mejor = 0
    let puntos = -1
    for (let delta = -antes; delta <= despues; delta++) {
      const p = s1.borde(d.a.s + delta) + s2.borde(d.b.s + delta) + s2.borde(d.b.e + delta)
      if (p > puntos) {
        puntos = p
        mejor = delta
      }
    }
    return mover(d, mejor)
  }
  const girar = (d: Dif): Dif => ({ a: d.b, b: d.a })
  for (let i = 0; i < ds.length; i++) {
    const prev = i > 0 ? ds[i - 1] : undefined
    const d = ds[i]!
    const sig = i + 1 < ds.length ? ds[i + 1] : undefined
    const va: Tramo = { s: prev ? prev.a.e + 1 : 0, e: sig ? sig.a.s - 1 : a.length }
    const vb: Tramo = { s: prev ? prev.b.e + 1 : 0, e: sig ? sig.b.s - 1 : b.length }
    if (vacio(d.a)) ds[i] = correr(d, a, b, va, vb)
    else if (vacio(d.b)) ds[i] = girar(correr(girar(d), b, a, vb, va))
  }
  return ds
}

/** removeVeryShortMatchingLinesBetweenDiffs: dos bloques separados por casi nada (≤ 4 letras) se juntan. */
function juntarCasiPegados(a: Secuencia, ds: Dif[]): Dif[] {
  if (ds.length === 0) return ds
  let r = ds
  let vuelta = 0
  let otra: boolean
  do {
    otra = false
    const out: Dif[] = [r[0]!]
    for (let i = 1; i < r.length; i++) {
      const cur = r[i]!
      const ult = out[out.length - 1]!
      const entre = a.texto({ s: ult.a.e, e: cur.a.s }).replace(/\s/g, '')
      if (entre.length <= 4 && (ult.a.e - ult.a.s + (ult.b.e - ult.b.s) > 5 || cur.a.e - cur.a.s + (cur.b.e - cur.b.s) > 5)) {
        otra = true
        out[out.length - 1] = unir(ult, cur)
      } else out.push(cur)
    }
    r = out
  } while (vuelta++ < 10 && otra)
  return r
}

/** Los renglones de un texto, como los cuenta el editor (un texto que termina en \n tiene un último renglón vacío). */
export const renglones = (s: string) => s.replace(/\r\n?/g, '\n').split('\n')

/**
 * Diferencias por renglón entre dos textos, como `DefaultLinesDiffComputer.computeDiff` de VS Code con
 * ignoreTrimWhitespace = false (lo que usa el Quick Diff por defecto). `tiempo`: como maxComputationTimeMs (1000 ms);
 * si se pasa, todo el archivo cuenta como un solo cambio, igual que VS Code.
 */
export function diferenciasPorRenglon(original: string[], modificado: string[], tiempo = 1000): Mapeo[] {
  if (original.length <= 1 && original.length === modificado.length && original[0] === modificado[0]) return []
  if ((original.length === 1 && original[0]!.length === 0) || (modificado.length === 1 && modificado[0]!.length === 0))
    return [{ original: { desde: 1, hasta: original.length + 1 }, modificado: { desde: 1, hasta: modificado.length + 1 } }]
  const hashes = new Map<string, number>()
  const hash = (l: string) => {
    let h = hashes.get(l)
    if (h === undefined) hashes.set(l, (h = hashes.size))
    return h
  }
  const a = new Secuencia(Int32Array.from(original, (l) => hash(l.trim())), original)
  const b = new Secuencia(Int32Array.from(modificado, (l) => hash(l.trim())), modificado)
  const hasta = Date.now() + tiempo
  let ds =
    a.length + b.length < 1700
      ? programacionDinamica(a, b, (i, j) => (original[i] === modificado[j] ? (modificado[j]!.length === 0 ? 0.1 : 1 + Math.log(1 + modificado[j]!.length)) : 0.99), hasta)
      : myers(a, b, hasta)
  if (!ds) return [{ original: { desde: 1, hasta: original.length + 1 }, modificado: { desde: 1, hasta: modificado.length + 1 } }]
  ds = juntarCorriendo(a, b, ds)
  ds = juntarCorriendo(a, b, ds)
  ds = correrAMejorLugar(a, b, ds)
  ds = juntarCasiPegados(a, ds)

  // los bloques, y además los renglones «iguales» que solo cambian en los espacios (VS Code los cuenta como cambio)
  const crudos: Mapeo[] = []
  const espacios = (desdeA: number, desdeB: number, n: number) => {
    for (let i = 0; i < n; i++)
      if (original[desdeA + i] !== modificado[desdeB + i]) crudos.push({ original: { desde: desdeA + i + 1, hasta: desdeA + i + 2 }, modificado: { desde: desdeB + i + 1, hasta: desdeB + i + 2 } })
  }
  let ua = 0
  let ub = 0
  for (const d of ds) {
    espacios(ua, ub, d.a.s - ua)
    ua = d.a.e
    ub = d.b.e
    crudos.push({ original: { desde: d.a.s + 1, hasta: d.a.e + 1 }, modificado: { desde: d.b.s + 1, hasta: d.b.e + 1 } })
  }
  espacios(ua, ub, original.length - ua)
  // lineRangeMappingFromRangeMappings: los que se tocan o se cruzan quedan en uno
  const out: Mapeo[] = []
  for (const m of crudos) {
    const u = out[out.length - 1]
    if (u && (u.original.hasta >= m.original.desde || u.modificado.hasta >= m.modificado.desde))
      out[out.length - 1] = { original: { desde: Math.min(u.original.desde, m.original.desde), hasta: Math.max(u.original.hasta, m.original.hasta) }, modificado: { desde: Math.min(u.modificado.desde, m.modificado.desde), hasta: Math.max(u.modificado.hasta, m.modificado.hasta) } }
    else out.push(m)
  }
  return out
}

/** toLineChanges (diffEditorWidget.ts). */
export function aCambio(m: Mapeo): Cambio {
  const [oInicio, oFin] = m.original.desde === m.original.hasta ? [m.original.desde - 1, 0] : [m.original.desde, m.original.hasta - 1]
  const [mInicio, mFin] = m.modificado.desde === m.modificado.hasta ? [m.modificado.desde - 1, 0] : [m.modificado.desde, m.modificado.hasta - 1]
  return { oInicio, oFin, mInicio, mFin }
}

// ───────────────────────────── utilidades de common/quickDiff.ts ─────────────────────────────

export const tipoDe = (c: Cambio): Tipo => (c.oFin === 0 ? 'agregado' : c.mFin === 0 ? 'borrado' : 'modificado')
export function compararCambios(a: Cambio, b: Cambio) {
  return a.mInicio - b.mInicio || a.mFin - b.mFin || a.oInicio - b.oInicio || a.oFin - b.oFin
}
/** getChangeHeight: cuántos renglones ocupa el cambio en el peek (los quitados más los nuevos). */
export function altoDe(c: Cambio) {
  const mod = c.mFin - c.mInicio + 1
  const ori = c.oFin - c.oInicio + 1
  return c.oFin === 0 ? mod : c.mFin === 0 ? ori : mod + ori
}
/** getModifiedEndLineNumber: el renglón bajo el cual se abre el peek. */
export const finModificado = (c: Cambio) => (c.mFin === 0 ? (c.mInicio === 0 ? 1 : c.mInicio) : c.mFin)
/** lineIntersectsChange. */
export function tocaRenglon(n: number, c: Cambio) {
  if (n === 1 && c.mInicio === 0 && c.mFin === 0) return true
  return n >= c.mInicio && n <= (c.mFin || c.mInicio)
}
const seTocan = (x: Renglones, y: Renglones) => x.desde <= y.hasta && y.desde <= x.hasta
/** rot (base/common/numbers.ts). */
export const rot = (i: number, n: number) => ((i % n) + n) % n

// ───────────────────────────── el modelo (QuickDiffModel) ─────────────────────────────

export interface CambioQD { fuente: Fuente; cambio: Cambio; mapeo: Mapeo }
export interface ModeloQD {
  /** Lo que se navega y se pinta: los de la principal y los de la secundaria que no son el mismo cambio. Ordenados. */
  cambios: CambioQD[]
  /** Índices en `cambios` de cada fuente (quickDiffChanges). */
  porFuente: Map<Fuente, number[]>
  /** Las fuentes que tiene este archivo (quickDiffs), la principal primero. */
  fuentes: Fuente[]
}
/** Los textos contra los que se compara. null = esa fuente no aplica (archivo sin seguir, nada almacenado…). */
export interface Bases { arbol: string | null; indice: string | null }
export const MODELO_VACIO: ModeloQD = { cambios: [], porFuente: new Map(), fuentes: [] }

/** QuickDiffModel.diff: compara el texto con cada fuente y junta los cambios como VS Code. */
export function armarModelo(texto: string, bases: Bases | null): ModeloQD {
  if (!bases) return MODELO_VACIO
  const ahora = renglones(texto)
  const fuentes = (['arbol', 'indice'] as const).filter((f) => bases[f] !== null)
  const originales = new Map(fuentes.map((f) => [f, renglones(bases[f]!)]))
  const cambios: CambioQD[] = []
  for (const f of fuentes) {
    for (const mapeo of diferenciasPorRenglon(originales.get(f)!, ahora)) {
      const c: CambioQD = { fuente: f, cambio: aCambio(mapeo), mapeo }
      // un cambio de la secundaria igual a uno de la principal (mismos renglones y mismo texto original) no se repite
      if (f === 'indice' && originales.has('arbol')) {
        const p = cambios.find((d) => d.fuente === 'arbol' && d.mapeo.modificado.desde === mapeo.modificado.desde && d.mapeo.modificado.hasta === mapeo.modificado.hasta && d.mapeo.original.hasta - d.mapeo.original.desde === mapeo.original.hasta - mapeo.original.desde)
        if (p && textoDe(originales.get('arbol')!, p.mapeo.original) === textoDe(originales.get('indice')!, mapeo.original)) continue
      }
      cambios.push(c)
    }
  }
  cambios.sort((x, y) => compararCambios(x.cambio, y.cambio))
  const porFuente = new Map<Fuente, number[]>()
  cambios.forEach((c, i) => porFuente.set(c.fuente, [...(porFuente.get(c.fuente) ?? []), i]))
  return { cambios, porFuente, fuentes }
}
const textoDe = (ls: string[], r: Renglones) => ls.slice(r.desde - 1, r.hasta - 1).join('\n')

/** findNextClosestChange. */
export function siguienteCercano(m: ModeloQD, renglon: number, incluido = true, fuente?: Fuente | '') {
  for (let i = 0; i < m.cambios.length; i++) {
    const x = m.cambios[i]!
    if (fuente && x.fuente !== fuente) continue
    if (incluido ? finModificado(x.cambio) >= renglon : x.cambio.mInicio > renglon) return i
  }
  return 0
}
/** findPreviousClosestChange. */
export function anteriorCercano(m: ModeloQD, renglon: number, incluido = true, fuente?: Fuente | '') {
  for (let i = m.cambios.length - 1; i >= 0; i--) {
    const x = m.cambios[i]!
    if (fuente && x.fuente !== fuente) continue
    if (incluido ? x.cambio.mInicio <= renglon : finModificado(x.cambio) < renglon) return i
  }
  return m.cambios.length - 1
}
/** Las fuentes que tienen un cambio que toca al de `i` (getQuickDiffsContainingChange): si son dos, el peek muestra el selector. */
export function fuentesConCambio(m: ModeloQD, i: number): Fuente[] {
  const c = m.cambios[i]
  if (!c) return []
  const con = new Set(m.cambios.filter((x) => seTocan(c.mapeo.modificado, x.mapeo.modificado)).map((x) => x.fuente))
  return m.fuentes.filter((f) => con.has(f))
}
/** QuickDiffWidget.switchQuickDiff: al cambiar de fuente en el selector, el cambio de esa fuente más cercano. */
export function cambiarFuente(m: ModeloQD, i: number, fuente: Fuente): number {
  const n = m.cambios.length
  if (!m.cambios[i] || m.cambios[i]!.fuente === fuente) return i
  let mayor = i < n - 1 ? i + 1 : 0
  for (let k = mayor; k !== i; k = k < n - 1 ? k + 1 : 0)
    if (m.cambios[k]!.fuente === fuente) {
      mayor = k
      break
    }
  let menor = i > 0 ? i - 1 : n - 1
  for (let k = menor; k !== i; k = k > 0 ? k - 1 : n - 1)
    if (m.cambios[k]!.fuente === fuente) {
      menor = k
      break
    }
  const fin = m.cambios[i]!.cambio.mFin
  return Math.abs(m.cambios[mayor]!.cambio.mFin - fin) < Math.abs(m.cambios[menor]!.cambio.mFin - fin) ? mayor : menor
}

// ───────────────────────────── las marcas (QuickDiffDecorator.onDidChange) ─────────────────────────────

export interface Marca {
  tipo: Tipo
  secundaria: boolean
  /** renglones que cubre (inclusivo); en un borrado, desde = hasta = el renglón que lleva el triangulito */
  desde: number
  hasta: number
  /** borrado al principio del archivo: el triangulito va arriba del primer renglón */
  arriba?: boolean
}
export function marcasDe(m: ModeloQD): Marca[] {
  const principales = m.cambios.filter((c) => c.fuente === 'arbol')
  const agregadosP = principales.filter((c) => tipoDe(c.cambio) === 'agregado').map((c) => c.mapeo.modificado)
  const otrosP = principales.filter((c) => tipoDe(c.cambio) !== 'agregado')
  const out: Marca[] = []
  for (const c of m.cambios) {
    const tipo = tipoDe(c.cambio)
    const secundaria = c.fuente !== 'arbol'
    const agregadoSec = secundaria && tipo === 'agregado'
    const bloquean = agregadoSec ? otrosP : principales
    if (secundaria && bloquean.some((p) => seTocan(p.mapeo.modificado, c.mapeo.modificado))) continue
    const { mInicio, mFin } = c.cambio
    if (tipo === 'agregado') {
      for (const r of agregadoSec ? restar(c.mapeo.modificado, agregadosP) : [c.mapeo.modificado]) out.push({ tipo, secundaria, desde: r.desde, hasta: r.hasta - 1 })
    } else if (tipo === 'borrado') {
      const arriba = mInicio === 0
      out.push({ tipo, secundaria, desde: arriba ? 1 : mInicio, hasta: arriba ? 1 : mInicio, ...(arriba ? { arriba } : {}) })
    } else out.push({ tipo, secundaria, desde: mInicio, hasta: mFin || mInicio })
  }
  return out
}
/** LineRangeSet.subtractFrom. */
function restar(r: Renglones, quitar: Renglones[]): Renglones[] {
  let partes = [r]
  for (const q of quitar) {
    partes = partes.flatMap((p) => {
      if (q.hasta <= p.desde || q.desde >= p.hasta) return [p]
      return [{ desde: p.desde, hasta: q.desde }, { desde: q.hasta, hasta: p.hasta }].filter((x) => x.hasta > x.desde)
    })
  }
  return partes
}

// ───────────────────────────── revertir y almacenar un cambio ─────────────────────────────

/**
 * «Revertir el cambio»: qué hay que reemplazar en el texto de ahora para que ese cambio vuelva a como estaba en el
 * original (lo mismo que el applyLineChanges de VS Code con todos los demás cambios). Posiciones en caracteres.
 */
export function edicionParaRevertir(ahora: string, original: string, m: Mapeo): { desde: number; hasta: number; texto: string } {
  const L = ahora.split('\n')
  const O = renglones(original)
  const inicio = (n: number) => {
    let p = 0
    for (let i = 0; i < n - 1; i++) p += L[i]!.length + 1
    return p
  }
  const fin = (n: number) => inicio(n) + L[n - 1]!.length
  const antes = O.slice(m.original.desde - 1, m.original.hasta - 1)
  const { desde, hasta } = m.modificado
  if (desde < hasta) {
    if (antes.length) return { desde: inicio(desde), hasta: fin(hasta - 1), texto: antes.join('\n') }
    // se quitan renglones agregados: con su salto de renglón
    if (hasta <= L.length) return { desde: inicio(desde), hasta: inicio(hasta), texto: '' }
    return desde > 1 ? { desde: fin(desde - 1), hasta: fin(hasta - 1), texto: '' } : { desde: 0, hasta: fin(hasta - 1), texto: '' }
  }
  // vuelven renglones borrados antes del renglón `desde`
  if (desde <= L.length) return { desde: inicio(desde), hasta: inicio(desde), texto: antes.join('\n') + '\n' }
  return { desde: fin(L.length), hasta: fin(L.length), texto: '\n' + antes.join('\n') }
}
/** El mismo cambio como lo pide el motor para almacenarlo (`scm/almacenar-bloque`, lado árbol: índice ↔ carpeta). */
export const aBloque = (m: Mapeo) => ({ antesDesde: m.original.desde, antesHasta: m.original.hasta, despuesDesde: m.modificado.desde, despuesHasta: m.modificado.hasta })
/** applyLineChanges sobre renglones: el original con esos cambios puestos (lo que VS Code escribe en el índice al almacenar). */
export function aplicarCambios(original: string, ahora: string, ms: Mapeo[]): string {
  const O = renglones(original)
  const L = renglones(ahora)
  const out: string[] = []
  let i = 1
  for (const m of [...ms].sort((x, y) => x.original.desde - y.original.desde)) {
    out.push(...O.slice(i - 1, m.original.desde - 1), ...L.slice(m.modificado.desde - 1, m.modificado.hasta - 1))
    i = m.original.hasta
  }
  out.push(...O.slice(i - 1))
  return out.join('\n')
}
