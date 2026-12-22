/**
 * «Mapa de piezas»: las partes de la app como un rompecabezas sobre una mesa de trabajo.
 *
 * Cada pieza encaja con sus vecinas (geometría en encaje.ts) y se pinta por tipo: lo que pone Puzel (azul), lo de
 * adentro (gris azulado), páginas (verde azulado), pruebas (verde) e ideas (rayado gris). La elegida se marca con un
 * tono más fuerte, nunca con un contorno. A la derecha: qué hace, sus archivos (abren el editor), con qué se conecta,
 * el proveedor que usa (con su logo y la Tienda) y de dónde salió. «Lista» muestra lo mismo como tabla.
 *
 * Los datos vienen del motor (GET /apps/:id/mapa → packages/puzel/src/pantallas.ts mapaDe + mapa-piezas.ts): todo sale
 * del código de la app; los proveedores de una idea van marcados como sugerencia.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  Boxes, CalendarDays, CircleUser, CreditCard, Database, FileText, Gauge, Heart, House, KeyRound, Layers, LayoutDashboard, Lightbulb, Mail, MessagesSquare,
  Moon, Newspaper, Package, Plug, Plus, Puzzle, ReceiptText, Search, ShieldCheck, ShoppingCart, Star, Truck,
} from '@/components/icons'
import { logoDe } from '@/components/LogoDe'
import { ElegirApp, Espera, Hoja, SinApp, useMiApp } from '@/components/piezas-ui'
import { IconoConexion, type ConIcono } from '@/routes/conexiones/IconoConexion'
import { SinTerminar } from '@/routes/mi/paginas'
import { Anotar, Puntito, useNotasDe } from '@/escritorio/Notas'
import { cn } from '@/lib/cn'
import { enumerar, useT } from '@/lib/idioma'
import { abrirEnArchivos, IR, pendientes, tomarIr } from '@/lib/notas'
import { usePedirle } from '@/lib/pedirle'
import { useDatos, type Resumen } from '@/lib/taller'
import { alcance, columnas, encajar, MEDIDAS, tamano } from './encaje'

// ---------------------------------------------------------------- datos (iguales a packages/puzel/src/mapa-piezas.ts)
export type TipoPieza = 'base' | 'adentro' | 'pagina' | 'prueba' | 'falta'
export interface ProveedorPieza { id: string; nombre: string; conexion?: string; sugerido?: boolean; listo?: boolean }
export interface PiezaMapa {
  id: string
  nombre: string
  /** una idea: su nombre en español, para el pedido a la IA */
  original?: string
  tipo: TipoPieza
  detalle: string
  icono: string
  archivos: string[]
  proveedores: ProveedorPieza[]
  vecinos: { id: string; por: 'usa' | 'la_usa' | 'llama' | 'la_llama' | 'datos' | 'archivo' }[]
  origen: { tipo: 'base' | 'app' | 'pieza' | 'pruebas' | 'idea' | 'tienda'; piezas?: string[]; apps?: string[]; cumple?: number; total?: number }
}
type Conexion = ConIcono & { id: string }

export const ORDEN: TipoPieza[] = ['base', 'adentro', 'pagina', 'prueba', 'falta']
/** Las piezas en el orden de la mesa: por tipo, y dentro de cada tipo como las entrega el motor. */
export const ordenar = (ps: PiezaMapa[]) => ORDEN.flatMap((t) => ps.filter((p) => p.tipo === t))

const ICONOS: Record<string, ComponentType<{ className?: string }>> = {
  cuentas: CircleUser, permisos: KeyRound, correos: Mail, respaldos: Database, pagos: CreditCard, catalogo: Package, carrito: ShoppingCart,
  pedidos: ReceiptText, stock: Boxes, cupones: Star, envios: Truck, favoritos: Heart, reservas: CalendarDays, articulos: Newspaper,
  mensajes: MessagesSquare, recurso: Layers, conexion: Plug, portada: House, administrar: LayoutDashboard, buscador: Search,
  modo_oscuro: Moon, mucha_gente: Gauge, seguridad: ShieldCheck,
}
/** Para una idea, el dibujo sale de su nombre (es texto libre de la comparación). */
const IDEAS: [RegExp, string][] = [[/pag|cobr|pay|checkout/i, 'pagos'], [/correo|aviso|notific|boletin|boletín/i, 'correos'], [/busc|search/i, 'buscador'], [/carrito|cart/i, 'carrito'], [/favorit|wish/i, 'favoritos'], [/reserv|agenda|calend/i, 'reservas'], [/envi|despach|shipping/i, 'envios'], [/cup[oó]n|descuento/i, 'cupones'], [/mensaj|chat/i, 'mensajes'], [/oscuro|dark/i, 'modo_oscuro'], [/admin|panel/i, 'administrar'], [/cuenta|login|entrar/i, 'cuentas']]
export function IconoPieza({ p, className }: { p: Pick<PiezaMapa, 'icono' | 'nombre' | 'tipo'>; className?: string }) {
  const k = p.tipo === 'falta' ? (IDEAS.find(([re]) => re.test(p.nombre))?.[1] ?? 'idea') : p.icono
  const I = ICONOS[k] ?? (k === 'idea' ? Lightbulb : Puzzle)
  return <I className={className} aria-hidden />
}

// ---------------------------------------------------------------- estilo (plano: tonos de fondo, sin bordes ni sombras)
const CSS = `
.mp{--mp-mesa:#f5f6f8;--mp-punto:#dcdfe4;--mp-raya1:#eceef1;--mp-raya2:#dfe2e7;--mp-barra:#eef0f3;--mp-panel:#ffffff;--mp-cabeza:#f5f6f8;--mp-cabeza-t:#6c707e;
--mp-chip:#f2f3f5;--mp-t1:#1e1f22;--mp-t2:#3d3f46;--mp-t3:#6c707e;--mp-azul:#3574f0;--mp-azul-h:#2f66d6;--mp-gris:#ebecf0;--mp-gris-h:#dfe1e5;--mp-enlace:#2f6fd6;
--mp-tabs:#e9eaee;--mp-tab:#ffffff;--mp-fila:#f7f8fa;--mp-sel:#e8effc;--mp-prov:rgba(255,255,255,.94);--mp-prov-t:#2b2d33;
--mp-base:#2f6fd6;--mp-base-f:#1f55b3;--mp-adentro:#55617a;--mp-adentro-f:#3c465a;--mp-pagina:#187a71;--mp-pagina-f:#0f5a53;--mp-prueba:#2b8a4b;--mp-prueba-f:#1d6636;
--mp-falta:#c3c7ce;--mp-falta-f:#b5bac3;--mp-falta-t:#3d3f46;--mp-tile-idea:rgba(30,31,34,.07)}
.dark .mp{--mp-mesa:#191a1c;--mp-punto:#2c2e32;--mp-raya1:#2a2c30;--mp-raya2:#33363b;--mp-barra:#232427;--mp-panel:#232427;--mp-cabeza:#2b2d30;--mp-cabeza-t:#8b8f96;
--mp-chip:#2f3135;--mp-t1:#dfe1e5;--mp-t2:#c4c7cc;--mp-t3:#8b8f96;--mp-azul:#3574f0;--mp-azul-h:#4682f5;--mp-gris:#393b40;--mp-gris-h:#43454a;--mp-enlace:#6cb6eb;
--mp-tabs:#1a1b1e;--mp-tab:#3a3d41;--mp-fila:#26272a;--mp-sel:#2b3445;--mp-prov:rgba(10,11,12,.45);--mp-prov-t:#e6e8eb;
--mp-base:#2d6bc4;--mp-base-f:#3d86e6;--mp-adentro:#4b5568;--mp-adentro-f:#5f6b82;--mp-pagina:#17736b;--mp-pagina-f:#1f9186;--mp-prueba:#2a7d45;--mp-prueba-f:#36a05a;
--mp-falta:#4a4d53;--mp-falta-f:#3e4146;--mp-falta-t:#c4c7cc;--mp-tile-idea:rgba(255,255,255,.06)}
.mp{font-family:'Inter Variable',Inter,system-ui,sans-serif;font-size:13px;color:var(--mp-t1)}
.mp .mono{font-family:'JetBrains Mono Variable','JetBrains Mono',ui-monospace,monospace}
.mp :is(button,a):focus-visible{outline:2px solid var(--mp-azul);outline-offset:2px}
.mp .mp-pieza path{transition:fill .12s}
.mp .mp-btn-azul{background:var(--mp-azul);color:#fff}.mp .mp-btn-azul:hover{background:var(--mp-azul-h)}
.mp .mp-btn-gris{background:var(--mp-gris);color:var(--mp-t1)}.mp .mp-btn-gris:hover{background:var(--mp-gris-h)}
`
const COLOR: Record<TipoPieza, string> = { base: 'var(--mp-base)', adentro: 'var(--mp-adentro)', pagina: 'var(--mp-pagina)', prueba: 'var(--mp-prueba)', falta: 'var(--mp-falta)' }
const FUERTE: Record<TipoPieza, string> = { base: 'var(--mp-base-f)', adentro: 'var(--mp-adentro-f)', pagina: 'var(--mp-pagina-f)', prueba: 'var(--mp-prueba-f)', falta: 'var(--mp-falta-f)' }

// ---------------------------------------------------------------- página
export function MapaPiezasPage() {
  const t = useT()
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <Hoja titulo={t('mapa-piezas.titulo')}><p role="alert">{error}</p></Hoja> : <SinApp para={t('pantalla-mi-3.marco.sin_app')} />
  if (!app.hecha) return <Hoja titulo={t('mapa-piezas.titulo')} acciones={<ElegirApp />}><SinTerminar app={app} /></Hoja>
  return <MapaPiezas key={app.id} a={app} />
}

function MapaPiezas({ a }: { a: Resumen }) {
  const t = useT()
  const d = useDatos<{ piezas: PiezaMapa[] }>(`/apps/${a.id}/mapa`)
  const piezas = useMemo(() => (d.datos ? ordenar(d.datos.piezas) : null), [d.datos])
  const [sel, setSel] = useState<string | null>(null)
  const [vista, setVista] = useState<'mapa' | 'lista'>('mapa')
  const notas = useNotasDe(a.id)
  const pedirle = usePedirle()
  // los logos que no son oficiales salen del catálogo de la Tienda (ícono de su sitio o iniciales)
  const faltaCatalogo = !!piezas?.some((p) => p.proveedores.some((v) => v.conexion && !logoDe(v.nombre)?.claro))
  const cat = useDatos<{ conexiones: Conexion[] }>(faltaCatalogo ? '/conexiones' : null)
  const conexiones = useMemo(() => new Map((cat.datos?.conexiones ?? []).map((c) => [c.id, c])), [cat.datos])
  // desde «Notas»: queda elegida la pieza de la nota
  useEffect(() => {
    const n = piezas && tomarIr(IR.mapa)
    const p = n ? piezas!.find((x) => x.nombre === n) : null
    if (p) setSel(p.id)
  }, [piezas])
  const elegida = piezas?.find((p) => p.id === sel) ?? piezas?.[0] ?? null
  const notasDe = (p: PiezaMapa) => pendientes(notas, (l) => l.tipo === 'pieza' && l.nombre === p.nombre)
  const puestas = piezas?.filter((p) => p.tipo !== 'falta').length ?? 0
  return (
    <div className="mp flex h-full min-h-0 flex-col" style={{ background: 'var(--mp-panel)' }}>
      <style>{CSS}</style>
      <header className="flex min-h-14 flex-none flex-wrap items-center gap-x-3.5 gap-y-2 px-6 py-2">
        <h1 className="m-0 text-[15px] font-semibold">{t('mapa-piezas.titulo')}</h1>
        {piezas && <span className="mono text-xs" style={{ color: 'var(--mp-t3)' }}>{t('mapa-piezas.cuenta', { n: puestas, ideas: piezas.length - puestas })}</span>}
        <div className="ml-auto flex flex-wrap items-center gap-2.5">
          <ElegirApp />
          <div role="tablist" aria-label={t('mapa-piezas.vista')} className="flex gap-0.5 rounded-[5px] p-0.5" style={{ background: 'var(--mp-tabs)' }}>
            {(['mapa', 'lista'] as const).map((v) => (
              <button key={v} type="button" role="tab" aria-selected={vista === v} onClick={() => setVista(v)} className="h-[26px] cursor-pointer rounded px-3 text-xs" style={vista === v ? { background: 'var(--mp-tab)', color: 'var(--mp-t1)' } : { color: 'var(--mp-t3)' }}>
                {t(`mapa-piezas.vista.${v}`)}
              </button>
            ))}
          </div>
          <button type="button" className="mp-btn-azul flex h-7 cursor-pointer items-center gap-1.5 rounded px-3 text-xs font-medium" onClick={() => pedirle('Agrega a mi app una pieza nueva: ')}>
            <Plus className="size-3.5" aria-hidden /> {t('mapa-piezas.agregar')}
          </button>
        </div>
      </header>
      {!piezas || !elegida ? (
        d.error ? (
          <div role="alert" className="flex items-center gap-3 px-6 py-4">
            {d.error}
            <button type="button" className="mp-btn-gris h-[30px] cursor-pointer rounded px-3 text-xs" onClick={d.otraVez}>{t('mapa-piezas.reintentar')}</button>
          </div>
        ) : (
          <Espera>{t('mapa-piezas.mirando')}</Espera>
        )
      ) : (
        <div className="flex min-h-0 flex-1 max-lg:flex-col max-lg:overflow-y-auto">
          <section className="flex min-w-0 flex-1 flex-col lg:min-h-[420px]" style={{ background: 'var(--mp-mesa)' }} aria-label={t('mapa-piezas.partes')}>
            {vista === 'mapa' ? (
              <Mesa piezas={piezas} elegida={elegida.id} elegir={setSel} notasDe={notasDe} conexiones={conexiones} />
            ) : (
              <Tabla piezas={piezas} elegida={elegida.id} elegir={setSel} notasDe={notasDe} conexiones={conexiones} />
            )}
            <Leyenda piezas={piezas} />
          </section>
          <Panel a={a} p={elegida} piezas={piezas} elegir={setSel} conexiones={conexiones} notas={notasDe(elegida)} pedirle={pedirle} />
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- la mesa con el rompecabezas
const ANGOSTO = '(max-width: 1023px)'
function useAngosto() {
  const [si, setSi] = useState(() => typeof window !== 'undefined' && window.matchMedia(ANGOSTO).matches)
  useEffect(() => {
    const m = window.matchMedia(ANGOSTO)
    const f = () => setSi(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return si
}
const M = MEDIDAS
const ALC = alcance()
function Mesa({ piezas, elegida, elegir, notasDe, conexiones }: { piezas: PiezaMapa[]; elegida: string; elegir: (id: string) => void; notasDe: (p: PiezaMapa) => number; conexiones: Map<string, Conexion> }) {
  const t = useT()
  const id = useId().replace(/:/g, '')
  const caja = useRef<HTMLDivElement>(null)
  const [lugar, setLugar] = useState({ w: 900, h: 560 })
  useLayoutEffect(() => {
    const el = caja.current
    if (!el) return
    const medir = () => setLugar({ w: el.clientWidth, h: el.clientHeight })
    medir()
    const o = new ResizeObserver(medir)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  // las columnas se adaptan al espacio: no más de las que caben a tamaño legible
  const caben = Math.max(1, Math.floor((lugar.w - 48) / (M.w * 0.8)))
  const cols = Math.min(columnas(piezas.length), caben)
  const trazos = useMemo(() => encajar(piezas.length, cols), [piezas.length, cols])
  const { ancho, alto } = tamano(piezas.length, cols)
  // en pantallas angostas la mesa crece con el rompecabezas (la página es la que se desplaza)
  const angosto = useAngosto()
  const escala = angosto ? Math.max(0.55, Math.min(1, (lugar.w - 48) / ancho)) : Math.max(0.8, Math.min(1.15, (lugar.w - 48) / ancho, (lugar.h - 48) / alto))
  const teclas = (e: React.KeyboardEvent, i: number) => {
    const mover = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]
    if (mover === undefined) return
    const j = i + mover
    if (j < 0 || j >= piezas.length) return
    e.preventDefault()
    elegir(piezas[j]!.id)
    ;(e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-i="${j}"]`))?.focus()
  }
  return (
    <div ref={caja} className="relative min-h-0 flex-1 overflow-auto" style={angosto ? { flex: 'none', height: alto * escala + 48, overflow: 'visible' } : undefined}>
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full">
        <defs>
          <pattern id={`${id}-puntos`} width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="var(--mp-punto)" /></pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id}-puntos)`} />
      </svg>
      <div className="relative grid min-h-full place-items-center p-6">
        <div className="relative" style={{ width: ancho * escala, height: alto * escala }}>
          <svg aria-hidden width={ancho * escala} height={alto * escala} viewBox={`0 0 ${ancho} ${alto}`} className="mp-pieza absolute inset-0 overflow-visible">
            <defs>
              <pattern id={`${id}-rayas`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="8" height="8" fill="var(--mp-raya1)" />
                <rect width="3" height="8" fill="var(--mp-raya2)" />
              </pattern>
            </defs>
            {trazos.map((tr) => {
              const p = piezas[tr.i]!
              const activa = p.id === elegida
              const relleno = p.tipo === 'falta' && !activa ? `url(#${id}-rayas)` : activa ? FUERTE[p.tipo] : COLOR[p.tipo]
              return <path key={p.id} d={tr.d} fill={relleno} stroke="var(--mp-mesa)" strokeWidth={3} strokeLinejoin="round" className="cursor-pointer" style={{ pointerEvents: 'auto' }} onClick={() => elegir(p.id)} />
            })}
          </svg>
          {trazos.map((tr) => {
            const p = piezas[tr.i]!
            const idea = p.tipo === 'falta'
            const n = notasDe(p)
            return (
              <button
                key={p.id}
                type="button"
                data-i={tr.i}
                aria-pressed={p.id === elegida}
                aria-label={`${p.nombre} · ${t(`mapa-piezas.tipo.${p.tipo}`)}`}
                title={p.nombre}
                tabIndex={p.id === elegida ? 0 : -1}
                onClick={() => elegir(p.id)}
                onKeyDown={(e) => teclas(e, tr.i)}
                className="absolute flex cursor-pointer flex-col items-center justify-center gap-[7px] rounded-md border-0 bg-transparent p-0"
                style={{ left: (tr.x + ALC) * escala, top: (tr.y + ALC) * escala, width: (M.w - 2 * ALC) * escala, height: (M.h - 2 * ALC) * escala, color: idea ? 'var(--mp-falta-t)' : '#fff' }}
              >
                <span aria-hidden className="grid size-[34px] place-items-center rounded-[9px]" style={{ background: idea ? 'var(--mp-tile-idea)' : 'rgba(255,255,255,.16)' }}>
                  <IconoPieza p={p} className="size-[19px]" />
                </span>
                <span className="flex max-w-full items-center gap-1 text-[13px] font-semibold tracking-[.01em]">
                  <span className="truncate">{p.nombre}</span>
                  <Puntito n={n} />
                </span>
                {p.proveedores.length > 0 ? (
                  <span className="flex max-w-full gap-[3px]" aria-hidden>
                    {p.proveedores.slice(0, 3).map((v) => (
                      <span key={v.id} title={v.nombre} className="flex h-[18px] min-w-0 items-center gap-1 rounded px-1.5 text-[10.5px] font-semibold" style={{ background: 'var(--mp-prov)', color: 'var(--mp-prov-t)' }}>
                        <Logo v={v} conexiones={conexiones} chico />
                        {p.proveedores.length === 1 && <span className="truncate">{v.nombre}</span>}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="text-[11px] opacity-85">{t(`mapa-piezas.tipo.${p.tipo}`)}</span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** El logo de un proveedor: el oficial (con su variante para fondo oscuro) o, si no hay, el de la Tienda. */
function Logo({ v, conexiones, chico }: { v: ProveedorPieza; conexiones: Map<string, Conexion>; chico?: boolean }) {
  const l = logoDe(v.nombre) ?? logoDe(v.id.replace(/-/g, ' '))
  const tam = chico ? 'size-[11px]' : 'size-4'
  if (l?.claro)
    return (
      <span aria-hidden className={cn('grid shrink-0 place-items-center', tam)}>
        <img src={l.claro} alt="" className={cn('max-h-full max-w-full object-contain', l.oscuro && 'dark:hidden')} />
        {l.oscuro && <img src={l.oscuro} alt="" className="max-h-full max-w-full object-contain not-dark:hidden" />}
      </span>
    )
  const c = v.conexion ? conexiones.get(v.conexion) : undefined
  if (c) return <span className={cn('grid shrink-0 place-items-center [&>span]:!size-full', tam)}><IconoConexion c={c} tam="xs" /></span>
  return null
}

function Leyenda({ piezas }: { piezas: PiezaMapa[] }) {
  const t = useT()
  return (
    <div className="flex min-h-10 flex-none flex-wrap items-center gap-x-5 gap-y-1.5 px-6 py-2" style={{ background: 'var(--mp-barra)' }}>
      <ul className="contents" aria-label={t('mapa-piezas.leyenda')}>
        {ORDEN.map((k) => (
          <li key={k} className="flex items-center gap-[7px] text-xs" style={{ color: 'var(--mp-t2)' }}>
            <span aria-hidden className="size-3 rounded-[3px]" style={{ background: COLOR[k] }} />
            {t(`mapa-piezas.tipo.${k}`)}
            <span className="mono text-[11px]" style={{ color: 'var(--mp-t3)' }}>{piezas.filter((p) => p.tipo === k).length}</span>
          </li>
        ))}
      </ul>
      <span className="ml-auto text-xs" style={{ color: 'var(--mp-t3)' }}>{t('mapa-piezas.toca')}</span>
    </div>
  )
}

// ---------------------------------------------------------------- la lista
function Tabla({ piezas, elegida, elegir, notasDe, conexiones }: { piezas: PiezaMapa[]; elegida: string; elegir: (id: string) => void; notasDe: (p: PiezaMapa) => number; conexiones: Map<string, Conexion> }) {
  const t = useT()
  const nombre = new Map(piezas.map((p) => [p.id, p.nombre]))
  const th = 'h-[30px] px-3 text-left text-[11px] font-semibold tracking-[.05em] uppercase'
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full border-collapse text-[13px]">
        <thead className="sticky top-0" style={{ background: 'var(--mp-cabeza)', color: 'var(--mp-cabeza-t)' }}>
          <tr>
            {(['pieza', 'tipo', 'proveedor', 'archivos', 'conecta', 'origen'] as const).map((c) => <th key={c} scope="col" className={cn(th, c === 'pieza' && 'pl-6')}>{t(`mapa-piezas.col.${c}`)}</th>)}
          </tr>
        </thead>
        <tbody>
          {piezas.map((p) => {
            const activa = p.id === elegida
            return (
              <tr key={p.id} className="cursor-pointer align-top" style={{ background: activa ? 'var(--mp-sel)' : undefined }} onClick={() => elegir(p.id)}>
                <td className="py-2 pr-3 pl-6">
                  <button type="button" aria-pressed={activa} onClick={(e) => (e.stopPropagation(), elegir(p.id))} className="flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-left font-medium" style={{ color: 'var(--mp-t1)' }}>
                    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-[6px]" style={{ background: p.tipo === 'falta' ? 'var(--mp-chip)' : COLOR[p.tipo], color: p.tipo === 'falta' ? 'var(--mp-t2)' : '#fff' }}><IconoPieza p={p} className="size-3.5" /></span>
                    {p.nombre}
                    <Puntito n={notasDe(p)} />
                  </button>
                </td>
                <td className="px-3 py-2 whitespace-nowrap" style={{ color: 'var(--mp-t2)' }}>
                  <span className="flex items-center gap-1.5"><span aria-hidden className="size-2 rounded-[2px]" style={{ background: COLOR[p.tipo] }} />{t(`mapa-piezas.tipo.${p.tipo}`)}</span>
                </td>
                <td className="px-3 py-2">
                  <span className="flex flex-wrap gap-1.5">
                    {p.proveedores.map((v) => (
                      <span key={v.id} className="flex h-6 items-center gap-1.5 rounded px-2 text-xs" style={{ background: 'var(--mp-chip)', color: 'var(--mp-t2)' }}>
                        <Logo v={v} conexiones={conexiones} />{v.nombre}{v.sugerido && <span style={{ color: 'var(--mp-t3)' }}>· {t('mapa-piezas.prov.sugerido')}</span>}
                      </span>
                    ))}
                    {!p.proveedores.length && <span style={{ color: 'var(--mp-t3)' }}>—</span>}
                  </span>
                </td>
                <td className="mono px-3 py-2 text-xs" style={{ color: 'var(--mp-t2)' }}>
                  {p.archivos[0] ?? <span style={{ color: 'var(--mp-t3)' }}>—</span>}
                  {p.archivos.length > 1 && <span className="block" style={{ color: 'var(--mp-t3)' }}>{t('mapa-piezas.mas_archivos', { n: p.archivos.length - 1 })}</span>}
                </td>
                <td className="px-3 py-2" style={{ color: 'var(--mp-t2)' }}>
                  {enumerar(p.vecinos.slice(0, 4).map((v) => nombre.get(v.id)).filter(Boolean)) || <span style={{ color: 'var(--mp-t3)' }}>—</span>}
                  {p.vecinos.length > 4 && <span className="block" style={{ color: 'var(--mp-t3)' }}>{t('mapa-piezas.mas_archivos', { n: p.vecinos.length - 4 })}</span>}
                </td>
                <td className="px-3 py-2" style={{ color: 'var(--mp-t2)' }}><Origen p={p} /></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Origen({ p }: { p: PiezaMapa }) {
  const t = useT()
  const o = p.origen
  if (o.tipo === 'pieza' && o.piezas?.length) return <>{t('mapa-piezas.origen.pieza', { piezas: o.piezas.map((x) => `«${x.split('/')[1]}» (${x.split('/')[0]})`).join(', ') })}</>
  if (o.tipo === 'pruebas') return <>{t('mapa-piezas.origen.pruebas', { cumple: o.cumple ?? 0, total: o.total ?? 0 })}</>
  if (o.tipo === 'idea') return <>{o.apps?.length ? t('mapa-piezas.origen.idea', { apps: o.apps.join(', ') }) : t('mapa-piezas.origen.idea_sola')}</>
  if (o.tipo === 'base' || o.tipo === 'tienda') return <>{t(`mapa-piezas.origen.${o.tipo}`)}</>
  return <>{t('mapa-piezas.origen.app')}</>
}

// ---------------------------------------------------------------- panel de la pieza elegida
function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col">
      <h3 className="m-0 flex h-[30px] items-center px-[22px] text-[11px] font-semibold tracking-[.05em] uppercase" style={{ background: 'var(--mp-cabeza)', color: 'var(--mp-cabeza-t)' }}>{titulo}</h3>
      {children}
    </section>
  )
}
function Panel({ a, p, piezas, elegir, conexiones, notas, pedirle }: { a: Resumen; p: PiezaMapa; piezas: PiezaMapa[]; elegir: (id: string) => void; conexiones: Map<string, Conexion>; notas: number; pedirle: (texto: string) => void }) {
  const t = useT()
  const ir = useNavigate()
  const idea = p.tipo === 'falta'
  const abrir = (f: string) => {
    abrirEnArchivos(a.id, f)
    void ir({ to: '/archivos' })
  }
  const porId = new Map(piezas.map((x) => [x.id, x]))
  const accion = 'mp-btn-azul flex h-[30px] cursor-pointer items-center rounded px-3 text-xs font-medium'
  return (
    <aside aria-label={t('mapa-piezas.sobre', { nombre: p.nombre })} aria-live="polite" className="flex w-[340px] flex-none flex-col overflow-y-auto pb-6 max-lg:w-full" style={{ background: 'var(--mp-panel)' }}>
      <div className="flex flex-col gap-3.5 px-[22px] pt-5">
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg" style={{ background: idea ? 'var(--mp-chip)' : `color-mix(in srgb, ${COLOR[p.tipo]} 14%, transparent)`, color: idea ? 'var(--mp-t2)' : COLOR[p.tipo] }}>
            <IconoPieza p={p} className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col gap-[3px]">
            <h2 className="m-0 truncate text-base font-semibold">{p.nombre}</h2>
            <span className="text-xs font-medium" style={{ color: idea ? 'var(--mp-t3)' : COLOR[p.tipo] }}>{t(`mapa-piezas.tipo.${p.tipo}`)}</span>
          </div>
        </div>
        <p className="m-0 text-[13px] leading-[1.6]" style={{ color: 'var(--mp-t2)' }}>{p.detalle}</p>
        <div className="flex flex-wrap gap-1.5">
          {idea ? (
            <button type="button" className={accion} onClick={() => pedirle(`Agrega esto a mi app: ${p.original ?? p.nombre}. Que se vea como el resto y no quites nada.`)}>{t('mapa-piezas.agregarla')}</button>
          ) : p.tipo === 'prueba' ? (
            <Link to="/mi/revisar" search={{ pestana: 'pruebas' }} className={cn(accion, 'no-underline')}>{t('mapa-piezas.ver_pruebas')}</Link>
          ) : (
            <button type="button" className={accion} onClick={() => pedirle(`En la parte de ${p.nombre.toLowerCase()}, quiero `)}>{t('mapa-piezas.cambiarla')}</button>
          )}
          <Anotar app={a.id} ligada={{ tipo: 'pieza', nombre: p.nombre }} className="mp-btn-gris flex h-[30px] cursor-pointer items-center gap-1.5 rounded px-3 text-xs [&_svg]:size-3.5" />
        </div>
        {notas > 0 && <Link to="/notas" className="text-xs hover:underline" style={{ color: 'var(--mp-enlace)' }}>{t('mapa-piezas.notas_pendientes', { n: notas })}</Link>}
      </div>
      <div className="mt-5 flex flex-col gap-2.5">
        <Seccion titulo={t('mapa-piezas.sec.archivos')}>
          <ul className="m-0 list-none p-0 py-1">
            {p.archivos.map((f) => (
              <li key={f}>
                <button type="button" onClick={() => abrir(f)} title={t('mapa-piezas.abrir_archivo', { archivo: f })} aria-label={t('mapa-piezas.abrir_archivo', { archivo: f })} className="mono flex h-7 w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-[22px] text-left text-xs hover:bg-[var(--mp-chip)]" style={{ color: 'var(--mp-t1)' }}>
                  <FileText className="size-[13px] shrink-0" style={{ color: 'var(--mp-t3)' }} aria-hidden />
                  <span className="truncate">{f}</span>
                </button>
              </li>
            ))}
            {!p.archivos.length && <li className="flex h-7 items-center px-[22px] text-xs" style={{ color: 'var(--mp-t3)' }}>{t('mapa-piezas.ninguno')}</li>}
          </ul>
        </Seccion>
        {p.proveedores.length > 0 && (
          <Seccion titulo={t(idea ? 'mapa-piezas.sec.proveedores_sugeridos' : 'mapa-piezas.sec.proveedor')}>
            <ul className="m-0 list-none p-0 py-1">
              {p.proveedores.map((v) => (
                <li key={v.id} className="flex min-h-10 items-center gap-2.5 px-[22px]">
                  <span aria-hidden className="grid size-[26px] shrink-0 place-items-center rounded-md" style={{ background: 'var(--mp-chip)' }}><Logo v={v} conexiones={conexiones} /></span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{v.nombre}</span>
                    {(v.sugerido || v.listo !== undefined) && (
                      <span className="text-[11px]" style={{ color: 'var(--mp-t3)' }}>{v.sugerido ? t('mapa-piezas.prov.sugerido') : v.listo ? t('mapa-piezas.prov.lista') : t('mapa-piezas.prov.falta_clave')}</span>
                    )}
                  </span>
                  {v.conexion && <Link to="/conexiones" search={{ ver: v.conexion }} className="ml-auto shrink-0 text-xs hover:underline" style={{ color: 'var(--mp-enlace)' }}>{t('mapa-piezas.ver_tienda')}</Link>}
                </li>
              ))}
            </ul>
          </Seccion>
        )}
        <Seccion titulo={t('mapa-piezas.sec.conecta')}>
          <ul className="m-0 flex list-none flex-wrap gap-1.5 px-[22px] py-3">
            {p.vecinos.map((v) => {
              const o = porId.get(v.id)
              if (!o) return null
              return (
                <li key={v.id}>
                  <button type="button" onClick={() => elegir(o.id)} title={t(`mapa-piezas.por.${v.por}`)} className="flex h-6 cursor-pointer items-center gap-1.5 rounded border-0 px-[9px] text-xs" style={{ background: 'var(--mp-chip)', color: 'var(--mp-t2)' }}>
                    <span aria-hidden className="size-2 rounded-[2px]" style={{ background: COLOR[o.tipo] }} />
                    {o.nombre}
                    <span style={{ color: 'var(--mp-t3)' }}>· {t(`mapa-piezas.por.${v.por}`)}</span>
                  </button>
                </li>
              )
            })}
            {!p.vecinos.length && <li className="text-xs" style={{ color: 'var(--mp-t3)' }}>{idea ? t('mapa-piezas.ninguno') : t('mapa-piezas.sin_vecinos')}</li>}
          </ul>
        </Seccion>
        <Seccion titulo={t('mapa-piezas.sec.origen')}>
          <p className="m-0 px-[22px] py-3 text-xs leading-[1.6]" style={{ color: 'var(--mp-t2)' }}><Origen p={p} /></p>
        </Seccion>
      </div>
    </aside>
  )
}
