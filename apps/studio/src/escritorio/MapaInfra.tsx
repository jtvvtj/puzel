/**
 * «Arquitectura»: un tablero con las partes de la app. Dos vistas con las mismas piezas: «Diseño del sistema» (las
 * partes y cómo se conectan) e «Infraestructura» (dónde corre cada una y cuánto cuesta). Al cambiar de vista las piezas se mueven a su lugar nuevo,
 * sin animación si la persona pidió reducir movimiento. HTML + SVG, sin paquetes.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { logoDe } from '@/components/LogoDe'
import { Dicho, ElegirApp, Espera, SinApp, useMiApp } from '@/components/piezas-ui'
import { Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { t as tr, useT } from '@/lib/idioma'
import { pedir, useDatos, type Resumen } from '@/lib/taller'
import { CaraPieza, CSS_PIEZA, LaminaIconos, type TipoIcono } from './iconos-mapa'
import { Anotar, Puntito, useNotasDe } from './Notas'
import { IR, pendientes, tomarIr, type NotaT } from '@/lib/notas'

// ---------------------------------------------------------------- lo que manda el motor (packages/puzel/src/mapa-infra.ts)
type Estado = 'funciona' | 'prueba' | 'falta'
interface Camino { metodo: string; ruta: string; archivo: string }
interface Pieza {
  id: string; tipo: TipoIcono; nombre: string; nota: string; que: string; estado: Estado; falta?: string; conectar?: 'correos' | 'pagos' | 'conectar'
  archivos: string[]; caminos?: Camino[]; tablas?: string[]; marca?: string; aws?: { servicio: string; archivo: string; icono: string | null }; enServidor?: boolean; donde: string
}
interface Linea { de: string; a: string; falta?: boolean; soloIda?: boolean; nota?: string }
interface Lugar { id: string; nombre: string; detalle: string; costo: string | null }
interface Mapa { nombre: string; abierta: boolean; piezas: Pieza[]; lineas: Linea[]; lugares: Lugar[]; pedido: string[]; noSupe: string[] }

type Vista = 'funciona' | 'vive'
interface P { x: number; y: number }
interface Caja { id: string; titulo: string; nota?: string; x: number; y: number; w: number; h: number }
interface Plano { pos: Record<string, P>; cajas: Caja[]; w: number; h: number }

const CW = 150 // ancho de una casilla
const CH = 150 // alto de una casilla (ícono + nombre + nota)
const MEDIO = 32 // medio ícono
const GRUPO = 'grupo:servidor'
const ADENTRO = ['base', 'fotos', 'cuentas', 'cola', 'cache', 'busqueda']

/** «Diseño del sistema»: de izquierda a derecha, la gente → la página → la entrada → los caminos → lo que guarda y lo de afuera. */
function planoFunciona(m: Mapa): Plano {
  const ps = m.piezas
  const caminos = ps.filter((p) => p.enServidor)
  const R = 5
  const colsC = Math.max(1, Math.ceil(caminos.length / R))
  const filasC = Math.min(R, Math.max(caminos.length, 1))
  const resto = ps.filter((p) => !p.enServidor && !['usuarios', 'tu', 'direccion', 'pagina', 'entrada'].includes(p.id))
  const a = resto.filter((p) => p.donde !== 'afuera').sort((x, y) => orden(x) - orden(y))
  const b = resto.filter((p) => p.donde === 'afuera')
  const filas = Math.max(3, filasC, a.length, b.length + (b.length && a.length ? 0.5 : 0))
  const arriba = 90
  const cy = arriba + (filas * CH) / 2 - 20
  const pos: Record<string, P> = {}
  const cajas: Caja[] = []
  let x = 100
  pos.direccion = { x, y: cy - CH * 1.25 }
  pos.usuarios = { x, y: cy }
  pos.tu = { x, y: cy + CH * 1.25 }
  x += 190
  pos.pagina = { x, y: cy }
  if (ps.some((p) => p.id === 'entrada')) {
    x += 190
    pos.entrada = { x, y: cy }
    const gx = x + 110
    const top = cy - (filasC * CH) / 2 + 10
    caminos.forEach((p, i) => (pos[p.id] = { x: gx + 30 + CW / 2 + Math.floor(i / R) * CW, y: top + 30 + MEDIO + (i % R) * CH }))
    const w = colsC * CW + 60
    cajas.push({ id: GRUPO, get titulo() { return tr('pantalla-mapas.infra.servidor') }, x: gx, y: top - 10, w, h: filasC * CH + 10 })
    x = gx + w + 40
  }
  x += 110
  const columna = (xs: Pieza[], cx: number, desfase: number) => xs.forEach((p, i) => (pos[p.id] = { x: cx, y: cy - ((xs.length - 1) * CH) / 2 + i * CH + desfase }))
  columna(a, x, 0)
  // desfasada media casilla y un poco más: sus líneas pasan entre las piezas de la otra columna, bajo sus nombres
  if (b.length) columna(b, a.length ? x + 200 : x, a.length ? CH / 2 + 12 : 0)
  // el recuadro del servidor alcanza a todo lo que está a su derecha: así cada línea sale derecho
  const caja = cajas.find((c) => c.id === GRUPO)
  const ys = [...a, ...b].map((p) => pos[p.id]!.y)
  if (caja && ys.length) {
    const fin = Math.max(caja.y + caja.h, Math.max(...ys) + 50)
    caja.y = Math.min(caja.y, Math.min(...ys) - 50)
    caja.h = fin - caja.y
  }
  const maxX = Math.max(...Object.values(pos).map((p) => p.x)) + 110
  const maxY = Math.max(...Object.values(pos).map((p) => p.y), ...cajas.map((c) => c.y + c.h - 60)) + 130
  return { pos, cajas, w: maxX, h: maxY }
}
const orden = (p: Pieza) => {
  const i = ADENTRO.indexOf(p.tipo)
  return i < 0 ? 50 : i
}
/** «Infraestructura»: un recuadro por lugar (la gente, tu computador o donde se publica, AWS, servicios de afuera). */
function planoVive(m: Mapa): Plano {
  const pos: Record<string, P> = {}
  const cajas: Caja[] = []
  const lugares = m.lugares.filter((l) => m.piezas.some((p) => p.donde === l.id))
  const grupos = lugares.map((l) => {
    const ps = m.piezas.filter((p) => p.donde === l.id).sort((x, y) => peso(x) - peso(y))
    const filas = Math.min(4, ps.length)
    return { l, ps, filas, cols: Math.ceil(ps.length / filas) }
  })
  const filas = Math.max(...grupos.map((g) => g.filas), 1)
  const top = 80
  const h = filas * CH + 70
  let x = 60
  for (const g of grupos) {
    const w = g.cols * CW + 40
    cajas.push({ id: `lugar:${g.l.id}`, titulo: g.l.nombre.toUpperCase(), nota: g.l.costo ?? undefined, x, y: top, w, h })
    const alto = g.filas * CH
    g.ps.forEach((p, i) => (pos[p.id] = { x: x + 20 + CW / 2 + Math.floor(i / g.filas) * CW, y: top + 60 + (h - 60 - alto) / 2 + MEDIO + (i % g.filas) * CH }))
    x += w + 70
  }
  return { pos, cajas, w: x, h: top + h + 60 }
}
const PESO: Partial<Record<TipoIcono, number>> = { usuarios: 0, direccion: 1, tu: 2, pagina: 3, entrada: 4, camino: 5 }
const peso = (p: Pieza) => PESO[p.tipo] ?? 10

// ---------------------------------------------------------------- líneas
interface R { x: number; y: number; izq: number; der: number; arr: number; aba: number }
const rectPieza = (p: P): R => ({ x: p.x, y: p.y, izq: p.x - MEDIO - 8, der: p.x + MEDIO + 8, arr: p.y - MEDIO - 8, aba: p.y + MEDIO + 46 })
/** Una línea en ángulo recto, de borde a borde. */
function trazar(a: R, b: R): P[] {
  if (Math.abs(a.y - b.y) < 3) return a.x < b.x ? [{ x: a.der, y: a.y }, { x: b.izq, y: a.y }] : [{ x: a.izq, y: a.y }, { x: b.der, y: a.y }]
  if (Math.abs(a.x - b.x) < 3) return a.y < b.y ? [{ x: a.x, y: a.aba }, { x: a.x, y: b.arr }] : [{ x: a.x, y: a.arr }, { x: a.x, y: b.aba }]
  const sx = b.x > a.x ? a.der : a.izq
  return [{ x: sx, y: a.y }, { x: b.x, y: a.y }, { x: b.x, y: b.y > a.y ? b.arr : b.aba }]
}
function rectDe(id: string, otro: P, pl: Plano, vista: Vista): R | null {
  if (id === GRUPO) {
    const c = pl.cajas.find((x) => x.id === GRUPO)
    if (!c || vista === 'vive') return pl.pos.entrada ? rectPieza(pl.pos.entrada) : null
    const y = Math.min(Math.max(otro.y, c.y + 24), c.y + c.h - 24)
    return { x: otro.x < c.x ? c.x + 4 : c.x + c.w - 4, y, izq: c.x - 4, der: c.x + c.w + 4, arr: c.y, aba: c.y + c.h }
  }
  return pl.pos[id] ? rectPieza(pl.pos[id]) : null
}
function puntosLinea(l: Linea, pl: Plano, vista: Vista): P[] | null {
  const pa = l.de === GRUPO ? pl.pos[l.a] : pl.pos[l.de]
  const pb = l.a === GRUPO ? pl.pos[l.de] : pl.pos[l.a]
  if (!pa || !pb) return null
  const a = rectDe(l.de, pb, pl, vista)
  const b = rectDe(l.a, pa, pl, vista)
  if (!a || !b || (a.x === b.x && a.y === b.y)) return null
  return trazar(a, b)
}
/** Una flecha entre cada par de lugares que se hablan, de borde a borde de sus recuadros. */
function unionesDeLugares(m: Mapa, pl: Plano): { k: string; ps: P[]; falta: boolean }[] {
  const donde = new Map(m.piezas.map((p) => [p.id, p.donde]))
  const ent = donde.get('entrada') ?? donde.get('pagina')
  const pares = new Map<string, boolean>()
  for (const l of m.lineas) {
    const a = l.de === GRUPO ? ent : donde.get(l.de)
    const b = l.a === GRUPO ? ent : donde.get(l.a)
    if (!a || !b || a === b) continue
    const k = [a, b].sort().join('|')
    pares.set(k, (pares.get(k) ?? true) && !!l.falta)
  }
  const caja = (id: string) => pl.cajas.find((c) => c.id === `lugar:${id}`)
  const out: { k: string; ps: P[]; falta: boolean }[] = []
  for (const [k, falta] of pares) {
    const [x, y] = k.split('|').map(caja)
    if (!x || !y) continue
    const [i, j] = x.x < y.x ? [x, y] : [y, x]
    const yy = i.y + Math.min(i.h, j.h) / 2 + (out.length % 3) * 18 - 18
    out.push({ k, ps: [{ x: i.x + i.w + 6, y: yy }, { x: j.x - 6, y: yy }], falta })
  }
  return out
}
const d = (ps: P[]) => ps.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('')

// ---------------------------------------------------------------- utilidades
const sinMovimiento = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const largo = (ps: P[]) => ps.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - ps[i]!.x, p.y - ps[i]!.y), 0)
function enPunto(ps: P[], s: number): P {
  for (let i = 1; i < ps.length; i++) {
    const l = Math.hypot(ps[i]!.x - ps[i - 1]!.x, ps[i]!.y - ps[i - 1]!.y)
    if (s <= l) return { x: ps[i - 1]!.x + ((ps[i]!.x - ps[i - 1]!.x) * s) / (l || 1), y: ps[i - 1]!.y + ((ps[i]!.y - ps[i - 1]!.y) * s) / (l || 1) }
    s -= l
  }
  return ps[ps.length - 1]!
}
/** Abrir un archivo en «Archivos»: se suma a sus pestañas y queda a la vista. */
function abrirEnArchivos(app: string, ruta: string) {
  const k = `puzel-pestanas:${app}`
  let antes: { pestanas: string[]; activa: string | null } = { pestanas: [], activa: null }
  try {
    antes = JSON.parse(localStorage.getItem(k) ?? 'null') ?? antes
  } catch {}
  const pestanas = antes.pestanas.includes(ruta) ? antes.pestanas : [...antes.pestanas, ruta].slice(-20)
  localStorage.setItem(k, JSON.stringify({ pestanas, activa: ruta }))
}
const ESTADO: Record<Estado, string> = {
  get funciona() { return tr('pantalla-mapas.estado.funciona') },
  get prueba() { return tr('pantalla-mapas.estado.prueba') },
  get falta() { return tr('pantalla-mapas.estado.falta') },
}
const PASO: Partial<Record<TipoIcono, string>> = {
  get pagina() { return tr('pantalla-mapas.paso.pagina') },
  get entrada() { return tr('pantalla-mapas.paso.entrada') },
  get camino() { return tr('pantalla-mapas.paso.camino') },
  get pagos() { return tr('pantalla-mapas.paso.pagos') },
  get base() { return tr('pantalla-mapas.paso.base') },
}
function useAngosto(ref: React.RefObject<HTMLElement | null>) {
  const [angosto, setAngosto] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setAngosto((e?.contentRect.width ?? 1000) < 720))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return angosto
}

// ---------------------------------------------------------------- la página
export function MapaInfraPage() {
  const tr = useT()
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <div className="p-8"><Dicho>{error}</Dicho></div> : <SinApp para={tr('pantalla-mapas.infra.sin_app')} />
  return <MapaDe key={app.id} a={app} />
}
function MapaDe({ a }: { a: Resumen }) {
  const tr = useT()
  const d0 = useDatos<Mapa>(`/apps/${a.id}/mapa-infra`)
  // se vuelve a leer solo cuando la app cambia: cada cambio queda como una versión en el historial (la vigía)
  const recargar = d0.otraVez
  useEffect(() => {
    let antes = -1
    const mira = () => void pedir<{ versiones: number }>(`/apps/${a.id}/resumen`).then((r) => {
      if (antes >= 0 && r.versiones !== antes) recargar()
      antes = r.versiones
    }, () => {})
    mira()
    const t = setInterval(mira, 5000)
    return () => clearInterval(t)
  }, [a.id, recargar])
  /** La lámina con todos los íconos, para revisarlos en foto (`#lamina` o `puzel-mapa-lamina` = 1). */
  const lamina = typeof location !== 'undefined' && (location.hash === '#lamina' || localStorage.getItem('puzel-mapa-lamina') === '1')
  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0f1114] text-[#e9edf1]">
      <style>{CSS_PIEZA + CSS_MAPA}</style>
      {d0.datos ? (
        lamina ? (
          <div className="overflow-y-auto p-6"><LaminaIconos oficiales={d0.datos.piezas.flatMap((p) => (p.aws?.icono ? [{ nombre: p.aws.servicio, icono: p.aws.icono }] : []))} /></div>
        ) : (
          <Tablero a={a} m={d0.datos} otraVez={d0.otraVez} />
        )
      ) : d0.error ? (
        <div className="p-8"><Dicho der={<Button size="md" onClick={d0.otraVez}>{tr('pantalla-mapas.comun.intentar_de_nuevo')}</Button>}>{d0.error}</Dicho></div>
      ) : (
        <p role="status" className="p-8 text-base text-[#9aa3ad]">{tr('pantalla-mapas.infra.leyendo')}</p>
      )}
    </div>
  )
}

function Tablero({ a, m, otraVez }: { a: Resumen; m: Mapa; otraVez: () => void }) {
  const tr = useT()
  const [vista, setVista] = useState<Vista>('funciona')
  // desde «Notas»: queda elegida la pieza de la nota
  const [elegida, setElegida] = useState<string | null>(() => { const x = tomarIr(IR.infra); return x && m.piezas.some((p) => p.id === x) ? x : null })
  const notas = useNotasDe(a.id)
  const planos = useMemo(() => ({ funciona: planoFunciona(m), vive: planoVive(m) }), [m])
  const [t, setT] = useState(0) // 0 = «Diseño del sistema», 1 = «Infraestructura»
  const animando = t > 0 && t < 1
  const ver = useRef<HTMLDivElement>(null)
  const angosto = useAngosto(ver)
  const [cam, setCam] = useState({ k: 1, x: 0, y: 0 })
  const ancho = Math.max(planos.funciona.w, planos.vive.w)
  const alto = Math.max(planos.funciona.h, planos.vive.h)

  // cambiar de vista: las piezas viajan a su nuevo lugar
  const cambiar = (v: Vista) => {
    if (v === vista) return
    setVista(v)
    setViaje(null)
    const hasta = v === 'vive' ? 1 : 0
    if (sinMovimiento()) return void setT(hasta)
    const desde = t
    const ini = performance.now()
    const paso = (ahora: number) => {
      const k = Math.min(1, (ahora - ini) / 650)
      setT(desde + (hasta - desde) * suave(k))
      if (k < 1) requestAnimationFrame(paso)
    }
    requestAnimationFrame(paso)
  }
  const pl = vista === 'vive' ? planos.vive : planos.funciona
  const pos = useMemo(() => {
    const out: Record<string, P> = {}
    for (const p of m.piezas) {
      const f = planos.funciona.pos[p.id] ?? { x: -200, y: -200 }
      const v = planos.vive.pos[p.id] ?? f
      out[p.id] = { x: f.x + (v.x - f.x) * t, y: f.y + (v.y - f.y) * t }
    }
    return out
  }, [m, planos, t])

  // acercar, alejar y arrastrar
  const ajustar = useCallback(() => {
    const el = ver.current
    if (!el) return
    const p = vista === 'vive' ? planos.vive : planos.funciona
    const k = Math.min(1.25, Math.max(0.3, Math.min(el.clientWidth / (p.w + 40), el.clientHeight / (p.h + 40))))
    setCam({ k, x: (el.clientWidth - p.w * k) / 2, y: Math.max(0, (el.clientHeight - p.h * k) / 2) })
  }, [planos, vista])
  useLayoutEffect(ajustar, [ajustar])
  useEffect(() => {
    const el = ver.current
    if (!el) return
    const ro = new ResizeObserver(() => ajustar())
    ro.observe(el)
    return () => ro.disconnect()
  }, [ajustar])
  const zoom = (f: number, cx?: number, cy?: number) =>
    setCam((c) => {
      const el = ver.current
      const px = cx ?? (el?.clientWidth ?? 0) / 2
      const py = cy ?? (el?.clientHeight ?? 0) / 2
      const k = Math.min(2.5, Math.max(0.25, c.k * f))
      return { k, x: px - ((px - c.x) * k) / c.k, y: py - ((py - c.y) * k) / c.k }
    })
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
  })
  const arrastre = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null)
  const bajar = (e: PE) => {
    if ((e.target as HTMLElement).closest('button,a,aside')) return
    arrastre.current = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const mover = (e: PE) => {
    const g = arrastre.current
    if (g) setCam((c) => ({ ...c, x: g.cx + e.clientX - g.x, y: g.cy + e.clientY - g.y }))
  }

  // un pedido de ejemplo que viaja por las líneas
  const [viaje, setViaje] = useState<{ punto: P | null; paso: number } | null>(null)
  const ruta = useMemo(() => {
    const tramos: { ps: P[]; a: string }[] = []
    for (let i = 1; i < m.pedido.length; i++) {
      const de = m.pedido[i - 1]!
      const a2 = m.pedido[i]!
      if (pl.pos[de] && pl.pos[a2]) tramos.push({ ps: trazar(rectPieza(pl.pos[de]!), rectPieza(pl.pos[a2]!)), a: a2 })
    }
    return tramos
  }, [m, pl])
  const viajar = () => {
    if (!ruta.length) return
    if (sinMovimiento()) return void setViaje({ punto: null, paso: ruta.length })
    const total = ruta.reduce((n, r) => n + largo(r.ps), 0)
    const ini = performance.now()
    const dura = Math.max(3500, total * 6)
    const paso = (ahora: number) => {
      const k = Math.min(1, (ahora - ini) / dura)
      let s = k * total
      let i = 0
      while (i < ruta.length - 1 && s > largo(ruta[i]!.ps)) (s -= largo(ruta[i]!.ps)), i++
      setViaje({ punto: enPunto(ruta[i]!.ps, s), paso: i + 1 })
      if (k < 1) requestAnimationFrame(paso)
      else setTimeout(() => setViaje((v) => (v ? { punto: null, paso: ruta.length } : v)), 300)
    }
    requestAnimationFrame(paso)
  }
  const pasoActual = viaje ? m.piezas.find((p) => p.id === ruta[Math.max(0, viaje.paso - 1)]?.a) : null

  const pieza = m.piezas.find((p) => p.id === elegida) ?? null
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && setElegida(null)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])
  const lugar = (p: Pieza) => m.lugares.find((l) => l.id === p.donde)
  const cara = (p: Pieza) => ({ tipo: p.tipo, aws: p.aws?.icono ?? null, logo: p.marca ? (logoDe(p.marca)?.claro ?? null) : null, estado: p.estado })

  return (
    <>
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-[#2a2f36] px-5 py-3">
        <div className="min-w-0 flex-[1_1_220px]">
          <h1 className="text-[22px] leading-tight font-semibold">{tr('pantalla-mapas.infra.titulo', { nombre: a.nombre })}</h1>
          <p className="text-sm text-[#9aa3ad]">{vista === 'funciona' ? tr('pantalla-mapas.infra.como_conectan') : tr('pantalla-mapas.infra.donde_corre')}</p>
        </div>
        <div role="group" aria-label={tr('pantalla-mapas.infra.que_ver')} className="flex rounded-xl border border-[#2a2f36] bg-[#15171b] p-1">
          {(['funciona', 'vive'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={vista === v} onClick={() => cambiar(v)} className={cn('pz-vista h-9 cursor-pointer rounded-lg px-4 text-[15px] font-semibold', vista === v ? 'bg-[#e9edf1] text-[#0f1114]' : 'text-[#c9d1d9] hover:bg-[#262a30]')}>
              {v === 'funciona' ? tr('pantalla-mapas.infra.diseno_sistema') : tr('pantalla-mapas.infra.infraestructura')}
            </button>
          ))}
        </div>
        <button type="button" onClick={viajar} disabled={!ruta.length} className="pz-boton h-10 cursor-pointer rounded-xl border border-[#ff8a3d] bg-[#ff8a3d]/12 px-4 text-[15px] font-semibold text-[#ffb27a] hover:bg-[#ff8a3d]/22 disabled:opacity-40">
          {tr('pantalla-mapas.infra.ver_viaje')}
        </button>
        <ElegirApp />
      </header>
      <div className="relative flex min-h-0 flex-1">
        <div ref={ver} className={cn('relative min-w-0 flex-1 overflow-hidden', angosto ? 'overflow-y-auto' : 'cursor-grab active:cursor-grabbing')} onPointerDown={angosto ? undefined : bajar} onPointerMove={mover} onPointerUp={() => (arrastre.current = null)}>
          {angosto ? (
            <Lista m={m} elegida={elegida} elegir={setElegida} cara={cara} notas={notas} />
          ) : (
            <>
              <div className="pz-tablero absolute top-0 left-0 origin-top-left" style={{ width: planos.funciona.w + (planos.vive.w - planos.funciona.w) * t, height: planos.funciona.h + (planos.vive.h - planos.funciona.h) * t, transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})` }}>
                {/* recuadros: el del servidor en «Diseño del sistema», uno por lugar en «Infraestructura» */}
                {planos.funciona.cajas.map((c) => <Recuadro key={c.id} c={c} opacidad={1 - t} />)}
                {planos.vive.cajas.map((c) => <Recuadro key={c.id} c={c} opacidad={t} />)}
                <svg className="pointer-events-none absolute inset-0 overflow-visible" width={ancho} height={alto} aria-hidden>
                  <defs>
                    <marker id="pz-flecha" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#e9edf1" /></marker>
                    <marker id="pz-flecha-falta" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#ff9a7a" /></marker>
                  </defs>
                  {!animando && vista === 'funciona' &&
                    m.lineas.map((l, i) => {
                      const ps = puntosLinea(l, pl, vista)
                      if (!ps) return null
                      const f = l.falta ? '#pz-flecha-falta' : '#pz-flecha'
                      return <path key={i} d={d(ps)} fill="none" stroke={l.falta ? '#ff9a7a' : '#e9edf1'} strokeWidth={2} strokeDasharray={l.falta ? '6 6' : undefined} strokeLinejoin="round" opacity={0.9} markerEnd={`url(${f})`} markerStart={l.soloIda ? undefined : `url(${f})`} />
                    })}
                  {/* en «Infraestructura» se unen los lugares, no cada pieza: así se lee qué lugar le habla a cuál */}
                  {!animando && vista === 'vive' &&
                    unionesDeLugares(m, planos.vive).map((u) => <path key={u.k} d={d(u.ps)} fill="none" stroke={u.falta ? '#ff9a7a' : '#e9edf1'} strokeWidth={2.5} strokeDasharray={u.falta ? '6 6' : undefined} markerEnd="url(#pz-flecha)" markerStart="url(#pz-flecha)" />)}
                  {viaje?.punto && (
                    <g>
                      <circle cx={viaje.punto.x} cy={viaje.punto.y} r={13} fill="#ff8a3d" opacity={0.25} />
                      <circle cx={viaje.punto.x} cy={viaje.punto.y} r={7} fill="#ffb27a" stroke="#0f1114" strokeWidth={2} />
                    </g>
                  )}
                </svg>
                {m.piezas.map((p) => {
                  const q = pos[p.id]!
                  return (
                    <div key={p.id} className="absolute flex w-[140px] flex-col items-center text-center" style={{ left: q.x - 70, top: q.y - MEDIO }}>
                      <Puntito n={pendientes(notas, (l) => l.tipo === 'infra' && l.id === p.id)} className="absolute -top-2 right-8 z-[1]" />
                      <button type="button" className="pz-pieza rounded-[14px]" aria-pressed={elegida === p.id} aria-label={`${p.nombre}: ${p.nota}. ${ESTADO[p.estado]}${p.aws ? `. ${tr('pantalla-mapas.pieza.servicio_aws', { servicio: p.aws.servicio })}` : ''}`} onClick={() => setElegida(p.id === elegida ? null : p.id)}>
                        <CaraPieza cara={cara(p)} />
                      </button>
                      <span className="mt-2.5 text-[13px] leading-4 font-bold">{p.nombre}</span>
                      <span className={cn('text-[12px] leading-4', p.estado === 'prueba' ? 'text-[#f5b544]' : p.estado === 'falta' ? 'text-[#ffb39e]' : p.tipo === 'camino' ? 'text-[#f0a070]' : 'text-[#9aa3ad]')}>{p.nota}</span>
                    </div>
                  )
                })}
                {/* el título, como en un tablero */}
                <div className="pointer-events-none absolute left-0 w-full text-center text-[26px] font-black tracking-[0.12em] text-[#6d747d] uppercase" style={{ top: 18 }}>{m.nombre || a.nombre}</div>
              </div>
              {viaje && (
                <div role="status" className="absolute bottom-20 left-1/2 max-w-[90%] -translate-x-1/2 rounded-xl border border-[#2a2f36] bg-[#15171b]/95 px-4 py-2.5 text-[15px]">
                  {viaje.punto ? (
                    <><b className="text-[#ffb27a]">{tr('pantalla-mapas.viaje.paso', { n: viaje.paso })}</b> {(pasoActual && PASO[pasoActual.tipo]) ?? tr('pantalla-mapas.viaje.llega', { nombre: pasoActual?.nombre ?? '' })}</>
                  ) : (
                    <span>
                      <b>{tr('pantalla-mapas.viaje.encabezado')}</b>{' '}
                      {ruta.map((r, i) => m.piezas.find((p) => p.id === r.a)?.nombre).filter(Boolean).join(' → ')}.{' '}
                      <button type="button" className="ml-1 cursor-pointer underline" onClick={() => setViaje(null)}>{tr('pantalla-mapas.viaje.cerrar')}</button>
                    </span>
                  )}
                </div>
              )}
            </>
          )}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3">
            {!angosto && <Leyenda />}
            {!angosto && (
              <div className="pointer-events-auto flex gap-1.5" role="group" aria-label={tr('pantalla-mapas.zoom.grupo')}>
                <button type="button" aria-label={tr('pantalla-mapas.zoom.acercar')} onClick={() => zoom(1.2)} className="pz-boton grid size-10 cursor-pointer place-items-center rounded-lg border border-[#2a2f36] bg-[#15171b] text-lg font-bold hover:bg-[#262a30]">+</button>
                <button type="button" aria-label={tr('pantalla-mapas.zoom.alejar')} onClick={() => zoom(1 / 1.2)} className="pz-boton grid size-10 cursor-pointer place-items-center rounded-lg border border-[#2a2f36] bg-[#15171b] text-lg font-bold hover:bg-[#262a30]">−</button>
                <button type="button" onClick={ajustar} className="pz-boton h-10 cursor-pointer rounded-lg border border-[#2a2f36] bg-[#15171b] px-3 text-sm font-semibold hover:bg-[#262a30]">{tr('pantalla-mapas.zoom.ver_todo')}</button>
              </div>
            )}
          </div>
        </div>
        {pieza && <Panel a={a} m={m} p={pieza} lugar={lugar(pieza)} cara={cara(pieza)} cerrar={() => setElegida(null)} angosto={angosto} />}
      </div>
      {!!m.noSupe.length && (
        <details className="border-t border-[#2a2f36] px-5 py-2 text-sm text-[#c9d1d9]">
          <summary className="cursor-pointer py-1 font-semibold">{tr('pantalla-mapas.nosupe.titulo', { n: m.noSupe.length })}</summary>
          <ul className="list-disc space-y-1 pb-2 pl-5 text-[#9aa3ad]">{m.noSupe.map((x) => <li key={x}>{x}</li>)}</ul>
          <button type="button" onClick={otraVez} className="mb-2 cursor-pointer underline">{tr('pantalla-mapas.nosupe.volver')}</button>
        </details>
      )}
    </>
  )
}

function Recuadro({ c, opacidad }: { c: Caja; opacidad: number }) {
  if (opacidad <= 0.01) return null
  const servidor = c.id === GRUPO
  return (
    <div className="pointer-events-none absolute rounded-xl" style={{ left: c.x, top: c.y, width: c.w, height: c.h, opacity: opacidad, border: `2px dashed ${servidor ? '#d9773a' : '#5c6773'}`, background: servidor ? 'rgba(217,119,58,.04)' : 'rgba(255,255,255,.015)' }}>
      <div className="absolute top-2.5 left-4 text-[12px] font-bold tracking-[0.12em]" style={{ color: servidor ? '#f0a070' : '#c9d1d9' }}>{c.titulo}</div>
      {c.nota && <div className="absolute top-7 right-4 left-4 truncate text-[12px] text-[#9aa3ad]" title={c.nota}>{c.nota}</div>}
    </div>
  )
}

function Leyenda() {
  const tr = useT()
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 rounded-lg bg-[#0f1114]/85 px-3 py-2 text-[13px] text-[#c9d1d9]">
      <span>{tr('pantalla-mapas.leyenda.marco')} <b>{tr('pantalla-mapas.leyenda.funciona')}</b></span>
      <span className="flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-full bg-[#f5b544]" /> {tr('pantalla-mapas.leyenda.de_prueba')}</span>
      <span className="flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-sm border-2 border-dashed border-[#ff9a7a]" /> {tr('pantalla-mapas.estado.falta')}</span>
    </div>
  )
}

function Panel({ a, m, p, lugar, cara, cerrar, angosto }: { a: Resumen; m: Mapa; p: Pieza; lugar?: Lugar; cara: Parameters<typeof CaraPieza>[0]['cara']; cerrar: () => void; angosto: boolean }) {
  const tr = useT()
  const ir = useNavigate()
  const notas = useNotasDe(a.id)
  const ref = useRef<HTMLElement>(null)
  useEffect(() => ref.current?.focus(), [p.id])
  const abrir = (f: string) => {
    abrirEnArchivos(a.id, f)
    void ir({ to: '/archivos' })
  }
  const conectarA = p.conectar === 'correos' || p.conectar === 'pagos' ? (m.abierta ? '/conectar' : '/mi/terminar') : '/conectar'
  return (
    <aside ref={ref} tabIndex={-1} aria-label={tr('pantalla-mapas.panel.sobre', { nombre: p.nombre })} className={cn('flex flex-col gap-4 overflow-y-auto border-[#2a2f36] bg-[#15171b] p-5 outline-none', angosto ? 'absolute inset-0 z-10' : 'w-[360px] shrink-0 border-l')}>
      <div className="flex items-start gap-3">
        <span className="pz-pieza"><CaraPieza cara={cara} size={52} /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-tight font-semibold">{p.nombre}</h2>
          <p className="text-sm text-[#9aa3ad]">{p.aws ? `${p.aws.servicio} (AWS)` : p.marca ?? p.nota}</p>
        </div>
        <button type="button" onClick={cerrar} aria-label={tr('pantalla-mapas.panel.cerrar')} className="pz-boton grid size-9 cursor-pointer place-items-center rounded-lg text-xl hover:bg-[#262a30]">×</button>
      </div>
      <p className={cn('w-fit rounded-full px-3 py-1 text-sm font-semibold', p.estado === 'funciona' ? 'bg-[#22a06b]/20 text-[#7ee2b0]' : p.estado === 'prueba' ? 'bg-[#f5b544]/18 text-[#f5c86e]' : 'bg-[#ff9a7a]/18 text-[#ffb39e]')}>{ESTADO[p.estado]}</p>
      <p className="text-[15px] leading-relaxed text-[#e9edf1]">{p.que}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Anotar app={a.id} ligada={{ tipo: 'infra', id: p.id, nombre: p.nombre }} className="pz-boton inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#2a2f36] bg-[#1b1e23] px-4 text-[15px] font-semibold hover:bg-[#262a30]" />
        {pendientes(notas, (l) => l.tipo === 'infra' && l.id === p.id) > 0 && <Link to="/notas" className="pz-boton text-sm text-[#9cc8ff] hover:underline">{tr('pantalla-mapas.panel.notas_pendientes', { n: pendientes(notas, (l) => l.tipo === 'infra' && l.id === p.id) })}</Link>}
      </div>
      {p.falta && (
        <div className="rounded-xl border border-[#f5b544]/50 bg-[#f5b544]/8 p-3.5 text-[15px]">
          <p>{p.falta}</p>
          {p.conectar && <Link to={conectarA} className="pz-boton mt-3 inline-flex h-10 items-center rounded-lg bg-[#f5b544] px-4 font-semibold text-[#17191d] hover:bg-[#ffc861]">{tr('pantalla-mapas.panel.conectar')}</Link>}
        </div>
      )}
      {lugar && <Seccion titulo={tr('pantalla-mapas.panel.donde_vive')}><p className="text-[15px]">{lugar.nombre}{lugar.costo ? ` · ${lugar.costo}` : ''}</p><p className="text-sm text-[#9aa3ad]">{lugar.detalle}</p></Seccion>}
      {!!p.caminos?.length && (
        <Seccion titulo={tr('pantalla-mapas.panel.sus_caminos', { n: p.caminos.length })}>
          <ul className="space-y-1 font-mono text-[13px]">
            {p.caminos.slice(0, 30).map((c, i) => (
              <li key={i} className="flex gap-2"><span className="w-14 shrink-0 font-bold text-[#f0a070]">{c.metodo}</span><span className="break-all">{c.ruta}</span></li>
            ))}
          </ul>
        </Seccion>
      )}
      {!!p.tablas?.length && (
        <Seccion titulo={tr('pantalla-mapas.panel.que_datos', { n: p.tablas.length })}>
          <p className="text-[15px]">{p.tablas.join(', ')}</p>
        </Seccion>
      )}
      {!!p.archivos.length && (
        <Seccion titulo={tr('pantalla-mapas.panel.sus_archivos')}>
          <ul className="space-y-1">
            {p.archivos.map((f) => (
              <li key={f}>
                <button type="button" onClick={() => abrir(f)} className="pz-boton w-full cursor-pointer truncate rounded-md px-2 py-1 text-left font-mono text-[13px] text-[#9cc8ff] hover:bg-[#262a30]" title={tr('pantalla-mapas.panel.abrir_archivo', { archivo: f })}>{f}</button>
              </li>
            ))}
          </ul>
        </Seccion>
      )}
      {p.aws && <p className="text-xs text-[#7d858f]">{tr('pantalla-mapas.panel.nota_aws')}</p>}
    </aside>
  )
}
const Seccion = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section>
    <h3 className="mb-1.5 text-[12px] font-bold tracking-[0.1em] text-[#9aa3ad] uppercase">{titulo}</h3>
    {children}
  </section>
)

/** En pantallas angostas: la misma información, en lista. */
function Lista({ m, elegida, elegir, cara, notas }: { m: Mapa; elegida: string | null; elegir: (id: string) => void; cara: (p: Pieza) => Parameters<typeof CaraPieza>[0]['cara']; notas: NotaT[] | null }) {
  return (
    <div className="space-y-5 p-4 pb-24">
      {m.lugares.map((l) => {
        const ps = m.piezas.filter((p) => p.donde === l.id)
        if (!ps.length) return null
        return (
          <section key={l.id}>
            <h2 className="text-[13px] font-bold tracking-[0.1em] text-[#c9d1d9] uppercase">{l.nombre}</h2>
            {l.costo && <p className="text-sm text-[#9aa3ad]">{l.costo}</p>}
            <ul className="mt-2 space-y-1.5">
              {ps.map((p) => (
                <li key={p.id}>
                  <button type="button" aria-pressed={elegida === p.id} onClick={() => elegir(p.id)} className="pz-pieza flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-[#1b1e23]">
                    <CaraPieza cara={cara(p)} size={40} />
                    <span className="min-w-0 flex-1"><b className="block text-[15px]">{p.nombre} <Puntito n={pendientes(notas, (l) => l.tipo === 'infra' && l.id === p.id)} /></b><span className="text-sm text-[#9aa3ad]">{p.nota}</span></span>
                    <span className={cn('text-sm', p.estado === 'prueba' ? 'text-[#f5b544]' : p.estado === 'falta' ? 'text-[#ffb39e]' : 'text-[#7ee2b0]')}>{ESTADO[p.estado]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

const CSS_MAPA = `
.pz-tablero{background-color:#1b1e23;background-image:linear-gradient(rgba(255,255,255,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.03) 1px,transparent 1px);background-size:48px 48px;border:3px solid #2a2f36;border-radius:26px;box-shadow:inset 0 0 0 6px #15171b}
.pz-boton:focus-visible,.pz-vista:focus-visible{outline:2.5px solid #7cc4ff;outline-offset:2px}
`
