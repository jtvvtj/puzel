/** «Archivos»: las carpetas reales de la app, como en un editor de código. Se abren de a una, varias pestañas, se escribe directo. */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ChevronRight, Eye, FileCode2, FileJson, FileText, FolderArchive, FolderGit2, FolderOpen, Image, Lock, RefreshCw, StickyNote, X } from '@/components/icons'
import { Dicho, Espera } from '@/components/piezas-ui'
import { cn } from '@/lib/cn'
import { t as tx, useT } from '@/lib/idioma'
import { pedir, textoDe, type Resumen } from '@/lib/taller'
import { Cambios, useGit } from './Cambios'
import { Codigo } from './Codigo'
import { Divisor, useAncho } from './Divisor'
import { LadoIa, usePanelIa } from './LadoIa'
import { Anotar, Puntito, useNotasDe } from './Notas'
import { pendientes } from '@/lib/notas'
import { decoDeFila, estiloNombre, MarcaGit, useMapaGit } from './scm/ArbolGit'
import { seMuestra } from './scm/decoraciones-git'
import { useGit as useGitScm } from './scm/estado'
import { deDiferencias, pestanaDiferencias, tituloDiferencias, useDiferencias } from './scm/diferencias'
import { ABRIR_ARCHIVO } from './scm/evento'
import { EditorDiferencias } from './scm/EditorDiferencias'
import { LineaTiempo, Raya, usePanelTiempo } from './scm/LineaTiempo'

interface Entrada { nombre: string; ruta: string; carpeta: boolean; soloLectura: boolean }
type Hijos = Record<string, { entradas: Entrada[]; mas: number } | { error: string }>

const padre = (r: string) => r.split('/').slice(0, -1).join('/')
const ancestros = (r: string) => r.split('/').slice(0, -1).map((_, i, xs) => xs.slice(0, i + 1).join('/'))
const nombreDe = (r: string) => r.split('/').pop()!
/** Lo que dice la pestaña: el nombre, o «nombre (cambios)» en las de diferencias, como VS Code. */
const etiquetaDe = (r: string) => {
  const d = deDiferencias(r)
  return d ? tituloDiferencias(d, tx, useDiferencias.getState().titulos[r]) : nombreDe(r)
}

/** Lo que recibe el panel de al lado: cómo cerrarse y cómo abrir el chat (para dejarle un pedido a la IA). */
export interface PanelLado { cerrar: () => void; abrirIa: () => void }
/**
 * `compacto`: la mesa de trabajo, con las carpetas escondidas hasta que se pidan. `lado`: algo más a la derecha (la app
 * funcionando), que se cierra con su ✕ y se vuelve a abrir con el botón `ladoNombre` de la barra del editor.
 */
export function Archivos({ a, compacto = false, lado, ladoNombre }: { a: Resumen; compacto?: boolean; lado?: (p: PanelLado) => ReactNode; ladoNombre?: string }) {
  const tr = useT()
  const nombreLado = ladoNombre ?? tr('pantalla-archivos.comun.asi_va_quedando')
  const id = a.id
  const guardadas = `puzel-pestanas:${id}`
  const [hijos, setHijos] = useState<Hijos>({})
  const [abiertas, setAbiertas] = useState<Set<string>>(() => new Set(['']))
  // lo que Git ignora en las carpetas abiertas (gris en el árbol, como VS Code)
  const [ignorados, setIgnorados] = useState<ReadonlySet<string>>(new Set())
  const [pestanas, setPestanas] = useState<string[]>([])
  const [activa, setActiva] = useState<string | null>(null)
  const [sucias, setSucias] = useState<Set<string>>(new Set())
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  // se recuerda si la persona escondió las carpetas, por pantalla
  const claveCarpetas = `puzel-carpetas-${compacto ? 'mesa' : 'archivos'}`
  const [conCarpetas, setConCarpetas] = useState(() => (localStorage.getItem(claveCarpetas) ?? String(!compacto)) === 'true')
  useEffect(() => localStorage.setItem(claveCarpetas, String(conCarpetas)), [claveCarpetas, conCarpetas])
  // el lado izquierdo es el explorador o «Control de código», según el ícono de la barra de la izquierda (como VS Code)
  const vista = useGit((s) => s.vista)
  useEffect(() => void (vista === 'cambios' && setConCarpetas(true)), [vista])
  // ?ver=cambios (las direcciones viejas de Historial y Guardar copia) abre Control de código
  useEffect(() => void (new URLSearchParams(location.search).get('ver') === 'cambios' && useGit.getState().ponerVista('cambios')), [])
  const ia = usePanelIa(compacto ? 'mesa' : 'archivos', !compacto)
  const pantalla = compacto ? 'mesa' : 'archivos'
  // el ancho de cada panel, y si el de al lado está abierto, se recuerdan por pantalla
  const anchoCarpetas = useAncho(`carpetas-${pantalla}`, 264, 180, 520)
  const anchoLado = useAncho(`lado-${pantalla}`, 440, 300, 1000)
  const claveLado = `puzel-lado-${pantalla}`
  const [conLado, setConLado] = useState(() => localStorage.getItem(claveLado) !== 'false')
  useEffect(() => localStorage.setItem(claveLado, String(conLado)), [claveLado, conLado])
  // con el chat abierto y poco ancho no caben todos: se esconden primero las carpetas, después la vista del lado y al final
  // el editor. Sus botones lo saben: si está escondido por eso, apretarlos cierra el chat y lo muestra
  const [marco, setMarco] = useState<HTMLDivElement | null>(null)
  const [cabe, setCabe] = useState(Infinity)
  useEffect(() => {
    if (!marco) return
    const o = new ResizeObserver(([e]) => setCabe(e!.contentRect.width))
    o.observe(marco)
    return () => o.disconnect()
  }, [marco])
  const veEditor = !ia.abierto || cabe >= 560
  const veLado = conLado && (!ia.abierto || cabe >= 860)
  const veCarpetas = conCarpetas && (!ia.abierto || cabe >= 740 + (lado && veLado ? 300 : 0))
  const muestra = (quiere: boolean, ve: boolean, pon: (v: boolean) => void) => (quiere && !ve ? ia.alternar() : pon(!quiere))
  const [sel, setSel] = useState<{ ruta: string; desde: number; hasta: number; texto: string } | null>(null)
  const [hallados, setHallados] = useState<Entrada[] | null>(null)
  const notas = useNotasDe(id)
  const abiertasRef = useRef(abiertas)
  abiertasRef.current = abiertas

  const cargar = useCallback(async (c: string) => {
    try {
      const r = await pedir<{ entradas: Entrada[]; mas: number; portada?: string | null; ignorados?: string[] }>(`/apps/${id}/archivos?carpeta=${encodeURIComponent(c)}`)
      setHijos((h) => (JSON.stringify(h[c]) === JSON.stringify({ entradas: r.entradas, mas: r.mas }) ? h : { ...h, [c]: { entradas: r.entradas, mas: r.mas } }))
      const ign = (r.ignorados ?? []).map((x) => x.replace(/\/$/, ''))
      setIgnorados((s) => {
        const n = new Set([...s].filter((x) => !(padre(x) === c && !ign.includes(x))))
        for (const x of ign) n.add(x)
        return n.size === s.size && [...n].every((x) => s.has(x)) ? s : n
      })
      return r
    } catch (e) {
      setHijos((h) => ({ ...h, [c]: { error: textoDe(e) } }))
      if (!c) setError(textoDe(e))
      return null
    }
  }, [id])
  const abrirCarpetas = useCallback((rs: string[]) => {
    setAbiertas((s) => new Set([...s, ...rs]))
    for (const r of rs) void cargar(r)
  }, [cargar])
  const abrir = useCallback((r: string) => {
    setPestanas((ps) => (ps.includes(r) ? ps : [...ps, r]))
    setActiva(r)
  }, [])
  // abrirDiferencias({ app, ruta, lado }) desde cualquier parte (Control de código, Línea de tiempo, Gráfico)
  const [barraDif, setBarraDif] = useState<HTMLElement | null>(null)
  const pedidoDif = useDiferencias((s) => s.pedido)
  useEffect(() => {
    if (!pedidoDif || pedidoDif.app !== id) return
    abrir(pestanaDiferencias(pedidoDif))
    useDiferencias.getState().hecho(pedidoDif.n)
  }, [pedidoDif, id, abrir])
  // pedirAbrirArchivo(app, ruta) desde otra parte (scm/evento.ts)
  useEffect(() => {
    const f = (e: Event) => {
      const d = (e as CustomEvent<{ app: string; ruta: string }>).detail
      if (d?.app === id && typeof d.ruta === 'string') (abrir(d.ruta), abrirCarpetas(ancestros(d.ruta)))
    }
    window.addEventListener(ABRIR_ARCHIVO, f)
    return () => window.removeEventListener(ABRIR_ARCHIVO, f)
  }, [id, abrir, abrirCarpetas])

  // al entrar: la carpeta de arriba, y las pestañas de la última vez (o la portada)
  useEffect(() => {
    void cargar('').then((r) => {
      let antes: { pestanas: string[]; activa: string | null } | null = null
      try {
        antes = JSON.parse(localStorage.getItem(guardadas) ?? 'null')
      } catch {
        // nada guardado que sirva
      }
      if (antes?.pestanas?.length) {
        setPestanas(antes.pestanas.slice(0, 20))
        setActiva(antes.activa && antes.pestanas.includes(antes.activa) ? antes.activa : antes.pestanas[0]!)
        if (antes.activa) abrirCarpetas(ancestros(antes.activa))
      } else if (r?.portada) {
        abrir(r.portada)
        abrirCarpetas(ancestros(r.portada))
      }
    })
  }, [cargar, guardadas, abrir, abrirCarpetas])
  useEffect(() => {
    if (pestanas.length) localStorage.setItem(guardadas, JSON.stringify({ pestanas: pestanas.filter((p) => !deDiferencias(p)), activa: activa && !deDiferencias(activa) ? activa : null }))
  }, [pestanas, activa, guardadas])
  // si la IA crea o borra archivos, el árbol se pone al día solo
  useEffect(() => {
    const otraVez = () => document.visibilityState === 'visible' && abiertasRef.current.forEach((c) => void cargar(c))
    const reloj = setInterval(otraVez, 5000)
    window.addEventListener('focus', otraVez)
    return () => (clearInterval(reloj), window.removeEventListener('focus', otraVez))
  }, [cargar])
  // buscar por nombre en toda la app (el motor no entra a node_modules)
  useEffect(() => {
    const n = q.trim()
    if (!n) return void setHallados(null)
    let vivo = true
    const t = setTimeout(() => void pedir<{ encontrados: Entrada[] }>(`/apps/${id}/archivos?buscar=${encodeURIComponent(n)}`).then((r) => vivo && setHallados(r.encontrados), () => vivo && setHallados([])), 200)
    return () => (clearTimeout(t), void (vivo = false))
  }, [q, id])

  const alternar = (r: string) => {
    if (abiertas.has(r)) setAbiertas((s) => new Set([...s].filter((x) => x !== r && !x.startsWith(`${r}/`))))
    else abrirCarpetas([r])
  }
  const cerrar = (r: string) => {
    if (sucias.has(r) && !window.confirm(tr('pantalla-archivos.archivos.confirmar_cerrar', { nombre: nombreDe(r) }))) return
    const i = pestanas.indexOf(r)
    const quedan = pestanas.filter((x) => x !== r)
    setPestanas(quedan)
    setSucias((s) => new Set([...s].filter((x) => x !== r)))
    if (activa === r) setActiva(quedan[Math.min(i, quedan.length - 1)] ?? null)
    if (!quedan.length) localStorage.removeItem(guardadas)
  }
  const marcarSucia = useMemo(() => {
    const m = new Map<string, (s: boolean) => void>()
    return (r: string) => {
      if (!m.has(r)) m.set(r, (s: boolean) => setSucias((x) => (x.has(r) === s ? x : s ? new Set([...x, r]) : new Set([...x].filter((y) => y !== r)))))
      return m.get(r)!
    }
  }, [])
  const marcarSeleccion = useMemo(() => {
    const m = new Map<string, (s: { desde: number; hasta: number; texto: string } | null) => void>()
    return (r: string) => {
      if (!m.has(r)) m.set(r, (s) => setSel((x) => (s ? { ruta: r, ...s } : x?.ruta === r ? null : x)))
      return m.get(r)!
    }
  }, [])
  // dos pestañas con el mismo nombre: se agrega de qué carpeta es
  const repetidos = useMemo(() => {
    const c = new Map<string, number>()
    for (const p of pestanas) c.set(etiquetaDe(p), (c.get(etiquetaDe(p)) ?? 0) + 1)
    return c
  }, [pestanas, tr])
  // las decoraciones de Git (colores gitDecoration.*, letra y punto en las carpetas) y la Línea de tiempo del archivo abierto
  const mapaGit = useMapaGit(id, ignorados, vista !== 'cambios')
  const tiempo = usePanelTiempo()
  const enTiempo = activa ? (deDiferencias(activa)?.ruta ?? activa) : null
  const hayGit = useGitScm((s) => s.de[id]?.repo !== false)

  const fila = (e: Entrada, nivel: number): ReactNode => {
    const abierta = abiertas.has(e.ruta)
    const h = hijos[e.ruta]
    const deco = decoDeFila(mapaGit, e.ruta, e.carpeta)
    return (
      <li key={e.ruta} data-ruta={e.ruta} role="treeitem" aria-expanded={e.carpeta ? abierta : undefined} aria-selected={e.ruta === activa}>
        <button
          type="button"
          title={deco?.tooltip ? `${e.ruta} • ${deco.tooltip}` : e.ruta}
          onClick={() => (e.carpeta ? alternar(e.ruta) : abrir(e.ruta))}
          style={{ paddingLeft: 8 + nivel * 8 }}
          className={cn(
            'flex h-[22px] w-full cursor-pointer items-center gap-1.5 pr-2 text-left text-[13px] outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
            e.ruta === activa ? 'bg-accent text-foreground' : 'text-foreground/85 hover:bg-accent/60',
            e.soloLectura && 'text-muted-foreground',
          )}
        >
          {e.carpeta ? <ChevronRight className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', abierta && 'rotate-90')} aria-hidden /> : <span className="w-3.5 shrink-0" />}
          {e.carpeta ? <IconoCarpeta nombre={e.nombre} abierta={abierta} /> : <IconoArchivo nombre={e.nombre} />}
          <span className="min-w-0 flex-1 truncate" style={estiloNombre(deco)}>{e.nombre}</span>
          <MarcaGit d={deco} className="-mr-2" />
        </button>
        {e.carpeta && abierta && (
          <ul role="group">
            {!h ? <li style={{ paddingLeft: 36 + nivel * 8 }} className="h-[22px] text-[13px] leading-[22px] text-muted-foreground">{tr('pantalla-archivos.comun.abriendo')}</li> : 'error' in h ? <li style={{ paddingLeft: 36 + nivel * 8 }} className="py-1 text-[13px] text-destructive">{h.error}</li> : (
              <>
                {h.entradas.filter((x) => seMuestra(x.ruta)).map((x) => fila(x, nivel + 1))}
                {!h.entradas.length && <li style={{ paddingLeft: 36 + nivel * 8 }} className="h-[22px] text-[13px] leading-[22px] text-muted-foreground">{tr('pantalla-archivos.comun.vacia')}</li>}
                {h.mas > 0 && <li style={{ paddingLeft: 36 + nivel * 8 }} className="h-[22px] text-[13px] leading-[22px] text-muted-foreground">{tr('pantalla-archivos.comun.y_mas', { n: h.mas })}</li>}
              </>
            )}
          </ul>
        )}
      </li>
    )
  }

  const raiz = hijos['']
  if (error && !raiz) return <div className="p-6"><Dicho>{error}</Dicho></div>
  return (
    <div ref={setMarco} className="flex h-full min-h-0 w-full min-w-0">
      <aside aria-label={tr('pantalla-archivos.archivos.aria')} style={{ width: anchoCarpetas.ancho }} className={cn('relative flex min-w-[180px] shrink flex-col bg-fondo', !veCarpetas && 'hidden')}>
        <Divisor {...anchoCarpetas} etiqueta={tr('pantalla-archivos.archivos.achicar_carpetas')} lado="izquierda" />
        {vista === 'cambios' ? <Cambios id={id} nombreApp={a.nombre} viendo={activa} alVer={(r, p) => abrir(pestanaDiferencias({ ruta: r, lado: p ? 'indice' : 'arbol' }))} alAbrir={(r) => (abrir(r), abrirCarpetas(ancestros(r)))} /> : <>
        <div className="flex h-9 shrink-0 items-center gap-1 pr-1 pl-4">
          <span className="min-w-0 flex-1 truncate text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{a.nombre}</span>
          <button type="button" title={tr('pantalla-archivos.archivos.volver_carpetas')} aria-label={tr('pantalla-archivos.archivos.volver_carpetas')} onClick={() => abiertas.forEach((c) => void cargar(c))} className="grid size-7 cursor-pointer place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"><RefreshCw className="size-3.5" aria-hidden /></button>
          <button type="button" title={tr('pantalla-archivos.archivos.cerrar_todas')} aria-label={tr('pantalla-archivos.archivos.cerrar_todas')} onClick={() => setAbiertas(new Set(['']))} className="grid size-7 cursor-pointer place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"><Plegar /></button>
          <button type="button" title={tr('pantalla-archivos.archivos.cerrar_panel')} aria-label={tr('pantalla-archivos.archivos.cerrar_panel')} onClick={() => setConCarpetas(false)} className="grid size-7 cursor-pointer place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"><X className="size-3.5" aria-hidden /></button>
        </div>
        <div className="px-2 pb-2">
          <input type="search" aria-label={tr('pantalla-archivos.archivos.buscar_aria')} placeholder={tr('pantalla-archivos.archivos.buscar_placeholder')} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setQ('')} className="h-7 w-full rounded bg-[var(--campo)] px-2 text-[13px] outline-none focus-visible:ring-1 focus-visible:ring-ring" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pb-4">
          {q.trim() ? (
            !hallados ? <p className="px-4 text-[13px] text-muted-foreground">{tr('pantalla-archivos.archivos.buscando')}</p> : !hallados.length ? <p className="px-4 text-[13px] text-muted-foreground">{tr('pantalla-archivos.archivos.sin_resultados')}</p> : (
              <ul role="listbox" aria-label={tr('pantalla-archivos.archivos.encontrados')}>
                {hallados.filter((e) => seMuestra(e.ruta)).map((e) => (
                  <li key={e.ruta}>
                    <button type="button" title={e.ruta} onClick={() => (e.carpeta ? (setQ(''), abrirCarpetas([...ancestros(e.ruta), e.ruta])) : (abrir(e.ruta), abrirCarpetas(ancestros(e.ruta))))} className={cn('flex h-[22px] w-full cursor-pointer items-center gap-1.5 px-3 text-left text-[13px] hover:bg-accent/60', e.ruta === activa && 'bg-accent')}>
                      {e.carpeta ? <IconoCarpeta nombre={e.nombre} abierta={false} /> : <IconoArchivo nombre={e.nombre} />}
                      <span className="shrink-0">{e.nombre}</span>
                      <span className="min-w-0 truncate text-xs text-muted-foreground">{padre(e.ruta)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : !raiz ? <Espera>{tr('pantalla-archivos.archivos.mirando')}</Espera> : 'error' in raiz ? <p className="px-4 text-[13px] text-destructive">{raiz.error}</p> : (
            <ul role="tree" aria-label={tr('pantalla-archivos.archivos.aria_carpetas')}>
              {raiz.entradas.filter((e) => seMuestra(e.ruta)).map((e) => fila(e, 0))}
              {raiz.mas > 0 && <li className="px-4 text-[13px] text-muted-foreground">{tr('pantalla-archivos.comun.y_mas', { n: raiz.mas })}</li>}
            </ul>
          )}
        </div>
        {/* «Línea de tiempo» al pie del Explorador, como VS Code: plegada ocupa solo su cabecera */}
        {tiempo.abierta && <Raya alto={tiempo.alto} ponerAlto={tiempo.ponerAlto} etiqueta={tr('pantalla-linea-tiempo.titulo')} />}
        <div className="flex min-h-0 shrink-0 flex-col" style={tiempo.abierta ? { height: tiempo.alto } : undefined}>
          <LineaTiempo app={id} ruta={enTiempo} hayGit={hayGit} abierta={tiempo.abierta} alternar={tiempo.alternar} />
        </div>
        </>}
      </aside>
      <section aria-label={tr('pantalla-archivos.comun.editor')} className={cn('flex min-w-[260px] flex-1 flex-col', !veEditor && 'hidden')}>
        {(

          <div role="tablist" aria-label={tr('pantalla-archivos.archivos.aria_pestanas')} onWheel={(e) => e.deltaY && (e.currentTarget.scrollLeft += e.deltaY)} style={{ scrollbarWidth: 'none' }} className="flex h-9 shrink-0 items-stretch overflow-x-auto bg-fondo">
            {(
              <button type="button" aria-pressed={veCarpetas} title={veCarpetas ? tr('pantalla-archivos.archivos.esconder_carpetas') : tr('pantalla-archivos.archivos.ver_carpetas')} aria-label={veCarpetas ? tr('pantalla-archivos.archivos.esconder_carpetas') : tr('pantalla-archivos.archivos.ver_carpetas')} onClick={() => muestra(conCarpetas, veCarpetas, setConCarpetas)} className={cn('grid w-9 shrink-0 cursor-pointer place-items-center hover:text-foreground', veCarpetas ? 'text-enlace' : 'text-muted-foreground')}>
                <FolderOpen className="size-4" aria-hidden />
              </button>
            )}
            {pestanas.map((r) => {
              const sucia = sucias.has(r)
              const es = r === activa
              return (
                <div
                  key={r}
                  role="tab"
                  aria-selected={es}
                  tabIndex={0}
                  title={r}
                  onClick={() => setActiva(r)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setActiva(r)}
                  onAuxClick={(e) => e.button === 1 && cerrar(r)}
                  className={cn('group/p relative flex shrink-0 cursor-pointer items-center gap-1.5 pr-1.5 pl-3 text-[13px] outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset', es ? 'bg-background text-foreground' : 'text-muted-foreground hover:text-foreground')}
                >
                  {es && <span className="absolute inset-x-0 top-0 h-px bg-ring" aria-hidden />}
                  <IconoArchivo nombre={nombreDe(deDiferencias(r)?.ruta ?? r)} />
                  <span className="whitespace-nowrap">{etiquetaDe(r)}</span>
                  {(repetidos.get(etiquetaDe(r)) ?? 0) > 1 && <span className="text-xs whitespace-nowrap text-muted-foreground">{nombreDe(padre(deDiferencias(r)?.ruta ?? r) || '.')}</span>}
                  <button
                    type="button"
                    aria-label={sucia ? tr('pantalla-archivos.archivos.cerrar_sucia', { nombre: nombreDe(r) }) : tr('pantalla-archivos.archivos.cerrar', { nombre: nombreDe(r) })}
                    onClick={(e) => (e.stopPropagation(), cerrar(r))}
                    className={cn('grid size-5 cursor-pointer place-items-center rounded hover:bg-accent', !sucia && !es && 'opacity-0 group-hover/p:opacity-100 focus-visible:opacity-100')}
                  >
                    {sucia ? <span className="size-2 rounded-full bg-foreground/80 group-hover/p:hidden" data-sin-guardar aria-hidden /> : null}
                    <X className={cn('size-3.5', sucia && 'hidden group-hover/p:block')} aria-hidden />
                  </button>
                </div>
              )
            })}
            <div className="sticky right-0 ml-auto flex shrink-0 bg-fondo">
              {/* los botones de la pestaña de diferencias (EditorDiferencias los pone aquí, como la barra del editor de VS Code) */}
              {activa && deDiferencias(activa) && <div ref={setBarraDif} className="flex shrink-0 items-stretch" />}
              {activa && !deDiferencias(activa) && (
                <Anotar app={id} ligada={() => (sel && sel.ruta === activa ? { tipo: 'archivo', ruta: activa, desde: sel.desde, hasta: sel.hasta } : { tipo: 'archivo', ruta: activa })} className="flex shrink-0 cursor-pointer items-center gap-1.5 px-3 text-[13px] font-medium text-muted-foreground hover:text-foreground">
                  <StickyNote className="size-3.5" aria-hidden />
                  {sel && sel.ruta === activa ? tr('pantalla-archivos.comun.anotar_renglones') : tr('pantalla-archivos.comun.anotar')}
                  <Puntito n={pendientes(notas, (l) => l.tipo === 'archivo' && l.ruta === activa)} />
                </Anotar>
              )}
              {lado && (
                <button type="button" aria-pressed={veLado} title={veLado ? tr('pantalla-archivos.archivos.cerrar_lado', { nombre: nombreLado }) : tr('pantalla-archivos.archivos.ver_lado', { nombre: nombreLado })} onClick={() => muestra(conLado, veLado, setConLado)} className={cn('flex shrink-0 cursor-pointer items-center gap-1.5 bg-fondo px-3 text-[13px] font-medium whitespace-nowrap hover:text-foreground', veLado ? 'text-enlace' : 'text-muted-foreground')}>
                  <Eye className="size-3.5" aria-hidden />
                  {nombreLado}
                </button>
              )}
              <button type="button" aria-pressed={ia.abierto} title={ia.abierto ? tr('pantalla-archivos.archivos.esconder_chat') : tr('pantalla-archivos.archivos.conversar')} onClick={ia.alternar} className={cn('flex shrink-0 cursor-pointer items-center gap-1.5 bg-fondo px-3 text-[13px] font-medium hover:text-foreground', ia.abierto ? 'text-enlace' : 'text-muted-foreground')}>
                <Chispa />
                {tr('pantalla-archivos.comun.ia')}
              </button>
            </div>
          </div>
        )}
        {pestanas.map((r) => (
          <div key={r} className={cn('flex min-h-0 flex-1 flex-col', r !== activa && 'hidden')}>
            {deDiferencias(r) ? <EditorDiferencias app={id} clave={r} activo={r === activa} barra={barraDif} onSucio={marcarSucia(r)} alAbrir={(x) => (abrir(x), abrirCarpetas(ancestros(x)))} /> : <Codigo ruta={r} activo={r === activa} onSucio={marcarSucia(r)} onSeleccion={marcarSeleccion(r)} />}
          </div>
        ))}
        {!pestanas.length && <div className="flex flex-1 items-center justify-center p-8 text-center text-muted-foreground">{raiz ? tr('pantalla-archivos.archivos.elige_archivo') : ''}</div>}
      </section>
      {/* aquí va la IA, a la derecha: si está vacío no ocupa lugar */}
      {lado && veLado && (
        <div className="relative flex min-h-0 min-w-[300px] shrink" style={{ width: anchoLado.ancho }}>
          <Divisor {...anchoLado} etiqueta={tr('pantalla-archivos.archivos.achicar_lado', { nombre: nombreLado })} lado="derecha" />
          {lado({ cerrar: () => setConLado(false), abrirIa: ia.abrir })}
        </div>
      )}
      <div id="lado-ia" className={cn('flex min-h-0 max-w-full min-w-[min(300px,100%)] shrink flex-col empty:hidden', !veEditor && 'flex-1')}>
        {ia.abierto && (
          <LadoIa
            onCerrar={ia.alternar}
            app={id}
            archivoActual={activa && !deDiferencias(activa) ? activa : null}
            renglones={sel && sel.ruta === activa ? sel : null}
            onVerEnArchivos={(r) => (abrir(r), abrirCarpetas(ancestros(r)), veEditor || ia.alternar())}
            onCambios={() => abiertas.forEach((c) => void cargar(c))}
            ancho={veEditor ? ia.ancho : undefined}
            ponerAncho={ia.ponerAncho}
          />
        )}
      </div>
    </div>
  )
}

const Chispa = () => (
  <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden><path d="M8 1.5l1.4 3.6 3.6 1.4-3.6 1.4L8 11.5 6.6 7.9 3 6.5l3.6-1.4L8 1.5zM12.5 10.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4z" /></svg>
)
const Plegar = () => (
  <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><rect x="2.5" y="2.5" width="11" height="11" rx="1.5" /><path d="M5.5 8h5" /></svg>
)
function IconoCarpeta({ nombre, abierta }: { nombre: string; abierta: boolean }) {
  if (nombre === '.git') return <FolderGit2 className="size-4 shrink-0 text-[#e06c4c]" aria-hidden />
  if (nombre === 'node_modules') return <FolderArchive className="size-4 shrink-0 text-[#8bc34a]/80" aria-hidden />
  if (abierta) return <FolderOpen className="size-4 shrink-0 text-[#d7b46a]" aria-hidden />
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-[#d7b46a]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
    </svg>
  )
}
/** Un ícono chico por tipo, como en los editores: con letras y colores de cada lenguaje. */
const LETRAS: [RegExp, string, string][] = [
  [/\.tsx?$/, 'TS', '#4aa3df'],
  [/\.(jsx?|mjs|cjs)$/, 'JS', '#e3c84b'],
  [/\.(css|scss|sass|less)$/, '#', '#b07fd4'],
  [/\.html?$/, '<>', '#e8754f'],
  [/\.mdx?$/, 'M', '#5fa8c9'],
  [/\.(ya?ml|toml|ini)$/, '≡', '#d36f6f'],
  [/\.(sh|bash|ps1|bat)$/, '>_', '#8bc34a'],
  [/\.(py)$/, 'PY', '#5d9fd6'],
  [/\.(sql|prisma)$/, 'DB', '#c792ea'],
  [/\.pdf$/, 'PDF', '#e5675f'],
  [/\.(xlsx?|xlsm|csv|tsv)$/, 'XLS', '#4fb36b'],
  [/\.docx?$/, 'DOC', '#5d9fd6'],
  [/(^|\/)Dockerfile$|\.dockerignore$/, 'D', '#3d9ae6'],
]
function IconoArchivo({ nombre }: { nombre: string }) {
  const n = nombre.toLowerCase()
  if (/\.(tsx|jsx)$/.test(n)) return <FileCode2 className="size-4 shrink-0 text-[#4fc1e9]" aria-hidden />
  if (/(lock\.json|\.lock|lockb|lock\.ya?ml)$/.test(n)) return <Lock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
  if (/\.json5?$/.test(n)) return <FileJson className="size-4 shrink-0 text-[#e3c84b]" aria-hidden />
  if (/\.(png|jpe?g|gif|webp|svg|ico|avif|bmp)$/.test(n)) return <Image className="size-4 shrink-0 text-[#4fb38b]" aria-hidden />
  const l = LETRAS.find(([re]) => re.test(n))
  if (l) return <span aria-hidden className="inline-flex w-4 shrink-0 justify-center font-mono text-[9.5px] leading-none font-bold tracking-tighter" style={{ color: l[2] }}>{l[1]}</span>
  return <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
}
