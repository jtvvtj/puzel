/**
 * El lienzo del «Diseño del sistema»: franjas, tarjetas y flechas según la disposición (disposicion.ts), con acercar,
 * alejar, arrastrar y «Ver todo». Solo dibuja: qué está elegido o resaltado lo decide SistemaVista.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as PE } from 'react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { enCamino, type Disposicion, type Flecha, type Tarjeta } from './disposicion'
import { lineaDetalle, type Componente } from './modelo'
import { nombreEstado, nombreFranja, nombreOrigen, PuntoEstado } from './SistemaComun'
import { Cuadrito, IconoTipo, MarcaOrigen } from './SistemaIconos'

export interface Resalte { tarjetas: Set<string>; flecha: string | null; inversa: boolean; clave: string }
export const sinMovimiento = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const d = (ps: { x: number; y: number }[]) => ps.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('')

export function SistemaDiagrama({ disp, comps, elegida, resalte, alElegir, alExpandir, notasDe, barra }: {
  disp: Disposicion
  comps: Map<string, Componente>
  elegida: { tipo: 'tarjeta' | 'flecha'; id: string } | null
  resalte: Resalte | null
  alElegir: (x: { tipo: 'tarjeta' | 'flecha'; id: string } | null) => void
  alExpandir: (t: Tarjeta) => void
  notasDe: (id: string) => number
  barra: (zoom: { acercar: () => void; alejar: () => void; todo: () => void }) => React.ReactNode
}) {
  const t = useT()
  const ver = useRef<HTMLDivElement>(null)
  const [cam, setCam] = useState({ k: 1, x: 0, y: 0 })

  // «Ver todo»: cabe entero si se puede; si no, no se achica de 0,72 para que se pueda leer (y se arrastra)
  const tocado = useRef(false)
  const ajustar = useCallback(() => {
    const el = ver.current
    if (!el) return
    tocado.current = false
    const W = el.clientWidth
    const H = el.clientHeight - 40 // la barra de abajo
    const k = Math.min(1, Math.max(0.72, Math.min((W - 24) / disp.w, (H - 24) / disp.h)))
    setCam({ k, x: disp.w * k <= W - 24 ? (W - disp.w * k) / 2 : 12, y: disp.h * k <= H - 24 ? (H - disp.h * k) / 2 : 12 })
  }, [disp])
  useLayoutEffect(ajustar, [ajustar])
  useEffect(() => {
    const el = ver.current
    if (!el) return
    const ro = new ResizeObserver(() => !tocado.current && ajustar())
    ro.observe(el)
    return () => ro.disconnect()
  }, [ajustar])
  // lo elegido o resaltado queda a la vista
  const camRef = useRef(cam)
  camRef.current = cam
  const enfocar = useCallback((ids: string[]) => {
    const el = ver.current
    const ts = disp.tarjetas.filter((x) => ids.includes(x.id))
    if (!el || !ts.length) return
    const c = camRef.current
    const x0 = Math.min(...ts.map((x) => x.x)), x1 = Math.max(...ts.map((x) => x.x + x.w))
    const y0 = Math.min(...ts.map((x) => x.y)), y1 = Math.max(...ts.map((x) => x.y + x.h))
    const W = el.clientWidth, H = el.clientHeight - 40
    const fuera = x0 * c.k + c.x < 8 || x1 * c.k + c.x > W - 8 || y0 * c.k + c.y < 8 || y1 * c.k + c.y > H - 8
    if (fuera) setCam({ ...c, x: W / 2 - ((x0 + x1) / 2) * c.k, y: H / 2 - ((y0 + y1) / 2) * c.k })
  }, [disp])
  const claveFoco = resalte ? [...resalte.tarjetas].join('|') : elegida?.tipo === 'tarjeta' ? elegida.id : ''
  useEffect(() => {
    if (claveFoco) enfocar(claveFoco.split('|'))
  }, [claveFoco, enfocar])
  const zoom = useCallback((f: number, cx?: number, cy?: number) =>
    setCam((c) => {
      tocado.current = true
      const el = ver.current
      const px = cx ?? (el?.clientWidth ?? 0) / 2
      const py = cy ?? (el?.clientHeight ?? 0) / 2
      const k = Math.min(2.5, Math.max(0.2, c.k * f))
      return { k, x: px - ((px - c.x) * k) / c.k, y: py - ((py - c.y) * k) / c.k }
    }), [])
  useEffect(() => {
    const el = ver.current
    if (!el) return
    const rueda = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - r.left, e.clientY - r.top)
    }
    el.addEventListener('wheel', rueda, { passive: false })
    return () => el.removeEventListener('wheel', rueda)
  }, [zoom])
  const arrastre = useRef<{ x: number; y: number; cx: number; cy: number; movio: boolean } | null>(null)
  const bajar = (e: PE) => {
    if ((e.target as Element).closest('button,a,[role=button]')) return
    arrastre.current = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, movio: false }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const mover = (e: PE) => {
    const g = arrastre.current
    if (!g) return
    if (Math.abs(e.clientX - g.x) + Math.abs(e.clientY - g.y) > 3) g.movio = tocado.current = true
    setCam((c) => ({ ...c, x: g.cx + e.clientX - g.x, y: g.cy + e.clientY - g.y }))
  }
  const soltar = () => {
    const g = arrastre.current
    arrastre.current = null
    if (g && !g.movio) alElegir(null) // un clic en el fondo suelta lo elegido
  }

  // el pedido que viaja por la flecha del paso (sin animación si la persona pidió reducir movimiento)
  const [punto, setPunto] = useState<{ x: number; y: number } | null>(null)
  const fl = resalte?.flecha ? disp.flechas.find((f) => f.id === resalte.flecha) : null
  useEffect(() => {
    setPunto(null)
    if (!fl || sinMovimiento()) return
    const ps = resalte!.inversa ? [...fl.puntos].reverse() : fl.puntos
    const ini = performance.now()
    let id = 0
    const paso = (ahora: number) => {
      const k = Math.min(1, (ahora - ini) / 900)
      setPunto(enCamino(ps, k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2))
      if (k < 1) id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resalte?.clave, fl?.id])

  const apagada = (id: string) => !!resalte && !resalte.tarjetas.has(id)
  const elegidaT = elegida?.tipo === 'tarjeta' ? elegida.id : null
  const elegidaF = elegida?.tipo === 'flecha' ? elegida.id : null
  const tocaElegida = (f: Flecha) => elegidaT !== null && (f.de === elegidaT || f.a === elegidaT)

  const nombreTarjeta = (tj: Tarjeta) => (tj.grupo ? t('sistema.grupo.mas', { n: tj.grupo.length }) : (comps.get(tj.id)?.nombre ?? tj.id))
  const etiquetaFlecha = (f: Flecha) => {
    const de = disp.tarjetas.find((x) => x.id === f.de)
    const a = disp.tarjetas.find((x) => x.id === f.a)
    return t('sistema.flecha.aria', { de: de ? nombreTarjeta(de) : f.de, a: a ? nombreTarjeta(a) : f.a, protocolo: f.etiqueta?.texto ?? '', estilo: t(`sistema.estilo.${f.estilo}`) })
  }

  return (
    <div ref={ver} className="relative min-h-0 min-w-0 flex-1 cursor-grab touch-none overflow-hidden bg-[var(--s-lienzo)] active:cursor-grabbing" onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} data-testid="sistema-lienzo">
      <div className="absolute top-0 left-0 origin-top-left" style={{ width: disp.w, height: disp.h, transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})` }}>
        {disp.franjas.map((f, i) => (
          <div key={f.franja} aria-hidden className="absolute rounded-[6px]" style={{ left: f.x, top: 0, width: f.w, height: disp.h, background: f.franja === 'servidor' ? 'var(--s-f2)' : i % 2 ? 'var(--s-f1)' : 'var(--s-f0)' }}>
            <div className="absolute top-3 left-3.5 text-[11px] font-semibold tracking-[0.06em] text-[var(--s-tenue)] uppercase">{nombreFranja(f.franja)}</div>
          </div>
        ))}
        <svg className="pointer-events-none absolute inset-0 overflow-visible" width={disp.w} height={disp.h}>
          <defs>
            {(['linea', 'ambar', 'acento'] as const).map((c) => (
              <marker key={c} id={`pz-sis-${c}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto">
                <path d="M0 0 10 5 0 10z" fill={`var(--s-${c})`} />
              </marker>
            ))}
          </defs>
          {disp.flechas.map((f) => {
            const activa = f.id === elegidaF || f.id === resalte?.flecha || tocaElegida(f)
            const tenue = (resalte && f.id !== resalte.flecha) || (elegida && !activa)
            const color = activa ? 'acento' : f.estilo === 'falta' ? 'ambar' : 'linea'
            const camino = d(f.puntos)
            return (
              <g key={f.id} opacity={tenue ? 0.28 : 1} data-flecha={f.id}>
                <path
                  className="pz-flecha cursor-pointer"
                  style={{ pointerEvents: 'stroke' }}
                  d={camino}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={12}
                  role="button"
                  tabIndex={0}
                  aria-label={etiquetaFlecha(f)}
                  aria-pressed={f.id === elegidaF}
                  onClick={(e) => (e.stopPropagation(), alElegir({ tipo: 'flecha', id: f.id }))}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), alElegir({ tipo: 'flecha', id: f.id }))}
                />
                <path className="pz-trazo" d={camino} fill="none" stroke={`var(--s-${color})`} strokeWidth={activa ? 2.2 : 1.5} strokeDasharray={f.estilo === 'sincrona' ? undefined : f.estilo === 'falta' ? '4 4' : '6 4'} strokeLinejoin="round" markerEnd={`url(#pz-sis-${color})`} />
                {f.etiqueta && (
                  <g>
                    <rect x={f.etiqueta.x} y={f.etiqueta.y} width={f.etiqueta.w} height={f.etiqueta.h} rx={3} fill="var(--s-etq)" />
                    <text x={f.etiqueta.x + f.etiqueta.w / 2} y={f.etiqueta.y + 10.5} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)" fill={f.estilo === 'falta' ? 'var(--s-ambar)' : 'var(--s-tenue)'}>{f.etiqueta.texto}</text>
                  </g>
                )}
              </g>
            )
          })}
          {punto && <circle cx={punto.x} cy={punto.y} r={5} fill="var(--s-acento)" />}
        </svg>
        {disp.tarjetas.map((tj) => {
          const c = comps.get(tj.id)
          const nombre = nombreTarjeta(tj)
          const detalle = tj.grupo ? t('sistema.grupo.ver') : c ? lineaDetalle(c, t) : ''
          const estado = c?.estado ?? 'funciona'
          const pend = notasDe(tj.id)
          const sel = elegidaT === tj.id
          const res = !!resalte?.tarjetas.has(tj.id)
          return (
            <button
              key={tj.id}
              type="button"
              data-tarjeta={tj.id}
              aria-pressed={sel}
              aria-label={tj.grupo ? t('sistema.grupo.aria', { n: tj.grupo.length }) : t('sistema.tarjeta.aria', { nombre, detalle, estado: nombreEstado(estado), origen: c ? nombreOrigen(c.origen) : '' })}
              onClick={(e) => (e.stopPropagation(), tj.grupo ? alExpandir(tj) : alElegir({ tipo: 'tarjeta', id: tj.id }))}
              className={cn('absolute flex cursor-pointer items-center gap-2.5 rounded-[8px] px-3 text-left transition-opacity', sel || res ? 'bg-[color-mix(in_srgb,var(--s-acento)_20%,var(--s-tarjeta))]' : 'bg-[var(--s-tarjeta)] hover:bg-[var(--s-tarjeta-h)]', apagada(tj.id) && 'opacity-35')}
              style={{ left: tj.x, top: tj.y, width: tj.w, height: tj.h }}
            >
              {tj.grupo ? (
                <span className="pz-tinte inline-grid size-[34px] shrink-0 place-items-center rounded-[8px]" style={{ ['--tinte' as string]: `var(--f-${tj.franja})` }} aria-hidden><IconoTipo tipo="grupo" /></span>
              ) : (
                <Cuadrito c={c} franja={tj.franja} />
              )}
              <span className="min-w-0 flex-1 leading-[17px]">
                <b className="block truncate text-[13px] font-semibold text-[var(--s-tit)]">{nombre}</b>
                <span className={cn('block truncate text-[12px]', estado === 'falta' || estado === 'prueba' ? 'text-[var(--s-ambar)]' : 'text-[var(--s-tenue)]', /^\/|\*/.test(detalle) && 'pz-mono text-[11.5px]')}>
                  {estado === 'falta' || estado === 'prueba' ? [detalle, nombreEstado(estado).toLowerCase()].filter(Boolean).join(' · ') : detalle}
                </span>
              </span>
              {c && (
                <span className="absolute top-1.5 right-1.5 flex items-center gap-1 text-[var(--s-tenue)]" title={nombreOrigen(c.origen)}>
                  {pend > 0 && <span className="pz-mono rounded-[3px] bg-[var(--s-chip)] px-1 text-[10px]">{pend}</span>}
                  {estado !== 'funciona' && <PuntoEstado e={estado} />}
                  <MarcaOrigen origen={c.origen} />
                </span>
              )}
            </button>
          )
        })}
      </div>
      {barra({ acercar: () => zoom(1.2), alejar: () => zoom(1 / 1.2), todo: ajustar })}
    </div>
  )
}
