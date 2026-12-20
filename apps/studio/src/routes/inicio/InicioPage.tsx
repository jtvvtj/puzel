/** Inicio: qué quieres hacer, en un rompecabezas, y tus apps. */
import { useEffect } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Bike, Bot, Calculator, CalendarDays, FolderOpen, Gamepad2, GraduationCap, MessagesSquare, Newspaper, Repeat, Smartphone, Stethoscope, Store, User, Video } from '@/components/icons'
import { Tablero, type Tono } from '@/components/Puzle'
import { Barra, Cabeza, Caja, Dicho, Espera, Foto, Hoja, Lista, Renglon } from '@/components/piezas-ui'
import { btn } from '@/components/ui'
import { andando, ESTADO, useDatos, useMia, type Opciones, type Resumen, type Version } from '@/lib/taller'

const ICONO: Record<string, typeof Store> = { tienda: Store, pagina: User, reservas: CalendarDays, aprendizaje: GraduationCap, contenido: Newspaper, chat: MessagesSquare, suscripciones: Repeat, archivos: FolderOpen, ia: Bot, salud: Stethoscope, contabilidad: Calculator, delivery: Bike, juego: Gamepad2, video: Video, celular: Smartphone }
const CORTO: Record<string, string> = { pagina: 'Mostrar mi negocio', contenido: 'Noticias o un blog', suscripciones: 'Cobrar cada mes', archivos: 'Compartir archivos', ia: 'Asistente que responde', contabilidad: 'Llevar las cuentas', juego: 'Un juego de dos', celular: 'App para el celular', chat: 'Conversar en comunidad' }
const TONOS: Tono[] = [1, 2, 3, 2, 1, 2, 3, 1, 3, 2, 3, 1, 2, 1, 3]

export function InicioPage() {
  const ir = useNavigate()
  const { datos: op, error } = useDatos<Opciones>('/opciones')
  const { apps, cargar } = useMia()
  useEffect(() => void cargar(), [cargar])
  return (
    <Hoja titulo="¿Qué quieres hacer?" bajada="Elige la pieza que más se parezca. Después lo cuentas con tus palabras." acciones={<Link to="/hechas" search={{}} className={btn({ size: 'md' })}>Empezar con una app ya hecha</Link>}>
      {error && <Dicho>{error}</Dicho>}
      {!op && !error && <Espera />}
      {op && (
        <Tablero
          etiqueta="Qué puedes crear"
          alto={0.62}
          piezas={op.tipos.map((t, i) => {
            const I = ICONO[t.id] ?? Store
            return { nombre: CORTO[t.id] ?? t.titulo, titulo: t.ejemplo, icono: <I className="size-5 shrink-0" aria-hidden />, tono: TONOS[i % TONOS.length]!, alElegir: () => void ir({ to: '/crear', search: { tipo: t.id } }) }
          })}
        />
      )}
      {!!apps?.length && (
        <Caja>
          <Cabeza nota={apps.length}>Tus apps</Cabeza>
          <Lista>
            {apps.map((a) => (
              <Fila key={a.id} a={a} />
            ))}
          </Lista>
        </Caja>
      )}
    </Hoja>
  )
}
function Fila({ a }: { a: Resumen }) {
  const { elegir } = useMia()
  const { datos } = useDatos<{ versiones: Version[] }>(a.hecha ? `/apps/${a.id}` : null)
  const v = datos?.versiones.find((x) => x.foto)
  return (
    <Renglon
      antes={<Foto ruta={v ? `/apps/${a.id}/foto/${v.id}/computador` : null} alt={`Portada de ${a.nombre}`} sin="Sin foto" className="h-[68px] !w-[110px] shrink-0 rounded-md border border-input text-xs [&_svg]:size-4" />}
      titulo={a.nombre}
      detalle={a.base ? `${ESTADO[a.fase]} · parte de ${a.base.original.repo.split('/')[1]}` : ESTADO[a.fase]}
    >
      {a.reglas ? (
        <span className="flex min-w-0 flex-[1_1_200px] items-center gap-3 text-sm tabular-nums">
          <Barra parte={(a.reglas.cumple / Math.max(1, a.reglas.total)) * 100} />
          {a.reglas.cumple} de {a.reglas.total} pruebas
        </span>
      ) : (
        <span className="flex-[1_1_200px] text-sm text-muted-foreground">{andando(a.fase) ? `${a.ahora}…` : a.tipo === 'pagina' ? 'Página simple, no necesita pruebas' : ''}</span>
      )}
      <Link to="/mi" onClick={() => elegir(a.id)} className={btn({ size: 'md' })}>
        {andando(a.fase) ? 'Ver avance' : 'Abrir'}
      </Link>
    </Renglon>
  )
}
