/**
 * Los íconos de «Arquitectura». Un juego propio de Puzel con el mismo lenguaje visual que los íconos de
 * arquitectura de AWS: cuadrado de un solo color plano según su categoría y un dibujo blanco de línea pareja, limpio y
 * con detalle. Sin degradados, sin reflejos y sin sombras. Sobre el tablero cada uno es un botón: marco blanco fino y
 * nítido; al pasar el mouse se aclara y al elegirlo aparece un anillo de foco.
 *
 * Los dibujos son nuestros. Cuando la app usa de verdad un servicio de AWS, el mapa muestra en cambio el ícono oficial
 * de ese servicio (bajado del sitio de AWS, tal como viene): nunca se usa uno de AWS para algo que no lo es.
 */
import type { ReactNode } from 'react'
import { t as tr, useT } from '@/lib/idioma'

export type TipoIcono =
  | 'usuarios' | 'tu' | 'direccion' | 'pagina' | 'entrada' | 'camino' | 'base' | 'fotos' | 'pagos' | 'correos' | 'ia' | 'sms'
  | 'cuentas' | 'cola' | 'cache' | 'busqueda' | 'nube' | 'contenedor' | 'funcion' | 'errores'

/** Categorías con los colores de AWS (los mismos de su paquete de íconos de arquitectura). */
export const CATEGORIA = {
  personas: { get nombre() { return tr('pantalla-mapas.categoria.personas') }, color: '#5A6B86' },
  web: { get nombre() { return tr('pantalla-mapas.categoria.paginas') }, color: '#DD344C' },
  red: { get nombre() { return tr('pantalla-mapas.categoria.red') }, color: '#8C4FFF' },
  calcular: { get nombre() { return tr('pantalla-mapas.categoria.calcular') }, color: '#ED7100' },
  guardar: { get nombre() { return tr('pantalla-mapas.categoria.guardar') }, color: '#7AA116' },
  datos: { get nombre() { return tr('pantalla-mapas.categoria.bases_datos') }, color: '#C925D1' },
  seguridad: { get nombre() { return tr('pantalla-mapas.categoria.seguridad') }, color: '#DD344C' },
  integrar: { get nombre() { return tr('pantalla-mapas.categoria.mensajes_pagos') }, color: '#E7157B' },
  ia: { get nombre() { return tr('pantalla-mapas.categoria.inteligencia_artificial') }, color: '#01A88D' },
  vigilar: { get nombre() { return tr('pantalla-mapas.categoria.vigilar') }, color: '#E7157B' },
} as const
export type Categoria = keyof typeof CATEGORIA
export const CATEGORIA_DE: Record<TipoIcono, Categoria> = {
  usuarios: 'personas', tu: 'personas', direccion: 'red', pagina: 'web', entrada: 'red', camino: 'calcular', base: 'datos', fotos: 'guardar',
  pagos: 'integrar', correos: 'integrar', ia: 'ia', sms: 'integrar', cuentas: 'seguridad', cola: 'integrar', cache: 'datos', busqueda: 'red',
  nube: 'calcular', contenedor: 'calcular', funcion: 'calcular', errores: 'vigilar',
}
export const colorDe = (t: TipoIcono) => CATEGORIA[CATEGORIA_DE[t]].color
export const NOMBRE_ICONO: Record<TipoIcono, string> = {
  get usuarios() { return tr('pantalla-mapas.icono.usuarios') },
  get tu() { return tr('pantalla-mapas.icono.tu') },
  get direccion() { return tr('pantalla-mapas.icono.direccion') },
  get pagina() { return tr('pantalla-mapas.icono.pagina') },
  get entrada() { return tr('pantalla-mapas.icono.entrada') },
  get camino() { return tr('pantalla-mapas.icono.camino') },
  get base() { return tr('pantalla-mapas.icono.base') },
  get fotos() { return tr('pantalla-mapas.icono.fotos') },
  get pagos() { return tr('pantalla-mapas.icono.pagos') },
  get correos() { return tr('pantalla-mapas.icono.correos') },
  get ia() { return tr('pantalla-mapas.icono.ia') },
  get sms() { return tr('pantalla-mapas.icono.sms') },
  get cuentas() { return tr('pantalla-mapas.icono.cuentas') },
  get cola() { return tr('pantalla-mapas.icono.cola') },
  get cache() { return tr('pantalla-mapas.icono.cache') },
  get busqueda() { return tr('pantalla-mapas.icono.busqueda') },
  get nube() { return tr('pantalla-mapas.icono.nube') },
  get contenedor() { return tr('pantalla-mapas.icono.contenedor') },
  get funcion() { return tr('pantalla-mapas.icono.funcion') },
  get errores() { return tr('pantalla-mapas.icono.errores') },
}

const W = '#fff'
/** Los dientes de un engranaje, alrededor de (cx, cy). */
const dientes = (cx: number, cy: number, r1: number, r2: number, n = 8) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return `M${(cx + Math.cos(a) * r1).toFixed(2)} ${(cy + Math.sin(a) * r1).toFixed(2)}L${(cx + Math.cos(a) * r2).toFixed(2)} ${(cy + Math.sin(a) * r2).toFixed(2)}`
  }).join('')
const pines = () => [32, 40, 48].flatMap((p) => [`M${p} 24v-7`, `M${p} 56v7`, `M24 ${p}h-7`, `M56 ${p}h7`]).join('')

/** Cada dibujo, en una grilla de 80×80 como los de AWS. `c`: el color del fondo (para tapar lo que queda detrás). */
const DIBUJO: Record<TipoIcono, (c: string) => ReactNode> = {
  usuarios: (c) => (
    <>
      <rect x="13" y="18" width="38" height="27" rx="2.5" />
      <path d="M19 25h13M19 30.5h20M19 36h15" />
      <path d="M8 51h48l-2.5 6h-43z" />
      <rect x="49" y="27" width="20" height="35" rx="3.5" fill={c} />
      <path d="M56 31.5h6" />
      <circle cx="59" cy="56.5" r="1.5" fill={W} stroke="none" />
    </>
  ),
  tu: (c) => (
    <>
      <circle cx="32" cy="27" r="9" />
      <path d="M14 62c0-11 8-18.5 18-18.5 4 0 7.5 1 10.4 2.9" />
      <circle cx="54" cy="53" r="11.5" fill={c} stroke="none" />
      <circle cx="54" cy="53" r="7.5" />
      <circle cx="54" cy="53" r="2.6" />
      <path d={dientes(54, 53, 7.5, 11)} />
    </>
  ),
  direccion: () => (
    <>
      <circle cx="40" cy="40" r="24" />
      <ellipse cx="40" cy="40" rx="10.5" ry="24" />
      <path d="M16 40h48M19.5 28h41M19.5 52h41" />
    </>
  ),
  pagina: () => (
    <>
      <rect x="12" y="16" width="56" height="48" rx="3" />
      <path d="M12 26h56" />
      <circle cx="18" cy="21" r="1.6" fill={W} stroke="none" />
      <circle cx="23.5" cy="21" r="1.6" fill={W} stroke="none" />
      <circle cx="29" cy="21" r="1.6" fill={W} stroke="none" />
      <rect x="35" y="18.5" width="27" height="5" rx="2.5" />
      <rect x="19" y="32" width="19" height="14" rx="1.5" />
      <path d="M20.5 43.5l5.5-5.5 3.5 3.5 2.5-2.5 4.5 4.5" />
      <path d="M44 34h17M44 39.5h17M44 45h11" />
      <rect x="19" y="51" width="11" height="7" rx="1.5" />
      <rect x="34.5" y="51" width="11" height="7" rx="1.5" />
      <rect x="50" y="51" width="11" height="7" rx="1.5" />
    </>
  ),
  entrada: () => (
    <>
      <path d="M27 15c-5 0-7 2.2-7 6.5v10c0 4-2 6.5-5.5 8.5 3.5 2 5.5 4.5 5.5 8.5v10c0 4.3 2 6.5 7 6.5" />
      <path d="M53 15c5 0 7 2.2 7 6.5v10c0 4 2 6.5 5.5 8.5-3.5 2-5.5 4.5-5.5 8.5v10c0 4.3-2 6.5-7 6.5" />
      <path d="M29 33h21M44.5 27.5 50 33l-5.5 5.5" />
      <path d="M51 47H30M35.5 41.5 30 47l5.5 5.5" />
    </>
  ),
  camino: () => (
    <>
      <path d="M40 13v53M30 66h20" />
      <path d="M40 19h17.5l6 6.5-6 6.5H40z" />
      <path d="M40 37H22.5l-6 6.5 6 6.5H40z" />
      <path d="M45 25.5h11M23.5 43.5h11" />
    </>
  ),
  base: () => (
    <>
      <ellipse cx="40" cy="21" rx="21" ry="7" />
      <path d="M19 21v38c0 3.9 9.4 7 21 7s21-3.1 21-7V21" />
      <path d="M19 34c0 3.9 9.4 7 21 7s21-3.1 21-7M19 47c0 3.9 9.4 7 21 7s21-3.1 21-7" />
      <circle cx="53" cy="36.5" r="1.5" fill={W} stroke="none" />
      <circle cx="53" cy="49.5" r="1.5" fill={W} stroke="none" />
      <circle cx="53" cy="62" r="1.5" fill={W} stroke="none" />
    </>
  ),
  fotos: () => (
    <>
      <path d="M22 18h41a3 3 0 0 1 3 3v33" />
      <rect x="13" y="25" width="45" height="38" rx="3" />
      <circle cx="26" cy="37" r="4.5" />
      <path d="M14 57.5l13-13 9 9 7-7 14 14" />
    </>
  ),
  pagos: (c) => (
    <>
      <rect x="11" y="20" width="48" height="33" rx="3.5" />
      <path d="M11 29h48M11 34h48" />
      <rect x="17" y="40" width="9" height="7" rx="1.5" />
      <path d="M31 43.5h9" />
      <circle cx="58" cy="54" r="12" fill={c} />
      <path d="M62.2 49.8c-.9-1.4-2.4-2.1-4.2-2.1-2.4 0-4 1.2-4 3 0 4.1 8.4 2.2 8.4 6.4 0 1.9-1.8 3.1-4.4 3.1-1.9 0-3.5-.8-4.4-2.2M58 45v2.7M58 60.2v2.8" />
    </>
  ),
  correos: () => (
    <>
      <rect x="12" y="20" width="56" height="40" rx="3.5" />
      <path d="M13.5 22.5 40 43l26.5-20.5" />
      <path d="M14 58.5 33 41.5M66 58.5 47 41.5" />
    </>
  ),
  ia: () => (
    <>
      <rect x="24" y="24" width="32" height="32" rx="4" />
      <path d={pines()} />
      <path d="M40 31.5c.9 5 3.5 7.6 8.5 8.5-5 .9-7.6 3.5-8.5 8.5-.9-5-3.5-7.6-8.5-8.5 5-.9 7.6-3.5 8.5-8.5z" />
      <circle cx="49.5" cy="30.5" r="1.6" fill={W} stroke="none" />
    </>
  ),
  sms: (c) => (
    <>
      <rect x="15" y="13" width="27" height="52" rx="4" />
      <path d="M25 18.5h7" />
      <circle cx="28.5" cy="58.5" r="1.6" fill={W} stroke="none" />
      <path d="M41 25h23a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H53l-7 6.5V47h-5a4 4 0 0 1-4-4V29a4 4 0 0 1 4-4z" fill={c} />
      <circle cx="46.5" cy="36" r="1.8" fill={W} stroke="none" />
      <circle cx="52.5" cy="36" r="1.8" fill={W} stroke="none" />
      <circle cx="58.5" cy="36" r="1.8" fill={W} stroke="none" />
    </>
  ),
  cuentas: () => (
    <>
      <path d="M40 12.5 63 21v16.5c0 14.8-9.6 25.3-23 30.5-13.4-5.2-23-15.7-23-30.5V21z" />
      <circle cx="40" cy="33.5" r="6.5" />
      <path d="M28.5 53c2.2-6.3 6.6-9.5 11.5-9.5s9.3 3.2 11.5 9.5" />
    </>
  ),
  cola: () => (
    <>
      <path d="M11 26h45M11 54h45" />
      <rect x="15" y="32" width="10" height="16" rx="2" />
      <rect x="29" y="32" width="10" height="16" rx="2" />
      <rect x="43" y="32" width="10" height="16" rx="2" />
      <path d="M58 40h12M64.5 34.5 70 40l-5.5 5.5" />
    </>
  ),
  cache: (c) => (
    <>
      <ellipse cx="31" cy="23" rx="17" ry="6" />
      <path d="M14 23v33c0 3.3 7.6 6 17 6s17-2.7 17-6V23" />
      <path d="M14 39.5c0 3.3 7.6 6 17 6s17-2.7 17-6" />
      <path d="M59 13 46.5 40H56l-5 26 18-32H58.5L65 13z" fill={c} />
    </>
  ),
  busqueda: () => (
    <>
      <path d="M13 19h30M13 27.5h21M13 36h14" />
      <circle cx="45" cy="45" r="13.5" />
      <path d="M38 42.5a7.5 7.5 0 0 1 6-5" />
      <path d="M54.5 58.6l4.1-4.1 9 9a2.9 2.9 0 0 1-4.1 4.1z" />
    </>
  ),
  nube: () => (
    <>
      <path d="M23 60a11.5 11.5 0 0 1-1.8-22.9A16 16 0 0 1 51 29.2 13.2 13.2 0 0 1 59 60z" />
      <path d="M40 56V36M32.5 43.5 40 36l7.5 7.5" />
    </>
  ),
  contenedor: () => (
    <>
      <path d="M40 13.5 64 25.5v29L40 66.5 16 54.5v-29z" />
      <path d="M16 25.5 40 37.5l24-12M40 37.5v29" />
      <path d="M22 32v21M28 35v21M34 38v21" />
      <path d="M45 46.5l14-7M45 54.5l14-7" />
    </>
  ),
  errores: (c) => (
    <>
      <rect x="11" y="15" width="50" height="36" rx="3" />
      <path d="M28 62h16M36 51v11" />
      <path d="M16 36h9l4-9 6 17 4-8h6" />
      <path d="M57 31 71 55H43z" fill={c} />
      <path d="M57 39v8" />
      <circle cx="57" cy="51" r="1.5" fill={W} stroke="none" />
    </>
  ),
  funcion: () => (
    <>
      <path d="M28 15c-5 0-7 2.2-7 6.5v10c0 4-2 6.5-5.5 8.5 3.5 2 5.5 4.5 5.5 8.5v10c0 4.3 2 6.5 7 6.5" />
      <path d="M52 15c5 0 7 2.2 7 6.5v10c0 4 2 6.5 5.5 8.5-3.5 2-5.5 4.5-5.5 8.5v10c0 4.3-2 6.5-7 6.5" />
      <path d="M35 30.5 50 40l-15 9.5z" />
    </>
  ),
}

/** El ícono plano: cuadrado de color de su categoría y el dibujo blanco. Sin marco. */
export function Glifo({ tipo, size = 64, radio = 0, apagado = false }: { tipo: TipoIcono; size?: number; radio?: number; apagado?: boolean }) {
  const c = colorDe(tipo)
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden style={{ display: 'block', opacity: apagado ? 0.5 : 1 }}>
      <rect width="80" height="80" rx={radio} fill={c} />
      <g fill="none" stroke={W} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        {DIBUJO[tipo](c)}
      </g>
    </svg>
  )
}

/** Lo que va dentro del botón: el dibujo propio, el ícono oficial de AWS o (abajo a la derecha) el logo del servicio. */
export interface Cara {
  tipo: TipoIcono
  /** data: URL del ícono oficial de AWS, tal como viene */
  aws?: string | null
  /** el logo oficial (de Conectar), chiquito en una esquina */
  logo?: string | null
  estado?: 'funciona' | 'prueba' | 'falta'
}
/** El botón de una pieza en el tablero: marco blanco fino y nítido, color plano. Las clases están en CSS_PIEZA. */
export function CaraPieza({ cara, size = 64 }: { cara: Cara; size?: number }) {
  const falta = cara.estado === 'falta'
  const r = Math.round(size * 0.2)
  return (
    <span className={`pz-cara${falta ? ' pz-falta' : ''}`} style={{ width: size, height: size, borderRadius: r }}>
      <span className="pz-tile" style={{ borderRadius: r - 3 }}>
        {cara.aws ? <img src={cara.aws} alt="" width={size - 6} height={size - 6} draggable={false} style={{ display: 'block', opacity: falta ? 0.5 : 1 }} /> : <Glifo tipo={cara.tipo} size={size - 6} apagado={falta} />}
      </span>
      {cara.logo && (
        <span className="pz-logo" aria-hidden>
          <img src={cara.logo} alt="" draggable={false} />
        </span>
      )}
      {cara.estado === 'prueba' && <span className="pz-punto" aria-hidden />}
    </span>
  )
}
/** El acabado de los botones del mapa (va una vez en la página). */
export const CSS_PIEZA = `
.pz-cara{position:relative;display:inline-grid;place-items:center;box-sizing:border-box;background:#fff;padding:3px;box-shadow:0 0 0 1px #0b0d10;transition:filter .12s,box-shadow .12s}
.pz-cara .pz-tile{display:block;overflow:hidden;width:100%;height:100%}
.pz-cara.pz-falta{background:transparent;outline:2px dashed #ff9a7a;outline-offset:-2px;box-shadow:none}
.pz-pieza{cursor:pointer;background:none;border:0;padding:0;color:inherit;font:inherit}
.pz-pieza:hover .pz-cara{filter:brightness(1.14)}
.pz-pieza:focus-visible{outline:none}
.pz-pieza:focus-visible .pz-cara,.pz-pieza[aria-pressed=true] .pz-cara{box-shadow:0 0 0 1px #0b0d10,0 0 0 4px #0b0d10,0 0 0 6.5px #7cc4ff}
.pz-logo{position:absolute;right:-7px;bottom:-7px;display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:#fff;box-shadow:0 0 0 1.5px #0b0d10}
.pz-logo img{max-width:18px;max-height:18px}
.pz-punto{position:absolute;right:-6px;top:-6px;width:14px;height:14px;border-radius:7px;background:#f5b544;box-shadow:0 0 0 3px #17191d}
@keyframes pz-late{50%{outline-color:rgba(255,154,122,.35)}}
.pz-falta{animation:pz-late 1.6s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.pz-falta{animation:none}.pz-cara{transition:none}}
`

/** Lámina para revisar el juego completo en foto, al lado de íconos oficiales de AWS si los hay. */
export function LaminaIconos({ oficiales = [] }: { oficiales?: { nombre: string; icono: string }[] }) {
  const tr = useT()
  const tipos = Object.keys(DIBUJO) as TipoIcono[]
  return (
    <section aria-label={tr('pantalla-mapas.lamina.aria')} className="rounded-2xl border border-[#2a2f36] bg-[#1b1e23] p-6 text-[#e9edf1]">
      <style>{CSS_PIEZA}</style>
      <h2 className="text-lg font-semibold">{tr('pantalla-mapas.lamina.titulo')}</h2>
      <p className="mt-1 text-sm text-[#9aa3ad]">{tr('pantalla-mapas.lamina.explica')} {oficiales.length ? tr('pantalla-mapas.lamina.comparar') : ''}</p>
      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-5">
        {tipos.map((t) => (
          <figure key={t} className="flex w-[104px] flex-col items-center gap-2 text-center">
            <span className="pz-pieza"><CaraPieza cara={{ tipo: t }} /></span>
            <figcaption className="text-[12px] leading-tight">{NOMBRE_ICONO[t]}<br /><span className="text-[11px] text-[#9aa3ad]">{CATEGORIA[CATEGORIA_DE[t]].nombre}</span></figcaption>
          </figure>
        ))}
        {oficiales.map((o) => (
          <figure key={o.nombre} className="flex w-[104px] flex-col items-center gap-2 text-center">
            <span className="pz-pieza"><CaraPieza cara={{ tipo: 'nube', aws: o.icono }} /></span>
            <figcaption className="text-[12px] leading-tight">{o.nombre}<br /><span className="text-[11px] text-[#9aa3ad]">{tr('pantalla-mapas.lamina.oficial_aws')}</span></figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-6 text-sm">
        <span className="flex items-center gap-2"><span className="pz-pieza"><CaraPieza cara={{ tipo: 'correos', estado: 'prueba' }} size={48} /></span> {tr('pantalla-mapas.estado.prueba')}</span>
        <span className="flex items-center gap-2"><span className="pz-pieza"><CaraPieza cara={{ tipo: 'ia', estado: 'falta' }} size={48} /></span> {tr('pantalla-mapas.estado.falta')}</span>
        <span className="flex items-center gap-2"><button type="button" aria-pressed="true" className="pz-pieza"><CaraPieza cara={{ tipo: 'base' }} size={48} /></button> {tr('pantalla-mapas.lamina.elegida')}</span>
      </div>
    </section>
  )
}
