/**
 * «Código limpio»: cómo está escrito el código de la app (aparte de las pruebas, que miran lo que hace). Pide
 * GET /apps/:id/limpio (el último ResultadoLimpio de packages/puzel/src/limpio) y POST /apps/:id/limpio para revisar
 * de nuevo ({ modo } para cambiar el ajuste). Los tipos repiten los de packages/puzel/src/limpio/tipos.ts.
 */
import { useState } from 'react'
import { ArrowUpRight, Check, RefreshCw } from '@/components/icons'
import { Avance, Cabeza, Caja, Dicho, Espera, Lista, Pestanas, Punto, Renglon } from '@/components/piezas-ui'
import { Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { enumerar, t as tr, useT, locale } from '@/lib/idioma'
import { pedir, textoDe, useDatos, type Resumen } from '@/lib/taller'
import { textoLimpio } from '@/lib/textos-reglas'

export type ModoLimpio = 'apagado' | 'avisar' | 'arreglar'
export interface Problema { regla: string; archivo: string; linea: number; explicacion: string; enlace: string }
export interface ReglaResultado { id: string; regla: string; tema: string; capa: 'medida' | 'lenguaje'; estado: 'cumple' | 'falta' | 'sin-medir'; problemas: number; nota?: string; enlace: string }
export interface ResultadoLimpio {
  cuando: string
  puntaje: { cumple: number; total: number }
  reglas: ReglaResultado[]
  problemas: Problema[]
  revisados: number
  fuera: { motivo: string; cuantos: number }[]
  lenguajes: string[]
  avisos: string[]
  tiempos: Record<string, number>
}
/** Lo que responde GET /apps/:id/limpio: el último resultado (null si nunca se revisó) y el modo guardado. */
export interface DatosLimpio { resultado: ResultadoLimpio | null; modo: ModoLimpio; arreglo?: string }

const MODOS = (): [ModoLimpio, string, string][] => [
  ['apagado', tr('pantalla-revisar.comun.apagado'), tr('pantalla-revisar.limpio.apagado_detalle')],
  ['avisar', tr('pantalla-revisar.limpio.solo_avisar'), tr('pantalla-revisar.limpio.solo_avisar_detalle')],
  ['arreglar', tr('pantalla-revisar.limpio.avisar_y_arreglar'), tr('pantalla-revisar.limpio.avisar_y_arreglar_detalle')],
]
const LENGUAJE: Record<string, string> = { javascript: 'JavaScript', typescript: 'TypeScript', python: 'Python', php: 'PHP', go: 'Go' }
const cuando = (iso: string) => new Date(iso).toLocaleString(locale(), { dateStyle: 'long', timeStyle: 'short' })

/** El contenido. `datos` sirve para mostrarla sin pedir al motor (pruebas, vistas previas). */
export function Limpio({ a, datos: dados, alCambiar }: { a: Pick<Resumen, 'id'>; datos?: DatosLimpio; alCambiar?: () => void }) {
  const d = useDatos<DatosLimpio>(dados ? null : `/apps/${a.id}/limpio`)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [local, setLocal] = useState<DatosLimpio | null>(null)
  const t = useT()
  const datos = local ?? dados ?? d.datos
  const mandar = (cuerpo: object) => {
    setOcupado(true)
    setError('')
    pedir<DatosLimpio>(`/apps/${a.id}/limpio`, cuerpo).then((x) => (setLocal(x), alCambiar?.()), (e) => setError(textoDe(e))).finally(() => setOcupado(false))
  }
  if (!datos) return d.error ? <Dicho der={<Button size="md" onClick={d.otraVez}>{t('pantalla-revisar.comun.reintentar')}</Button>}>{d.error}</Dicho> : <Espera>{t('pantalla-revisar.comun.mirando_app')}</Espera>
  const { resultado: r, modo } = datos
  return (
    <>
      <Caja>
        <Cabeza nota={MODOS().find((m) => m[0] === modo)?.[2]}>{t('pantalla-revisar.limpio.que_hago')}</Cabeza>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <Pestanas etiqueta={t('pantalla-revisar.limpio.modo')} valor={modo} alCambiar={(m) => mandar({ modo: m })} opciones={MODOS().map(([id, nombre]) => [id, nombre])} />
          {modo !== 'apagado' && (
            <Button variant="primary" size="md" disabled={ocupado} onClick={() => mandar({})}>
              <RefreshCw className={cn(ocupado && 'animate-spin')} /> {ocupado ? t('pantalla-revisar.limpio.revisando') : r ? t('pantalla-revisar.comun.revisar_de_nuevo') : t('pantalla-revisar.perfil.revisar_ahora')}
            </Button>
          )}
          {modo === 'arreglar' && !!r?.problemas.length && (
            <Button size="md" disabled={ocupado} onClick={() => mandar({ arreglar: true })}>{ocupado ? t('pantalla-revisar.limpio.trabajando') : t('pantalla-revisar.limpio.arreglar_con_otra_ia')}</Button>
          )}
          {error && <span role="alert" className="basis-full text-sm text-destructive">{error}</span>}
          {datos.arreglo && <p role="status" className="basis-full text-sm text-muted-foreground">{datos.arreglo}</p>}
        </div>
      </Caja>
      {modo === 'apagado' && !r ? null : !r ? (
        <Dicho tono="azul" titulo={t('pantalla-revisar.limpio.todavia_no_lo_reviso')}>{t('pantalla-revisar.limpio.primera_vez')}</Dicho>
      ) : (
        <Resultado r={r} />
      )}
    </>
  )
}

type Cual = 'todas' | 'mal'
function Resultado({ r }: { r: ResultadoLimpio }) {
  const t = useT()
  const [cual, setCual] = useState<Cual>('mal')
  const [elegida, setElegida] = useState('')
  const reglas = r.reglas.filter((x) => (cual === 'mal' ? x.estado !== 'cumple' : true))
  const actual = r.reglas.find((x) => x.id === elegida) ?? reglas.find((x) => x.estado === 'falta') ?? reglas[0]
  const problemas = actual ? r.problemas.filter((p) => p.regla === actual.id) : []
  return (
    <>
      {r.avisos.map((aviso) => <Dicho key={aviso} tono="aviso">{aviso}</Dicho>)}
      <section className="flex flex-col gap-3 rounded-xl bg-card px-5 py-4">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-mono text-3xl font-semibold tabular-nums">{r.puntaje.cumple}</span>
          <span className="text-muted-foreground">{t('pantalla-revisar.comun.reglas_cumplidas', { total: r.puntaje.total })}</span>
        </p>
        <Avance hechas={r.puntaje.cumple} total={Math.max(r.puntaje.total, 1)} />
        <p className="text-sm text-muted-foreground">
          {t('pantalla-revisar.limpio.revisados', { n: r.revisados })}{r.lenguajes.length ? t('pantalla-revisar.limpio.revisados_lenguajes', { lenguajes: r.lenguajes.map((l) => LENGUAJE[l] ?? l).join(', ') }) : ''}{t('pantalla-revisar.limpio.el_fecha', { fecha: cuando(r.cuando) })}
          {r.fuera.length > 0 && ` ${t('pantalla-revisar.limpio.no_revisados', { lista: enumerar(r.fuera.map((f) => t('pantalla-barrido.limpio.cuantos_de', { n: f.cuantos, que: f.motivo }))) })}`}
        </p>
      </section>
      {!r.reglas.length ? (
        <Dicho tono="azul" titulo={t('pantalla-revisar.limpio.no_hay_nada')}>{t('pantalla-revisar.limpio.no_hay_codigo')}</Dicho>
      ) : (
        <div className="flex flex-wrap items-start gap-5">
          <Caja className="flex-[1_1_260px] p-2">
            <div className="p-2"><Pestanas etiqueta={t('pantalla-revisar.limpio.cuales_ver')} valor={cual} alCambiar={setCual} opciones={[['mal', t('pantalla-revisar.comun.por_mejorar')], ['todas', t('pantalla-revisar.comun.todas')]]} /></div>
            {reglas.length ? (
              <ul>
                {reglas.map((x) => (
                  <li key={x.id}>
                    <button type="button" onClick={() => setElegida(x.id)} aria-pressed={x === actual} className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', x === actual && 'bg-accent')}>
                      <span className="min-w-0 flex-1 truncate">{textoLimpio(t, x)}</span>
                      {x.estado === 'cumple' ? <Check className="size-4 text-enlace" aria-label={t('pantalla-revisar.comun.cumplida')} /> : x.estado === 'sin-medir' ? <span className="text-sm text-muted-foreground">{t('pantalla-revisar.comun.sin_medir')}</span> : <span className="text-sm text-muted-foreground tabular-nums">{x.problemas}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-4 text-muted-foreground">{t('pantalla-revisar.comun.cumple_todas')}</p>
            )}
          </Caja>
          {actual && (
            <Caja className="flex-[3_1_440px]">
              <Cabeza der={<a href={actual.enlace} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-enlace hover:underline">{t('pantalla-revisar.comun.para_saber_mas')} <ArrowUpRight className="size-3.5" /></a>}>{textoLimpio(t, actual)}</Cabeza>
              {actual.estado === 'sin-medir' ? (
                <p className="px-5 py-6 text-muted-foreground">{actual.nota ?? t('pantalla-revisar.limpio.esta_vez_no_pude')}</p>
              ) : problemas.length ? (
                <Lista>
                  {problemas.map((p) => (
                    <Renglon key={`${p.archivo}:${p.linea}:${p.explicacion}`} antes={<Punto estado="falta" />} titulo={<span className="font-mono text-sm break-all">{t('pantalla-revisar.limpio.archivo_renglon', { archivo: p.archivo, linea: p.linea })}</span>} detalle={p.explicacion} />
                  ))}
                </Lista>
              ) : (
                <p className="px-5 py-6 text-muted-foreground">{t('pantalla-revisar.limpio.aqui_todo_bien')}</p>
              )}
            </Caja>
          )}
        </div>
      )}
    </>
  )
}
