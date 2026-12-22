/** Lo que comparten las piezas del «Diseño del sistema»: colores (claro y oscuro), textos y abrir evidencia en el editor. */
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { t as tr } from '@/lib/idioma'
import { abrirEnArchivos, IR } from '@/lib/notas'
import { ETIQUETA_PROTOCOLO, type Confianza, type Estado, type Evidencia, type Franja, type Nota, type Origen, type Protocolo, type TipoComponente } from './modelo'
import { MarcaOrigen } from './SistemaIconos'

/** Plano, sin bordes ni sombras: zonas por tono de fondo, color solo como marcador. */
export const CSS_SISTEMA = `
.pz-sis{--s-lienzo:#f3f4f6;--s-f0:#e9ebee;--s-f1:#e6e8ec;--s-f2:#eceef1;--s-tarjeta:#ffffff;--s-tarjeta-h:#f7f8fa;--s-tx:#2a2d33;--s-tit:#121418;--s-tenue:#676c74;--s-linea:#8a8f97;--s-ambar:#a86a00;--s-acento:#2b6fcf;--s-panel:#fafbfc;--s-chip:#e4e6ea;--s-chip-h:#d9dce1;--s-barra:#eceef1;--s-etq:#dfe2e6;--s-ok:#2f8a4e;--s-riesgo:#c0392b;
 --f-clientes:#1d8475;--f-borde:#6c4fc4;--f-servidor:#2a6fb5;--f-fondo:#2f8a4e;--f-datos:#b45f22;--f-terceros:#5b6068}
.dark .pz-sis{--s-lienzo:#191a1c;--s-f0:#1d1e21;--s-f1:#1f2023;--s-f2:#222327;--s-tarjeta:#2b2d31;--s-tarjeta-h:#323439;--s-tx:#dfe1e5;--s-tit:#f0f1f3;--s-tenue:#8b8f96;--s-linea:#686c74;--s-ambar:#d9a440;--s-acento:#4a9be0;--s-panel:#1e1f22;--s-chip:#393b40;--s-chip-h:#43464b;--s-barra:#232427;--s-etq:#2a2b2f;--s-ok:#5fb67a;--s-riesgo:#e5766a;
 --f-clientes:#4fc0b2;--f-borde:#b49cf0;--f-servidor:#6cb6eb;--f-fondo:#7fcf96;--f-datos:#efa676;--f-terceros:#b4b8bf}
.pz-sis{color:var(--s-tx);font-size:13px}
.pz-tinte{color:var(--tinte);background:color-mix(in srgb,var(--tinte) 17%,transparent)}
.pz-sis .pz-mono{font-family:var(--font-mono)}
.pz-sis button:focus-visible,.pz-sis a:focus-visible,.pz-sis [tabindex]:focus-visible,.pz-sis summary:focus-visible,.pz-sis input:focus-visible,.pz-sis select:focus-visible{outline:2px solid var(--s-acento);outline-offset:2px}
.pz-sis .pz-flecha:focus-visible{outline:none}
.pz-sis .pz-flecha:focus-visible + .pz-trazo, .pz-sis .pz-flecha:hover + .pz-trazo{stroke-width:2.4}
`
export const BOTON = 'inline-flex h-[28px] cursor-pointer items-center gap-1.5 rounded-[4px] px-3 text-[12px] whitespace-nowrap bg-[var(--s-chip)] text-[var(--s-tx)] hover:bg-[var(--s-chip-h)] disabled:cursor-default disabled:opacity-50'
export const BOTON_FUERTE = 'inline-flex h-[28px] cursor-pointer items-center gap-1.5 rounded-[4px] px-3 text-[12px] font-medium whitespace-nowrap bg-[var(--s-acento)] text-white hover:brightness-110 disabled:cursor-default disabled:opacity-50'

export const nombreFranja = (f: Franja) => tr(`sistema.franja.${f}`)
export const nombreOrigen = (o: Origen) => tr(`sistema.origen.${o}`)
export const nombreConfianza = (c: Confianza) => tr(`sistema.confianza.${c}`)
export const nombreEstado = (e: Estado) => tr(`sistema.estado.${e}`)
export const nombreTipo = (t: TipoComponente) => tr(`sistema.tipo.${t}`)
export const queEsTipo = (t: TipoComponente) => tr(`sistema.que.${t}`)
const PALABRAS: Protocolo[] = ['cola', 'archivo', 'interno', 'webhook']
/** Los protocolos con nombre técnico van tal cual (HTTPS, SQL…); los que son palabras se traducen. */
export const etiquetaProtocolo = (p: Protocolo) => (PALABRAS.includes(p) ? tr(`sistema.protocolo.${p}`) : ETIQUETA_PROTOCOLO[p])
export const ORDEN_NIVEL: Record<Nota['nivel'], number> = { riesgo: 0, aviso: 1, info: 2 }
export const ordenarNotas = (ns: Nota[]) => [...ns].sort((a, b) => ORDEN_NIVEL[a.nivel] - ORDEN_NIVEL[b.nivel] || (a.id < b.id ? -1 : 1))

/** Abre el archivo en «Archivos», en su renglón. */
export function abrirEvidencia(app: string, e: Evidencia, ir: (a: string) => void) {
  abrirEnArchivos(app, e.archivo)
  if (e.linea > 0)
    try {
      localStorage.setItem(IR.renglon(app), JSON.stringify({ ruta: e.archivo, desde: e.linea, hasta: e.linea }))
    } catch {}
  ir('/archivos')
}
export const lugarDe = (e: Pick<Evidencia, 'archivo' | 'linea'>) => (e.linea > 0 ? `${e.archivo}:${e.linea}` : e.archivo)

/** Un enlace «archivo:línea» que abre el archivo en el editor de Puzel. */
export function EnlaceEvidencia({ e, abrir, extracto = true }: { e: Evidencia; abrir: (e: Evidencia) => void; extracto?: boolean }) {
  return (
    <button type="button" onClick={() => abrir(e)} title={tr('sistema.panel.abrir_en', { lugar: lugarDe(e) })} className="block w-full min-w-0 cursor-pointer rounded-[4px] px-1.5 py-1 text-left hover:bg-[var(--s-chip)]">
      <span className="pz-mono block truncate text-[12px] text-[var(--s-acento)]">{lugarDe(e)}</span>
      {extracto && e.extracto && <span className="pz-mono block truncate text-[11px] text-[var(--s-tenue)]">{e.extracto}</span>}
    </button>
  )
}

export function EtiquetaOrigen({ origen, fecha }: { origen: Origen; fecha?: string }) {
  return (
    <span className="inline-flex h-[20px] items-center gap-1 rounded-[3px] bg-[var(--s-chip)] px-1.5 text-[11px] text-[var(--s-tx)]">
      <MarcaOrigen origen={origen} />
      {nombreOrigen(origen)}
      {fecha && <span className="text-[var(--s-tenue)]">· {fecha.slice(0, 10)}</span>}
    </span>
  )
}
export function EtiquetaConfianza({ c }: { c: Confianza }) {
  return (
    <span className="inline-flex h-[20px] items-center gap-1.5 rounded-[3px] bg-[var(--s-chip)] px-1.5 text-[11px]" title={tr(`sistema.confianza.${c}_ayuda`)}>
      <span aria-hidden className="flex gap-[2px]">
        {[0, 1, 2].map((i) => <span key={i} className={cn('inline-block h-[8px] w-[3px] rounded-[1px]', i < (c === 'alta' ? 3 : c === 'media' ? 2 : 1) ? 'bg-[var(--s-tx)]' : 'bg-[var(--s-tenue)] opacity-40')} />)}
      </span>
      {nombreConfianza(c)}
    </span>
  )
}
export function PuntoEstado({ e, className }: { e: Estado; className?: string }) {
  if (e === 'desconocido') return <span aria-hidden className={cn('inline-block size-2 rounded-full bg-[var(--s-tenue)] opacity-60', className)} />
  return <span aria-hidden className={cn('inline-block size-2 rounded-full', e === 'funciona' ? 'bg-[var(--s-ok)]' : 'bg-[var(--s-ambar)]', className)} />
}
export const Rotulo = ({ children, className }: { children: ReactNode; className?: string }) => (
  <h3 className={cn('mb-1.5 text-[11px] font-semibold tracking-[0.06em] text-[var(--s-tenue)] uppercase', className)}>{children}</h3>
)
