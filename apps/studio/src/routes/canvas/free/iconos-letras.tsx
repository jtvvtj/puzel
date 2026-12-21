/**
 * Letras e íconos de «Diseñar a mano» (antes era la página «Íconos y letras»):
 * - la letra se elige en el inspector de la derecha (textos y botones, o todo el diseño si no hay nada elegido);
 * - un ícono se agrega desde «Agregar» → «Ícono» y queda en la mesa como imagen SVG; su color y grosor se cambian en
 *   el inspector y la imagen se vuelve a dibujar.
 * En el escritorio, con una app hecha, «Probarla en tu app» abre la vista de tu app de verdad en una ventana encima.
 */
import { lazy, Suspense, useState, type ComponentType, type CSSProperties } from 'react'
import { Search, X } from '@/components/icons'
import { Espera, useMiApp } from '@/components/piezas-ui'
import type { OpcionSelector } from '@/components/Selector'
import { Dialog } from '@/components/ui'
import { hayEscritorio } from '@/escritorio/conexion'
import { ICONOS_BOTON, LETRAS, svgDe } from '@/escritorio/letras'
import { fuenteCss, TRAZOS, type Trazo } from './model'
import { t as tr, useT } from '@/lib/idioma'

const LetrasEnMiApp = lazy(() => import('@/escritorio/Probar').then((m) => ({ default: m.LetrasEnMiApp })))
type Icono = ComponentType<{ className?: string; strokeWidth?: number; style?: CSSProperties; 'aria-hidden'?: boolean }>

/** Las letras para el Selector: cada una se muestra en su propia letra. */
export const opcionesLetra = (): OpcionSelector[] => [
  { valor: '', texto: tr('pantalla-lienzo.iconos.letra_defecto'), detalle: tr('pantalla-lienzo.iconos.letra_detalle') },
  ...LETRAS.filter((l) => fuenteCss(l.nombre)).map((l) => ({ valor: l.nombre, texto: l.nombre, detalle: l.dice, estilo: { fontFamily: fuenteCss(l.nombre) } })),
]
/** Carga las letras (una vez) para que el selector y la mesa las muestren. */
let cargadas: Promise<unknown> | null = null
export const cargarLetras = () => (cargadas ??= Promise.all(LETRAS.map((l) => l.cargar())).catch(() => {}))

export const iconoDe = (lucide: string) => ICONOS_BOTON.find((x) => x.lucide === lucide)
/** El ícono como imagen para la mesa: SVG con su color y grosor. */
export function iconoSrc(lucide: string, color: string, trazo: Trazo): string {
  const i = iconoDe(lucide)
  if (!i) return ''
  const svg = svgDe(i.I, { strokeWidth: TRAZOS[trazo] })
  const limpio = svg.replace(/currentColor/g, /^#[0-9a-f]{3,8}$/i.test(color) ? color : '#18181b').replace(/ class="[^"]*"/g, '').replace(/ aria-hidden="true"/g, '')
  const conNs = limpio.includes('xmlns=') ? limpio : limpio.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
  return `data:image/svg+xml;base64,${btoa(String.fromCharCode(...new TextEncoder().encode(conNs)))}`
}

/** El buscador de íconos que se abre desde «Agregar» → «Ícono». */
export function BuscadorIconos({ alElegir, alCerrar }: { alElegir: (lucide: string, nombre: string) => void; alCerrar: () => void }) {
  const t = useT()
  const [q, setQ] = useState('')
  const ver = ICONOS_BOTON.filter((x) => !q.trim() || `${x.nombre} ${x.busca}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <section aria-label={t('pantalla-lienzo.iconos.elegir_aria')} className="rounded-xl border bg-card p-2.5" onKeyDown={(e) => e.key === 'Escape' && alCerrar()}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h4 className="text-[13px] font-semibold">{t('pantalla-lienzo.iconos.elige')}</h4>
        <button type="button" onClick={alCerrar} aria-label={t('pantalla-lienzo.iconos.cerrar_aria')} className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent"><X className="size-4" /></button>
      </div>
      <label className="mb-2 flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
        <Search size={14} className="opacity-60" aria-hidden />
        <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('pantalla-lienzo.iconos.buscar_placeholder')} className="w-full bg-transparent outline-none" aria-label={t('pantalla-lienzo.iconos.buscar_aria')} />
      </label>
      <div className="grid grid-cols-4 gap-1.5">
        {ver.map((x) => {
          const I = x.I as Icono
          return (
            <button key={x.lucide} type="button" title={x.nombre} aria-label={t('pantalla-lienzo.iconos.agregar_aria', { nombre: x.nombre.toLowerCase() })} onClick={() => alElegir(x.lucide, x.nombre)} className="grid aspect-square place-items-center rounded-lg border bg-background hover:border-primary/50 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <I className="size-5" aria-hidden />
            </button>
          )
        })}
      </div>
      {!ver.length && <p className="mt-1 text-[12px] text-muted-foreground">{t('pantalla-lienzo.iconos.no_hay')}</p>}
      <p className="mt-2 text-[11px] leading-4 text-muted-foreground">{t('pantalla-lienzo.iconos.nota')}</p>
    </section>
  )
}

/** Enlace chico «Probarla en tu app»: solo en el escritorio y con una app hecha. */
export function ProbarEnTuApp() {
  if (!hayEscritorio()) return null
  return <ProbarEnTuAppDe />
}
function ProbarEnTuAppDe() {
  const t = useT()
  const { app } = useMiApp()
  const [abierto, setAbierto] = useState(false)
  if (!app?.hecha) return null
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="self-start text-[12px] font-medium text-enlace hover:underline">{t('pantalla-lienzo.iconos.probar_app')}</button>
      <Dialog open={abierto} onClose={() => setAbierto(false)} title={t('pantalla-lienzo.iconos.probar_titulo', { nombre: app.nombre })} className="!mt-[4vh] h-[90vh] !max-w-[1280px]">
        <div className="h-full">
          <Suspense fallback={<Espera />}>
            <LetrasEnMiApp />
          </Suspense>
        </div>
      </Dialog>
    </>
  )
}
