/**
 * «Terminar tu app», diseño B (columnas por etapa): arriba el título, una barra fina con lo obligatorio que va listo y
 * «Siguiente: …»; debajo tres columnas (Obligatorio, Opcional, Ponerla en internet) con fondo de tono y las tareas
 * como tarjetas planas. Cada tarea lleva un cuadro con su ícono y, si hay servicios para elegir, chips con su logo que
 * llevan a su ficha en la Tienda de conexiones (o a Conectar, los de publicar). Todo sale de los datos reales del motor:
 * /falta, /agregar, /publicar y /conexiones. Lo que se arma sin React está en terminar-tareas.ts.
 * Estilo de herramienta de programación: plano, sin bordes ni sombras; zonas por tono de fondo; cifras en mono.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import {
  AppWindow, Archive, Bell, Bot, CalendarDays, Check, Circle, CircleDot, CloudUpload, CreditCard, Database, ExternalLink, FlaskConical, ImagePlus, KeyRound, Languages, Lock,
  Mail, MessageCircle, Monitor, Moon, Plug, Search, Share2, Smartphone, Sparkles, Star, Tablet, TextCursorInput, Truck, Type, Upload, Wrench,
} from '@/components/icons'
import { logoDe } from '@/components/LogoDe'
import { sinFoto } from '@/components/book/catalog'
import { ElegirApp, Espera, Foto } from '@/components/piezas-ui'
import { Dialog } from '@/components/ui'
import { cn } from '@/lib/cn'
import { locale, useT } from '@/lib/idioma'
import { usePedirle } from '@/lib/pedirle'
import { useDatos, type Detalle, type Resumen, type Version } from '@/lib/taller'
import { IconoConexion } from '@/routes/conexiones/IconoConexion'
import { paisDelSistema } from '@/routes/conexiones/TiendaPage'
import type { Agregar, DatosFalta } from './paginas'
import {
  esDeCobrar, figuraDeIdea, figuraDePublicar, lugarDe, nombreCorto, obligatorio, serviciosDePublicar, serviciosPara,
  type ConexionCorta, type Estado, type Figura, type PasoFalta, type Servicios,
} from './terminar-tareas'
import { textoIdea } from '@/lib/textos-reglas'

export type Tramo = 'obligatorio' | 'opcional' | 'internet'
const TRAMOS: Tramo[] = ['obligatorio', 'opcional', 'internet']
/** `frenada`: una falla de seguridad ya arreglada volvió a entrar; no se ofrece publicar */
interface Publicar { lista: boolean; frenada?: boolean; avisos: string[]; opciones: { nombre: string; precios: number[]; nota: string; url: string }[]; revisado: string; pasos: { id?: string; titulo: string; detalle: string }[] }
type Cargable<T> = { datos: T | null; error: string; otraVez: () => void }

// ---------------------------------------------------------------- colores (el color solo como marcador pequeño)
const TONO: Record<Tramo, { punto: string; texto: string; cuadro: string }> = {
  obligatorio: { punto: 'bg-[#c4692c] dark:bg-[#e0894f]', texto: 'text-[#a9561d] dark:text-[#eb9a62]', cuadro: 'bg-[#c4692c]/10 text-[#a9561d] dark:bg-[#e0894f]/15 dark:text-[#eb9a62]' },
  opcional: { punto: 'bg-[#7350c8] dark:bg-[#a58bf0]', texto: 'text-[#6444b8] dark:text-[#b29cf3]', cuadro: 'bg-[#7350c8]/10 text-[#6444b8] dark:bg-[#a58bf0]/15 dark:text-[#b29cf3]' },
  internet: { punto: 'bg-[#1f8a80] dark:bg-[#4cbfb2]', texto: 'text-[#187168] dark:text-[#5fcabe]', cuadro: 'bg-[#1f8a80]/10 text-[#187168] dark:bg-[#4cbfb2]/15 dark:text-[#5fcabe]' },
}
const FOCO = 'focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-[#3574f0]'
const BTN = cn('inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded px-3 text-xs whitespace-nowrap disabled:cursor-default disabled:opacity-50', FOCO)
const AZUL = cn(BTN, 'bg-[#3574f0] font-medium text-white hover:bg-[#2c64d6]')
const GRIS = cn(BTN, 'bg-black/[0.06] text-foreground hover:bg-black/10 dark:bg-white/[0.08] dark:hover:bg-white/[0.12]')
const ENLACE = cn('shrink-0 cursor-pointer rounded-sm text-xs whitespace-nowrap text-enlace hover:underline', FOCO)
const MONO = 'font-mono text-[11px] text-tenue tabular-nums'

const ICONO: Record<Exclude<Figura, 'github'>, typeof Check> = {
  app: AppWindow, prueba: FlaskConical, tablet: Tablet, celular: Smartphone, computador: Monitor, fotos: ImagePlus, textos: TextCursorInput, correo: Mail, tarjeta: CreditCard,
  conexion: Plug, nube: CloudUpload, subir: Upload, disco: Database, claves: KeyRound, ia: Bot, probar: Smartphone, respaldos: Archive, aviso: Bell, idiomas: Languages,
  buscar: Search, compartir: Share2, calendario: CalendarDays, mensajes: MessageCircle, estrella: Star, envio: Truck, oscuro: Moon, letra: Type, ordenar: Wrench, idea: Sparkles,
}

/** El cuadro de 34 px de la izquierda de cada tarea. GitHub lleva su marca oficial: blanca sobre negro (al revés en oscuro). */
function Cuadro({ figura, estado, tramo }: { figura: Figura; estado: Estado; tramo: Tramo }) {
  if (figura === 'github') {
    const l = logoDe('GitHub')
    return (
      <span aria-hidden data-figura="github" className="grid size-[34px] shrink-0 place-items-center rounded-[7px] bg-[#1e1f22] dark:bg-white">
        {l?.oscuro && <img src={l.oscuro} alt="" className="size-[18px] dark:hidden" />}
        {l?.claro && <img src={l.claro} alt="" className="size-[18px] not-dark:hidden" />}
      </span>
    )
  }
  const I = ICONO[figura]
  return (
    <span aria-hidden data-figura={figura} className={cn('grid size-[34px] shrink-0 place-items-center rounded-[7px]', estado === 'lista' ? 'bg-black/[0.05] text-tenue dark:bg-white/[0.06]' : TONO[tramo].cuadro)}>
      <I className="size-[17px]" strokeWidth={1.9} />
    </span>
  )
}

/** La marca chica junto al título: visto bueno, ahora, falta o candado. */
function Marca({ estado, tramo }: { estado: Estado; tramo: Tramo }) {
  const t = useT()
  const c = 'size-[13px] shrink-0'
  const etiqueta = t(`pantalla-terminar.estado.${estado}`)
  if (estado === 'lista') return <Check role="img" aria-label={etiqueta} className={cn(c, 'text-[#2b8a4b] dark:text-[#5cc27f]')} strokeWidth={2.6} />
  if (estado === 'ahora') return <CircleDot role="img" aria-label={etiqueta} className={cn(c, TONO[tramo].texto)} strokeWidth={2.6} />
  if (estado === 'cerrada') return <Lock role="img" aria-label={etiqueta} className={cn(c, 'text-tenue')} strokeWidth={2.4} />
  return <Circle role="img" aria-label={etiqueta} className={cn(c, 'text-tenue/70')} strokeWidth={2.6} />
}

/** Una tarea: cuadro con ícono, título con su marca, texto, chips de servicios, y lo de abajo (botones u otro detalle). */
function Tarea({ tramo, estado, figura, titulo, texto, der, servicios, children, prueba }: { tramo: Tramo; estado: Estado; figura: Figura; titulo: ReactNode; texto?: ReactNode; der?: ReactNode; servicios?: ReactNode; children?: ReactNode; prueba?: string }) {
  return (
    <li data-tarea={prueba} data-estado={estado} className={cn('flex flex-col gap-1.5 rounded-[5px] p-3', estado === 'lista' ? 'bg-black/[0.035] dark:bg-white/[0.025]' : 'bg-background dark:bg-white/[0.055]')}>
      <div className="flex items-start gap-3">
        <Cuadro figura={figura} estado={estado} tramo={tramo} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start gap-2">
            <span className="flex min-w-0 flex-1 items-center gap-[7px]">
              <Marca estado={estado} tramo={tramo} />
              <span className={cn('min-w-0 font-medium break-words', estado === 'lista' ? 'text-tenue' : estado === 'cerrada' ? 'text-foreground/75' : 'text-foreground')}>{titulo}</span>
            </span>
            {der}
          </div>
          {texto && <div className="text-xs leading-normal break-words text-muted-foreground">{texto}</div>}
          {servicios}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-1.5 pl-[46px]">{children}</div>}
    </li>
  )
}

/** Los chips con el logo real del servicio y su nombre. Llevan a su ficha en la Tienda (o a Conectar). */
function Chips({ lista, etiqueta, aConectar }: { lista: (Pick<ConexionCorta, 'nombre' | 'categoria' | 'icono' | 'icono_tono'> & { id?: string })[]; etiqueta: string; aConectar?: boolean }) {
  const t = useT()
  if (!lista.length) return null
  const chip = 'flex h-[22px] items-center gap-1.5 rounded px-2 text-[11.5px] font-medium text-foreground/80 bg-black/[0.05] hover:bg-black/[0.09] dark:bg-white/[0.07] dark:hover:bg-white/[0.11]'
  return (
    <ul aria-label={etiqueta} className="mt-[3px] flex flex-wrap gap-[5px]">
      {lista.map((c) => {
        const nombre = nombreCorto(c.nombre)
        const dentro = <><IconoConexion c={c} tam="xs" /><span>{nombre}</span></>
        return (
          <li key={c.id ?? c.nombre} data-servicio={c.id ?? c.nombre}>
            {aConectar || !c.id ? (
              <Link to="/conectar" aria-label={t('pantalla-terminar.chip.conectar', { nombre })} className={cn(chip, FOCO)}>{dentro}</Link>
            ) : (
              <Link to="/conexiones" search={{ ver: c.id }} aria-label={t('pantalla-terminar.chip.tienda', { nombre })} className={cn(chip, FOCO)}>{dentro}</Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Una columna: fondo de tono, encabezado (cuadrito, nombre, cuenta en mono y estado a la derecha) y sus tareas. */
function Columna({ tramo, nombre, cuenta, estado, arriba, abajo, children, refTitulo }: { tramo: Tramo; nombre: string; cuenta?: string; estado?: string; arriba?: ReactNode; abajo?: ReactNode; children: ReactNode; refTitulo?: (e: HTMLHeadingElement | null) => void }) {
  return (
    <section id={`terminar-${tramo}`} aria-labelledby={`terminar-${tramo}-t`} data-columna={tramo} className="flex min-w-0 scroll-mt-3 flex-col rounded-md bg-card">
      <div className="flex h-10 shrink-0 items-center gap-2 px-3.5">
        <span aria-hidden className={cn('size-2 shrink-0 rounded-[2px]', TONO[tramo].punto)} />
        <h2 id={`terminar-${tramo}-t`} ref={refTitulo} tabIndex={-1} className="text-[13px] font-semibold outline-none">{nombre}</h2>
        {cuenta && <span className={MONO}>{cuenta}</span>}
        {estado && <span className={cn('ml-auto text-xs', TONO[tramo].texto)}>{estado}</span>}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 px-2 pb-2">
        {arriba}
        <ul className="flex flex-col gap-1.5">{children}</ul>
        {abajo}
      </div>
    </section>
  )
}

/** Mientras llegan los datos de una columna, o si fallaron. */
function Carga<T>({ d, children }: { d: Cargable<T>; children: (x: T) => ReactNode }) {
  const t = useT()
  if (d.datos) return <>{children(d.datos)}</>
  if (d.error)
    return (
      <div role="alert" className="flex flex-col items-start gap-2 rounded-[5px] bg-background p-3 text-xs dark:bg-white/[0.055]">
        <span className="text-destructive">{d.error}</span>
        <button type="button" className={GRIS} onClick={d.otraVez}>{t('pantalla-mi-3.comun.reintentar')}</button>
      </div>
    )
  return <div className="rounded-[5px] p-3"><Espera>{t('pantalla-mi-3.cargada.mirando')}</Espera></div>
}

// ---------------------------------------------------------------- la página
export function TerminarB({ a }: { a: Resumen }) {
  const t = useT()
  const falta = useDatos<DatosFalta>(`/apps/${a.id}/falta`)
  const agregar = useDatos<Agregar>(`/apps/${a.id}/agregar`)
  const publicar = useDatos<Publicar>(`/apps/${a.id}/publicar`)
  const catalogo = useDatos<{ conexiones: ConexionCorta[] }>('/conexiones')
  const conexiones = catalogo.datos?.conexiones ?? []
  const pais = useMemo(() => paisDelSistema(), [])
  const ob = falta.datos ? obligatorio(falta.datos.pasos, falta.datos.detalles) : null
  const antes = ob?.pendientes ?? 0

  // ?pestana= de las direcciones viejas (y de los botones que llevan a un tramo): lleva a esa columna
  const { pestana } = useSearch({ strict: false }) as { pestana?: string }
  const ir = useNavigate()
  const titulos = useRef<Partial<Record<Tramo, HTMLHeadingElement | null>>>({})
  const verTramo = (x: Tramo) => {
    const h = titulos.current[x]
    h?.closest('section')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    h?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (pestana && TRAMOS.includes(pestana as Tramo) && pestana !== 'obligatorio') verTramo(pestana as Tramo)
  }, [pestana])
  const irATramo = (x: Tramo) => (pestana === x ? verTramo(x) : void ir({ to: '/mi/terminar', search: { pestana: x }, replace: true }))

  const frenada = !!publicar.datos?.frenada
  const siguiente = !ob ? null : ob.sigue ? ob.sigue.titulo.toLowerCase() : t(frenada ? 'pantalla-terminar.siguiente_frenada' : 'pantalla-terminar.siguiente_internet')
  return (
    <div className="@container h-full overflow-y-auto bg-background text-[13px] text-foreground">
      <div className="flex min-h-full flex-col px-6 pb-5">
        <header className="flex min-h-14 flex-wrap items-center gap-x-3.5 gap-y-2 py-2.5">
          <h1 className="text-[15px] font-semibold">{t('pantalla-revisar.terminar.titulo_app', { nombre: a.nombre })}</h1>
          <p className="sr-only">{t('pantalla-revisar.terminar.bajada')}</p>
          <div role="progressbar" aria-label={t('pantalla-terminar.aria_avance')} aria-valuemin={0} aria-valuemax={ob?.total ?? 0} aria-valuenow={ob?.listos ?? 0} className="h-1 w-[220px] max-w-full overflow-hidden rounded-sm bg-black/[0.09] dark:bg-white/[0.1]">
            <div className={cn('h-full transition-[width]', TONO.obligatorio.punto)} style={{ width: ob && ob.total ? `${(ob.listos / ob.total) * 100}%` : 0 }} />
          </div>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">{ob ? t('pantalla-terminar.obligatorias', { listos: ob.listos, total: ob.total }) : '…'}</span>
          <span className="ml-auto flex items-center gap-3">
            {siguiente && (
              <span className="text-tenue">
                {t('pantalla-terminar.siguiente')} <span className="font-medium text-foreground">{siguiente}</span>
              </span>
            )}
            <ElegirApp />
          </span>
        </header>

        <div className="grid flex-1 grid-cols-1 gap-3 @5xl:grid-cols-[1.25fr_1fr_1fr]">
          <Columna
            tramo="obligatorio"
            nombre={t('pantalla-revisar.terminar.obligatorio')}
            cuenta={ob ? `${ob.listos}/${ob.total}` : undefined}
            estado={ob ? (ob.pendientes ? t('pantalla-terminar.estado_columna.faltan', { n: ob.pendientes }) : t('pantalla-terminar.estado_columna.listo')) : undefined}
            refTitulo={(e) => void (titulos.current.obligatorio = e)}
          >
            <Carga d={falta}>{(x) => <Obligatorio a={a} x={x} conexiones={conexiones} pais={pais} />}</Carga>
          </Columna>
          <Columna
            tramo="opcional"
            nombre={t('pantalla-revisar.terminar.opcional')}
            cuenta={agregar.datos && agregar.datos.tienes.length + agregar.datos.faltan.length ? `${agregar.datos.tienes.length}/${agregar.datos.tienes.length + agregar.datos.faltan.length}` : undefined}
            estado={t('pantalla-terminar.estado_columna.si_quieres')}
            refTitulo={(e) => void (titulos.current.opcional = e)}
          >
            <Carga d={agregar}>{(x) => <Opcional a={a} x={x} conPagos={!!falta.datos?.pasos.some((p) => p.id === 'pagos')} conexiones={conexiones} pais={pais} />}</Carga>
          </Columna>
          <Columna
            tramo="internet"
            nombre={t('pantalla-revisar.terminar.ponerla_internet')}
            cuenta={publicar.datos && !frenada ? `0/${publicar.datos.pasos.length}` : undefined}
            estado={frenada ? t('pantalla-terminar.estado_columna.frenada') : !falta.datos ? undefined : antes ? t('pantalla-terminar.estado_columna.bloqueada') : t('pantalla-terminar.estado_columna.cuando_quieras')}
            refTitulo={(e) => void (titulos.current.internet = e)}
          >
            <Carga d={publicar}>{(x) => x.frenada ? <Frenada avisos={x.avisos} /> : <Internet x={x} pendientes={falta.datos ? antes : 0} cerrada={!falta.datos || antes > 0} alVerFalta={() => irATramo('obligatorio')} conexiones={conexiones} pais={pais} />}</Carga>
          </Columna>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- 1 · obligatorio
function Obligatorio({ a, x, conexiones, pais }: { a: Resumen; x: DatosFalta; conexiones: ConexionCorta[]; pais: string }) {
  const t = useT()
  const pedirle = usePedirle()
  const [foto, setFoto] = useState(false)
  const { tareas } = obligatorio(x.pasos, x.detalles)
  const hayDetalles = x.detalles.length > 0
  const app = useDatos<{ versiones: Version[] }>(hayDetalles ? `/apps/${a.id}` : null)
  const conFoto = app.datos?.versiones.find((v) => v.foto)
  const lugar = hayDetalles ? lugarDe(x.detalles[0]!.donde) : 'computador'

  /** Lo mismo que hacía cada renglón de «Qué falta»: el botón azul en la tarea actual y un enlace en las demás. */
  const accion = (p: PasoFalta, ahora: boolean): ReactNode => {
    const clase = ahora ? AZUL : ENLACE
    if (p.id === 'hecha' || p.hacer === 'seguir') {
      const aPruebas = p.id === 'probada' && p.listo
      return <Link to={aPruebas ? '/mi/revisar' : '/mi'} search={aPruebas ? { pestana: 'pruebas' } : undefined} className={clase}>{p.listo ? (p.id === 'hecha' ? t('pantalla-mi-3.falta.abrirla') : t('pantalla-mi-3.falta.ver_pruebas')) : t('pantalla-mi-3.falta.seguir')}</Link>
    }
    if (p.hacer === 'copia') return <Link to="/mi/copia" className={clase}>{p.listo ? t('pantalla-mi-3.comun.ver') : t('pantalla-mi-3.falta.guardar_copia')}</Link>
    if (p.hacer === 'fotos') return <Link to="/mi" className={clase}>{t('pantalla-mi-3.falta.ponerlas')}</Link>
    if (p.hacer === 'conexion') return <Link to="/conexiones" search={p.conexion ? { ver: p.conexion } : {}} className={clase}>{t('tienda.falta.ir')}</Link>
    if (p.hacer === 'textos') return <button type="button" className={clase} onClick={() => pedirle(`Completa los textos que quedaron en blanco (${p.porque.split(': ')[1] ?? ''}). Estos son los míos:\n`)}>{t('pantalla-mi-3.comun.ayudame')}</button>
    return p.listo ? null : <Link to="/mi/terminar" search={{ pestana: 'internet' }} className={clase}>{t('pantalla-mi-3.comun.ayudame')}</Link>
  }
  const chips = (s: Servicios | undefined, titulo: string) => (s ? <Chips lista={serviciosPara(s, conexiones, pais)} etiqueta={t('pantalla-terminar.chip.lista', { titulo })} /> : undefined)

  return (
    <>
      {tareas.map(({ paso: p, estado, figura, servicios }) => {
        const ahora = estado === 'ahora'
        const boton = accion(p, ahora)
        const verFoto = p.id === 'detalles' && !!conFoto
        return (
          <Tarea
            key={p.id}
            prueba={p.id}
            tramo="obligatorio"
            estado={estado}
            figura={figura}
            titulo={p.titulo}
            texto={p.id === 'detalles' && x.detalles.length > 1 ? undefined : p.porque}
            der={!ahora ? boton : undefined}
            servicios={chips(servicios, p.titulo)}
          >
            {p.id === 'detalles' && x.detalles.length > 1 && (
              <ul aria-label={t('pantalla-mi-3.falta.lo_que_se_ve_mal')} className="-mt-1 mb-0.5 flex max-h-56 w-full flex-col gap-1.5 overflow-y-auto pr-1 text-xs">
                {x.detalles.map((d, i) => (
                  <li key={i}><span className="font-medium">{d.donde}:</span> <span className="text-muted-foreground">{d.que}</span></li>
                ))}
              </ul>
            )}
            {ahora && boton}
            {ahora && verFoto && <button type="button" className={GRIS} onClick={() => setFoto(true)}>{t('pantalla-terminar.ver_foto')}</button>}
            {!ahora && verFoto && <button type="button" className={ENLACE} onClick={() => setFoto(true)}>{t('pantalla-terminar.ver_foto')}</button>}
          </Tarea>
        )
      })}
      <li className="contents"><FotoDetalle abierta={foto} alCerrar={() => setFoto(false)} a={a} version={conFoto} lugar={lugar} detalles={x.detalles} /></li>
    </>
  )
}

/** «Ver la foto»: la última foto de la app (en el celular si el detalle es del celular) junto a lo que se ve mal. */
function FotoDetalle({ abierta, alCerrar, a, version, lugar, detalles }: { abierta: boolean; alCerrar: () => void; a: Resumen; version?: Version; lugar: 'tablet' | 'celular' | 'computador'; detalles: Detalle[] }) {
  const t = useT()
  const en = lugar === 'celular' ? 'celular' : 'computador'
  return (
    <Dialog open={abierta} onClose={alCerrar} title={t('pantalla-terminar.foto.titulo')} description={t(en === 'celular' ? 'pantalla-terminar.foto.en_celular' : 'pantalla-terminar.foto.en_computador')} className="max-w-3xl">
      {abierta && version && (
        <div className="flex flex-col gap-3 px-5 pb-5 text-[13px]">
          <Foto ruta={`/apps/${a.id}/foto/${version.id}/${en}`} alt={t('pantalla-terminar.foto.alt', { nombre: a.nombre })} className={cn('rounded-[5px]', en === 'celular' ? 'mx-auto aspect-[375/780] max-h-[60vh] w-auto' : 'aspect-[16/10]')} />
          <ul className="flex flex-col gap-1">
            {detalles.slice(0, 6).map((d, i) => (
              <li key={i}><span className="font-medium">{d.donde}:</span> <span className="text-muted-foreground">{d.que}</span></li>
            ))}
          </ul>
        </div>
      )}
    </Dialog>
  )
}

// ---------------------------------------------------------------- 2 · opcional
function Opcional({ a, x, conPagos, conexiones, pais }: { a: Resumen; x: Agregar; conPagos: boolean; conexiones: ConexionCorta[]; pais: string }) {
  const t = useT()
  const pedirle = usePedirle()
  const ir = useNavigate()
  const [q, setQ] = useState('')
  // cobrar con tarjeta: si la app tiene servidor, todavía no cobra y ninguna idea ya lo ofrece
  const cobrar = a.tipo !== 'pagina' && !conPagos && !x.faltan.some((f) => esDeCobrar(f.nombre))
  return (
    <>
      {!!x.grandes.length && <li className="px-1.5 pb-0.5 text-xs text-muted-foreground">{t('pantalla-mi-3.agregar.compare_con', { nombres: x.grandes.slice(0, 3).map(([n]) => n).join(', ') })}</li>}
      {!x.faltan.length && (
        <li className="rounded-[5px] bg-background p-3 dark:bg-white/[0.055]">
          <p className="font-medium">{x.grandes.length ? t('pantalla-mi-3.agregar.no_le_falta') : t('pantalla-mi-3.agregar.no_tengo_comparacion')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{x.grandes.length ? t('pantalla-mi-3.agregar.tiene_todo') : t('pantalla-mi-3.agregar.no_conozco')}</p>
        </li>
      )}
      {x.faltan.map((f) => {
        const [lib, nombre] = f.pieza?.id.split('/') ?? []
        return (
          <Tarea
            key={f.nombre}
            prueba={`idea:${f.nombre}`}
            tramo="opcional"
            estado="falta"
            figura={figuraDeIdea(f.nombre)}
            titulo={textoIdea(t, f.nombre)}
            texto={f.pieza ? <>{f.pieza.titulo} · {t('pantalla-mi-3.agregar.pieza_partida')}</> : <>{t('pantalla-mi-3.agregar.a_tu_medida')} · {t('pantalla-mi-3.agregar.anteces_aceptes')}</>}
            der={f.pieza && !sinFoto.has(f.pieza.id) ? <img src={`${import.meta.env.BASE_URL}thumbs/${lib}/${nombre}.webp`} alt="" loading="lazy" className="h-9 w-14 shrink-0 rounded-[3px] object-cover" /> : undefined}
            servicios={esDeCobrar(f.nombre) ? <Chips lista={serviciosPara({ tipo: 'cobrar' }, conexiones, pais)} etiqueta={t('pantalla-terminar.chip.lista', { titulo: textoIdea(t, f.nombre) })} /> : undefined}
          >
            <button type="button" className={GRIS} onClick={() => pedirle(`Agrega esto a mi app: ${f.nombre}.${f.pieza ? ` Puedes partir de la pieza ${f.pieza.id}.` : ''} Que se vea como el resto y no quites nada.`)}>{t('pantalla-mi-3.comun.pedirlo')}</button>
            {f.pieza && <Link to="/book/$lib/$name" params={{ lib: lib!, name: nombre! }} className={ENLACE}>{t('pantalla-mi-3.agregar.ver_la_pieza')}</Link>}
          </Tarea>
        )
      })}
      {cobrar && (
        <Tarea prueba="cobrar" tramo="opcional" estado="falta" figura="tarjeta" titulo={t('pantalla-terminar.cobrar.titulo')} texto={t('pantalla-terminar.cobrar.texto')} der={<Link to="/conexiones" className={ENLACE}>{t('pantalla-terminar.cobrar.ir')}</Link>} servicios={<Chips lista={serviciosPara({ tipo: 'cobrar' }, conexiones, pais)} etiqueta={t('pantalla-terminar.chip.lista', { titulo: t('pantalla-terminar.cobrar.titulo') })} />} />
      )}
      <Tarea prueba="ordenar" tramo="opcional" estado="falta" figura="ordenar" titulo={t('pantalla-mi-3.falta.ordenarla_por_dentro')} texto={t('pantalla-mi-3.falta.cambiarla_mas_facil')} der={<Link to="/mi/revisar" search={{ pestana: 'como' }} className={ENLACE}>{t('pantalla-mi-3.comun.ver')}</Link>} />
      <li className="rounded-[5px] bg-background p-3 dark:bg-white/[0.055]">
        <form
          className="flex flex-wrap gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            void ir({ to: '/book', search: { q: q.trim() || undefined } })
          }}
        >
          <label htmlFor="terminar-otra" className="sr-only">{t('pantalla-mi-3.agregar.que_te_gustaria')}</label>
          <input id="terminar-otra" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('pantalla-mi-3.agregar.placeholder')} className={cn('h-7 min-w-0 flex-[1_1_100%] rounded bg-black/[0.05] px-2.5 text-[13px] outline-none placeholder:text-tenue dark:bg-white/[0.07]', FOCO)} />
          <button type="submit" className={GRIS}><Search className="size-3.5" />{t('pantalla-mi-3.agregar.buscar_piezas')}</button>
          <button type="button" className={AZUL} disabled={!q.trim()} onClick={() => pedirle(`Agrega esto a mi app: ${q.trim()}`)}>{t('pantalla-mi-3.comun.pedirlo')}</button>
        </form>
      </li>
      {!!x.tienes.length && (
        <li className="rounded-[5px] px-1.5 py-1 text-xs">
          <details>
            <summary className={cn('cursor-pointer rounded-sm text-muted-foreground', FOCO)}>
              <span className="font-medium text-foreground">{t('pantalla-mi-3.agregar.ya_lo_tienes')}</span> · {t('pantalla-mi-3.agregar.funciones_habituales', { n: x.tienes.length, total: x.tienes.length + x.faltan.length })}
            </summary>
            <ul className="mt-2 flex flex-wrap gap-[5px]">
              {x.tienes.map((n) => (
                <li key={n} className="flex h-[22px] items-center gap-1 rounded bg-black/[0.05] px-2 text-[11.5px] text-foreground/80 dark:bg-white/[0.07]"><Check className="size-3 text-[#2b8a4b] dark:text-[#5cc27f]" strokeWidth={2.6} />{textoIdea(t, n)}</li>
              ))}
            </ul>
          </details>
        </li>
      )}
      <li className="px-1.5 text-[11.5px] text-tenue">{t('pantalla-mi-3.agregar.es_pista')}</li>
    </>
  )
}

// ---------------------------------------------------------------- 3 · ponerla en internet
const US = (n: number) => `US$${n % 1 ? n.toFixed(2) : n}`
function Internet({ x, pendientes, cerrada, alVerFalta, conexiones, pais }: { x: Publicar; pendientes: number; cerrada: boolean; alVerFalta: () => void; conexiones: ConexionCorta[]; pais: string }) {
  const t = useT()
  const estado: Estado = cerrada ? 'cerrada' : 'falta'
  const lugares = x.opciones.slice(0, 3)
  return (
    <>
      {(!!x.avisos.length || pendientes > 0) && (
        <li role="status" className="flex flex-col items-start gap-2 rounded-[5px] bg-[color-mix(in_oklch,var(--aviso)_9%,transparent)] p-3 text-xs">
          <span><span className="font-medium text-foreground">{t('pantalla-mi-3.publicar.antes_de_publicar')}{t('pantalla-mi-3.publicar.punto')}</span> <span className="text-muted-foreground">{pendientes > 0 && (pendientes === 1 ? t('pantalla-mi-3.publicar.falta_una') : t('pantalla-mi-3.publicar.faltan', { n: pendientes }))}{x.avisos.join(' ')}</span></span>
          <button type="button" className={GRIS} onClick={alVerFalta}>{t('pantalla-mi-3.publicar.ver_obligatorio')}</button>
        </li>
      )}
      {x.pasos.map((p, i) => {
        const servicios = serviciosDePublicar(p.id)
        const lugar = p.id === 'lugar' || (!p.id && i === 0)
        return (
          <Tarea
            key={p.id ?? p.titulo}
            prueba={`internet:${p.id ?? i}`}
            tramo="internet"
            estado={estado}
            figura={figuraDePublicar(p.id)}
            titulo={p.titulo}
            texto={p.detalle}
            servicios={
              lugar ? (
                <Chips aConectar lista={lugares.map((o) => ({ nombre: o.nombre, categoria: 'nube' }))} etiqueta={t('pantalla-mi-3.publicar.donde_vive')} />
              ) : servicios ? (
                <Chips lista={serviciosPara(servicios, conexiones, pais)} etiqueta={t('pantalla-terminar.chip.lista', { titulo: p.titulo })} />
              ) : undefined
            }
          >
            {lugar && !!lugares.length && <Precios lugares={lugares} revisado={x.revisado} />}
          </Tarea>
        )
      })}
    </>
  )
}
/** Una falla de seguridad volvió: en vez de los pasos para publicar, por qué no y dónde verla. */
function Frenada({ avisos }: { avisos: string[] }) {
  const t = useT()
  return (
    <li role="alert" data-frenada className="flex flex-col items-start gap-2 rounded-[5px] bg-destructive/10 p-3 text-xs">
      <span className="text-[13px] font-medium text-foreground">{t('pantalla-terminar.frenada.titulo')}</span>
      {(avisos.length ? avisos : [t('pantalla-terminar.frenada.texto')]).map((x) => <span key={x} className="text-muted-foreground">{x}</span>)}
      <Link to="/mi/ciberseguridad" search={{ pestana: 'informe' }} className={AZUL}>{t('pantalla-terminar.frenada.ver')}</Link>
    </li>
  )
}
/** Lo que cuesta cada lugar al mes (al partir, con 25 mil y con 250 mil visitas), con el enlace a su sitio. */
function Precios({ lugares, revisado }: { lugares: Publicar['opciones']; revisado: string }) {
  const t = useT()
  return (
    <div className="w-full">
      <table className="w-full text-[11.5px]">
        <caption className="sr-only">{t('pantalla-mi-3.publicar.donde_vive')}</caption>
        <thead>
          <tr className="text-tenue">
            <th scope="col" className="py-1 text-left font-normal"><span className="sr-only">{t('pantalla-terminar.precios.lugar')}</span></th>
            {[t('pantalla-mi-3.publicar.al_partir'), t('pantalla-mi-3.publicar.visitas_25mil'), t('pantalla-mi-3.publicar.visitas_250mil')].map((c) => <th key={c} scope="col" className="px-1 py-1 text-right font-normal">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {lugares.map((o) => (
            <tr key={o.nombre} title={o.nota}>
              <th scope="row" className="py-0.5 text-left font-medium">
                <a href={o.url} target="_blank" rel="noreferrer" aria-label={t('pantalla-terminar.precios.sitio', { nombre: o.nombre })} className={cn('inline-flex items-center gap-1 rounded-sm text-foreground/85 hover:text-enlace', FOCO)}>{o.nombre}<ExternalLink className="size-3 text-tenue" /></a>
              </th>
              {[0, 1, 2].map((j) => <td key={j} className="px-1 py-0.5 text-right font-mono tabular-nums">{US(o.precios[j] ?? 0)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1.5 text-[11.5px] text-tenue">{t('pantalla-mi-3.publicar.precios_antes')}{new Intl.DateTimeFormat(locale(), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(revisado))}{t('pantalla-terminar.precios.cada_uno')}</p>
      <ul className="mt-1.5 flex flex-col gap-0.5 text-[11.5px] text-muted-foreground">
        {lugares.map((o) => <li key={o.nombre}><span className="font-medium text-foreground/85">{o.nombre}:</span> {o.nota}</li>)}
      </ul>
    </div>
  )
}

