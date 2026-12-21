/** Inicio: qué quieres hacer, en un rompecabezas, y tus apps. */
import { useEffect } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Bike, Bot, Calculator, CalendarDays, FolderOpen, Gamepad2, GraduationCap, MessagesSquare, Newspaper, Repeat, Smartphone, Stethoscope, Store, User, Video } from '@/components/icons'
import { Tablero, type Tono } from '@/components/Puzle'
import { Barra, Cabeza, Caja, Dicho, Espera, Foto, Hoja, Lista, Renglon } from '@/components/piezas-ui'
import { btn } from '@/components/ui'
import { t as tr, useT } from '@/lib/idioma'
import { andando, ESTADO, useDatos, useMia, type Opciones, type Resumen, type Version } from '@/lib/taller'

const ICONO: Record<string, typeof Store> = { tienda: Store, pagina: User, reservas: CalendarDays, aprendizaje: GraduationCap, contenido: Newspaper, chat: MessagesSquare, suscripciones: Repeat, archivos: FolderOpen, ia: Bot, salud: Stethoscope, contabilidad: Calculator, delivery: Bike, juego: Gamepad2, video: Video, celular: Smartphone }
const CORTO: Record<string, string> = {
  get pagina() { return tr('catalogo-inicio.inicio.corto.pagina') },
  get contenido() { return tr('catalogo-inicio.inicio.corto.contenido') },
  get suscripciones() { return tr('catalogo-inicio.inicio.corto.suscripciones') },
  get archivos() { return tr('catalogo-inicio.inicio.corto.archivos') },
  get ia() { return tr('catalogo-inicio.inicio.corto.ia') },
  get contabilidad() { return tr('catalogo-inicio.inicio.corto.contabilidad') },
  get juego() { return tr('catalogo-inicio.inicio.corto.juego') },
  get celular() { return tr('catalogo-inicio.inicio.corto.celular') },
  get chat() { return tr('catalogo-inicio.inicio.corto.chat') },
}
const TONOS: Tono[] = [1, 2, 3, 2, 1, 2, 3, 1, 3, 2, 3, 1, 2, 1, 3]

export function InicioPage() {
  const t = useT()
  const ir = useNavigate()
  const { datos: op, error } = useDatos<Opciones>('/opciones')
  const { apps, cargar } = useMia()
  useEffect(() => void cargar(), [cargar])
  return (
    <Hoja titulo={t('catalogo-inicio.inicio.titulo')} bajada={t('catalogo-inicio.inicio.bajada')} acciones={<Link to="/hechas" search={{}} className={btn({ size: 'md' })}>{t('catalogo-inicio.inicio.empezar_hecha')}</Link>}>
      {error && <Dicho>{error}</Dicho>}
      {!op && !error && <Espera />}
      {op && (
        <Tablero
          etiqueta={t('catalogo-inicio.inicio.que_crear')}
          alto={0.62}
          piezas={op.tipos.map((t, i) => {
            const I = ICONO[t.id] ?? Store
            return { nombre: CORTO[t.id] ?? t.titulo, titulo: t.ejemplo, icono: <I className="size-5 shrink-0" aria-hidden />, tono: TONOS[i % TONOS.length]!, alElegir: () => void ir({ to: '/crear', search: { tipo: t.id } }) }
          })}
        />
      )}
      {!!apps?.length && (
        <Caja>
          <Cabeza nota={apps.length}>{t('catalogo-inicio.inicio.tus_apps')}</Cabeza>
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
  const t = useT()
  const { elegir } = useMia()
  const { datos } = useDatos<{ versiones: Version[] }>(a.hecha ? `/apps/${a.id}` : null)
  const v = datos?.versiones.find((x) => x.foto)
  return (
    <Renglon
      antes={<Foto ruta={v ? `/apps/${a.id}/foto/${v.id}/computador` : null} alt={t('catalogo-inicio.inicio.portada', { nombre: a.nombre })} sin={t('catalogo-inicio.inicio.sin_foto')} className="h-[68px] !w-[110px] shrink-0 rounded-md border border-input text-xs [&_svg]:size-4" />}
      titulo={a.nombre}
      detalle={a.base ? `${ESTADO[a.fase]} · ${t('catalogo-inicio.inicio.parte_de', { repo: a.base.original.repo.split('/')[1] })}` : ESTADO[a.fase]}
    >
      {a.reglas ? (
        <span className="flex min-w-0 flex-[1_1_200px] items-center gap-3 text-sm tabular-nums">
          <Barra parte={(a.reglas.cumple / Math.max(1, a.reglas.total)) * 100} />
          {t('catalogo-inicio.inicio.pruebas', { n: a.reglas.cumple, m: a.reglas.total })}
        </span>
      ) : (
        <span className="flex-[1_1_200px] text-sm text-muted-foreground">{andando(a.fase) ? `${a.ahora}…` : a.tipo === 'pagina' ? t('catalogo-inicio.inicio.pagina_simple') : ''}</span>
      )}
      <Link to="/mi" onClick={() => elegir(a.id)} className={btn({ size: 'md' })}>
        {andando(a.fase) ? t('catalogo-inicio.inicio.ver_avance') : t('catalogo-inicio.inicio.abrir')}
      </Link>
    </Renglon>
  )
}
