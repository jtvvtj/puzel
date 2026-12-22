/**
 * «Gráfico de control de código fuente» igual al de VS Code (src/vs/workbench/contrib/scm/browser/scmHistoryViewPane.ts):
 * la historia de la rama actual y su remota como un árbol de filas de 22 px con los carriles de colores, los nodos
 * «Cambios entrantes» / «Cambios salientes», las insignias de ramas y etiquetas, el globo con autor, fecha, mensaje y
 * números, la carga de 50 en 50 al bajar, la barra con «Selector de referencia», «Ir al elemento del historial actual»,
 * «Capturar», «Incorporar cambios», «Insertar» / «Publicar rama...» y «Actualizar», y el menú contextual de git.
 * Al tocar un commit se despliegan sus archivos (con su letra) y al tocar un archivo se abre su diferencia.
 *
 * Uso (la vista lo pone como sección plegable): `<SeccionGrafico id={app} abierto={x} alPlegar={...} sello={...} />`
 * o solo el cuerpo: `<Grafico id={app} sello={...} />`.
 */
import '@vscode/codicons/dist/codicon.css'
import './grafico.css'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as KE, type MouseEvent as ME, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import { cn } from '@/lib/cn'
import { locale, useT } from '@/lib/idioma'
import { pedir, textoDe } from '@/lib/taller'
import { toast } from '@/components/ui'
import { abrirDiferencias } from './diferencias'
import { useGit } from './estado'
import { avisarScm } from './evento'
import { IconoArchivo, IconoCarpeta } from './IconoArchivo'
import {
  ALTO_FILA, ANCHO_CARRIL, COLOR_REF, COLOR_REF_BASE, COLOR_REF_REMOTA, ID_ENTRANTES, ID_SALIENTES,
  carriles, columnaDe, cssColor, dibujarFila, dibujarRelleno, insignias, mapaDeColores,
  type Carril, type Dibujo, type IconoRef, type ItemHistoria, type ItemVista, type RefHistoria,
} from './grafico-carriles'
import type { ArchivoDeCommit, DetalleCommit, EstadoScm, Grafico as DatosGrafico, Letra, NodoGrafico, Rama, RefGrafico } from './tipos'

type T = ReturnType<typeof useT>
const P = 'pantalla-scm-grafico.'
/** scm.graph.pageSize de VS Code */
export const PAGINA = 50

// ——— Lo que se recuerda por app: qué refs se ven y lista/árbol (VS Code lo guarda por repositorio) ———
export type Filtro = 'auto' | 'todas' | string[]
interface Recuerdo { filtro: Record<string, Filtro>; vista: 'lista' | 'arbol' }
const leer = (): Recuerdo => {
  try {
    return { filtro: {}, vista: 'lista', ...JSON.parse(localStorage.getItem('puzel-grafico') ?? '{}') }
  } catch {
    return { filtro: {}, vista: 'lista' }
  }
}
export const useRecuerdo = create<Recuerdo & { poner: (x: Partial<Recuerdo>) => void }>((set, get) => ({
  ...leer(),
  poner: (x) => {
    set(x)
    const { filtro, vista } = get()
    try {
      localStorage.setItem('puzel-grafico', JSON.stringify({ filtro, vista }))
    } catch {}
  },
}))

// ——— Del motor (contrato docs/scm/contrato.md) a lo que usa el algoritmo de VS Code ———
const ICONO: Record<RefGrafico['tipo'], IconoRef> = { local: 'git-branch', remota: 'cloud', etiqueta: 'tag', head: 'target' }
export function aItem(n: NodoGrafico): ItemHistoria {
  return {
    id: n.hash,
    padres: n.padres,
    asunto: n.asunto,
    mensaje: n.mensaje,
    corto: n.corto,
    autor: n.autor,
    correo: n.correo,
    fecha: Date.parse(n.cuando),
    estadisticas: n.archivos !== undefined ? { archivos: n.archivos, mas: n.mas, menos: n.menos } : undefined,
    // como extensions/git (_resolveHistoryItemRefs): «HEAD -> rama» con la diana, ramas, remotas y etiquetas; HEAD suelto no
    refs: n.refs.filter((r) => r.tipo !== 'head').map((r) => ({ id: r.id, nombre: r.nombre, revision: n.hash, icono: r.actual && r.tipo === 'local' ? 'target' : ICONO[r.tipo], categoria: r.tipo })),
  }
}
export interface Principales { actual?: RefHistoria; remota?: RefHistoria; base?: RefHistoria }
export function principales(g: Pick<DatosGrafico, 'actual' | 'remota' | 'base'>): Principales {
  return {
    actual: g.actual ? { id: g.actual.id, nombre: g.actual.nombre, revision: g.actual.hash ?? undefined, color: COLOR_REF, icono: 'target' } : undefined,
    remota: g.remota ? { id: g.remota.id, nombre: g.remota.nombre, revision: g.remota.hash ?? undefined, color: COLOR_REF_REMOTA, icono: 'cloud' } : undefined,
    base: g.base ? { id: g.base.id, nombre: g.base.nombre, revision: g.base.hash ?? undefined, color: COLOR_REF_BASE, icono: 'cloud' } : undefined,
  }
}
/** Todo junto, como SCMHistoryViewModel.getHistoryItems: el mapa de colores según el filtro y los nodos entrantes/salientes. */
export function vistaDelGrafico(nodos: NodoGrafico[], g: Pick<DatosGrafico, 'actual' | 'remota' | 'base' | 'baseComun'>, filtro: Filtro, todas: RefHistoria[] = []): ItemVista[] {
  const p = principales(g)
  const refsFiltro: RefHistoria[] = filtro === 'auto' ? [p.actual, p.remota, p.base].filter((x): x is RefHistoria => !!x) : filtro === 'todas' ? todas : todas.filter((r) => filtro.includes(r.id))
  const mapa = mapaDeColores(refsFiltro, p.actual, p.remota, p.base)
  const conRemota = filtro === 'auto' || refsFiltro.some((r) => r.id === p.remota?.id)
  const conActual = filtro === 'auto' || refsFiltro.some((r) => r.id === p.actual?.id)
  return carriles(nodos.map(aItem), mapa, p.actual, p.remota, p.base, conRemota, conActual, g.baseComun ?? undefined)
}

// ——— «Hace 2 días» (extensions/git/src/util.ts → fromNow(fecha, true, true)) ———
export function haceCuanto(fecha: number, t: T, ahora = Date.now()): string {
  const s = Math.round((ahora - fecha) / 1000)
  if (s < 30) return t(P + 'ahora')
  const [m, h, d, w, mo, y] = [60, 3600, 86400, 604800, 2592000, 31536000]
  if (s < m) return t(P + 'hace_segundos', { n: s })
  if (s < h) return t(P + 'hace_minutos', { n: Math.round(s / m) })
  if (s < d) return t(P + 'hace_horas', { n: Math.round(s / h) })
  if (s < w) return t(P + 'hace_dias', { n: Math.round(s / d) })
  if (s < mo) return t(P + 'hace_semanas', { n: Math.round(s / w) })
  if (s < y) return t(P + 'hace_meses', { n: Math.round(s / mo) })
  return t(P + 'hace_anos', { n: Math.round(s / y) })
}

// ——— Dibujo SVG ———
type Estado = { fondo: string; sinAro: boolean }
function Svg({ d, expandido, estado }: { d: Dibujo; expandido?: boolean; estado?: Estado }) {
  const ultimoPath = d.trazos.map((x) => x.t).lastIndexOf('path')
  let n = -1
  return (
    <svg className="graph" width={d.ancho} height={d.alto} style={{ width: d.ancho, height: d.alto }} aria-hidden>
      {d.trazos.map((x, i) => {
        if (x.t === 'path') return <path key={i} d={x.d} fill="none" strokeLinecap="round" style={{ stroke: cssColor(x.color), strokeWidth: `${expandido && i === ultimoPath ? 3 : x.grosor}px` }} />
        n++
        // scm.css: los círculos llevan un aro del color del fondo de la fila; al pasar el mouse o elegida, el primero sin aro
        const fondo = estado?.fondo ?? 'var(--g-fondo)'
        const style: CSSProperties = { strokeWidth: `${x.grosor}px`, stroke: n === 0 && estado?.sinAro ? 'transparent' : fondo, fill: x.color ? cssColor(x.color) : fondo }
        if (x.rayas) Object.assign(style, { stroke: cssColor(x.color!), strokeDasharray: '4,2', fill: 'none' })
        return <circle key={i} cx={x.cx} cy={x.cy} r={x.r} style={style} />
      })}
    </svg>
  )
}

// ——— Filas del árbol ———
type Fila =
  | { k: 'commit'; clave: string; vm: ItemVista; nivel: 1 }
  | { k: 'archivo'; clave: string; vm: ItemVista; a: ArchivoDeCommit; nivel: number }
  | { k: 'carpeta'; clave: string; vm: ItemVista; nombre: string; ruta: string; nivel: number }
  | { k: 'espera'; clave: string; vm: ItemVista; nivel: 2 }
  | { k: 'mas'; clave: string; columnas: Carril[]; nivel: 1 }

interface Nodo { nombre: string; ruta: string; hijos: Map<string, Nodo>; archivo?: ArchivoDeCommit }
/** ResourceTree con carpetas comprimidas («src/escritorio»), como VS Code en «Ver como árbol». */
function arbolDe(archivos: ArchivoDeCommit[]): Nodo {
  const raiz: Nodo = { nombre: '', ruta: '', hijos: new Map() }
  for (const a of archivos) {
    const partes = a.ruta.split('/')
    let n = raiz
    partes.forEach((p, i) => {
      const ruta = partes.slice(0, i + 1).join('/')
      if (!n.hijos.has(p)) n.hijos.set(p, { nombre: p, ruta, hijos: new Map() })
      n = n.hijos.get(p)!
      if (i === partes.length - 1) n.archivo = a
    })
  }
  const comprimir = (n: Nodo): Nodo => {
    for (const [k, h] of n.hijos) n.hijos.set(k, comprimir(h))
    if (!n.archivo && n.ruta && n.hijos.size === 1) {
      const [h] = [...n.hijos.values()]
      if (!h!.archivo) return { ...h!, nombre: `${n.nombre}/${h!.nombre}` }
    }
    return n
  }
  return comprimir(raiz)
}
const ordenar = (xs: Nodo[]) => xs.sort((a, b) => (!!a.archivo === !!b.archivo ? a.nombre.localeCompare(b.nombre) : a.archivo ? 1 : -1))

const nombreDe = (r: string) => r.split('/').pop() ?? r
const carpetaDe = (r: string) => r.split('/').slice(0, -1).join('/')
const LETRA_TEXTO: Partial<Record<Letra, string>> = { M: 'letra_m', A: 'letra_a', D: 'letra_d', R: 'letra_r', C: 'letra_c', T: 'letra_t' }

// ——— Acciones del motor ———
type Accion = 'traer' | 'bajar' | 'subir' | 'publicar'

export interface PropsGrafico {
  id: string
  /** cambia cuando cambia HEAD o las ramas (la vista lo arma con su estado): vuelve a leer */
  sello?: string
  /** «Abrir archivo» (go-to-file): abre el archivo de la carpeta */
  alAbrirArchivo?: (ruta: string) => void
  /** después de capturar/incorporar/insertar, el estado nuevo para la vista */
  alCambiarEstado?: (e: EstadoScm) => void
}

/** La sección plegable con su encabezado «GRÁFICO» y las acciones a la derecha (como el pane-header de VS Code). */
export function SeccionGrafico({ abierto, alPlegar, ...p }: PropsGrafico & { abierto: boolean; alPlegar: () => void }) {
  const t = useT()
  const g = useGrafico(p)
  return (
    <section className="scm-grafico" aria-label={t(P + 'titulo')}>
      <div className={cn('g-encabezado', abierto && 'abierto')} onClick={alPlegar}>
        <div role="button" tabIndex={0} aria-expanded={abierto} className="g-titulo" onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), alPlegar())}>
          <span className={cn('codicon', abierto ? 'codicon-chevron-down' : 'codicon-chevron-right')} aria-hidden />
          <span className="truncate">{t(P + 'titulo')}</span>
        </div>
        <BarraGrafico g={g} />
      </div>
      {abierto && <CuerpoGrafico g={g} />}
    </section>
  )
}

/** Solo el cuerpo, con la barra arriba (para ponerlo donde la vista quiera). */
export function Grafico(p: PropsGrafico & { conBarra?: boolean }) {
  const g = useGrafico(p)
  return (
    <div className="scm-grafico siempre">
      {p.conBarra !== false && <div className="g-encabezado abierto" style={{ cursor: 'default' }}><BarraGrafico g={g} /></div>}
      <CuerpoGrafico g={g} />
    </div>
  )
}

type G = ReturnType<typeof useGrafico>
function useGrafico({ id, sello, alAbrirArchivo, alCambiarEstado: avisar }: PropsGrafico) {
  // sin aviso propio, el estado nuevo va a la vista (scm/estado.ts)
  const alCambiarEstado = avisar ?? ((e: EstadoScm) => useGit.getState().poner(id, e))
  const filtro = useRecuerdo((s) => s.filtro[id] ?? 'auto')
  const vistaModo = useRecuerdo((s) => s.vista)
  const [datos, setDatos] = useState<DatosGrafico | null>(null)
  const [nodos, setNodos] = useState<NodoGrafico[]>([])
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [ocupado, setOcupado] = useState<Accion | ''>('')
  const [todas, setTodas] = useState<RefHistoria[]>([])
  const pidiendo = useRef(0)
  const ver = filtro === 'auto' ? 'auto' : filtro === 'todas' ? 'todas' : filtro.join(',')

  const cargar = useCallback(async (desde: number, cuantos = PAGINA) => {
    const n = ++pidiendo.current
    setCargando(true)
    try {
      const r = await pedir<DatosGrafico>(`/apps/${id}/scm/grafico?desde=${desde}&cuantos=${cuantos}&ver=${encodeURIComponent(ver)}`)
      if (n !== pidiendo.current) return null
      setDatos(r)
      setNodos((xs) => (desde === 0 ? r.nodos : [...xs.slice(0, desde), ...r.nodos]))
      setError('')
      return r
    } catch (e) {
      if (n === pidiendo.current) setError(textoDe(e))
      return null
    } finally {
      if (n === pidiendo.current) setCargando(false)
    }
  }, [id, ver])
  useEffect(() => void cargar(0), [cargar, sello])
  // las refs para el filtro y para «Todo» (provideHistoryItemRefs)
  useEffect(() => {
    if (filtro === 'auto') return
    void pedir<{ ramas: Rama[] }>(`/apps/${id}/scm/ramas`).then((r) => setTodas(r.ramas.map(aRef)), () => setTodas([]))
  }, [id, filtro, sello])

  const vms = useMemo(() => (datos ? vistaDelGrafico(nodos, datos, filtro, todas) : []), [nodos, datos, filtro, todas])
  const masDe = useCallback(() => (!cargando && datos?.hayMas ? cargar(nodos.length) : null), [cargando, datos, nodos.length, cargar])

  const hacer = useCallback(async (que: Accion) => {
    if (ocupado) return
    setOcupado(que)
    try {
      const e = await pedir<EstadoScm>(`/apps/${id}/scm/${que}`, que === 'traer' ? { todos: true } : {})
      alCambiarEstado?.(e)
      avisarScm({ app: id, estado: !avisar })
      await cargar(0, Math.max(PAGINA, nodos.length))
    } catch (x) {
      toast(textoDe(x))
    } finally {
      setOcupado('')
    }
  }, [id, ocupado, cargar, nodos.length, alCambiarEstado, avisar])
  const accion = useCallback(async (ruta: string, cuerpo: object, listo?: string) => {
    try {
      const e = await pedir<EstadoScm>(`/apps/${id}/scm/${ruta}`, cuerpo)
      alCambiarEstado?.(e)
      avisarScm({ app: id, estado: !avisar })
      if (listo) toast(listo)
      await cargar(0, Math.max(PAGINA, nodos.length))
    } catch (x) {
      toast(textoDe(x))
    }
  }, [id, cargar, nodos.length, alCambiarEstado, avisar])

  /** «Ir al elemento del historial actual»: carga páginas hasta encontrar HEAD (loadMore(cursor) de VS Code). */
  const [irA, setIrA] = useState<{ id: string; n: number } | null>(null)
  const irActual = useCallback(async () => {
    const head = datos?.actual?.hash ?? datos?.head
    if (!head) return
    let xs = nodos
    let hay = datos?.hayMas
    for (let i = 0; i < 20 && !xs.some((x) => x.hash === head) && hay; i++) {
      const r = await cargar(xs.length)
      if (!r) break
      xs = [...xs, ...r.nodos]
      hay = r.hayMas
    }
    setIrA({ id: head, n: Date.now() })
  }, [datos, nodos, cargar])

  return { id, datos, nodos, vms, error, cargando, ocupado, filtro, vistaModo, todas, cargar, masDe, hacer, accion, irActual, irA, alAbrirArchivo }
}
const aRef = (r: Rama): RefHistoria => ({
  id: r.completo, nombre: r.nombre, revision: r.hash, icono: r.tipo === 'local' ? 'git-branch' : r.tipo === 'remota' ? 'cloud' : 'tag', categoria: r.tipo,
  descripcion: r.hash.slice(0, 7),
})

// ——— La barra de título (MenuId.SCMHistoryTitle) ———
function BarraGrafico({ g }: { g: G }) {
  const t = useT()
  const [selector, setSelector] = useState(false)
  const [mas, setMas] = useState<{ x: number; y: number } | null>(null)
  const p = g.datos ? principales(g.datos) : {}
  const enFiltro = g.filtro === 'auto' || (Array.isArray(g.filtro) ? g.filtro.includes(p.actual?.id ?? '') : true)
  const conRemota = !!g.datos?.remota
  const nombreFiltro = g.filtro === 'todas' ? t(P + 'todo') : g.filtro === 'auto' ? t(P + 'auto') : g.filtro.length === 1 ? (g.todas.find((r) => r.id === g.filtro[0])?.nombre ?? g.filtro[0]!.replace(/^refs\/(heads|remotes|tags)\//, '')) : t(P + 'elementos', { n: g.filtro.length })
  const tituloFiltro = g.filtro === 'todas' ? t(P + 'todas_refs') : g.filtro === 'auto' ? [p.actual?.nombre, p.remota?.nombre, p.base?.nombre].filter(Boolean).join(', ') : g.filtro.map((x) => g.todas.find((r) => r.id === x)?.nombre ?? x).join(', ')
  const parar = (e: { stopPropagation: () => void }) => e.stopPropagation()
  const B = ({ icono, texto, ayuda, onClick, disabled, children, className }: { icono: string; texto: string; ayuda: string; onClick: (e: ME<HTMLButtonElement>) => void; disabled?: boolean; children?: ReactNode; className?: string }) => (
    <button type="button" className={cn('g-boton', className)} aria-label={texto} title={`${texto}\n${ayuda}`} disabled={disabled} onClick={(e) => (parar(e), onClick(e))} onKeyDown={parar}>
      <span className={cn('codicon', `codicon-${icono}`, g.ocupado && icono === iconoOcupado(g.ocupado) && 'codicon-modifier-spin')} aria-hidden />
      {children}
    </button>
  )
  return (
    <div className="g-acciones" onClick={parar}>
      <B icono="git-branch" className="g-selector" texto={t(P + 'selector')} ayuda={`${tituloFiltro}\n${t(P + 'ayuda_selector')}`} onClick={() => setSelector(true)}><span className="g-nombre">{nombreFiltro}</span></B>
      <B icono="target" texto={t(P + 'ir_actual')} ayuda={t(P + 'ayuda_ir_actual')} onClick={() => void g.irActual()} disabled={!g.datos?.head} />
      <B icono="git-fetch" texto={t(P + 'capturar')} ayuda={t(P + 'ayuda_capturar')} onClick={() => void g.hacer('traer')} disabled={!!g.ocupado} />
      <B icono="repo-pull" texto={t(P + 'incorporar')} ayuda={t(P + 'ayuda_incorporar')} onClick={() => void g.hacer('bajar')} disabled={!!g.ocupado || !enFiltro || !conRemota} />
      {conRemota
        ? <B icono="repo-push" texto={t(P + 'insertar')} ayuda={t(P + 'ayuda_insertar')} onClick={() => void g.hacer('subir')} disabled={!!g.ocupado || !enFiltro} />
        : <B icono="cloud-upload" texto={t(P + 'publicar')} ayuda={t(P + 'ayuda_publicar')} onClick={() => void g.hacer('publicar')} disabled={!!g.ocupado || !g.datos?.actual} />}
      <B icono="refresh" texto={t(P + 'actualizar')} ayuda={t(P + 'ayuda_actualizar')} onClick={() => void g.cargar(0)} />
      <B icono="ellipsis" texto={t(P + 'mas_acciones')} ayuda={t(P + 'ayuda_mas')} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMas({ x: r.left, y: r.bottom + 2 }) }} />
      {mas && (
        <Menu x={mas.x} y={mas.y} alCerrar={() => setMas(null)} opciones={[
          { texto: t(P + 'ver_lista'), marcada: g.vistaModo === 'lista', hacer: () => useRecuerdo.getState().poner({ vista: 'lista' }) },
          { texto: t(P + 'ver_arbol'), marcada: g.vistaModo === 'arbol', hacer: () => useRecuerdo.getState().poner({ vista: 'arbol' }) },
        ]} />
      )}
      {selector && <SelectorRefs g={g} alCerrar={() => setSelector(false)} />}
    </div>
  )
}
const iconoOcupado = (a: Accion) => ({ traer: 'git-fetch', bajar: 'repo-pull', subir: 'repo-push', publicar: 'cloud-upload' })[a]

// ——— El cuerpo: el árbol ———
function CuerpoGrafico({ g }: { g: G }) {
  const t = useT()
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set())
  const [cerradas, setCerradas] = useState<Set<string>>(new Set())
  const [archivos, setArchivos] = useState<Record<string, ArchivoDeCommit[] | 'error'>>({})
  const [foco, setFoco] = useState(0)
  const [sel, setSel] = useState<string | null>(null)
  const [globo, setGlobo] = useState<{ vm: ItemVista; r: DOMRect } | null>(null)
  const [menu, setMenu] = useState<{ vm: ItemVista; x: number; y: number } | null>(null)
  const [pide, setPide] = useState<{ titulo: string; hacer: (v: string) => void } | null>(null)
  const lista = useRef<HTMLDivElement>(null)
  const { datos, vms } = g

  const claveDe = (vm: ItemVista) => vm.item.id
  // los archivos de un commit (o de los cambios entrantes/salientes contra la base común)
  const pedirArchivos = useCallback(async (vm: ItemVista) => {
    const k = claveDe(vm)
    try {
      if (vm.tipo === 'incoming-changes' || vm.tipo === 'outgoing-changes') {
        const hasta = vm.tipo === 'incoming-changes' ? datos?.remota?.hash : datos?.actual?.hash
        const r = await pedir<{ archivos: ArchivoDeCommit[] }>(`/apps/${g.id}/scm/comparar?desde=${datos?.baseComun}&hasta=${hasta}`)
        setArchivos((x) => ({ ...x, [k]: r.archivos }))
      } else {
        const r = await pedir<DetalleCommit>(`/apps/${g.id}/scm/commit?hash=${vm.item.id}`)
        setArchivos((x) => ({ ...x, [k]: r.archivos }))
      }
    } catch (e) {
      toast(textoDe(e))
      setArchivos((x) => ({ ...x, [k]: 'error' }))
    }
  }, [g.id, datos])
  // al volver a leer, lo de los commits que ya no están se olvida (releaseHiddenChanges)
  useEffect(() => setArchivos((x) => Object.fromEntries(Object.entries(x).filter(([k]) => k !== ID_ENTRANTES && k !== ID_SALIENTES))), [datos])

  const alternar = useCallback((vm: ItemVista) => {
    const k = claveDe(vm)
    setAbiertos((s) => {
      const n = new Set(s)
      if (n.has(k)) n.delete(k)
      else {
        n.add(k)
        if (!archivos[k] || archivos[k] === 'error') void pedirArchivos(vm)
      }
      return n
    })
  }, [archivos, pedirArchivos])

  const filas = useMemo(() => {
    const out: Fila[] = []
    for (const vm of vms) {
      const k = claveDe(vm)
      out.push({ k: 'commit', clave: k, vm, nivel: 1 })
      if (!abiertos.has(k)) continue
      const as = archivos[k]
      if (!as) out.push({ k: 'espera', clave: `${k}/…`, vm, nivel: 2 })
      else if (as !== 'error') {
        if (g.vistaModo === 'lista') for (const a of as) out.push({ k: 'archivo', clave: `${k}/${a.ruta}`, vm, a, nivel: 2 })
        else {
          const recorrer = (n: Nodo, nivel: number) => {
            for (const h of ordenar([...n.hijos.values()])) {
              if (h.archivo && !h.hijos.size) out.push({ k: 'archivo', clave: `${k}/${h.ruta}`, vm, a: h.archivo, nivel })
              else {
                const ck = `${k}/${h.ruta}/`
                out.push({ k: 'carpeta', clave: ck, vm, nombre: h.nombre, ruta: h.ruta, nivel })
                if (!cerradas.has(ck)) recorrer(h, nivel + 1)
              }
            }
          }
          recorrer(arbolDe(as), 2)
        }
      }
    }
    const ultimo = vms.at(-1)
    if (ultimo && datos?.hayMas) out.push({ k: 'mas', clave: '…mas', columnas: ultimo.salida, nivel: 1 })
    return out
  }, [vms, abiertos, archivos, g.vistaModo, cerradas, datos?.hayMas])
  const focoReal = Math.min(foco, Math.max(0, filas.length - 1))

  // «Ir al elemento del historial actual»: lo elige, lo enfoca y lo muestra en el medio
  useEffect(() => {
    if (!g.irA) return
    const i = filas.findIndex((f) => f.k === 'commit' && f.vm.item.id === g.irA!.id)
    if (i < 0) return
    setFoco(i)
    setSel(filas[i]!.clave)
    lista.current?.focus()
    requestAnimationFrame(() => lista.current?.querySelector(`[data-fila="${i}"]`)?.scrollIntoView({ block: 'center' }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.irA])

  const abrirArchivo = (f: Extract<Fila, { k: 'archivo' }>) => {
    const vm = f.vm
    const it = vm.item
    const enOut = vm.tipo === 'incoming-changes' || vm.tipo === 'outgoing-changes'
    const hasta = enOut ? (vm.tipo === 'incoming-changes' ? datos?.remota?.hash : datos?.actual?.hash) ?? it.id : it.id
    const visto = enOut ? t(P + (vm.tipo === 'incoming-changes' ? 'entrantes' : 'salientes')) : (it.corto ?? it.id.slice(0, 7))
    const padre = enOut ? datos?.baseComun?.slice(0, 7) : it.padres[0]?.slice(0, it.corto?.length ?? 7)
    const n = nombreDe(f.a.ruta)
    // getHistoryItemChangeEditorInput: «a.ts (padre) ↔ a.ts (commit)»; nuevo o borrado: un solo lado
    const titulo = f.a.letra === 'A' || !padre ? `${n} (${visto})` : f.a.letra === 'D' ? `${nombreDe(f.a.antes ?? f.a.ruta)} (${padre})` : `${nombreDe(f.a.antes ?? f.a.ruta)} (${padre}) \u2194 ${n} (${visto})`
    // entrantes/salientes: base común ↔ commit (lado «comparar»); un commit: su padre ↔ el commit
    if (enOut && datos?.baseComun) abrirDiferencias({ app: g.id, ruta: f.a.ruta, lado: 'comparar', desde: datos.baseComun, hasta, titulo })
    else abrirDiferencias({ app: g.id, ruta: f.a.ruta, lado: 'commit', ref: hasta, titulo })
  }
  const activar = (f: Fila, i: number) => {
    setFoco(i)
    setSel(f.clave)
    if (f.k === 'commit') alternar(f.vm)
    else if (f.k === 'archivo') abrirArchivo(f)
    else if (f.k === 'carpeta') setCerradas((s) => { const n = new Set(s); if (n.has(f.clave)) n.delete(f.clave); else n.add(f.clave); return n })
    else if (f.k === 'mas') void g.masDe()
  }
  const teclas = (e: KE<HTMLDivElement>) => {
    const f = filas[focoReal]
    const ir = (i: number) => {
      const j = Math.max(0, Math.min(filas.length - 1, i))
      setFoco(j)
      lista.current?.querySelector(`[data-fila="${j}"]`)?.scrollIntoView({ block: 'nearest' })
    }
    const padreDe = (i: number) => { for (let j = i - 1; j >= 0; j--) if (filas[j]!.nivel < filas[i]!.nivel) return j; return i }
    switch (e.key) {
      case 'ArrowDown': ir(focoReal + 1); break
      case 'ArrowUp': ir(focoReal - 1); break
      case 'Home': ir(0); break
      case 'End': ir(filas.length - 1); break
      case 'PageDown': ir(focoReal + Math.max(1, Math.floor((lista.current?.parentElement?.clientHeight ?? 220) / ALTO_FILA) - 1)); break
      case 'PageUp': ir(focoReal - Math.max(1, Math.floor((lista.current?.parentElement?.clientHeight ?? 220) / ALTO_FILA) - 1)); break
      case 'ArrowRight':
        if (f?.k === 'commit') abiertos.has(f.clave) ? ir(focoReal + 1) : alternar(f.vm)
        else if (f?.k === 'carpeta') cerradas.has(f.clave) ? activar(f, focoReal) : ir(focoReal + 1)
        break
      case 'ArrowLeft':
        if (f?.k === 'commit' && abiertos.has(f.clave)) alternar(f.vm)
        else if (f?.k === 'carpeta' && !cerradas.has(f.clave)) activar(f, focoReal)
        else ir(padreDe(focoReal))
        break
      case 'Enter':
      case ' ':
        if (f) activar(f, focoReal)
        break
      case 'ContextMenu':
      case 'F10':
        if (e.key === 'F10' && !e.shiftKey) return
        if (f?.k === 'commit') {
          const r = lista.current?.querySelector(`[data-fila="${focoReal}"]`)?.getBoundingClientRect()
          if (r) abrirMenu(f.vm, r.left + 20, r.bottom)
        }
        break
      default: return
    }
    e.preventDefault()
  }
  const abrirMenu = (vm: ItemVista, x: number, y: number) => {
    // los nodos entrantes/salientes no tienen menú (VS Code)
    if (vm.tipo === 'incoming-changes' || vm.tipo === 'outgoing-changes') return
    setGlobo(null)
    setMenu({ vm, x, y })
  }
  const copiar = (texto: string, aviso = t(P + 'copiado')) => {
    if (window.puzelEscritorio) window.puzelEscritorio.copiar(texto)
    else void navigator.clipboard?.writeText(texto)
    toast(aviso)
  }

  // globo con retraso (setupDelayedHover): aparece a la derecha de la fila, se puede entrar en él
  const reloj = useRef<number | undefined>(undefined)
  const sobreGlobo = useRef(false)
  const entrar = (vm: ItemVista, el: HTMLElement) => {
    clearTimeout(reloj.current)
    reloj.current = window.setTimeout(() => setGlobo({ vm, r: el.getBoundingClientRect() }), globo ? 0 : 500)
  }
  const salir = () => {
    clearTimeout(reloj.current)
    reloj.current = window.setTimeout(() => !sobreGlobo.current && setGlobo(null), 200)
  }
  useEffect(() => () => clearTimeout(reloj.current), [])

  if (g.error && !datos) return <p className="px-5 py-1 opacity-70" role="alert">{g.error}</p>
  if (!datos) return <p className="px-5 py-1 opacity-70">{t(P + 'cargando')}</p>
  if (!vms.length) return <p className="px-5 py-1 opacity-70">{t(P + 'vacio')}</p>

  return (
    <>
      <div ref={lista} className="g-lista" role="tree" aria-label={t(P + 'aria_arbol')} tabIndex={0} aria-activedescendant={`g-${g.id}-${focoReal}`} onKeyDown={teclas} onFocus={() => setSel((s) => s ?? filas[focoReal]?.clave ?? null)}>
        {filas.map((f, i) => (
          <FilaVista key={f.clave} f={f} i={i} g={g} t={t} idFila={`g-${g.id}-${i}`} enfocada={i === focoReal} seleccionada={sel === f.clave} abierto={f.k === 'commit' ? abiertos.has(f.clave) : f.k === 'carpeta' ? !cerradas.has(f.clave) : undefined}
            alTocar={() => (lista.current?.focus(), activar(f, i))}
            alMenu={(e) => (e.preventDefault(), setFoco(i), setSel(f.clave), f.k === 'commit' && abrirMenu(f.vm, e.clientX, e.clientY))}
            alEntrar={(el) => f.k === 'commit' && entrar(f.vm, el)} alSalir={salir}
            alAbrirArchivo={g.alAbrirArchivo}
            alAbrirCambios={f.k === 'commit' ? () => (abiertos.has(f.clave) ? null : alternar(f.vm), setSel(f.clave), setFoco(i)) : undefined}
          />
        ))}
      </div>
      {globo && createPortal(<Globo vm={globo.vm} r={globo.r} t={t} datos={datos}
        alEntrar={() => (sobreGlobo.current = true, clearTimeout(reloj.current))}
        alSalir={() => ((sobreGlobo.current = false), salir())}
        alCopiar={copiar}
        alAbrirCommit={() => { const i = filas.findIndex((f) => f.k === 'commit' && f.vm === globo.vm); if (i >= 0 && !abiertos.has(filas[i]!.clave)) alternar(globo.vm); setGlobo(null) }}
      />, document.body)}
      {menu && (
        <Menu x={menu.x} y={menu.y} alCerrar={() => setMenu(null)} opciones={[
          { texto: t(P + 'abrir_cambios'), hacer: () => !abiertos.has(claveDe(menu.vm)) && alternar(menu.vm) },
          'sep',
          { texto: t(P + 'desproteger_separado'), ayuda: t(P + 'ayuda_desproteger'), hacer: () => void g.accion('rama-cambiar', { nombre: menu.vm.item.id, separar: true }) },
          'sep',
          { texto: t(P + 'crear_rama'), ayuda: t(P + 'ayuda_crear_rama'), hacer: () => setPide({ titulo: t(P + 'crear_rama_nombre'), hacer: (nombre) => void g.accion('rama-crear', { nombre, desde: menu.vm.item.id }) }) },
          'sep',
          { texto: t(P + 'crear_etiqueta'), hacer: () => setPide({ titulo: t(P + 'crear_etiqueta_nombre'), hacer: (nombre) => void g.accion('etiqueta-crear', { nombre, desde: menu.vm.item.id }) }) },
          'sep',
          { texto: t(P + 'seleccion_exclusiva'), hacer: () => void g.accion('cherry-pick', { hash: menu.vm.item.id }) },
          'sep',
          { texto: t(P + 'copiar_hash'), ayuda: t(P + 'ayuda_copiar_hash'), hacer: () => copiar(menu.vm.item.id) },
          { texto: t(P + 'copiar_mensaje'), hacer: () => copiar(menu.vm.item.mensaje) },
        ]} />
      )}
      {pide && <PedirTexto titulo={pide.titulo} alCerrar={() => setPide(null)} alAceptar={(v) => (setPide(null), pide.hacer(v))} />}
    </>
  )
}

function FilaVista({ f, i, g, t, idFila, enfocada, seleccionada, abierto, alTocar, alMenu, alEntrar, alSalir, alAbrirArchivo, alAbrirCambios }: {
  f: Fila; i: number; g: G; t: T; idFila: string; enfocada: boolean; seleccionada: boolean; abierto?: boolean
  alTocar: () => void; alMenu: (e: ME) => void; alEntrar: (el: HTMLElement) => void; alSalir: () => void
  alAbrirArchivo?: (ruta: string) => void; alAbrirCambios?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState(false)
  // pageOnScroll: cuando la fila «Cargar más...» se ve, se pide la página siguiente
  useEffect(() => {
    if (f.k !== 'mas' || !ref.current) return
    const o = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && void g.masDe())
    o.observe(ref.current)
    return () => o.disconnect()
  }, [f.k, g])
  const lista = ref.current?.closest('.g-lista')
  const listaConFoco = !!lista && lista === document.activeElement
  const fondo = seleccionada ? (listaConFoco ? 'var(--g-sel)' : 'var(--g-sel-inactiva)') : hover ? 'var(--g-hover)' : 'var(--g-fondo)'
  const comun = {
    ref, id: idFila, 'data-fila': i, role: 'treeitem', 'aria-level': f.nivel, 'aria-selected': seleccionada, 'aria-expanded': abierto,
    className: cn('g-fila', enfocada && 'enfocada', seleccionada && 'seleccionada'),
    onClick: alTocar, onContextMenu: alMenu,
    onMouseEnter: () => (setHover(true), ref.current && alEntrar(ref.current)), onMouseLeave: () => (setHover(false), alSalir()),
  } as const

  if (f.k === 'commit') {
    const { vm } = f
    const it = vm.item
    const enOut = vm.tipo === 'incoming-changes' || vm.tipo === 'outgoing-changes'
    const asunto = enOut ? t(P + (vm.tipo === 'incoming-changes' ? 'entrantes' : 'salientes')) : it.asunto
    const actual = it.id === g.datos?.actual?.hash
    const titulo = enOut ? `${asunto}\n${t(P + (vm.tipo === 'incoming-changes' ? 'ayuda_entrantes' : 'ayuda_salientes'))}` : undefined
    return (
      <div {...comun} className={cn(comun.className, actual && 'actual')} aria-label={`${asunto}, ${it.autor ?? ''}`} title={titulo}>
        <div className="g-grafo"><Svg d={dibujarFila(vm)} expandido={abierto} estado={{ fondo, sinAro: hover || (seleccionada && listaConFoco) }} /></div>
        <div className="g-etiqueta"><span className="g-asunto">{asunto}</span>{it.autor && <span className="g-descripcion">{it.autor}</span>}</div>
        <Insignias refs={it.refs ?? []} />
        {alAbrirCambios && !enOut && (
          <div className="g-acciones-fila">
            <button type="button" className="g-boton" aria-label={t(P + 'abrir_cambios')} title={`${t(P + 'abrir_cambios')}\n${t(P + 'ayuda_abrir_cambios')}`} onClick={(e) => (e.stopPropagation(), alAbrirCambios())}><span className="codicon codicon-diff-multiple" aria-hidden /></button>
          </div>
        )}
      </div>
    )
  }
  if (f.k === 'mas') {
    const d = dibujarRelleno(f.columnas)
    return (
      <div {...comun} className={cn(comun.className, 'g-mas')} aria-label={t(P + 'cargar_mas')} onMouseEnter={undefined} onMouseLeave={undefined}>
        <div className="g-grafo" style={{ width: d.ancho }}><Svg d={d} /></div>
        {g.cargando ? <div className="g-brillo" aria-hidden /> : <div className="g-cargar"><span className="codicon codicon-fold-down" aria-hidden />{t(P + 'cargar_mas')}</div>}
      </div>
    )
  }
  // renderHistoryItemChildGraphPlaceholder: las rayas siguen a la izquierda y la fila se corre detrás de ellas
  const d = dibujarRelleno(f.vm.salida, columnaDe(f.vm))
  const izq = d.ancho - 16 + 8 * (f.nivel - 1)
  const relleno = <div className="g-relleno" style={{ width: d.ancho }}><Svg d={d} /></div>
  if (f.k === 'espera') return <div {...comun} aria-busy="true" style={{ paddingLeft: izq + 16 }}>{relleno}<span className="codicon codicon-loading codicon-modifier-spin" aria-hidden /></div>
  if (f.k === 'carpeta')
    return (
      <div {...comun} aria-label={f.nombre} style={{ paddingLeft: izq }}>
        {relleno}
        <span className="g-gemelo"><span className={cn('codicon', abierto ? 'codicon-chevron-down' : 'codicon-chevron-right')} aria-hidden /></span>
        <IconoCarpeta abierta={!!abierto} />
        <span className="g-asunto">{f.nombre}</span>
      </div>
    )
  const a = f.a
  const letra = a.letra
  const dice = LETRA_TEXTO[letra] ? t(P + LETRA_TEXTO[letra]!) : letra
  return (
    <div {...comun} aria-label={`${a.ruta}, ${dice}`} title={`${a.ruta} • ${dice}`} style={{ paddingLeft: izq }}>
      {relleno}
      <span className="g-gemelo" />
      <IconoArchivo nombre={nombreDe(a.ruta)} />
      <span className="g-etiqueta">
        <span className={cn('g-asunto', letra === 'D' && 'line-through opacity-80')}>{nombreDe(a.ruta)}</span>
        {g.vistaModo === 'lista' && carpetaDe(a.ruta) && <span className="g-descripcion">{carpetaDe(a.ruta)}</span>}
      </span>
      {alAbrirArchivo && letra !== 'D' && (
        <div className="g-acciones-fila">
          <button type="button" className="g-boton" aria-label={t(P + 'abrir_archivo')} title={`${t(P + 'abrir_archivo')}\n${t(P + 'ayuda_abrir_archivo')}`} onClick={(e) => (e.stopPropagation(), alAbrirArchivo(a.ruta))}><span className="codicon codicon-go-to-file" aria-hidden /></button>
        </div>
      )}
      <span className={cn('g-letra', letra.toLowerCase())} aria-hidden>{letra}</span>
    </div>
  )
}

function Insignias({ refs }: { refs: RefHistoria[] }) {
  const xs = insignias(refs)
  if (!xs.length) return null
  return (
    <div className="g-insignias">
      {xs.map((b, i) => (
        <div key={i} className="g-insignia" title={b.refs.map((r) => r.nombre).join(', ')} style={{ color: b.refs[0]!.color ? 'var(--vscode-scmGraph-historyItemHoverLabelForeground)' : 'var(--vscode-scmGraph-historyItemHoverDefaultLabelForeground)', backgroundColor: b.refs[0]!.color ? cssColor(b.refs[0]!.color) : 'var(--vscode-scmGraph-historyItemHoverDefaultLabelBackground)' }}>
          {b.refs.length > 1 && <span className="g-cuenta">{b.refs.length}</span>}
          <span className={cn('codicon', `codicon-${b.refs[0]!.icono}`)} aria-hidden />
          {b.conNombre && <span className="g-nombre">{b.refs[0]!.nombre}</span>}
        </div>
      ))}
    </div>
  )
}

/** El globo del commit (toHistoryItemHoverContent + getHistoryItemHover de extensions/git). */
function Globo({ vm, r, t, datos, alEntrar, alSalir, alCopiar, alAbrirCommit }: { vm: ItemVista; r: DOMRect; t: T; datos: DatosGrafico; alEntrar: () => void; alSalir: () => void; alCopiar: (x: string, aviso?: string) => void; alAbrirCommit: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [top, setTop] = useState(r.top)
  const oscuro = document.documentElement.classList.contains('dark')
  const it = vm.item
  const enOut = vm.tipo === 'incoming-changes' || vm.tipo === 'outgoing-changes'
  useLayoutEffect(() => {
    const h = ref.current?.offsetHeight ?? 0
    setTop(Math.max(8, Math.min(r.top + r.height / 2 - 18, innerHeight - h - 8)))
  }, [r])
  const fecha = it.fecha && !Number.isNaN(it.fecha) ? it.fecha : null
  const est = it.estadisticas
  const refs = it.refs ?? []
  const left = Math.min(r.right + 8, innerWidth - 320)
  return (
    <div ref={ref} role="tooltip" className={cn('scm-grafico-flotante g-globo', oscuro && 'dark')} style={{ left, top }} onMouseEnter={alEntrar} onMouseLeave={alSalir}>
      <span className="g-flecha" style={{ top: Math.max(6, r.top + r.height / 2 - top - 5) }} aria-hidden />
      {enOut ? (
        <p><strong>{t(P + (vm.tipo === 'incoming-changes' ? 'entrantes' : 'salientes'))}</strong> · {it.autor}<br />{t(P + (vm.tipo === 'incoming-changes' ? 'ayuda_entrantes' : 'ayuda_salientes'))}</p>
      ) : (
        <>
          {it.autor && (
            <p>
              <span className="codicon codicon-account" aria-hidden />{' '}
              {it.correo ? <button type="button" className="g-enlace" title={it.correo} onClick={() => alCopiar(it.correo!, t(P + 'correo_copiado', { correo: it.correo }))}><strong>{it.autor}</strong></button> : <strong>{it.autor}</strong>}
              {fecha && <>, <span className="codicon codicon-history" aria-hidden /> {haceCuanto(fecha, t)} ({new Date(fecha).toLocaleString(locale(), { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: 'numeric' })})</>}
            </p>
          )}
          <p className="g-mensaje">{it.mensaje.trim()}</p>
          <hr />
          {est && (
            <>
              <p>
                <span>{t(P + 'archivos_cambiados', { n: est.archivos })}</span>
                {!!est.mas && <>, <span style={{ color: 'var(--vscode-scmGraph-historyItemHoverAdditionsForeground)' }}>{t(P + 'inserciones', { n: est.mas })}</span></>}
                {!!est.menos && <>, <span style={{ color: 'var(--vscode-scmGraph-historyItemHoverDeletionsForeground)' }}>{t(P + 'eliminaciones', { n: est.menos })}</span></>}
              </p>
              <hr />
            </>
          )}
          {!!refs.length && (
            <>
              <p className="g-refs">
                {refs.map((x) => (
                  <span key={x.id} title={x.nombre} style={{ color: x.color ? 'var(--vscode-scmGraph-historyItemHoverLabelForeground)' : 'var(--vscode-scmGraph-historyItemHoverDefaultLabelForeground)', backgroundColor: x.color ? cssColor(x.color) : 'var(--vscode-scmGraph-historyItemHoverDefaultLabelBackground)' }}>
                    <span className={cn('codicon', `codicon-${x.icono}`)} aria-hidden /> {x.nombre}
                  </span>
                ))}
              </p>
              <hr />
            </>
          )}
          <p>
            <span className="g-enlace" role="button" tabIndex={0} title={t(P + 'abrir_confirmacion')} onClick={alAbrirCommit}><span className="codicon codicon-git-commit" aria-hidden /> {it.corto ?? it.id.slice(0, 7)}</span>
            &nbsp;
            <span className="g-enlace" role="button" tabIndex={0} title={t(P + 'copiar_hash')} aria-label={t(P + 'copiar_hash')} onClick={() => alCopiar(it.id)}><span className="codicon codicon-copy" aria-hidden /></span>
          </p>
        </>
      )}
    </div>
  )
}

type Opcion = { texto: string; ayuda?: string; marcada?: boolean; hacer: () => void } | 'sep'
function Menu({ x, y, opciones, alCerrar }: { x: number; y: number; opciones: Opcion[]; alCerrar: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const oscuro = document.documentElement.classList.contains('dark')
  const [pos, setPos] = useState({ x, y })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setPos({ x: Math.min(x, innerWidth - el.offsetWidth - 4), y: Math.min(y, innerHeight - el.offsetHeight - 4) })
    el.querySelector<HTMLElement>('button')?.focus()
  }, [x, y])
  useEffect(() => {
    const f = (e: Event) => (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) && alCerrar()
    addEventListener('pointerdown', f, true)
    addEventListener('keydown', f, true)
    return () => (removeEventListener('pointerdown', f, true), removeEventListener('keydown', f, true))
  }, [alCerrar])
  const mover = (e: KE<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const bs = [...(ref.current?.querySelectorAll<HTMLElement>('button') ?? [])]
    const i = bs.indexOf(document.activeElement as HTMLElement)
    bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length]?.focus()
  }
  return createPortal(
    <div ref={ref} role="menu" className={cn('scm-grafico-flotante g-menu', oscuro && 'dark')} style={{ left: pos.x, top: pos.y }} onKeyDown={mover}>
      {opciones.map((o, i) => (o === 'sep' ? <div key={i} className="g-separador" role="separator" /> : (
        <button key={i} type="button" role="menuitemcheckbox" aria-checked={o.marcada} className="relative" title={o.ayuda} onClick={() => (alCerrar(), o.hacer())}>
          {o.marcada && <span className="codicon codicon-check" aria-hidden />}{o.texto}
        </button>
      )))}
    </div>,
    document.body,
  )
}

/** HistoryItemRefPicker: un selector rápido con casillas, «Todo» y «Automático» arriba y las refs por categoría. */
function SelectorRefs({ g, alCerrar }: { g: G; alCerrar: () => void }) {
  const t = useT()
  const oscuro = document.documentElement.classList.contains('dark')
  const [refs, setRefs] = useState<RefHistoria[] | null>(null)
  const [q, setQ] = useState('')
  const [elegidas, setElegidas] = useState<Set<string>>(() => new Set(g.filtro === 'auto' ? ['auto'] : g.filtro === 'todas' ? ['todas'] : g.filtro))
  const [activa, setActiva] = useState(0)
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => void pedir<{ ramas: Rama[] }>(`/apps/${g.id}/scm/ramas`).then((r) => setRefs(r.ramas.map(aRef)), (e) => (toast(textoDe(e)), setRefs([]))), [g.id])
  useEffect(() => {
    const f = (e: PointerEvent) => !caja.current?.contains(e.target as Node) && alCerrar()
    addEventListener('pointerdown', f, true)
    return () => removeEventListener('pointerdown', f, true)
  }, [alCerrar])
  const CAT: Record<string, string> = { local: t(P + 'cat_ramas'), remota: t(P + 'cat_remotas'), etiqueta: t(P + 'cat_etiquetas') }
  type It = { id: string; texto: string; desc?: string; icono?: string; cat?: string; linea?: boolean }
  const items: It[] = useMemo(() => {
    const base: It[] = [{ id: 'todas', texto: t(P + 'todo'), desc: t(P + 'todas_refs') }, { id: 'auto', texto: t(P + 'auto'), desc: t(P + 'refs_actuales') }]
    const f = q.toLowerCase()
    const rs = (refs ?? []).filter((r) => !f || r.nombre.toLowerCase().includes(f))
    // las elegidas van primero, después de «Todo» y «Automático»
    const primero = rs.filter((r) => elegidas.has(r.id))
    const resto = rs.filter((r) => !elegidas.has(r.id))
    const out = (f ? base.filter((b) => b.texto.toLowerCase().includes(f)) : base) as It[]
    primero.forEach((r, i) => out.push({ id: r.id, texto: r.nombre, desc: r.descripcion, icono: r.icono, linea: i === 0 }))
    let cat = ''
    for (const r of resto) {
      out.push({ id: r.id, texto: r.nombre, desc: r.descripcion, icono: r.icono, cat: r.categoria !== cat ? CAT[r.categoria ?? ''] : undefined, linea: r.categoria !== cat })
      cat = r.categoria ?? ''
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refs, q, t])
  const alternar = (id: string) => setElegidas((s) => {
    if (id === 'auto' || id === 'todas') return new Set(s.has(id) ? [] : [id])
    const n = new Set([...s].filter((x) => x !== 'auto' && x !== 'todas'))
    if (n.has(id)) n.delete(id)
    else n.add(id)
    return n
  })
  const aceptar = () => {
    const xs = [...elegidas]
    if (xs.length) useRecuerdo.getState().poner({ filtro: { ...useRecuerdo.getState().filtro, [g.id]: xs.length === 1 && (xs[0] === 'auto' || xs[0] === 'todas') ? (xs[0] as Filtro) : xs } })
    alCerrar()
  }
  const teclas = (e: KE) => {
    if (e.key === 'Escape') (e.preventDefault(), alCerrar())
    else if (e.key === 'ArrowDown') (e.preventDefault(), setActiva((a) => Math.min(items.length - 1, a + 1)))
    else if (e.key === 'ArrowUp') (e.preventDefault(), setActiva((a) => Math.max(0, a - 1)))
    else if (e.key === ' ' && items[activa]) (e.preventDefault(), alternar(items[activa].id))
    else if (e.key === 'Enter') (e.preventDefault(), aceptar())
  }
  return createPortal(
    <div ref={caja} role="dialog" aria-label={t(P + 'selector')} className={cn('scm-grafico-flotante g-rapido', oscuro && 'dark')} onKeyDown={teclas}>
      <input type="text" autoFocus value={q} onChange={(e) => (setQ(e.target.value), setActiva(0))} placeholder={t(P + 'selector_placeholder')} aria-label={t(P + 'selector_placeholder')} aria-controls="g-rapido-lista" aria-activedescendant={`g-rapido-${activa}`} />
      <ul id="g-rapido-lista" role="listbox" aria-multiselectable="true">
        {!refs && <li aria-busy="true"><span className="codicon codicon-loading codicon-modifier-spin" aria-hidden /></li>}
        {items.map((x, i) => (
          <li key={x.id} id={`g-rapido-${i}`} role="option" aria-selected={elegidas.has(x.id)} className={cn(i === activa && 'activa', x.linea && i > 0 && 'con-linea')} onMouseEnter={() => setActiva(i)} onClick={() => alternar(x.id)}>
            <input type="checkbox" tabIndex={-1} readOnly checked={elegidas.has(x.id)} aria-hidden />
            {x.icono && <span className={cn('codicon', `codicon-${x.icono}`)} aria-hidden />}
            <span>{x.texto}</span>
            {x.desc && <span className="g-desc">{x.desc}</span>}
            {x.cat && <span className="g-cat">{x.cat}</span>}
          </li>
        ))}
      </ul>
      <div className="g-pie"><button type="button" onClick={aceptar}>{t(P + 'aceptar')}</button></div>
    </div>,
    document.body,
  )
}

/** Pide un nombre (rama, etiqueta) como el cuadro de entrada de VS Code, arriba al centro. */
function PedirTexto({ titulo, alCerrar, alAceptar }: { titulo: string; alCerrar: () => void; alAceptar: (v: string) => void }) {
  const [v, setV] = useState('')
  const oscuro = document.documentElement.classList.contains('dark')
  return createPortal(
    <form role="dialog" aria-label={titulo} className={cn('scm-grafico-flotante g-rapido', oscuro && 'dark')} onSubmit={(e) => (e.preventDefault(), v.trim() && alAceptar(v.trim()))} onKeyDown={(e) => e.key === 'Escape' && alCerrar()}>
      <input type="text" autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder={titulo} aria-label={titulo} onBlur={alCerrar} />
    </form>,
    document.body,
  )
}

export { ANCHO_CARRIL }
