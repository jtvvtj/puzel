/** Tu app: el avance mientras se construye, la conversación para cambiarla, el antes y después, y sus versiones. */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowUpRight, Check, History, Monitor, Puzzle, Send, Smartphone, Square, Undo2 } from '@/components/icons'
import { Muro, Tablero, type PiezaT } from '@/components/Puzle'
import { Cabeza, Caja, Dicho, ElegirApp, entrada, Espera, Etiqueta, Foto, Hoja, Lista, Numero, Pestanas, Punto, Renglon, SinApp, useMiApp } from '@/components/piezas-ui'
import { BorrarApp } from '@/components/BorrarApp'
import { ElegirModelo } from '@/components/ElegirModelo'
import { OpcionDosIa, useDosIa, type DosIaElegido } from '@/components/DosIa'
import { btn, Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { teNecesita, vivo } from '@/lib/dos-ia'
import { t as tr, useT, locale } from '@/lib/idioma'
import { andando, pedir, textoDe, useBorrador, useDatos, useMia, type AppT, type Opciones } from '@/lib/taller'
import { dichoVersion, esDeAntes } from '@/lib/texto-version'

export function MiAppPage() {
  const tr = useT()
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <Hoja titulo={tr('pantalla-tu-app.comun.mi_app')}><Dicho>{error}</Dicho></Hoja> : <SinApp para={tr('pantalla-tu-app.estado.sin_app')} />
  return <Una key={app.id} id={app.id} />
}

function Una({ id }: { id: string }) {
  const tr = useT()
  const [a, setA] = useState<AppT | null>(null)
  const [error, setError] = useState('')
  const [haciendo, setHaciendo] = useState('')
  const { datos: op } = useDatos<Opciones>('/opciones')
  const [quien, setQuien] = useState('')
  const { cargar } = useMia()
  const ver = useCallback(() => pedir<AppT>(`/apps/${id}`).then(setA, (e) => setError(textoDe(e))), [id])
  const ocupada = andando(a?.fase)
  const viva = ocupada || !!a?.vista
  useEffect(() => void ver(), [ver])
  useEffect(() => {
    if (!viva) return
    const t = setInterval(() => void ver(), 2000)
    return () => clearInterval(t)
  }, [viva, ver])
  // al terminar, la lista de apps de las otras páginas también se pone al día
  useEffect(() => {
    if (a && !ocupada) void cargar()
  }, [a?.fase, ocupada, cargar]) // eslint-disable-line react-hooks/exhaustive-deps
  const hacer = async (accion: string, cuerpo: object = {}) => {
    setHaciendo(accion)
    setError('')
    try {
      await pedir(`/apps/${id}/${accion}`, cuerpo)
      await ver()
      return true
    } catch (e) {
      setError(textoDe(e))
      return false
    } finally {
      setHaciendo('')
    }
  }
  const [dejada, setDejada] = useState('')
  const ir = useNavigate()
  // «Trabajar con dos IA», en «Seguir» y al pedir un cambio: cada lugar con su propia elección
  const suya = (op?.constructores.find((q) => q.modelo === (quien || a?.modelo)) ?? op?.constructores[0])?.modelo ?? ''
  const dosSeguir = useDosIa(op, suya)
  const dosPedir = useDosIa(op, suya)
  const entreDos = (d: DosIaElegido, que: object) => hacer('equipo/empezar', { ...que, ...d.cuerpo }).then((bien) => (bien && void ir({ to: '/mi/equipo' }), bien))
  if (!a) return error ? <Hoja titulo={tr('pantalla-tu-app.comun.mi_app')}><Dicho>{error}</Dicho></Hoja> : <Espera />
  const elegido = op?.constructores.find((q) => q.modelo === (quien || a.modelo))
  const con = elegido && { agente: elegido.agente, modelo: elegido.modelo }
  const primera = ocupada && !a.hecha
  const equipo = vivo(a.equipo) ? a.equipo! : null
  // una copia que todavía se está conectando sigue como siempre, con una sola
  const conDos = !a.abierta && !equipo && (a.hecha || !a.origen)
  const seguir = () => void (conDos && dosSeguir.si ? entreDos(dosSeguir, { seguir: true }) : hacer('continuar', con))
  const opcionSeguir = conDos && <OpcionDosIa d={dosSeguir} className="mt-3" />
  const bajada = equipo && !a.hecha ? undefined : ocupada
    ? tr('pantalla-tu-app.estado.cerrar_pagina')
    : a.pausa === 'gasto'
      ? tr('pantalla-tu-app.estado.detenida')
      : a.aMedias
        ? tr('pantalla-tu-app.estado.app_funcionando')
        : a.fase === 'lista'
          ? a.conserva
            ? tr('pantalla-tu-app.estado.todo_original')
            : tr('pantalla-tu-app.estado.abrir_y_usar')
          : a.fase === 'con_pendientes'
            ? tr('pantalla-tu-app.estado.ya_se_puede_abrir')
            : a.fase === 'fallo'
              ? tr('pantalla-tu-app.estado.no_resulto')
              : tr('pantalla-tu-app.estado.quedo_a_medias')
  return (
    <Hoja
      ancho="max-w-[1180px]"
      titulo={a.nombre}
      bajada={bajada}
      acciones={
        <>
          <ElegirApp />
          {ocupada && a.fase === 'trabajando' && !equipo && (
            <Button size="md" disabled={!!haciendo} onClick={() => void hacer('detener')}>
              <Square className="!size-3" /> {tr('pantalla-tu-app.cabecera.detener')}
            </Button>
          )}
          {!ocupada && a.hecha && !a.vista && (
            <Button variant="primary" size="md" disabled={!!haciendo} onClick={() => void hacer('abrir')}>
              <ArrowUpRight /> {haciendo === 'abrir' ? tr('pantalla-tu-app.cabecera.abriendo') : tr('pantalla-tu-app.cabecera.abrir_mi_app')}
            </Button>
          )}
        </>
      }
    >
      {error && <Dicho>{error}</Dicho>}
      {a.error && !ocupada && a.pausa !== 'copia' && <Dicho titulo={tr('pantalla-tu-app.cabecera.me_detuve')}>{a.error}</Dicho>}
      {a.lento && <Dicho tono="aviso">{tr('pantalla-tu-app.cabecera.tardando')}</Dicho>}
      {a.pausa === 'gasto' && !ocupada ? (
        <Dicho
          tono="aviso"
          titulo={tr('pantalla-tu-app.cabecera.sigo_gastando')}
          der={
            <>
              <Button size="md" disabled={!!haciendo} onClick={() => void hacer('aceptar')}>
                {tr('pantalla-tu-app.comun.dejarla_asi')}
              </Button>
              <Button size="md" variant="primary" disabled={!!haciendo || (dosSeguir.si && !dosSeguir.cuerpo)} onClick={seguir}>
                {tr('pantalla-tu-app.comun.seguir')}
              </Button>
            </>
          }
        >
          {a.avisoGasto}
          {opcionSeguir}
        </Dicho>
      ) : (
        ocupada && !equipo && a.avisoGasto && <Dicho tono="aviso">{a.avisoGasto}</Dicho>
      )}
      {ocupada && !equipo && a.alEmpezar && !a.avisoGasto && !a.hecha && <p className="text-muted-foreground">{a.alEmpezar}</p>}

      {equipo && (
        <Dicho tono={teNecesita(equipo) ? 'aviso' : 'azul'} titulo={tr(`pantalla-equipo.en_app.${equipo.andando ? 'andando' : equipo.estado}`)} der={<Link to="/mi/equipo" className={btn({ variant: 'primary', size: 'md' })}>{tr('pantalla-equipo.en_app.ver')}</Link>}>
          {equipo.porque || (equipo.de && equipo.estado !== 'por_aprobar' ? tr('pantalla-equipo.avance.tareas', { n: equipo.hechas, de: equipo.de }) : '')}
        </Dicho>
      )}
      {ocupada && !equipo && <Avance a={a} />}
      {a.porAceptar && !ocupada && <AntesDespues a={a} ocupado={!!haciendo} alAceptar={() => void hacer('aceptar')} alVolver={() => void hacer('volver', {})} />}
      {!ocupada && a.distinta && dejada !== a.distinta.copia && localStorage.getItem(`puzel-distinta-${a.id}`) !== a.distinta.copia && (
        <Dicho
          tono="aviso"
          titulo={tr('pantalla-tu-app.distinta.titulo')}
          der={
            <>
              <Button size="md" onClick={() => (localStorage.setItem(`puzel-distinta-${a.id}`, a.distinta!.copia), setDejada(a.distinta!.copia))}>{tr('pantalla-tu-app.comun.dejarla_asi')}</Button>
              <Button size="md" variant="primary" disabled={!!haciendo} onClick={() => void hacer('volver', { version: a.distinta!.copia })}>{tr('pantalla-tu-app.comun.volver_a_la_copia')}</Button>
            </>
          }
        >
          {tr('pantalla-tu-app.distinta.texto', { parecido: a.distinta.parecido })}
        </Dicho>
      )}
      {!ocupada && a.pausa === 'copia' && (
        <Caja className="overflow-hidden">
          <div className="flex flex-wrap items-start gap-5 p-5">
            <Foto ruta={a.versiones[0]?.foto ? `/apps/${a.id}/foto/${a.versiones[0].id}/computador` : null} alt={tr('pantalla-tu-app.copia.alt')} sin={tr('pantalla-tu-app.copia.sin_foto')} className="aspect-[16/10] max-w-[560px] flex-[3_1_320px] rounded-lg" />
            <div className="min-w-0 flex-[2_1_260px] space-y-3">
              <h2 className="text-xl font-semibold">{tr('pantalla-tu-app.copia.es_la_que_querias')}</h2>
              <p className="text-muted-foreground">{tr('pantalla-tu-app.copia.asi_quedo_de', { repo: a.origen?.repo ?? tr('pantalla-tu-app.copia.la_original') })} {a.enSimple ? '' : a.error || tr('pantalla-tu-app.copia.partes_datos')}</p>
              {a.enSimple && (
                <div className="space-y-1">
                  <h3 className="font-medium">{tr('pantalla-tu-app.copia.como_quedo')}</h3>
                  <ul className="list-disc space-y-0.5 pl-5 text-sm">
                    {a.enSimple.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
              {a.presupuestos && (
                <div className="space-y-1.5 rounded-lg bg-fondo p-3 text-sm">
                  <h3 className="font-medium">{tr('pantalla-tu-app.copia.cuanto_costaria')}</h3>
                  {(op?.constructores.length ?? 0) > 1 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor="ia-presupuesto" className="text-muted-foreground">{tr('pantalla-tu-app.copia.con')}</label>
                      <ElegirModelo id="ia-presupuesto" className="h-9 w-auto max-w-sm" opciones={op!.constructores} valor={elegido?.modelo ?? a.modelo} alElegir={(q) => setQuien(q.modelo)} />
                    </div>
                  )}
                  <p>{a.presupuestos[elegido?.modelo ?? a.modelo]?.dice ?? tr('pantalla-tu-app.copia.no_puedo_calcular')}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" size="md" disabled={!!haciendo} onClick={() => void hacer('continuar', con)}>{a.presupuestos ? tr('pantalla-tu-app.copia.arreglarla') : tr('pantalla-tu-app.copia.si_conectala')}</Button>
                <Link to="/hechas" search={{}} className={btn({ size: 'md' })}>{tr('pantalla-tu-app.comun.elegir_otra')}</Link>
                <BorrarApp a={a} />
              </div>
            </div>
          </div>
        </Caja>
      )}
      {!ocupada && a.fase === 'fallo' && a.origen && !a.base && (
        <Dicho
          tono="azul"
          titulo={tr('pantalla-tu-app.copia.no_pude_copiar')}
          der={
            <>
              <BorrarApp a={a} />
              <Button size="md" disabled={!!haciendo} onClick={() => void hacer('continuar', con)}>{tr('pantalla-tu-app.copia.intentar_misma')}</Button>
              <Link to="/hechas" search={{}} className={btn({ variant: 'primary', size: 'md' })}>{tr('pantalla-tu-app.comun.elegir_otra_app')}</Link>
            </>
          }
        >
          {tr('pantalla-tu-app.copia.elegiste', { repo: a.origen.repo })}
        </Dicho>
      )}
      {!ocupada && !equipo && a.fase !== 'lista' && a.pausa !== 'gasto' && a.pausa !== 'copia' && !(a.fase === 'fallo' && a.origen && !a.base) && (
        <Dicho
          tono="azul"
          titulo={a.aMedias ? tr('pantalla-tu-app.continuar.cambio_a_medias') : a.fase === 'con_pendientes' ? faltaTexto(a) : tr('pantalla-tu-app.continuar.puedo_seguir')}
          der={
            <Button variant="primary" size="md" disabled={!!haciendo || (dosSeguir.si && !dosSeguir.cuerpo)} onClick={seguir}>
              {a.aMedias ? tr('pantalla-tu-app.continuar.terminar_cambio') : a.fase === 'con_pendientes' ? tr('pantalla-tu-app.continuar.arreglarlo') : a.fase === 'fallo' ? tr('pantalla-tu-app.continuar.intentar_otra_vez') : tr('pantalla-tu-app.comun.seguir')}
            </Button>
          }
        >
          {a.aMedias || (a.detalles[0] && `${a.detalles[0].donde}: ${a.detalles[0].que}`)}
          {opcionSeguir}
        </Dicho>
      )}
      {a.vista?.url && <Abierta a={a} alCerrar={() => void hacer('cerrar')} />}

      {!primera && (a.hecha || a.charla.length > 0) && (
        <div className="flex flex-wrap items-start gap-5">
          <Charla a={a} ocupada={ocupada} enviando={haciendo === 'cambiar' || haciendo === 'equipo/empezar'} alDecir={(texto) => (conDos && dosPedir.si ? entreDos(dosPedir, { pedido: texto }) : hacer('cambiar', { texto, ...con }))} dos={conDos && a.hecha ? dosPedir : null} quienes={op?.constructores ?? []} modelo={elegido?.modelo ?? a.modelo} alElegir={setQuien} />
          <div className="flex min-w-0 flex-[2_1_300px] flex-col gap-5">
            {a.reglas && (
              <Caja>
                <Cabeza nota={tr('pantalla-tu-app.pruebas.de_total', { cumple: a.reglas.cumple, total: a.reglas.total })} der={<Link to="/mi/revisar" search={{ pestana: 'pruebas' }} className={btn({ variant: 'ghost' })}>{tr('pantalla-tu-app.comun.ver_las_pruebas')}</Link>}>
                  {tr('pantalla-tu-app.comun.pruebas_pasadas')}
                </Cabeza>
                <div className="p-5">
                  <Muro hechas={a.reglas.cumple} total={a.reglas.total} />
                </div>
              </Caja>
            )}
            <Versiones a={a} ocupado={ocupada || !!haciendo} alVolver={(version) => void hacer('volver', { version })} />
            {a.conserva && (
              <Caja>
                <Cabeza>{tr('pantalla-tu-app.conserva.parte_app_abierta')}</Cabeza>
                <div className="space-y-2 px-5 py-4">
                  <p>
                    <a className="font-medium text-enlace underline underline-offset-2" href={`https://github.com/${a.conserva.repo}`} target="_blank" rel="noreferrer">
                      {a.conserva.repo}
                    </a>
                    {a.conserva.autor && tr('pantalla-tu-app.conserva.de_autor', { autor: a.conserva.autor })}
                  </p>
                  <p className="text-sm text-muted-foreground">{tr('pantalla-tu-app.conserva.paginas', { n: a.conserva.paginas.length })}</p>
                  {!!a.conserva.quitado.length && <p className="text-sm text-muted-foreground">{tr('pantalla-tu-app.conserva.lo_que_sacaste', { lista: [...new Set(a.conserva.quitado.map((q) => `«${q.pidio}»`))].join(', ') })}</p>}
                </div>
              </Caja>
            )}
          </div>
        </div>
      )}
      {!ocupada && a.avisoGasto && a.pausa !== 'gasto' && <p className="text-sm text-muted-foreground">{a.avisoGasto}</p>}
    </Hoja>
  )
}
const faltaTexto = (a: AppT) => {
  const r = a.reglas ? a.reglas.total - a.reglas.cumple : 0
  return [r ? `${r === 1 ? tr('pantalla-tu-app.avance.falta_1_prueba') : tr('pantalla-tu-app.avance.faltan_pruebas', { n: r })}` : '', a.detalles.length ? `${a.detalles.length === 1 ? tr('pantalla-tu-app.avance.hay_1_detalle') : tr('pantalla-tu-app.avance.hay_detalles', { n: a.detalles.length })}` : ''].filter(Boolean).join(tr('pantalla-tu-app.avance.y')).replace(/^h/, 'H') || tr('pantalla-tu-app.avance.le_falta_un_poco')
}

// ---------------------------------------------------------------- avance
const partes = (): Record<string, string[]> => ({ tienda: [tr('pantalla-tu-app.pieza.cuentas'), tr('pantalla-tu-app.pieza.permisos'), tr('pantalla-tu-app.pieza.correos'), tr('pantalla-tu-app.pieza.respaldos'), tr('pantalla-tu-app.pieza.catalogo'), tr('pantalla-tu-app.pieza.carrito'), tr('pantalla-tu-app.pieza.pagos'), tr('pantalla-tu-app.pieza.pedidos'), tr('pantalla-tu-app.pieza.stock'), tr('pantalla-tu-app.pieza.portada'), tr('pantalla-tu-app.pieza.productos'), tr('pantalla-tu-app.pieza.comprar'), tr('pantalla-tu-app.pieza.administrar'), tr('pantalla-tu-app.pieza.todo_calza'), tr('pantalla-tu-app.pieza.pagos_a_prueba'), tr('pantalla-tu-app.pieza.mucha_gente'), tr('pantalla-tu-app.pieza.claves'), tr('pantalla-tu-app.pieza.celular')] })
const comun = () => [tr('pantalla-tu-app.pieza.cuentas'), tr('pantalla-tu-app.pieza.permisos'), tr('pantalla-tu-app.pieza.correos'), tr('pantalla-tu-app.pieza.respaldos'), tr('pantalla-tu-app.pieza.datos'), tr('pantalla-tu-app.pieza.seguridad'), tr('pantalla-tu-app.pieza.reglas'), tr('pantalla-tu-app.pieza.avisos'), tr('pantalla-tu-app.pieza.portada'), tr('pantalla-tu-app.pieza.paginas'), tr('pantalla-tu-app.pieza.textos'), tr('pantalla-tu-app.pieza.celular'), tr('pantalla-tu-app.pieza.administrar'), tr('pantalla-tu-app.pieza.todo_calza'), tr('pantalla-tu-app.pieza.claves'), tr('pantalla-tu-app.pieza.mucha_gente'), tr('pantalla-tu-app.pieza.errores'), tr('pantalla-tu-app.pieza.pruebas')]
const base = () => [tr('pantalla-tu-app.pieza.paginas'), tr('pantalla-tu-app.pieza.botones'), tr('pantalla-tu-app.pieza.colores'), tr('pantalla-tu-app.pieza.letras'), tr('pantalla-tu-app.pieza.menus'), tr('pantalla-tu-app.pieza.formularios'), tr('pantalla-tu-app.pieza.textos'), tr('pantalla-tu-app.pieza.idioma'), tr('pantalla-tu-app.pieza.cuentas'), tr('pantalla-tu-app.pieza.datos'), tr('pantalla-tu-app.pieza.permisos'), tr('pantalla-tu-app.pieza.correos'), tr('pantalla-tu-app.pieza.pedidos'), tr('pantalla-tu-app.pieza.todo_calza'), tr('pantalla-tu-app.pieza.nada_perdido'), tr('pantalla-tu-app.pieza.celular'), tr('pantalla-tu-app.pieza.claves'), tr('pantalla-tu-app.pieza.mucha_gente')]
/** Hasta qué pieza llega cada paso (de 18). */
const HASTA_NUEVA = [4, 9, 13, 14, 18]
const HASTA_BASE = [6, 8, 13, 15, 18]
function Avance({ a }: { a: AppT }) {
  const tr = useT()
  const nombres = a.base ? base() : (partes()[a.tipo] ?? comun())
  const hasta = a.base ? HASTA_BASE : HASTA_NUEVA
  const desde = a.paso ? hasta[a.paso - 1]! : 0
  const dentro = a.paso === 4 && a.reglas ? Math.floor(((hasta[4]! - desde) * a.reglas.cumple) / a.reglas.total) : 0
  const puestas = Math.min(17, desde + dentro)
  const tono = (i: number) => (Math.min(4, hasta.findIndex((h) => i < h) + 1) || 1) as 1
  const piezas: PiezaT[] = nombres.map((nombre, i) => ({ nombre, tono: i < puestas ? tono(i) : i === puestas ? 'falta' : 'espera' }))
  // la misma lista que usa el taller para «paso n de m» en la barra de abajo
  const pasos = a.etapas ? a.etapas.map((e) => [e.texto, e.paso] as const) : a.pasos.map((p, i) => [p, i] as const).filter(([, i]) => a.tipo !== 'pagina' || i !== 1)
  return (
    <>
      <div className="flex flex-wrap gap-4">
        <Numero titulo={tr('pantalla-tu-app.avance.va_en_el_paso')} valor={a.avance?.n ?? Math.max(1, pasos.findIndex(([, i]) => i === a.paso) + 1)} nota={a.avance ? tr('pantalla-tu-app.avance.nota_avance', { de: a.avance.de, falta: a.avance.falta }) : tr('pantalla-tu-app.comun.de_n', { n: pasos.length })} />
        {a.tipo !== 'pagina' && <Numero titulo={tr('pantalla-tu-app.comun.pruebas_pasadas')} valor={a.reglas?.cumple ?? 0} nota={a.reglas ? tr('pantalla-tu-app.comun.de_n', { n: a.reglas.total }) : tr('pantalla-tu-app.avance.se_hacen_al_final')} />}
        <Numero titulo={tr('pantalla-tu-app.avance.uso_de_ia')} valor={a.costo > 0 ? `US$${a.costo.toFixed(2)}` : a.agente === 'codex' ? tr('pantalla-tu-app.avance.tu_cuenta') : tr('pantalla-tu-app.avance.nada')} nota={a.modelo.endsWith('-free') ? tr('pantalla-tu-app.avance.es_gratis') : a.modelo.startsWith('opencode-go/') ? tr('pantalla-tu-app.avance.de_tu_plan') : a.agente === 'codex' ? tr('pantalla-tu-app.avance.de_chatgpt') : undefined} />
      </div>
      <div className="flex flex-wrap items-stretch gap-5">
        <section className="min-w-0 flex-[3_1_460px] rounded-xl bg-card">
          <Cabeza nota={a.ahora ? `${a.ahora.replace(/[.…]+$/, '')}…` : undefined}>{tr('pantalla-tu-app.avance.de_piezas', { n: puestas })}</Cabeza>
          <div className="p-5 sm:p-7">
            <Tablero piezas={piezas} cols={6} colsChico={3} alto={0.66} altoChico={0.46} semilla={11} etiqueta={tr('pantalla-tu-app.avance.etiqueta')} />
          </div>
        </section>
        <Caja className="flex-[2_1_290px]">
          <ol className="px-5">
            {pasos.map(([p, i]) => (
              <li key={p} aria-current={i === a.paso ? 'step' : undefined} className={cn('flex items-center gap-3.5 py-3.5', i > a.paso && 'text-muted-foreground')}>
                <Punto estado={i < a.paso ? 'listo' : i === a.paso ? 'ahora' : 'falta'} />
                <span className={cn('min-w-0', i === a.paso && 'font-semibold')}>{p}</span>
              </li>
            ))}
          </ol>
        </Caja>
      </div>
    </>
  )
}

// ---------------------------------------------------------------- antes y después
function AntesDespues({ a, ocupado, alAceptar, alVolver }: { a: AppT; ocupado: boolean; alAceptar: () => void; alVolver: () => void }) {
  const tr = useT()
  const [en, setEn] = useState<'computador' | 'celular'>('computador')
  const p = a.porAceptar!
  const marco = (titulo: string, v: string, nueva: boolean) => (
    <figure className={cn('min-w-0', en === 'celular' ? 'w-[230px]' : 'flex-[1_1_320px]')}>
      <figcaption className={cn('mb-2 text-sm font-medium', nueva ? 'text-enlace' : 'text-muted-foreground')}>{titulo}</figcaption>
      <Foto ruta={`/apps/${a.id}/foto/${v}/${en}`} alt={titulo} sin={tr('pantalla-tu-app.antes_despues.sin_foto')} className={cn('rounded-[3px]', en === 'celular' ? 'aspect-[375/780]' : 'aspect-[16/10]')} />
    </figure>
  )
  return (
    <Caja className="overflow-hidden">
      <Cabeza der={<Pestanas etiqueta={tr('pantalla-tu-app.antes_despues.tamano')} valor={en} alCambiar={setEn} opciones={[['computador', <><Monitor /> {tr('pantalla-tu-app.antes_despues.computador')}</>], ['celular', <><Smartphone /> {tr('pantalla-tu-app.antes_despues.celular')}</>]]} />}>{tr('pantalla-tu-app.antes_despues.titulo')}</Cabeza>
      <div className="puzel-dots flex flex-wrap justify-center gap-8 bg-fondo px-5 py-7 sm:px-8">
        {marco(tr('pantalla-tu-app.antes_despues.antes'), p.antes, false)}
        {marco(tr('pantalla-tu-app.antes_despues.despues'), p.ahora, true)}
      </div>
      <div className="flex flex-wrap items-center gap-3 px-5 py-4">
        <p className="flex-[1_1_240px] text-muted-foreground">{tr('pantalla-tu-app.antes_despues.explica')}</p>
        <Button size="md" disabled={ocupado} onClick={alVolver}>
          <Undo2 /> {tr('pantalla-tu-app.antes_despues.dejar_como_estaba')}
        </Button>
        <Button size="md" variant="primary" disabled={ocupado} onClick={alAceptar}>
          <Check /> {tr('pantalla-tu-app.antes_despues.me_gusta')}
        </Button>
      </div>
    </Caja>
  )
}

// ---------------------------------------------------------------- conversación
function Charla({ a, ocupada, enviando, alDecir, dos, quienes, modelo, alElegir }: { a: AppT; ocupada: boolean; enviando: boolean; alDecir: (t: string) => Promise<boolean>; dos: DosIaElegido | null; quienes: Opciones['constructores']; modelo: string; alElegir: (m: string) => void }) {
  const tr = useT()
  const { texto: borrador, escribir } = useBorrador()
  const [texto, setTexto] = useState(borrador)
  const caja = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (!borrador) return
    caja.current?.focus()
    caja.current?.scrollIntoView({ block: 'center' })
    escribir('')
  }, [borrador, escribir])
  const fin = useRef<HTMLDivElement>(null)
  useEffect(() => void fin.current?.scrollIntoView({ block: 'nearest' }), [a.charla.length])
  const enviar = () => {
    if (texto.trim() && !ocupada && !enviando && !(dos?.si && !dos.cuerpo)) void alDecir(texto).then((ok) => ok && setTexto(''))
  }
  return (
    <Caja className="flex min-w-0 flex-[3_1_420px] flex-col">
      <Cabeza>{tr('pantalla-tu-app.charla.titulo')}</Cabeza>
      {a.charla.length > 0 ? (
        <ol className="max-h-[440px] space-y-3 overflow-y-auto px-5 py-5" aria-label={tr('pantalla-tu-app.charla.aria')} aria-live="polite">
          {a.charla.map((m, i) => (
            <li key={i} className={cn('flex', m.de === 'tu' && 'justify-end')}>
              <div className={cn('max-w-[85%] rounded-xl px-4 py-2.5 text-base break-words whitespace-pre-wrap', m.de === 'tu' ? 'bg-primary text-primary-foreground' : 'bg-[var(--boton-gris)]')}>
                <span className="sr-only">{m.de === 'tu' ? tr('pantalla-tu-app.charla.tu') : 'Puzel: '}</span>
                {m.texto}
              </div>
            </li>
          ))}
          {ocupada && (
            <li className="flex items-center gap-2.5 text-muted-foreground">
              <Puzzle className="size-4 text-enlace motion-safe:animate-pulse" aria-hidden /> {(a.ahora || tr('pantalla-tu-app.charla.trabajando')).replace(/[.…]+$/, '')}…
            </li>
          )}
          <div ref={fin} />
        </ol>
      ) : (
        <div className="space-y-3 px-5 pt-5">
          <p className="text-muted-foreground">{tr('pantalla-tu-app.charla.vacio')}</p>
          <div className="flex flex-wrap gap-2">
            {['foto', 'telefono', 'precio'].map((k) => tr(`pantalla-barrido.charla.${k}`)).map((x) => (
              <button key={x} type="button" onClick={() => setTexto(x)} className="cursor-pointer rounded-full bg-[var(--boton-gris)] px-3.5 py-1.5 text-sm hover:bg-[var(--boton-gris-encima)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                {x}
              </button>
            ))}
          </div>
        </div>
      )}
      <form
        className="mt-auto space-y-3 p-5"
        onSubmit={(e) => {
          e.preventDefault()
          enviar()
        }}
      >
        <label htmlFor="decir" className="sr-only">
          {tr('pantalla-tu-app.charla.escribe')}
        </label>
        <textarea
          id="decir"
          ref={caja}
          rows={3}
          maxLength={dos?.si ? 12_000 : 2000}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) enviar()
          }}
          placeholder={ocupada ? tr('pantalla-tu-app.charla.placeholder_ocupada') : tr('pantalla-tu-app.charla.placeholder')}
          className={cn(entrada, 'resize-y')}
        />
        <div className="flex flex-wrap items-center gap-3">
          {quienes.length > 1 && (
            <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
              <label htmlFor="ia-pedido">{tr('pantalla-tu-app.charla.lo_hace')}</label>
              <ElegirModelo id="ia-pedido" className="h-9 w-auto max-w-sm" opciones={quienes} valor={modelo} alElegir={(q) => alElegir(q.modelo)} />
            </div>
          )}
          <Button type="submit" variant="primary" size="md" className="ml-auto" disabled={!texto.trim() || ocupada || enviando || (!!dos?.si && !dos.cuerpo)}>
            <Send /> {dos?.si && !enviando ? tr('pantalla-equipo.armar_lista') : enviando ? tr('pantalla-tu-app.charla.enviando') : tr('pantalla-tu-app.charla.enviar')}
          </Button>
        </div>
        {dos && !ocupada && <OpcionDosIa d={dos} />}
      </form>
    </Caja>
  )
}

// ---------------------------------------------------------------- versiones y vista
export const cuando = (x: string) => {
  const d = new Date(x)
  const hoy = new Date().toDateString() === d.toDateString()
  return `${hoy ? tr('pantalla-tu-app.versiones.hoy') : new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long' }).format(d)}, ${new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit', hour12: false }).format(d)}`
}
export function Versiones({ a, ocupado, alVolver, todas }: { a: Pick<AppT, 'id' | 'versiones'>; ocupado: boolean; alVolver: (v: string) => void; todas?: boolean }) {
  const tr = useT()
  // las copias que se guardan justo antes de un cambio son iguales a la anterior: no aportan
  const vs = a.versiones.filter((v, i) => i === 0 || !esDeAntes(v.texto))
  if (!vs.length) return null
  return (
    <Caja>
      <Cabeza nota={vs.length}>
        <History className="mr-2 -mt-0.5 inline size-4" aria-hidden />
        {tr('pantalla-tu-app.versiones.titulo')}
      </Cabeza>
      <Lista>
        {vs.slice(0, todas ? 30 : 4).map((v, i) => (
          <Renglon key={v.id} antes={<Foto ruta={v.foto ? `/apps/${a.id}/foto/${v.id}/computador` : null} alt={tr('pantalla-tu-app.versiones.alt', { texto: dichoVersion(v.texto) })} sin={tr('pantalla-tu-app.versiones.sin_foto')} className={cn('h-14 !w-[90px] shrink-0 rounded-md text-[11px] [&_svg]:size-4', i === 0 && 'outline-2 outline-offset-1 outline-ring')} />} titulo={<span className="line-clamp-2 font-medium">{dichoVersion(v.texto)}</span>} detalle={cuando(v.cuando)}>
            {i === 0 ? (
              <Etiqueta azul>{tr('pantalla-tu-app.versiones.la_de_ahora')}</Etiqueta>
            ) : (
              <Button disabled={ocupado} onClick={() => alVolver(v.id)}>
                <Undo2 /> {tr('pantalla-tu-app.versiones.volver_a_esta')}
              </Button>
            )}
          </Renglon>
        ))}
      </Lista>
    </Caja>
  )
}
function Abierta({ a, alCerrar }: { a: AppT; alCerrar: () => void }) {
  const tr = useT()
  const v = a.vista!
  return (
    <Caja>
      <Cabeza
        der={
          <>
            <Button variant="ghost" onClick={alCerrar}>
              {tr('pantalla-tu-app.abierta.cerrarla')}
            </Button>
            <a className={btn({ variant: 'primary' })} href={v.url} target="_blank" rel="noreferrer">
              {tr('pantalla-tu-app.abierta.verla')} <ArrowUpRight />
            </a>
          </>
        }
      >
        {tr('pantalla-tu-app.abierta.esta_abierta')}
      </Cabeza>
      <div className="flex flex-wrap gap-x-10 gap-y-5 px-5 py-4">
        {v.admin && (
          <div className="flex-[1_1_260px]">
            <p className="font-semibold">{tr('pantalla-tu-app.abierta.para_administrarla')}</p>
            <p className="mt-1 break-words text-muted-foreground">
              {tr('pantalla-tu-app.abierta.entra_con')}<strong className="text-foreground select-all">{v.admin.email}</strong>{tr('pantalla-tu-app.abierta.y_la_clave')}<strong className="text-foreground select-all">{v.admin.clave}</strong>{tr('pantalla-tu-app.abierta.sin_miedo')}
            </p>
          </div>
        )}
        {v.admin && (
          <div className="min-w-0 flex-[2_1_320px]">
            <p className="font-semibold">{tr('pantalla-tu-app.abierta.correos_que_mando')}</p>
            {!v.correos.length && <p className="mt-1 text-muted-foreground">{tr('pantalla-tu-app.abierta.cuando_crees_cuenta')}</p>}
            <ul className="mt-2 max-h-64 space-y-3 overflow-y-auto">
              {v.correos.map((c, i) => (
                <li key={i}>
                  <span className="font-medium">{c.asunto}</span> <span className="text-muted-foreground">{tr('pantalla-tu-app.abierta.para', { para: c.para })}</span>
                  <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">
                    <ConEnlaces texto={c.texto} url={v.url} />
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Caja>
  )
}
/** Solo se vuelven enlaces las direcciones de la propia app. */
function ConEnlaces({ texto, url }: { texto: string; url: string }): ReactNode {
  return texto.split(/(https?:\/\/\S+)/).map((x, i) =>
    x.startsWith(`${url}/`) ? (
      <a key={i} href={x} target="_blank" rel="noreferrer" className="text-enlace underline">
        {x}
      </a>
    ) : (
      x
    ),
  )
}
