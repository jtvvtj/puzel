/** Íconos y letras: se miran puestos en una muestra con el nombre de tu app, y se piden desde la conversación. */
import { useEffect, useState, type ComponentType } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import * as L from '@/components/icons'
import { IconCalendarFilled, IconHeartFilled, IconHomeFilled, IconMailFilled, IconShoppingCartFilled, IconUserFilled } from '@tabler/icons-react'
import { Dicho, ElegirApp, Hoja, Pestanas, useMiApp } from '@/components/piezas-ui'
import { btn, Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useBorrador } from '@/lib/taller'

const LETRAS: { nombre: string; dice: string; familia: string; cargar: () => Promise<unknown> }[] = [
  { nombre: 'Inter', dice: 'Clara', familia: 'Inter Variable', cargar: () => import('@fontsource-variable/inter') },
  { nombre: 'Nunito', dice: 'Redonda y amable', familia: 'Nunito Variable', cargar: () => import('@fontsource-variable/nunito') },
  { nombre: 'Montserrat', dice: 'Firme y moderna', familia: 'Montserrat Variable', cargar: () => import('@fontsource-variable/montserrat') },
  { nombre: 'Space Grotesk', dice: 'De tecnología', familia: 'Space Grotesk Variable', cargar: () => import('@fontsource-variable/space-grotesk') },
  { nombre: 'Lora', dice: 'Como un libro', familia: 'Lora Variable', cargar: () => import('@fontsource-variable/lora') },
  { nombre: 'Playfair Display', dice: 'Elegante', familia: 'Playfair Display Variable', cargar: () => import('@fontsource-variable/playfair-display') },
  { nombre: 'Caveat', dice: 'Escrita a mano', familia: 'Caveat Variable', cargar: () => import('@fontsource-variable/caveat') },
]
type Icono = ComponentType<{ className?: string; strokeWidth?: number; 'aria-hidden'?: boolean }>
const LINEA: Icono[] = [L.House, L.ShoppingCart, L.Heart, L.User, L.Mail, L.CalendarDays]
const LLENO: Icono[] = [IconHomeFilled, IconShoppingCartFilled, IconHeartFilled, IconUserFilled, IconMailFilled, IconCalendarFilled]
const ICONOS: { nombre: string; dice: string; iconos: Icono[]; trazo?: number; pedir: string }[] = [
  { nombre: 'Línea fina', dice: 'Livianos', iconos: LINEA, trazo: 1.25, pedir: 'los de lucide-react con strokeWidth 1.25' },
  { nombre: 'Línea normal', dice: 'Van con todo', iconos: LINEA, trazo: 2, pedir: 'los de lucide-react' },
  { nombre: 'Línea gruesa', dice: 'Se ven de lejos', iconos: LINEA, trazo: 2.75, pedir: 'los de lucide-react con strokeWidth 2.75' },
  { nombre: 'Rellenos', dice: 'Con más presencia', iconos: LLENO, pedir: 'los rellenos (Filled) de @tabler/icons-react' },
]

export function LetrasPage() {
  const { app } = useMiApp()
  const [que, setQue] = useState<'letras' | 'iconos'>('letras')
  const [letra, setLetra] = useState(1)
  const [icono, setIcono] = useState(1)
  const ir = useNavigate()
  const escribir = useBorrador((s) => s.escribir)
  useEffect(() => void Promise.all(LETRAS.map((l) => l.cargar())).catch(() => {}), [])
  const l = LETRAS[letra]!
  const i = ICONOS[icono]!
  const nombre = app?.nombre ?? 'Café Andino'
  const usar = () => {
    escribir(que === 'letras' ? `Usa la letra ${l.nombre} en los títulos de toda la app, instalada en el proyecto y sin pedirla a otro sitio. No cambies nada más.` : `Cambia los íconos de toda la app por ${i.pedir}. No cambies nada más.`)
    void ir({ to: '/mi' })
  }
  const tarjeta = (activo: boolean) => cn('block w-full cursor-pointer rounded-xl border bg-card px-4 py-3 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', activo ? 'border-ring ring-1 ring-ring' : 'hover:border-input')
  return (
    <Hoja titulo="Íconos y letras" bajada="Míralos puestos antes de elegir. Todos son gratis, también para vender." acciones={<ElegirApp />}>
      <Pestanas etiqueta="Qué mirar" valor={que} alCambiar={setQue} opciones={[['letras', <><L.Type /> Letras</>], ['iconos', <><L.Shapes /> Íconos</>]]} />
      <div className="flex flex-wrap items-start gap-5">
        <div className="grid min-w-0 flex-[1_1_240px] gap-2.5 max-md:grid-cols-2">
          {que === 'letras'
            ? LETRAS.map((x, n) => (
                <button key={x.nombre} type="button" aria-pressed={n === letra} onClick={() => setLetra(n)} className={tarjeta(n === letra)}>
                  <span className="block truncate text-xl font-semibold" style={{ fontFamily: `"${x.familia}"` }}>{nombre}</span>
                  <span className="mt-1 block text-sm"><span className="font-medium">{x.nombre}</span> <span className="text-muted-foreground">{x.dice}</span></span>
                </button>
              ))
            : ICONOS.map((x, n) => (
                <button key={x.nombre} type="button" aria-pressed={n === icono} onClick={() => setIcono(n)} className={tarjeta(n === icono)}>
                  <span className="flex gap-3">{x.iconos.slice(0, 5).map((I, j) => <I key={j} className="size-5" strokeWidth={x.trazo} aria-hidden />)}</span>
                  <span className="mt-2 block text-sm"><span className="font-medium">{x.nombre}</span> <span className="text-muted-foreground">{x.dice}</span></span>
                </button>
              ))}
        </div>
        <div className="tgh-dots min-w-0 flex-[3_1_440px] rounded-xl border bg-fondo p-5 sm:p-8">
          <p className="mb-2 text-sm font-medium text-enlace">Muestra con {que === 'letras' ? `la letra ${l.nombre}` : `íconos de ${i.nombre.toLowerCase()}`}</p>
          {/* la muestra es una página clara de ejemplo: sus colores no cambian con el tema de Puzel */}
          <div className="overflow-hidden rounded-[3px] bg-[#fbfaf7] text-[#22302c] shadow-xl outline outline-input">
            <div className="flex items-center gap-5 border-b border-[#e3e6e1] px-6 py-4">
              <strong className="mr-auto truncate text-lg" style={{ fontFamily: `"${l.familia}"` }}>{nombre}</strong>
              {i.iconos.slice(1, 4).map((I, j) => <I key={j} className="size-5 shrink-0" strokeWidth={i.trazo} aria-hidden />)}
            </div>
            <div className="px-6 py-9 sm:px-10">
              <p className="text-3xl leading-tight font-bold break-words sm:text-[42px]" style={{ fontFamily: `"${l.familia}"` }}>Te damos la bienvenida a {nombre}</p>
              <p className="mt-3 max-w-md text-[#4c5a55]">Así se leen los textos largos. El título es lo que cambia con la letra que elijas.</p>
              <div className="mt-7 grid grid-cols-3 gap-3">
                {(['Inicio', 'Favoritos', 'Contacto'] as const).map((t, j) => {
                  const I = i.iconos[[0, 2, 4][j]!]!
                  return (
                    <div key={t} className="rounded-lg bg-[#e9efeb] px-3 py-5 text-center">
                      <I className="mx-auto size-7 text-[#3f6b5c]" strokeWidth={i.trazo} aria-hidden />
                      <p className="mt-2 text-sm font-semibold" style={{ fontFamily: `"${l.familia}"` }}>{t}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <p className="flex-[1_1_200px] text-sm text-muted-foreground">Es una muestra. Nada cambia en tu app: si la pides, verás el antes y el después para decidir.</p>
            {app?.hecha ? <Button variant="primary" size="md" onClick={usar}>{que === 'letras' ? 'Usar esta letra' : 'Usar estos íconos'}</Button> : null}
          </div>
        </div>
      </div>
      {!app && <Dicho tono="azul" der={<Link to="/crear" search={{}} className={btn({ size: 'md' })}>Crear una app</Link>}>Cuando tengas una app, podrás usarlos en ella desde aquí.</Dicho>}
      <p className="text-muted-foreground">¿Buscas otra cosa? <Link to="/resources" className="font-medium text-enlace hover:underline">Más sitios con letras, íconos y dibujos</Link></p>
    </Hoja>
  )
}
