/**
 * Los carriles del «Gráfico de control de código fuente», copiados tal cual de VS Code (Code - OSS, licencia MIT):
 * src/vs/workbench/contrib/scm/browser/scmHistory.ts → toISCMHistoryItemViewModelArray, addIncomingOutgoingChangesHistoryItems,
 * compareHistoryItemRefs, renderSCMHistoryItemGraph y renderSCMHistoryGraphPlaceholder.
 *
 * Mismo algoritmo, mismos números (filas de 22 px, carriles de 11 px, curvas de 5 px, círculos de 4 px) y mismos colores
 * (los ids `scmGraph.*`, que la pantalla pinta con variables CSS `--vscode-scmGraph-*`). Solo cambian los nombres a español
 * y que el dibujo sale como datos (para React y para las pruebas) en vez de elementos SVG.
 *
 * Copyright (c) Microsoft Corporation. MIT License.
 */

export const ALTO_FILA = 22 // SWIMLANE_HEIGHT
export const ANCHO_CARRIL = 11 // SWIMLANE_WIDTH
const RADIO_CURVA = 5 // SWIMLANE_CURVE_RADIUS
const RADIO_CIRCULO = 4 // CIRCLE_RADIUS
const GROSOR_CIRCULO = 2 // CIRCLE_STROKE_WIDTH

/** Ids de color de VS Code. */
export const COLOR_REF = 'scmGraph.historyItemRefColor' // chartsBlue
export const COLOR_REF_REMOTA = 'scmGraph.historyItemRemoteRefColor' // chartsPurple
export const COLOR_REF_BASE = 'scmGraph.historyItemBaseRefColor' // #EA5C00
/** colorRegistry: los cinco colores que se van turnando. */
export const COLORES = ['scmGraph.foreground1', 'scmGraph.foreground2', 'scmGraph.foreground3', 'scmGraph.foreground4', 'scmGraph.foreground5'] as const
export type ColorId = string

/** SCMIncomingHistoryItemId / SCMOutgoingHistoryItemId */
export const ID_ENTRANTES = 'scm-graph-incoming-changes'
export const ID_SALIENTES = 'scm-graph-outgoing-changes'

/** Los íconos de las refs (extensions/git/src/icons.ts): HEAD → target, rama → git-branch, remota → cloud, etiqueta → tag. */
export type IconoRef = 'target' | 'git-branch' | 'cloud' | 'tag'

/** ISCMHistoryItemRef */
export interface RefHistoria {
  id: string
  nombre: string
  revision?: string
  categoria?: string
  descripcion?: string
  color?: ColorId
  icono?: IconoRef
}
/** ISCMHistoryItem */
export interface ItemHistoria {
  id: string
  padres: string[]
  asunto: string
  mensaje: string
  corto?: string
  autor?: string
  correo?: string
  /** milisegundos (fecha del autor) */
  fecha?: number
  estadisticas?: { archivos: number; mas: number; menos: number }
  refs?: RefHistoria[]
}
/** ISCMHistoryItemGraphNode */
export interface Carril {
  id: string
  color: ColorId
}
export type TipoItem = 'HEAD' | 'node' | 'incoming-changes' | 'outgoing-changes'
/** ISCMHistoryItemViewModel */
export interface ItemVista {
  item: ItemHistoria
  entrada: Carril[]
  salida: Carril[]
  tipo: TipoItem
}

/** rot de base/common/numbers.ts */
const rot = (i: number, m: number) => (m + (i % m)) % m
const copia = (c: Carril): Carril => ({ id: c.id, color: c.color })

function colorDeEtiqueta(item: ItemHistoria, mapa: Map<string, ColorId | undefined>): ColorId | undefined {
  if (item.id === ID_ENTRANTES) return COLOR_REF_REMOTA
  if (item.id === ID_SALIENTES) return COLOR_REF
  for (const ref of item.refs ?? []) {
    const c = mapa.get(ref.id)
    if (c !== undefined) return c
  }
  return undefined
}

/** compareHistoryItemRefs: actual > remota > base > con color > el resto. */
export function compararRefs(a: RefHistoria, b: RefHistoria, actual?: RefHistoria, remota?: RefHistoria, base?: RefHistoria): number {
  const orden = (r: RefHistoria) => (r.id === actual?.id ? 1 : r.id === remota?.id ? 2 : r.id === base?.id ? 3 : r.color !== undefined ? 4 : 99)
  return orden(a) - orden(b)
}

/** getHistoryItemIndex: la columna del círculo. */
export function columnaDe(vm: ItemVista): number {
  const i = vm.entrada.findIndex((n) => n.id === vm.item.id)
  return i !== -1 ? i : vm.entrada.length
}

/**
 * toISCMHistoryItemViewModelArray. `mapa`: id de ref → color (o undefined = toma el color del carril donde está).
 * `entrantes`/`salientes`: agregar los nodos «Cambios entrantes» / «Cambios salientes»; `baseComun`: merge-base de HEAD y su remota.
 */
export function carriles(
  items: ItemHistoria[],
  mapa = new Map<string, ColorId | undefined>(),
  actual?: RefHistoria,
  remota?: RefHistoria,
  base?: RefHistoria,
  entrantes?: boolean,
  salientes?: boolean,
  baseComun?: string,
): ItemVista[] {
  let indiceColor = -1
  const vms: ItemVista[] = []

  for (let index = 0; index < items.length; index++) {
    const item = items[index]!
    const tipo: TipoItem = item.id === actual?.revision ? 'HEAD' : 'node'
    const entrada = (vms.at(-1)?.salida ?? []).map(copia)
    const salida: Carril[] = []
    let primerPadre = false

    // el primer padre sigue en el carril del commit
    if (item.padres.length > 0) {
      for (const nodo of entrada) {
        if (nodo.id === item.id) {
          if (!primerPadre) {
            salida.push({ id: item.padres[0]!, color: colorDeEtiqueta(item, mapa) ?? nodo.color })
            primerPadre = true
          }
          continue
        }
        salida.push(copia(nodo))
      }
    }

    // los padres que faltan, en carriles nuevos a la derecha
    for (let i = primerPadre ? 1 : 0; i < item.padres.length; i++) {
      let color: ColorId | undefined
      if (i === 0) color = colorDeEtiqueta(item, mapa)
      else {
        // si el padre ya tiene carril, su color
        color = salida.find((n) => n.id === item.padres[i])?.color
        if (!color) {
          const padre = items.find((h) => h.id === item.padres[i])
          color = padre ? colorDeEtiqueta(padre, mapa) : undefined
        }
      }
      if (!color) {
        indiceColor = rot(indiceColor + 1, COLORES.length)
        color = COLORES[indiceColor]!
      }
      salida.push({ id: item.padres[i]!, color })
    }

    // colores de las refs
    const refs = (item.refs ?? []).map((ref) => {
      let color = mapa.get(ref.id)
      if (mapa.has(ref.id) && color === undefined) {
        const ie = entrada.findIndex((n) => n.id === item.id)
        const col = ie !== -1 ? ie : entrada.length
        color = col < salida.length ? salida[col]!.color : col < entrada.length ? entrada[col]!.color : COLOR_REF
      }
      return { ...ref, color }
    })
    refs.sort((a, b) => compararRefs(a, b, actual, remota, base))

    vms.push({ item: { ...item, refs }, tipo, entrada, salida })
  }

  agregarEntrantesSalientes(vms, actual, remota, entrantes, salientes, baseComun)
  return vms
}

function findLastIdx<T>(xs: T[], f: (x: T) => boolean) {
  for (let i = xs.length - 1; i >= 0; i--) if (f(xs[i]!)) return i
  return -1
}

/** addIncomingOutgoingChangesHistoryItems. `textos`: «Cambios entrantes» / «Cambios salientes» en el idioma. */
function agregarEntrantesSalientes(vms: ItemVista[], actual?: RefHistoria, remota?: RefHistoria, entrantes?: boolean, salientes?: boolean, baseComun?: string) {
  if (actual?.revision === remota?.revision || !baseComun) return

  // Cambios entrantes
  if (entrantes && remota && remota.revision !== baseComun) {
    const antes = findLastIdx(vms, (vm) => vm.salida.some((n) => n.id === baseComun))
    const despues = vms.findIndex((vm) => vm.item.id === baseComun)
    if (antes !== -1 && despues !== -1) {
      // si lo entrante ya se fusionó, no se muestra (microsoft/vscode#276064)
      const yaFusionado = vms[antes]!.item.padres.length === 2 && vms[antes]!.item.padres.includes(baseComun)
      if (!yaFusionado) {
        const cambiar = (n: Carril) => (n.id === baseComun && n.color === COLOR_REF_REMOTA ? { ...n, id: ID_ENTRANTES } : n)
        vms[antes] = { ...vms[antes]!, entrada: vms[antes]!.entrada.map(cambiar), salida: vms[antes]!.salida.map(cambiar) }
        const entrada = vms[antes]!.salida.map(copia)
        const salida = vms[despues]!.entrada.map(copia)
        const largo = vms[0]!.item.corto?.length ?? 0
        vms.splice(despues, 0, {
          item: { id: ID_ENTRANTES, corto: '0'.repeat(largo), padres: [baseComun], autor: remota.nombre, asunto: '', mensaje: '' },
          tipo: 'incoming-changes',
          entrada,
          salida,
        })
      }
    }
  }

  // Cambios salientes
  if (salientes && actual?.revision && actual.revision !== baseComun) {
    const i = vms.findIndex((vm) => vm.tipo === 'HEAD' && vm.item.id === actual.revision)
    if (i !== -1) {
      const entrada = vms[i]!.entrada.slice(0)
      const salida = entrada.slice(0).concat({ id: actual.revision, color: COLOR_REF })
      vms.splice(i, 0, {
        item: { id: ID_SALIENTES, corto: vms[0]!.item.corto ? '0'.repeat(vms[0]!.item.corto.length) : undefined, padres: [actual.revision], autor: actual.nombre, asunto: '', mensaje: '' },
        tipo: 'outgoing-changes',
        entrada,
        salida,
      })
      vms[i + 1]!.entrada.push({ id: actual.revision, color: COLOR_REF })
    }
  }
}

// ——— Dibujo (renderSCMHistoryItemGraph) ———

export type Trazo =
  | { t: 'path'; d: string; color: ColorId; grosor: number }
  | { t: 'circle'; cx: number; cy: number; r: number; grosor: number; color?: ColorId; rayas?: boolean }
export interface Dibujo { ancho: number; alto: number; trazos: Trazo[] }

const vertical = (x: number, y1: number, y2: number, color: ColorId, grosor = 1): Trazo => ({ t: 'path', d: `M ${x} ${y1} V ${y2}`, color, grosor })
const circulo = (col: number, r: number, grosor: number, color?: ColorId): Trazo => ({ t: 'circle', cx: ANCHO_CARRIL * (col + 1), cy: ANCHO_CARRIL, r, grosor, ...(color ? { color } : {}) })

function ultimoIndice(ns: Carril[], id: string) {
  for (let i = ns.length - 1; i >= 0; i--) if (ns[i]!.id === id) return i
  return -1
}

/** Lo que dibuja VS Code en la fila de un commit, en el mismo orden (el CSS depende del orden: último path, círculos 1.º/2.º/último). */
export function dibujarFila(vm: ItemVista): Dibujo {
  const W = ANCHO_CARRIL
  const H = ALTO_FILA
  const { item, entrada, salida } = vm
  const trazos: Trazo[] = []
  const ie = entrada.findIndex((n) => n.id === item.id)
  const col = ie !== -1 ? ie : entrada.length
  const colorCirculo = col < salida.length ? salida[col]!.color : col < entrada.length ? entrada[col]!.color : COLOR_REF

  let is = 0
  for (let index = 0; index < entrada.length; index++) {
    const color = entrada[index]!.color
    if (entrada[index]!.id === item.id) {
      if (index !== col) {
        // otro carril que llega a este commit: / y luego -
        trazos.push({ t: 'path', d: [`M ${W * (index + 1)} 0`, `A ${W} ${W} 0 0 1 ${W * index} ${W}`, `H ${W * (col + 1)}`].join(' '), color, grosor: 1 })
      } else is++
    } else if (is < salida.length && entrada[index]!.id === salida[is]!.id) {
      if (index === is) trazos.push(vertical(W * (index + 1), 0, H, color))
      else {
        // el carril se corre a la izquierda: | / - / |
        trazos.push({
          t: 'path',
          d: [`M ${W * (index + 1)} 0`, `V 6`, `A ${RADIO_CURVA} ${RADIO_CURVA} 0 0 1 ${W * (index + 1) - RADIO_CURVA} ${H / 2}`, `H ${W * (is + 1) + RADIO_CURVA}`, `A ${RADIO_CURVA} ${RADIO_CURVA} 0 0 0 ${W * (is + 1)} ${H / 2 + RADIO_CURVA}`, `V ${H}`].join(' '),
          color,
          grosor: 1,
        })
      }
      is++
    }
  }

  // los otros padres: -\
  for (let i = 1; i < item.padres.length; i++) {
    const ip = ultimoIndice(salida, item.padres[i]!)
    if (ip === -1) continue
    trazos.push({ t: 'path', d: [`M ${W * ip} ${H / 2}`, `A ${W} ${W} 0 0 1 ${W * (ip + 1)} ${H}`, `M ${W * ip} ${H / 2}`, `H ${W * (col + 1)} `].join(' '), color: salida[ip]!.color, grosor: 1 })
  }

  // | hasta el círculo
  if (ie !== -1) trazos.push(vertical(W * (col + 1), 0, H / 2, entrada[ie]!.color))
  // | desde el círculo
  if (item.padres.length > 0) trazos.push(vertical(W * (col + 1), H / 2, H, colorCirculo))

  if (vm.tipo === 'HEAD') {
    trazos.push(circulo(col, RADIO_CIRCULO + 3, GROSOR_CIRCULO, colorCirculo))
    trazos.push(circulo(col, GROSOR_CIRCULO, RADIO_CIRCULO))
  } else if (vm.tipo === 'incoming-changes' || vm.tipo === 'outgoing-changes') {
    trazos.push(circulo(col, RADIO_CIRCULO + 3, GROSOR_CIRCULO, colorCirculo))
    trazos.push(circulo(col, RADIO_CIRCULO + 1, GROSOR_CIRCULO + 1))
    // drawDashedCircle: VS Code le pone r = CIRCLE_RADIUS + 1 y trazo de color con rayas 4,2
    trazos.push({ t: 'circle', cx: W * (col + 1), cy: W, r: RADIO_CIRCULO + 1, grosor: GROSOR_CIRCULO - 1, color: colorCirculo, rayas: true })
  } else if (item.padres.length > 1) {
    trazos.push(circulo(col, RADIO_CIRCULO + 2, GROSOR_CIRCULO, colorCirculo))
    trazos.push(circulo(col, RADIO_CIRCULO - 1, GROSOR_CIRCULO, colorCirculo))
  } else trazos.push(circulo(col, RADIO_CIRCULO + 1, GROSOR_CIRCULO, colorCirculo))

  return { ancho: W * (Math.max(entrada.length, salida.length, 1) + 1), alto: H, trazos }
}

/** renderSCMHistoryGraphPlaceholder: las rayas que siguen al lado de los archivos de un commit (la del commit, más gruesa). */
export function dibujarRelleno(columnas: Carril[], resaltar?: number): Dibujo {
  return {
    ancho: ANCHO_CARRIL * (columnas.length + 1),
    alto: ALTO_FILA,
    trazos: columnas.map((c, i) => vertical(ANCHO_CARRIL * (i + 1), 0, ALTO_FILA, c.color, i === resaltar ? 3 : 1)),
  }
}

/** _getGraphColorMap: la rama actual, su remota y la base con su color; las demás refs del filtro, con el color de su carril. */
export function mapaDeColores(refsFiltro: RefHistoria[], actual?: RefHistoria, remota?: RefHistoria, base?: RefHistoria) {
  const mapa = new Map<string, ColorId | undefined>()
  if (actual) {
    mapa.set(actual.id, actual.color)
    if (remota) mapa.set(remota.id, remota.color)
    if (base) mapa.set(base.id, base.color)
  }
  for (const r of refsFiltro) if (!mapa.has(r.id)) mapa.set(r.id, undefined)
  return mapa
}

/** Las insignias de una fila (HistoryItemRenderer._renderBadges): la primera con color va con su nombre; las demás, agrupadas por color y por ícono. */
export function insignias(refs: RefHistoria[], todas = false): { refs: RefHistoria[]; conNombre: boolean }[] {
  const out: { refs: RefHistoria[]; conNombre: boolean }[] = []
  const resto = refs.slice(0)
  if (resto.length > 0 && resto[0]!.color) out.push({ refs: [resto.shift()!], conNombre: true })
  const porColor = new Map<string, RefHistoria[]>()
  for (const r of resto) porColor.set(r.color ?? '', [...(porColor.get(r.color ?? '') ?? []), r])
  for (const [color, rs] of porColor) {
    if (color === '' && !todas) continue
    const porIcono = new Map<string, RefHistoria[]>()
    for (const r of rs) porIcono.set(r.icono ?? '', [...(porIcono.get(r.icono ?? '') ?? []), r])
    for (const [icono, xs] of porIcono) if (icono !== '') out.push({ refs: xs, conNombre: false })
  }
  return out.filter((x) => x.refs[0]!.icono)
}

/** asCssVariable: 'scmGraph.foreground1' → 'var(--vscode-scmGraph-foreground1)'. */
export const cssColor = (id: ColorId) => `var(--vscode-${id.replace(/\./g, '-')})`
