/**
 * «Dos IA»: un trabajo largo entre dos. La principal lo divide en tareas, la persona aprueba la lista, y si a una se le
 * acaba el cupo sigue la otra. Todo lo que se ve sale del cuaderno del motor (packages/puzel/src/equipo).
 */
import { useCallback, useEffect, useId, useState, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { CamposDosIa, LoHonesto, useDosIa } from '@/components/DosIa'
import { ElegirModelo, LogoIA } from '@/components/ElegirModelo'
import { ArrowLeftRight, Loader2, Pause, Play } from '@/components/icons'
import { Avance, Dicho, ElegirApp, entrada, Espera, Etiqueta, SinApp, useMiApp } from '@/components/piezas-ui'
import { btn } from '@/components/ui'
import { hayEscritorio } from '@/escritorio/conexion'
import { cn } from '@/lib/cn'
import { borrador, completa, dichoCupo, enDias, enVela, hora, MAX_VELA, paraMotor, queda, reemplazo, vivo, type Borrador, type Equipo, type Papel } from '@/lib/dos-ia'
import { locale, useT } from '@/lib/idioma'
import { pedir, textoDe, useDatos, useMia, type Opciones, type Resumen } from '@/lib/taller'
import { BOTON_AZUL, BOTON_GRIS, BOTON_ROJO, CabezaSe, Encabezado, Falla, SECCION } from '../ciber/comunes'
import { dinero } from '../ciber/formato'
import { Linea } from './Linea'
import { ListaPlan } from './ListaPlan'
import { Tareas } from './Tareas'

export function EquipoPage() {
  const t = useT()
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app && !error) return <SinApp para={t('pantalla-equipo.sin_app')} />
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1180px] px-4 pt-6 pb-9 text-[15px] sm:px-8">
        {!window.puzelEscritorio && <div className="mb-4 empty:hidden"><ElegirApp /></div>}
        {!app ? <Dicho>{error}</Dicho> : app.abierta ? <Encabezado titulo={t('pantalla-equipo.titulo')} bajada={t('pantalla-equipo.carpeta_tuya')} /> : <Trabajo key={app.id} a={app} />}
      </div>
    </div>
  )
}

function Trabajo({ a }: { a: Resumen }) {
  const t = useT()
  const cargar = useMia((s) => s.cargar)
  // undefined: todavía no se sabe. null: esta app no ha tenido uno
  const [e, poner] = useState<Equipo | null | undefined>(undefined)
  const [error, ponerError] = useState('')
  const [ocupado, ocupar] = useState(false)
  const ver = useCallback(() => pedir<{ equipo: Equipo | null }>(`/apps/${a.id}/equipo`).then((r) => (poner(r.equipo), ponerError('')), (x) => ponerError(textoDe(x))), [a.id])
  useEffect(() => void ver(), [ver])
  const cada = e?.andando ? 2000 : e?.estado === 'esperando' ? 10_000 : 0
  useEffect(() => {
    if (!cada) return
    const reloj = setInterval(() => void ver(), cada)
    return () => clearInterval(reloj)
  }, [ver, cada])
  // la barra de abajo y los avisos miran la lista de apps
  useEffect(() => void cargar(), [e?.estado, e?.andando, cargar])
  const hacer = async (que: string, cuerpo: object = {}) => {
    ocupar(true)
    ponerError('')
    try {
      poner((await pedir<{ equipo: Equipo | null }>(`/apps/${a.id}/equipo/${que}`, cuerpo)).equipo)
      return true
    } catch (x) {
      ponerError(textoDe(x))
      return false
    } finally {
      ocupar(false)
    }
  }
  if (e === undefined) return error ? <Falla error={error} otraVez={() => void ver()} /> : <Espera />
  const mal = error && <div className="mb-4"><Dicho>{error}</Dicho></div>
  if (e?.estado === 'por_aprobar') return <PorAprobar e={e} mal={mal} ocupado={ocupado} hacer={hacer} />
  if (e && vivo(e)) return <Andando e={e} mal={mal} ocupado={ocupado} hacer={hacer} />
  return (
    <>
      {e && (
        <div className="mb-10">
          <Encabezado titulo={t(`pantalla-equipo.ultimo.${e.estado}`)} bajada={e.nueva ? t('pantalla-equipo.pedido_nueva') : e.pedido}><Link to="/mi" className={BOTON_GRIS}>{t('pantalla-equipo.ver_app')}</Link></Encabezado>
          <Dos e={e}><Tareas e={e} ocupado pedir={hacer} /><Linea e={e} /></Dos>
        </div>
      )}
      <Empezar a={a} otro={!!e} mal={mal} ocupado={ocupado} hacer={hacer} />
    </>
  )
}
/** Con el nombre de la IA adentro: en una ventana angosta va en dos renglones. */
const LARGO = cn(BOTON_GRIS, 'h-auto min-h-11 shrink py-2 text-left whitespace-normal')
type Hacer = (que: string, cuerpo?: object) => Promise<boolean>
interface Partes { mal: ReactNode; ocupado: boolean; hacer: Hacer }
const Dos = ({ e, children }: { e: Equipo; children: [ReactNode, ReactNode] }) => (
  <div className="flex flex-wrap items-start gap-4">
    {!!e.tareas.length && <div className="min-w-0 flex-[3_1_460px]">{children[0]}</div>}
    <div className="min-w-0 flex-[2_1_340px]">{children[1]}</div>
  </div>
)

// ---------------------------------------------------------------- empezar
function Empezar({ a, otro, mal, ocupado, hacer }: Partes & { a: Resumen; /** ya hubo uno: se ve arriba */ otro: boolean }) {
  const t = useT()
  const id = useId()
  const { datos: op, error } = useDatos<Opciones>('/opciones')
  const [texto, escribir] = useState('')
  const [quien, elegir] = useState('')
  const quienes = op?.constructores ?? []
  const principal = quienes.find((q) => q.modelo === (quien || a.modelo)) ?? quienes[0]
  const d = useDosIa(op, principal?.modelo ?? '')
  const cabeza = <Encabezado titulo={t(otro ? 'pantalla-equipo.otro' : 'pantalla-equipo.titulo')} bajada={t('pantalla-equipo.bajada')} />
  if (!a.hecha)
    return (
      <>
        {cabeza}
        {mal}
        <Dicho tono="azul" titulo={t('pantalla-equipo.sin_terminar')} der={<Link to="/mi" className={btn({ variant: 'primary', size: 'md' })}>{t('pantalla-equipo.ver_app')}</Link>}>{t('pantalla-equipo.sin_terminar_d')}</Dicho>
      </>
    )
  return (
    <>
      {cabeza}
      {mal}
      {(error || op?.impedimento) && <div className="mb-4"><Dicho>{error || op?.impedimento}</Dicho></div>}
      <form
        className="flex flex-wrap items-stretch gap-4"
        onSubmit={(ev) => {
          ev.preventDefault()
          if (d.cuerpo && texto.trim()) void hacer('empezar', { pedido: texto, ...d.cuerpo })
        }}
      >
        <div className="flex min-w-0 flex-[3_1_460px] flex-col gap-4">
          <section className={cn(SECCION, 'flex flex-1 flex-col')}>
            <label htmlFor={`${id}-que`} className="mb-3.5 block text-[17px] font-semibold">{t('pantalla-equipo.que_quieres')}</label>
            <textarea id={`${id}-que`} rows={8} maxLength={12_000} className={cn(entrada, 'min-h-44 flex-1 resize-y')} value={texto} onChange={(ev) => escribir(ev.target.value)} placeholder={t('pantalla-equipo.que_quieres_ejemplo')} />
          </section>
          <section className={SECCION}>
            <CabezaSe titulo={t('pantalla-equipo.saber.titulo')} />
            <LoHonesto />
          </section>
        </div>
        <section className={cn(SECCION, 'flex min-w-0 flex-[2_1_320px] flex-col gap-4')}>
          <CabezaSe titulo={t('pantalla-equipo.quienes')} />
          <div className="-mt-3.5">
            <label htmlFor={`${id}-a`} className="mb-1.5 block text-sm text-muted-foreground">{t(`pantalla-equipo.elegir.a.${d.forma}`)}</label>
            <ElegirModelo id={`${id}-a`} opciones={quienes} valor={principal?.modelo ?? ''} alElegir={(q) => elegir(q.modelo)} />
          </div>
          {op && <CamposDosIa d={d} />}
          <button type="submit" disabled={ocupado || !d.cuerpo || !texto.trim() || !!op?.impedimento} className={BOTON_AZUL}>{t(ocupado ? 'pantalla-equipo.empezando' : 'pantalla-equipo.armar_lista')}</button>
          <p className="text-sm text-muted-foreground">{t('pantalla-equipo.armar_lista_d')}</p>
        </section>
      </form>
    </>
  )
}

// ---------------------------------------------------------------- aprobar la lista
function PorAprobar({ e, mal, ocupado, hacer }: Partes & { e: Equipo }) {
  const t = useT()
  const [lista, cambiar] = useState<Borrador[]>(() => borrador(e.tareas))
  const propuso = e[e.plan.findLast((i) => i.final === 'bien')?.quien ?? 'a'].nombre
  return (
    <>
      <Encabezado titulo={t('pantalla-equipo.aprobar.titulo')} bajada={t('pantalla-equipo.aprobar.bajada', { nombre: propuso })}>
        <button type="button" disabled={ocupado} onClick={() => window.confirm(t('pantalla-equipo.aprobar.descartar_confirmar')) && void hacer('detener')} className={BOTON_GRIS}>{t('pantalla-equipo.aprobar.descartar')}</button>
        <button type="button" disabled={ocupado || !lista.every(completa)} onClick={() => void hacer('aprobar', { tareas: paraMotor(lista) })} className={BOTON_AZUL}><Play /> {t('pantalla-equipo.aprobar.empezar')}</button>
      </Encabezado>
      {mal}
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-[3_1_460px]"><ListaPlan lista={lista} alCambiar={cambiar} /></div>
        <div className="flex min-w-0 flex-[2_1_320px] flex-col gap-4">
          <section className={SECCION}>
            <CabezaSe titulo={t('pantalla-equipo.pediste')} />
            <p className="max-h-52 overflow-y-auto break-words whitespace-pre-wrap">{e.nueva ? t('pantalla-equipo.pedido_nueva') : e.pedido}</p>
          </section>
          <section className={SECCION}>
            <CabezaSe titulo={t('pantalla-equipo.aprobar.como')} />
            <ul className="list-disc space-y-1.5 pl-5">
              <li>{t(`pantalla-equipo.aprobar.como_1.${e.forma}`, { a: e.a.nombre, b: e.b.nombre })}</li>
              <li>{t(e.opciones.delicadasConB ? `pantalla-equipo.aprobar.como_2_b.${e.forma}` : 'pantalla-equipo.aprobar.como_2', { a: e.a.nombre, b: e.b.nombre })}</li>
              <li>{t('pantalla-equipo.aprobar.como_3', { tope: dinero(e.opciones.tope, locale()) })}</li>
            </ul>
          </section>
        </div>
      </div>
    </>
  )
}

// ---------------------------------------------------------------- mientras trabajan
function TarjetaIa({ e, p, ocupado, hacer }: { e: Equipo; p: Papel; ocupado: boolean; hacer: Hacer }) {
  const t = useT()
  const ia = e[p]
  const q = queda(ia)
  const trabaja = e.andando && e.enCurso?.quien === p
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-[10px] bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="text-sm text-muted-foreground">{t(`pantalla-equipo.papel.${e.forma}.${p}`)}</span>
        {trabaja ? <Etiqueta azul>{t('pantalla-equipo.trabajando_ahora')}</Etiqueta> : !ia.disponible && <Etiqueta>{t('pantalla-equipo.sin_cupo')}</Etiqueta>}
      </div>
      <strong className="flex min-w-0 items-center gap-2 text-[17px]"><LogoIA agente={ia.agente} /><span className="min-w-0 break-words">{ia.nombre}</span></strong>
      {q !== null && <Avance hechas={Math.round(q / 5)} total={20} />}
      <span className="text-sm text-muted-foreground">{dichoCupo(ia, Date.now(), t, locale())}</span>
      {!ia.disponible && !e.andando && <button type="button" disabled={ocupado} onClick={() => void hacer('pasar', { a: p })} className={btn({ className: 'self-start' })}>{t('pantalla-equipo.probar_ahora')}</button>}
    </li>
  )
}
function Andando({ e, mal, ocupado, hacer }: Partes & { e: Equipo }) {
  const t = useT()
  const ir = useNavigate()
  const loc = locale()
  const ahora = Date.now()
  const hechas = e.tareas.filter((x) => x.estado === 'aprobada' || x.estado === 'sin_revisar').length
  const otra: Papel = e.enCurso?.quien === 'b' ? 'a' : 'b'
  const parando = ocupado || !!e.parando
  const cambio = reemplazo(e)
  // anotado como andando y nadie lo lleva: se cerró Puzel a la mitad
  const huerfano = !e.andando && (e.estado === 'trabajando' || e.estado === 'planificando')
  const titulo = huerfano ? 'huerfano' : e.motivo?.clave === 'te_toca' ? 'te_toca' : e.estado
  const queda = e.tareas.some((x) => x.delicada && !x.mia && (x.estado === 'por_hacer' || x.estado === 'devuelta'))
  const seDuerme = e.estado === 'esperando' && e.opciones.retomarSola && e.espera !== null && !enVela([{ equipo: { ...e, retomarSola: true, hechas, de: e.tareas.length, motivo: null } }], ahora)
  return (
    <>
      <Encabezado titulo={t(`pantalla-equipo.estado.${titulo}`)} bajada={huerfano ? t('pantalla-equipo.estado.huerfano_d') : e.porque || t(`pantalla-equipo.estado.${e.estado}_d`)}>
        {e.andando ? (
          <>
            <button type="button" disabled={parando} onClick={() => void hacer('pausar')} className={BOTON_GRIS}><Pause /> {t('pantalla-equipo.pausar')}</button>
            <button type="button" disabled={parando} onClick={() => void hacer('pasar', { a: otra })} className={LARGO}><ArrowLeftRight /> {t('pantalla-equipo.pasar', { nombre: e[otra].nombre })}</button>
          </>
        ) : e.motivo?.clave !== 'te_toca' && (
          <button type="button" disabled={parando} onClick={() => void hacer('seguir')} className={BOTON_AZUL}><Play /> {t('pantalla-equipo.seguir')}</button>
        )}
        <button type="button" disabled={parando} onClick={() => window.confirm(t('pantalla-equipo.detener_confirmar')) && void hacer('detener').then((bien) => bien && !e.andando && void ir({ to: '/mi' }))} className={BOTON_ROJO}>{t('pantalla-equipo.detener')}</button>
      </Encabezado>
      {mal}
      <div className="mb-4 flex flex-col gap-4 empty:hidden">
        {e.parando && <Dicho tono="azul">{t('pantalla-equipo.parando')}</Dicho>}
        {cambio && <Dicho tono="azul">{t(`pantalla-equipo.reemplazo.${cambio}`, { a: e.a.nombre, b: e.b.nombre })}</Dicho>}
        {e.estado === 'esperando' && e.espera !== null && (
          <Dicho tono="azul" titulo={t('pantalla-equipo.espera.vuelve', { hora: hora(e.espera, ahora, loc) })}>
            {t(e.opciones.retomarSola ? 'pantalla-equipo.espera.sola' : 'pantalla-equipo.espera.tu')}
            {seDuerme && hayEscritorio() && ` ${t('pantalla-equipo.espera.se_duerme', { n: MAX_VELA / 3_600_000 })}`}
          </Dicho>
        )}
        {enDias(e.a, ahora) && queda && !e.opciones.delicadasConB && (
          <Dicho tono="aviso" titulo={t('pantalla-equipo.dias.titulo', { nombre: e.a.nombre, hora: hora(e.a.cupo!.vuelve!, ahora, loc) })} der={<button type="button" disabled={parando} onClick={() => void hacer('pasar', { a: 'b', delicadasConB: true })} className={LARGO}>{t('pantalla-equipo.dias.que_termine', { nombre: e.b.nombre })}</button>}>
            {t('pantalla-equipo.dias.texto')}
          </Dicho>
        )}
        {e.motivo?.nota && <Dicho tono="aviso">{e.motivo.nota}</Dicho>}
      </div>
      <ul className="mb-4 grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))]">
        <TarjetaIa e={e} p="a" ocupado={parando} hacer={hacer} />
        <TarjetaIa e={e} p="b" ocupado={parando} hacer={hacer} />
        <li className="flex min-w-0 flex-col gap-2 rounded-[10px] bg-card p-4">
          <span className="text-sm text-muted-foreground">{t('pantalla-equipo.avance.titulo')}</span>
          {e.tareas.length ? (
            <>
              <strong className="text-[17px]">{t('pantalla-equipo.avance.tareas', { n: hechas, de: e.tareas.length })}</strong>
              <Avance hechas={hechas} total={e.tareas.length} />
            </>
          ) : (
            <strong className="flex items-center gap-2 text-[17px]">{e.andando && <Loader2 className="size-4 text-enlace motion-safe:animate-spin" aria-hidden />}{t('pantalla-equipo.avance.dividiendo')}</strong>
          )}
          <span className="text-sm text-muted-foreground">{t('pantalla-equipo.avance.gasto', { gasto: dinero(e.costo, loc), tope: dinero(e.hastaCosto, loc) })}</span>
        </li>
      </ul>
      <Dos e={e}><Tareas e={e} ocupado={parando} pedir={hacer} /><Linea e={e} /></Dos>
    </>
  )
}
