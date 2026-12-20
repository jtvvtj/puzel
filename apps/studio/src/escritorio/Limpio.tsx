/**
 * «Código limpio»: cómo está escrito el código de la app (aparte de las pruebas, que miran lo que hace). Pide
 * GET /apps/:id/limpio (el último ResultadoLimpio de packages/puzel/src/limpio) y POST /apps/:id/limpio para revisar
 * de nuevo ({ modo } para cambiar el ajuste). Los tipos repiten los de packages/puzel/src/limpio/tipos.ts.
 */
import { useState } from 'react'
import { ArrowUpRight, Check, RefreshCw } from '@/components/icons'
import { Cabeza, Caja, Dicho, Espera, Hoja, Lista, Pestanas, Punto, Renglon, SinApp, useMiApp } from '@/components/piezas-ui'
import { Muro } from '@/components/Puzle'
import { Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { pedir, textoDe, useDatos, type Resumen } from '@/lib/taller'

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

const MODOS: [ModoLimpio, string, string][] = [
  ['apagado', 'Apagado', 'No reviso cómo está escrito el código.'],
  ['avisar', 'Solo avisar', 'Reviso y te muestro lo que encuentro. Es gratis: no usa IA.'],
  ['arreglar', 'Avisar y arreglar', 'Otra IA, distinta de la que hizo tu app, arregla lo que encuentro. Si algo que funcionaba deja de funcionar, deshago el cambio. Usa tu plan de IA.'],
]
const LENGUAJE: Record<string, string> = { javascript: 'JavaScript', typescript: 'TypeScript', python: 'Python', php: 'PHP', go: 'Go' }
const cuando = (iso: string) => new Date(iso).toLocaleString('es', { dateStyle: 'long', timeStyle: 'short' })

/** La página completa, con la app elegida. */
export function LimpioPage() {
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <Hoja titulo="Código limpio"><Dicho>{error}</Dicho></Hoja> : <SinApp para="Cuando tengas una, aquí verás si su código está ordenado." />
  return (
    <Hoja titulo="Código limpio" bajada="Reviso que el código de tu app esté ordenado y sea fácil de cambiar. No mira lo que hace la app: eso lo ven las pruebas.">
      {app.hecha ? <Limpio key={app.id} a={app} /> : <Dicho tono="azul" titulo="Todavía no está hecha">Cuando termine, aquí verás cómo quedó escrito su código.</Dicho>}
    </Hoja>
  )
}

/** El contenido. `datos` sirve para mostrarla sin pedir al motor (pruebas, vistas previas). */
export function Limpio({ a, datos: dados }: { a: Pick<Resumen, 'id'>; datos?: DatosLimpio }) {
  const d = useDatos<DatosLimpio>(dados ? null : `/apps/${a.id}/limpio`)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [local, setLocal] = useState<DatosLimpio | null>(null)
  const datos = local ?? dados ?? d.datos
  const mandar = (cuerpo: object) => {
    setOcupado(true)
    setError('')
    pedir<DatosLimpio>(`/apps/${a.id}/limpio`, cuerpo).then((x) => setLocal(x), (e) => setError(textoDe(e))).finally(() => setOcupado(false))
  }
  if (!datos) return d.error ? <Dicho der={<Button size="md" onClick={d.otraVez}>Intentar de nuevo</Button>}>{d.error}</Dicho> : <Espera>Estoy mirando tu app…</Espera>
  const { resultado: r, modo } = datos
  return (
    <>
      <Caja>
        <Cabeza nota={MODOS.find((m) => m[0] === modo)?.[2]}>Qué hago con el código</Cabeza>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <Pestanas etiqueta="Modo" valor={modo} alCambiar={(m) => mandar({ modo: m })} opciones={MODOS.map(([id, nombre]) => [id, nombre])} />
          {modo !== 'apagado' && (
            <Button variant="primary" size="md" disabled={ocupado} onClick={() => mandar({})}>
              <RefreshCw className={cn(ocupado && 'animate-spin')} /> {ocupado ? 'Revisando…' : r ? 'Revisar de nuevo' : 'Revisar ahora'}
            </Button>
          )}
          {modo === 'arreglar' && !!r?.problemas.length && (
            <Button size="md" disabled={ocupado} onClick={() => mandar({ arreglar: true })}>{ocupado ? 'Trabajando…' : 'Arreglarlo con otra IA'}</Button>
          )}
          {error && <span role="alert" className="basis-full text-sm text-destructive">{error}</span>}
          {datos.arreglo && <p role="status" className="basis-full text-sm text-muted-foreground">{datos.arreglo}</p>}
        </div>
      </Caja>
      {modo === 'apagado' && !r ? null : !r ? (
        <Dicho tono="azul" titulo="Todavía no lo reviso">La primera vez bajo unas herramientas gratis que miden el código (tarda un minuto). Después es rápido.</Dicho>
      ) : (
        <Resultado r={r} />
      )}
    </>
  )
}

type Cual = 'todas' | 'mal'
function Resultado({ r }: { r: ResultadoLimpio }) {
  const [cual, setCual] = useState<Cual>('mal')
  const [elegida, setElegida] = useState('')
  const reglas = r.reglas.filter((x) => (cual === 'mal' ? x.estado !== 'cumple' : true))
  const actual = r.reglas.find((x) => x.id === elegida) ?? reglas.find((x) => x.estado === 'falta') ?? reglas[0]
  const problemas = actual ? r.problemas.filter((p) => p.regla === actual.id) : []
  return (
    <>
      {r.avisos.map((t) => <Dicho key={t} tono="aviso">{t}</Dicho>)}
      <section className="flex flex-wrap items-center gap-x-10 gap-y-5 rounded-xl border bg-fondo p-6">
        <p>
          <span className="block text-5xl font-semibold tabular-nums">{r.puntaje.cumple}</span>
          <span className="text-muted-foreground">de {r.puntaje.total} reglas cumplidas</span>
        </p>
        <div className="min-w-0 flex-[1_1_320px]"><Muro hechas={r.puntaje.cumple} total={Math.max(r.puntaje.total, 1)} /></div>
        <p className="basis-full text-sm text-muted-foreground">
          Revisé {r.revisados} {r.revisados === 1 ? 'archivo' : 'archivos'}{r.lenguajes.length ? ` (${r.lenguajes.map((l) => LENGUAJE[l] ?? l).join(', ')})` : ''} el {cuando(r.cuando)}.
          {r.fuera.length > 0 && ` No revisé ${r.fuera.map((f) => `${f.cuantos} de ${f.motivo}`).join(', ')}: no los escribiste tú ni la IA.`}
        </p>
      </section>
      {!r.reglas.length ? (
        <Dicho tono="azul" titulo="No hay nada que medir">No encontré código escrito por ti o por la IA.</Dicho>
      ) : (
        <div className="flex flex-wrap items-start gap-5">
          <Caja className="flex-[1_1_260px] p-2">
            <div className="p-2"><Pestanas etiqueta="Cuáles ver" valor={cual} alCambiar={setCual} opciones={[['mal', 'Por mejorar'], ['todas', 'Todas']]} /></div>
            {reglas.length ? (
              <ul>
                {reglas.map((x) => (
                  <li key={x.id}>
                    <button type="button" onClick={() => setElegida(x.id)} aria-pressed={x === actual} className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', x === actual && 'bg-accent')}>
                      <span className="min-w-0 flex-1 truncate">{x.regla}</span>
                      {x.estado === 'cumple' ? <Check className="size-4 text-enlace" aria-label="Cumplida" /> : x.estado === 'sin-medir' ? <span className="text-sm text-muted-foreground">Sin medir</span> : <span className="text-sm text-muted-foreground tabular-nums">{x.problemas}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-4 text-muted-foreground">Cumple todas las reglas que pude medir.</p>
            )}
          </Caja>
          {actual && (
            <Caja className="flex-[3_1_440px]">
              <Cabeza der={<a href={actual.enlace} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-enlace hover:underline">Para saber más <ArrowUpRight className="size-3.5" /></a>}>{actual.regla}</Cabeza>
              {actual.estado === 'sin-medir' ? (
                <p className="px-5 py-6 text-muted-foreground">{actual.nota ?? 'Esta vez no la pude medir.'}</p>
              ) : problemas.length ? (
                <Lista>
                  {problemas.map((p) => (
                    <Renglon key={`${p.archivo}:${p.linea}:${p.explicacion}`} antes={<Punto estado="falta" />} titulo={<span className="font-mono text-sm break-all">{p.archivo}, renglón {p.linea}</span>} detalle={p.explicacion} />
                  ))}
                </Lista>
              ) : (
                <p className="px-5 py-6 text-muted-foreground">Aquí está todo bien.</p>
              )}
            </Caja>
          )}
        </div>
      )}
    </>
  )
}
