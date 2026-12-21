/** Las páginas de «Mi app» (mapa, guardar copia) y las partes que juntan «Revisar» y «Terminar» (routes/mi/vistas.tsx). */
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowUpRight, Check, Eye, Lock, Pencil, RefreshCw, Search, Sparkles } from '@/components/icons'
import { sinFoto } from '@/components/book/catalog'
import { LogoDe } from '@/components/LogoDe'
import { Muro, Tablero, type Tono } from '@/components/Puzle'
import { Barra, Cabeza, Caja, Dicho, ElegirApp, entrada, Espera, Hoja, Lista, Numero, Pestanas, Punto, Renglon, SinApp, useMiApp } from '@/components/piezas-ui'
import { btn, Button } from '@/components/ui'
import { Selector } from '@/components/Selector'
import { cn } from '@/lib/cn'
import { usePedirle } from '@/lib/pedirle'
import { andando, pedir, textoDe, useDatos, useMia, type Detalle, type Resumen } from '@/lib/taller'
import { Anotar, Puntito, useNotasDe } from '@/escritorio/Notas'
import { IR, pendientes, tomarIr } from '@/lib/notas'

type Pagina = { titulo: (a: Resumen) => ReactNode; bajada: ReactNode; ancho?: string; acciones?: (a: Resumen) => ReactNode; sinHacer?: boolean }
/** Lo que se repite: cuál app, si ya está hecha, y la carga de sus datos. */
function Marco({ p, ver }: { p: Pagina; ver: (a: Resumen) => ReactNode }) {
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <Hoja titulo="Mi app"><Dicho>{error}</Dicho></Hoja> : <SinApp para="Cuando tengas una, esta página te ayudará con ella." />
  return (
    <Hoja titulo={p.titulo(app)} bajada={p.bajada} ancho={p.ancho} acciones={<><ElegirApp />{p.acciones?.(app)}</>}>
      {app.hecha || p.sinHacer ? (
        <div key={app.id} className="contents">{ver(app)}</div>
      ) : (
        <SinTerminar app={app} />
      )}
    </Hoja>
  )
}
/** Lo que se dice mientras la app no está hecha: si trabaja, si espera una decisión, y cómo llegar ahí. */
export function SinTerminar({ app }: { app: Resumen }) {
  const espera = !andando(app.fase) && (app.pausa === 'copia' || app.pausa === 'gasto')
  const ir = (t: string) => <Link to="/mi" className={btn({ variant: 'primary', size: 'md' })}>{t}</Link>
  if (espera)
    return (
      <Dicho tono="azul" titulo="Esta app espera que la revises" der={ir('Ir a decidir')}>
        {app.pausa === 'copia' ? 'Mira cómo quedó la copia y toca «Arreglarla».' : 'Llegó al límite de gasto que pusiste: dime si sigue.'}
      </Dicho>
    )
  return (
    <Dicho tono="azul" titulo={andando(app.fase) ? 'Todavía la estoy haciendo' : 'Todavía no está hecha'} der={ir(andando(app.fase) ? 'Ver cómo va' : 'Ver cómo quedó')}>
      Cuando termine, aquí verás todo.
    </Dicho>
  )
}
export const Cargada = <T,>({ d, children }: { d: { datos: T | null; error: string; otraVez: () => void }; children: (x: T) => ReactNode }) =>
  d.datos ? children(d.datos) : d.error ? <Dicho der={<Button size="md" onClick={d.otraVez}>Intentar de nuevo</Button>}>{d.error}</Dicho> : <Espera>Estoy mirando tu app…</Espera>

// ---------------------------------------------------------------- qué falta
export interface Paso { id: string; titulo: string; porque: string; listo: boolean; hacer?: string }
const CORTO: Record<string, string> = { hecha: 'Hecha', probada: 'Probada', detalles: 'Detalles', fotos: 'Fotos', textos: 'Textos', copia: 'Copia', correos: 'Correos', pagos: 'Pagos', publicar: 'Internet' }
export type DatosFalta = { pasos: Paso[]; detalles: Detalle[] }
type Cargable<T> = { datos: T | null; error: string; otraVez: () => void }
/** `d`: los datos ya pedidos (la vista «Terminar» los usa también para contar). */
export function Falta({ a, d: dado }: { a: Resumen; d?: Cargable<DatosFalta> }) {
  const propio = useDatos<DatosFalta>(dado ? null : `/apps/${a.id}/falta`)
  const d = dado ?? propio
  const pedirle = usePedirle()
  return (
    <Cargada d={d}>
      {({ pasos, detalles }) => {
        const listos = pasos.filter((p) => p.listo).length
        const sigue = pasos.find((p) => !p.listo)
        const boton = (p: Paso) => {
          const v = p === sigue ? ('primary' as const) : ('outline' as const)
          if (p.id === 'hecha' || p.hacer === 'seguir') return <Link to={p.id === 'probada' && p.listo ? '/mi/revisar' : '/mi'} search={p.id === 'probada' && p.listo ? { pestana: 'pruebas' } : undefined} className={btn({ variant: p.listo ? 'ghost' : v, size: 'md' })}>{p.listo ? (p.id === 'hecha' ? 'Abrirla' : 'Ver pruebas') : 'Seguir'}</Link>
          if (p.hacer === 'copia') return <Link to="/mi/copia" className={btn({ variant: p.listo ? 'ghost' : v, size: 'md' })}>{p.listo ? 'Ver' : 'Guardar copia'}</Link>
          if (p.hacer === 'fotos') return <Link to="/mi" className={btn({ variant: v, size: 'md' })}>Ponerlas</Link>
          if (p.hacer === 'textos') return <Button variant={v} size="md" onClick={() => pedirle(`Completa los textos que quedaron en blanco (${p.porque.split(': ')[1] ?? ''}). Estos son los míos:\n`)}>Ayúdame</Button>
          return p.listo ? null : <Link to="/mi/terminar" search={{ pestana: 'internet' }} className={btn({ variant: v, size: 'md' })}>Ayúdame</Link>
        }
        return (
          <>
            <section className="rounded-xl border bg-fondo p-5 sm:p-6">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="text-4xl font-semibold tabular-nums">{listos}</span>
                <span className="text-muted-foreground">de {pasos.length} listos.{sigue ? ` Sigue: ${sigue.titulo.toLowerCase()}.` : ' No falta nada.'}</span>
              </p>
              <Tablero className="mt-4" etiqueta="Avance para terminarla" cols={pasos.length} colsChico={3} alto={pasos.length > 7 ? 0.95 : 0.75} semilla={7} piezas={pasos.map((p, i) => ({ nombre: CORTO[p.id] ?? p.titulo, tono: p.listo ? (((i % 3) + 1) as Tono) : p === sigue ? 'falta' : 'espera' }))} />
            </section>
            <div className="flex flex-wrap items-start gap-5">
              <Caja className="flex-[3_1_440px]">
                <Lista>
                  {pasos.map((p) => (
                    <Renglon key={p.id} antes={<Punto estado={p.listo ? 'listo' : p === sigue ? 'ahora' : 'falta'} />} titulo={p.titulo} detalle={p.porque}>
                      {boton(p)}
                    </Renglon>
                  ))}
                </Lista>
              </Caja>
              <div className="flex min-w-0 flex-[2_1_280px] flex-col gap-5">
                {!!detalles.length && (
                  <Caja>
                    <Cabeza nota={detalles.length}>Lo que se ve mal</Cabeza>
                    <ul className="max-h-72 space-y-2.5 overflow-y-auto px-5 py-4">
                      {detalles.map((x, i) => (
                        <li key={i} className="text-sm">
                          <span className="font-semibold">{x.donde}:</span> <span className="text-muted-foreground">{x.que}</span>
                        </li>
                      ))}
                    </ul>
                  </Caja>
                )}
                <Caja>
                  <Cabeza>Si quieres, además</Cabeza>
                  <Lista>
                    <Renglon titulo="Agregarle algo" detalle="Lo que tienen las apps grandes">
                      <Link to="/mi/terminar" search={{ pestana: 'opcional' }} className={btn({ variant: 'ghost', size: 'md' })}>Ver</Link>
                    </Renglon>
                    <Renglon titulo="Ordenarla por dentro" detalle="Para cambiarla más fácil después">
                      <Link to="/mi/revisar" search={{ pestana: 'como' }} className={btn({ variant: 'ghost', size: 'md' })}>Ver</Link>
                    </Renglon>
                  </Lista>
                </Caja>
              </div>
            </div>
          </>
        )
      }}
    </Cargada>
  )
}

// ---------------------------------------------------------------- revisar
export interface Revision { partes: number; colores: { archivo: string; nombre: string; colores: number }[]; huecos: { nombre: string; usadoEn: string[] }[]; problemas: { nombre: string; archivo: string; que: string[] }[]; conServidor: boolean; reglas: Resumen['reglas']; pagina: boolean }
export function Revisar({ a, d: dado }: { a: Resumen; d?: Cargable<Revision> }) {
  const propio = useDatos<Revision>(dado ? null : `/apps/${a.id}/revision`)
  const d = dado ?? propio
  const pedirle = usePedirle()
  return (
    <Cargada d={d}>
      {(r) => {
        const max = Math.max(1, ...r.colores.map((c) => c.colores))
        const suma = r.colores.reduce((s, c) => s + c.colores, 0)
        return (
          <>
            <div className="flex flex-wrap gap-4">
              <Numero titulo="Partes" valor={r.partes} />
              <Numero titulo="Por mejorar" valor={r.problemas.length} nota={r.problemas.length === 1 ? 'lugar' : 'lugares'} />
              <Numero titulo="Colores sueltos" valor={suma} />
              {r.reglas && <Numero titulo="Pruebas pasadas" valor={r.reglas.cumple} nota={`de ${r.reglas.total}`} />}
            </div>
            <div className="flex flex-wrap items-start gap-5">
              <Caja className="flex-[3_1_440px]">
                <Cabeza nota={r.colores.length ? `en ${r.colores.length} ${r.colores.length === 1 ? 'lugar' : 'lugares'}` : undefined} der={r.colores.length > 0 && <Button variant="primary" onClick={() => pedirle(`Junta los colores sueltos en un solo lugar para poder cambiarlos de una vez, sin que cambie cómo se ve nada. Están en: ${r.colores.slice(0, 12).map((c) => c.archivo).join(', ')}.`)}><Pencil /> Pedir que los junte</Button>}>
                  Colores sueltos
                </Cabeza>
                <p className="px-5 pt-4 pb-1 text-muted-foreground">{r.colores.length ? 'Si un día cambias el color de tu marca, habría que cambiarlo en cada lugar. Juntos, se cambian una sola vez.' : 'Tus colores ya están juntos en un solo lugar.'}</p>
                <div className="mt-3 border-t" />
                <Lista>
                  {r.colores.slice(0, 12).map((c) => (
                    <li key={c.archivo} className="flex items-center gap-4 px-5 py-3" title={c.archivo}>
                      <span className="min-w-0 flex-1 truncate font-medium">{c.nombre}</span>
                      <Barra parte={(c.colores / max) * 100} className="max-w-32" />
                      <span className="w-20 text-right text-sm text-muted-foreground tabular-nums">{c.colores} colores</span>
                    </li>
                  ))}
                </Lista>
              </Caja>
              <div className="flex min-w-0 flex-[2_1_280px] flex-col gap-5">
                <Caja>
                  <Cabeza>Qué es</Cabeza>
                  <Lista>
                    <Renglon titulo={r.pagina ? 'Una página' : 'Una app web'} detalle="Se ve en computador, tablet y celular" />
                    <Renglon titulo={r.conServidor ? 'Guarda datos' : 'No guarda datos'} detalle={r.conServidor ? 'Cuentas y lo que la gente hace en ella' : 'Solo muestra información'} />
                  </Lista>
                </Caja>
                {!!r.problemas.length && (
                  <Caja>
                    <Cabeza nota={r.problemas.length}>Conviene ordenar</Cabeza>
                    <Lista>
                      {r.problemas.slice(0, 8).map((p) => (
                        <Renglon key={p.archivo} titulo={p.nombre} detalle={p.que.join('. ')} />
                      ))}
                    </Lista>
                  </Caja>
                )}
              </div>
            </div>
          </>
        )
      }}
    </Cargada>
  )
}

// ---------------------------------------------------------------- qué agregar
export interface Agregar { faltan: { nombre: string; pieza: { id: string; titulo: string; libreria: string } | null }[]; tienes: string[]; grandes: [string, string][]; aMano: unknown[] }
export function AgregarLe({ a, d: dado }: { a: Resumen; d?: Cargable<Agregar> }) {
  const propio = useDatos<Agregar>(dado ? null : `/apps/${a.id}/agregar`)
  const d = dado ?? propio
  const [q, setQ] = useState('')
  const pedirle = usePedirle()
  const ir = useNavigate()
  return (
    <Cargada d={d}>
      {(x) => (
        <>
          {!!x.grandes.length && <p className="text-muted-foreground">Comparé con {x.grandes.slice(0, 3).map(([n]) => n).join(', ')}.</p>}
          {x.faltan.length ? (
            <div className="grid gap-5 md:grid-cols-2">
              {x.faltan.map((f) => {
                const [lib, nombre] = f.pieza?.id.split('/') ?? []
                return (
                  <Caja key={f.nombre} className="flex flex-col p-5">
                    <h2 className="text-base font-semibold">{f.nombre}</h2>
                    <div className="mt-3 flex flex-1 items-center gap-4 rounded-lg border bg-fondo p-3">
                      <span className="grid h-24 w-36 shrink-0 place-items-center overflow-hidden rounded-md border bg-card text-enlace">
                        {f.pieza && !sinFoto.has(f.pieza.id) ? <img src={`${import.meta.env.BASE_URL}thumbs/${lib}/${nombre}.webp`} alt="" loading="lazy" className="size-full object-cover" /> : <Sparkles className="size-5" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold break-words">{f.pieza?.titulo ?? 'Se hace a tu medida'}</span>
                        <span className="block text-sm text-muted-foreground">{f.pieza ? 'Una pieza que puede servir de punto de partida' : 'Te la muestro antes de que la aceptes'}</span>
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button size="md" variant="primary" onClick={() => pedirle(`Agrega esto a mi app: ${f.nombre}.${f.pieza ? ` Puedes partir de la pieza ${f.pieza.id}.` : ''} Que se vea como el resto y no quites nada.`)}>
                        Pedirlo
                      </Button>
                      {f.pieza && (
                        <Link to="/book/$lib/$name" params={{ lib: lib!, name: nombre! }} className={btn({ variant: 'ghost', size: 'md' })}>
                          <Eye /> Ver la pieza
                        </Link>
                      )}
                    </div>
                  </Caja>
                )
              })}
            </div>
          ) : (
            <Dicho tono="azul" titulo={x.grandes.length ? 'No le falta nada de lo habitual' : 'No tengo con qué compararla'}>{x.grandes.length ? 'Tiene todo lo que reviso en las apps grandes de su tipo.' : 'De este tipo de app todavía no conozco las funciones habituales. Dime tú qué te gustaría.'}</Dicho>
          )}
          <Caja className="p-4">
            <form
              className="flex flex-wrap gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                void ir({ to: '/book', search: { q: q.trim() || undefined } })
              }}
            >
              <label htmlFor="otra" className="sr-only">Qué te gustaría agregar</label>
              <input id="otra" className={cn(entrada, 'flex-[1_1_240px]')} value={q} onChange={(e) => setQ(e.target.value)} placeholder="O dime qué te gustaría agregar" />
              <Button type="submit" size="md" className="h-auto min-h-11"><Search /> Buscar piezas</Button>
              <Button size="md" variant="primary" className="h-auto min-h-11" disabled={!q.trim()} onClick={() => pedirle(`Agrega esto a mi app: ${q.trim()}`)}>Pedirlo</Button>
            </form>
          </Caja>
          {!!x.tienes.length && (
            <Caja>
              <Cabeza nota={`${x.tienes.length} de ${x.tienes.length + x.faltan.length} funciones habituales`}>Ya lo tienes</Cabeza>
              <ul className="grid gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
                {x.tienes.map((t) => (
                  <li key={t} className="flex items-center gap-3"><Punto />{t}</li>
                ))}
              </ul>
            </Caja>
          )}
          <p className="text-sm text-muted-foreground">Es una pista: quizás ya tengas alguna con otro nombre.</p>
        </>
      )}
    </Cargada>
  )
}

// ---------------------------------------------------------------- mapa
interface Pieza { nombre: string; tipo: 'base' | 'adentro' | 'pagina' | 'prueba' | 'falta'; detalle: string }
const TIPO: Record<Pieza['tipo'], [string, Tono]> = { base: ['Lo que pone Puzel', 1], adentro: ['Por dentro', 2], pagina: ['Páginas', 3], prueba: ['Pruebas', 5], falta: ['Podrías agregar', 'falta'] }
export const MapaPage = () => <Marco p={{ titulo: (a) => `Mapa de piezas de ${a.nombre}`, bajada: 'Cada pieza es una parte de tu app. Las punteadas son ideas que podrías agregar.' }} ver={(a) => <Mapa a={a} />} />
function Mapa({ a }: { a: Resumen }) {
  const d = useDatos<{ piezas: Pieza[] }>(`/apps/${a.id}/mapa`)
  const [i, setI] = useState(0)
  const pedirle = usePedirle()
  const notas = useNotasDe(a.id)
  // desde «Notas»: queda elegida la pieza de la nota
  useEffect(() => {
    const n = d.datos && tomarIr(IR.mapa)
    const j = n ? d.datos!.piezas.findIndex((x) => x.nombre === n) : -1
    if (j >= 0) setI(j)
  }, [d.datos])
  return (
    <Cargada d={d}>
      {({ piezas }) => {
        const p = piezas[i]!
        const tienes = piezas.filter((x) => x.tipo !== 'falta').length
        return (
          <div className="flex flex-wrap items-start gap-5">
            <section className="min-w-0 flex-[3_1_460px] rounded-xl border bg-fondo">
              <Cabeza nota={tienes < piezas.length ? `y ${piezas.length - tienes} ideas` : undefined}>{tienes} piezas puestas</Cabeza>
              <div className="p-5 sm:p-7">
                <Tablero etiqueta="Partes de tu app" cols={5} alto={0.68} semilla={9} piezas={piezas.map((x, j) => ({ nombre: <>{x.nombre}<Puntito n={pendientes(notas, (l) => l.tipo === 'pieza' && l.nombre === x.nombre)} /></>, titulo: x.nombre, tono: TIPO[x.tipo][1], activa: j === i, alElegir: () => setI(j) }))} />
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 border-t px-5 py-3.5 text-sm text-muted-foreground" aria-label="Qué significa cada color">
                {Object.values(TIPO).map(([t, c]) => (
                  <li key={t} className="flex items-center gap-2"><span className={cn('size-3 rounded-[3px]', c === 'falta' && 'border border-dashed border-ring')} style={c === 'falta' ? undefined : { background: `var(--color-pz${c})` }} />{t}</li>
                ))}
              </ul>
            </section>
            <Caja className="flex-[1_1_260px]">
              <Cabeza>{p.nombre}</Cabeza>
              <div className="space-y-4 px-5 py-4" aria-live="polite">
                <p>{p.detalle}</p>
                {p.tipo === 'falta' ? (
                  <Button size="md" variant="primary" onClick={() => pedirle(`Agrega esto a mi app: ${p.nombre}. Que se vea como el resto y no quites nada.`)}>Pedirla</Button>
                ) : p.tipo === 'prueba' ? (
                  <Link to="/mi/revisar" search={{ pestana: 'pruebas' }} className={btn({ size: 'md' })}>Ver las pruebas</Link>
                ) : (
                  <Button size="md" onClick={() => pedirle(`En la parte de ${p.nombre.toLowerCase()}, quiero `)}><Pencil /> Cambiarla</Button>
                )}
                <Anotar app={a.id} ligada={{ tipo: 'pieza', nombre: p.nombre }} className={btn({ size: 'md', variant: 'ghost' })} />
                {pendientes(notas, (l) => l.tipo === 'pieza' && l.nombre === p.nombre) > 0 && <Link to="/notas" className="block text-sm text-enlace hover:underline">Ver sus notas pendientes ({pendientes(notas, (l) => l.tipo === 'pieza' && l.nombre === p.nombre)})</Link>}
              </div>
            </Caja>
          </div>
        )
      }}
    </Cargada>
  )
}

// ---------------------------------------------------------------- pruebas
export interface Prueba { n: number; regla: string; estado: string; detalle: string; ejemplo?: { repo: string; url: string } }
export const GRUPO: Record<string, string> = { api: 'Datos que entran y salen', aprendizaje: 'Cursos', archivos: 'Archivos', ataques: 'Ataques', celular: 'Celular', chat: 'Conversaciones', contabilidad: 'Cuentas y plata', contenido: 'Publicaciones', cuentas: 'Cuentas', datos: 'Datos', delivery: 'Repartos', experiencia: 'Fácil de usar', externos: 'Otros servicios', ia: 'Inteligencia artificial', juego: 'Juego', operacion: 'Que siga andando', pagos: 'Pagos', permisos: 'Permisos', privacidad: 'Privacidad', reservas: 'Reservas', salud: 'Salud', secretos: 'Claves secretas', suscripciones: 'Cobros cada mes', tareas: 'Tareas que corren solas', tienda: 'Tienda', velocidad: 'Velocidad', video: 'Video' }
type Cual = 'todas' | 'mal' | 'aparte'
export function Repetir({ a }: { a: Resumen }) {
  const ir = useNavigate()
  const [error, setError] = useState('')
  const probar = () => pedir(`/apps/${a.id}/revisar`, {}).then(() => ir({ to: '/mi' }), (e) => setError(textoDe(e)))
  return (
    <>
      <Button variant="primary" size="md" disabled={andando(a.fase)} onClick={() => void probar()}><RefreshCw /> Probar de nuevo</Button>
      {error && <span role="alert" className="basis-full text-sm text-destructive">{error}</span>}
    </>
  )
}
export type DatosPruebas = { reglas: Resumen['reglas']; grupos: { grupo: string; lista: Prueba[] }[] }
export function Pruebas({ a, d: dado }: { a: Resumen; d?: Cargable<DatosPruebas> }) {
  const propio = useDatos<DatosPruebas>(dado ? null : `/apps/${a.id}/pruebas`)
  const d = dado ?? propio
  const [g, setG] = useState('')
  const [cual, setCual] = useState<Cual>('todas')
  return (
    <Cargada d={d}>
      {({ reglas, grupos }) => {
        if (!reglas || !grupos.length) return <Dicho tono="azul" titulo={a.tipo === 'pagina' ? 'Esta página no necesita pruebas' : 'Todavía no la pruebo'}>{a.tipo === 'pagina' ? 'Solo muestra información: no tiene cuentas, pagos ni datos que cuidar.' : 'Las pruebas se hacen al terminar de armarla.'}</Dicho>
        const actual = grupos.find((x) => x.grupo === g) ?? grupos[0]!
        const mal = (p: Prueba) => p.estado === 'falta'
        const aparte = (p: Prueba) => p.estado !== 'cumple' && !mal(p)
        const ver = actual.lista.filter((p) => (cual === 'mal' ? mal(p) : cual === 'aparte' ? aparte(p) : true))
        return (
          <>
            <section className="flex flex-wrap items-center gap-x-10 gap-y-5 rounded-xl border bg-fondo p-6">
              <p>
                <span className="block text-5xl font-semibold tabular-nums">{reglas.cumple}</span>
                <span className="text-muted-foreground">de {reglas.total} pasadas</span>
              </p>
              <div className="min-w-0 flex-[1_1_320px]"><Muro hechas={reglas.cumple} total={reglas.total} /></div>
            </section>
            <div className="flex flex-wrap items-start gap-5">
              <Caja className="flex-[1_1_220px] p-2 max-md:hidden">
                <ul>
                  {grupos.map((x) => {
                    const ok = x.lista.every((p) => p.estado === 'cumple')
                    return (
                      <li key={x.grupo}>
                        <button type="button" onClick={() => setG(x.grupo)} aria-pressed={x === actual} className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', x === actual && 'bg-accent')}>
                          <span className="min-w-0 flex-1 truncate">{GRUPO[x.grupo] ?? x.grupo}</span>
                          {ok ? <Check className="size-4 text-enlace" aria-label="Todas pasadas" /> : <span className="text-sm text-muted-foreground tabular-nums">{x.lista.filter((p) => p.estado === 'cumple').length} de {x.lista.length}</span>}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </Caja>
              <Caja className="flex-[3_1_440px]">
                <Cabeza der={<Pestanas etiqueta="Cuáles ver" valor={cual} alCambiar={setCual} opciones={[['todas', 'Todas'], ['mal', 'Fallan'], ['aparte', 'Sin probar']]} />}>{GRUPO[actual.grupo] ?? actual.grupo}</Cabeza>
                <div className="border-b p-3 md:hidden">
                  <Selector etiqueta="Tema" estilo="campo" tamano="grande" className="w-full" valor={actual.grupo} onCambio={setG} opciones={grupos.map((x) => ({ valor: x.grupo, texto: GRUPO[x.grupo] ?? x.grupo }))} />
                </div>
                {ver.length ? (
                  <Lista>
                    {ver.map((p) => (
                      <Renglon key={p.n} antes={<Punto estado={p.estado === 'cumple' ? 'listo' : mal(p) ? 'mal' : 'falta'} />} titulo={<span className="font-medium">{p.regla}</span>} detalle={p.detalle}>
                        {p.ejemplo && <a href={p.ejemplo.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-enlace hover:underline">Así lo hace {p.ejemplo.repo.split('/')[1]} <ArrowUpRight className="size-3.5" /></a>}
                      </Renglon>
                    ))}
                  </Lista>
                ) : (
                  <p className="px-5 py-6 text-muted-foreground">{cual === 'mal' ? 'Aquí no falla ninguna.' : 'Aquí no queda ninguna sin probar.'}</p>
                )}
              </Caja>
            </div>
          </>
        )
      }}
    </Cargada>
  )
}

// ---------------------------------------------------------------- guardar copia
interface Copias { copia: { cuenta: string; repo: string; url: string; publica: boolean; cuando: string } | null; cuentas: { usuario: string; activa: boolean }[] | null; nombre: string }
export const CopiaPage = () => <Marco p={{ titulo: () => 'Guardar una copia segura', bajada: 'Para no perder tu app si le pasa algo a tu computador.' }} ver={(a) => <Copia a={a} />} />
function Copia({ a }: { a: Resumen }) {
  const d = useDatos<Copias>(`/apps/${a.id}/copia`)
  return (
    <div className="flex flex-wrap items-start gap-5">
      <div className="min-w-0 flex-[3_1_400px]"><Cargada d={d}>{(c) => <Guardar key={c.copia?.cuando ?? ''} a={a} c={c} alGuardar={d.otraVez} />}</Cargada></div>
      <div className="flex min-w-0 flex-[2_1_280px] flex-col gap-5">
        <Caja>
          <Cabeza der={<LogoDe nombre="GitHub" />}>¿Qué es GitHub?</Cabeza>
          <p className="px-5 py-4 text-muted-foreground">Es como una caja fuerte en internet para tu app. Es gratis, y es la que usa la mayoría de la gente que hace apps.</p>
        </Caja>
        <Caja>
          <Cabeza>Qué se guarda</Cabeza>
          <Lista>
            <Renglon antes={<Punto />} titulo="Tu app completa" detalle="Páginas, textos y todo lo que hicimos" />
            <Renglon antes={<Lock className="size-5 text-aviso" aria-hidden />} titulo="Tus claves no" detalle="Se quedan solo en tu computador" />
            <Renglon antes={<Lock className="size-5 text-aviso" aria-hidden />} titulo="Los datos de tu gente tampoco" detalle="No salen de donde están" />
          </Lista>
        </Caja>
      </div>
    </div>
  )
}
function Guardar({ a, c, alGuardar }: { a: Resumen; c: Copias; alGuardar: () => void }) {
  // sin elegir una cuenta no se guarda: hay gente con más de una, y equivocarse publica en el lugar que no era
  const [usuario, setUsuario] = useState(c.copia?.cuenta ?? (c.cuentas?.length === 1 ? c.cuentas[0]!.usuario : ''))
  const [nombre, setNombre] = useState(c.copia?.repo.split('/')[1] ?? c.nombre)
  const [publica, setPublica] = useState(false)
  const [seguro, setSeguro] = useState(false)
  const [estado, setEstado] = useState<'' | 'guardando' | string>('')
  const { cargar } = useMia()
  if (!c.cuentas) return (
    <Dicho tono="azul" titulo="Primero entra a tu cuenta de GitHub" der={<a className={btn({ size: 'md' })} href="https://cli.github.com" target="_blank" rel="noreferrer">Bajar el programa <ArrowUpRight /></a>}>
      Instala el programa «GitHub CLI», abre una terminal, escribe <strong className="select-all">gh auth login</strong> y sigue los pasos. Después vuelve aquí.
    </Dicho>
  )
  const guardar = async () => {
    setEstado('guardando')
    try {
      await pedir(`/apps/${a.id}/copia`, { usuario, nombre, publica: !c.copia && publica, confirmo: true })
      setEstado('')
      alGuardar()
      void cargar()
    } catch (e) {
      setEstado(textoDe(e))
    }
  }
  const guardando = estado === 'guardando'
  return (
    <Caja className="space-y-5 p-5">
      {c.copia && (
        <div className="flex flex-wrap items-center gap-3">
          <Punto />
          <p className="min-w-0 flex-1">
            <span className="font-semibold">Guardada en {c.copia.cuenta}</span>
            <span className="block text-sm text-muted-foreground">{c.copia.publica ? 'La puede ver cualquier persona' : 'Solo la ves tú'} · {new Intl.DateTimeFormat('es', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(c.copia.cuando))}</span>
          </p>
          <a href={c.copia.url} target="_blank" rel="noreferrer" className={btn({ size: 'md' })}>Verla <ArrowUpRight /></a>
        </div>
      )}
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (seguro) void guardar()
          else setSeguro(true)
        }}
      >
        {!c.copia && (
          <>
            <fieldset>
              <legend className="font-semibold">¿En qué cuenta la guardo?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {c.cuentas.map((x) => (
                  <label key={x.usuario} className={cn('relative flex cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring', usuario === x.usuario ? 'border-ring bg-accent' : 'border-input')}>
                    <input type="radio" name="cuenta" className="sr-only" checked={usuario === x.usuario} onChange={() => (setUsuario(x.usuario), setSeguro(false))} />
                    <span className="grid size-7 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground" aria-hidden>{x.usuario[0]!.toUpperCase()}</span>
                    {x.usuario}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="repo" className="font-semibold">¿Qué nombre le ponemos?</label>
              <input id="repo" required className={cn(entrada, 'mt-2')} maxLength={100} value={nombre} onChange={(e) => (setNombre(e.target.value), setSeguro(false))} />
            </div>
            <fieldset>
              <legend className="font-semibold">¿Quién la puede ver?</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {([[false, Lock, 'Solo yo', 'Nadie más la ve. Es lo recomendado.'], [true, Eye, 'Cualquier persona', 'Todo el mundo puede ver cómo está hecha.']] as const).map(([v, I, t, s]) => (
                  <label key={t} className={cn('relative flex cursor-pointer gap-3 rounded-lg border px-4 py-3 has-focus-visible:ring-2 has-focus-visible:ring-ring', publica === v ? 'border-ring bg-accent' : 'border-input')}>
                    <input type="radio" name="quien-ve" className="sr-only" checked={publica === v} onChange={() => (setPublica(v), setSeguro(false))} />
                    <I className="mt-0.5 size-5 shrink-0 text-enlace" aria-hidden />
                    <span><span className="block font-semibold">{t}</span><span className="block text-sm text-muted-foreground">{s}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}
        {estado && !guardando && <Dicho>{estado}</Dicho>}
        {seguro && <Dicho tono={publica && !c.copia ? 'aviso' : 'azul'}>Voy a guardarla en <strong>{usuario}/{nombre}</strong>, y {(c.copia ? c.copia.publica : publica) ? <strong>la podrá ver cualquier persona</strong> : 'solo la verás tú'}. ¿Está bien?</Dicho>}
        <div className="flex gap-3">
          {seguro && <Button size="lg" disabled={guardando} onClick={() => setSeguro(false)}>No, corregir</Button>}
          <Button type="submit" variant="primary" size="lg" className="flex-1" disabled={!usuario || !nombre.trim() || guardando}>{guardando ? 'Guardando…' : seguro ? 'Sí, guardarla' : c.copia ? 'Guardar los últimos cambios' : 'Guardar mi copia'}</Button>
        </div>
      </form>
    </Caja>
  )
}

// ---------------------------------------------------------------- publicar
interface Publicar { lista: boolean; avisos: string[]; opciones: { nombre: string; precios: number[]; nota: string; url: string }[]; revisado: string; pasos: { titulo: string; detalle: string }[] }
const US = (n: number) => `US$${n % 1 ? n.toFixed(2) : n}`
/** En «Terminar»: `pendientes` (lo que queda del tramo 1) va en el mismo aviso, y su botón lleva a ese tramo. */
export function Publica({ a, pendientes = 0, alVerFalta }: { a: Resumen; pendientes?: number; alVerFalta?: () => void }) {
  const d = useDatos<Publicar>(`/apps/${a.id}/publicar`)
  const [elegida, setElegida] = useState(0)
  return (
    <Cargada d={d}>
      {(x) => (
        <>
          {(!!x.avisos.length || pendientes > 0) && (
            <Dicho tono="aviso" titulo="Antes de publicarla" der={alVerFalta ? <Button size="md" onClick={alVerFalta}>Ver lo obligatorio</Button> : <Link to="/mi/terminar" search={{ pestana: 'obligatorio' }} className={btn({ size: 'md' })}>Ver qué falta</Link>}>
              {pendientes > 0 && `Todavía ${pendientes === 1 ? 'falta una cosa' : `faltan ${pendientes} cosas`} de lo obligatorio. `}{x.avisos.join(' ')}
            </Dicho>
          )}
          <div role="radiogroup" aria-label="Dónde puede vivir" className="grid gap-4 md:grid-cols-3">
            {x.opciones.slice(0, 3).map((o, i) => (
              <label key={o.nombre} className={cn('relative cursor-pointer rounded-xl border bg-card px-5 py-4 has-focus-visible:ring-2 has-focus-visible:ring-ring', i === elegida && 'border-ring ring-1 ring-ring')}>
                <input type="radio" name="lugar" className="sr-only" checked={i === elegida} onChange={() => setElegida(i)} />
                <span className="flex items-start gap-3 font-semibold">
                  <LogoDe nombre={o.nombre} />
                  <span className="min-w-0 flex-1 pt-0.5">{o.nombre}</span>
                  {i === elegida && <Check className="size-5 shrink-0 text-enlace" />}
                </span>
                <span className="mt-2 block text-sm text-muted-foreground">{o.nota}</span>
                <span className="mt-3.5 grid grid-cols-3 gap-x-3">
                  {['al partir', '25 mil visitas', '250 mil'].map((t, j) => (
                    <span key={t}><span className="block text-lg font-semibold tabular-nums">{US(o.precios[j] ?? 0)}</span><span className="block text-[13px] text-muted-foreground">{t}</span></span>
                  ))}
                </span>
              </label>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">Precios aproximados al mes, revisados el {new Intl.DateTimeFormat('es', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(x.revisado))}. Pueden cambiar: míralos antes de pagar en <a className="text-enlace underline underline-offset-2" href={x.opciones[elegida]?.url} target="_blank" rel="noreferrer">el sitio de {x.opciones[elegida]?.nombre}</a>.</p>
          <Caja>
            <Cabeza nota={x.pasos.length}>Los pasos</Cabeza>
            <ol className="divide-y">
              {x.pasos.map((p, i) => (
                <li key={p.titulo} className="flex gap-4 px-5 py-4">
                  <span className="grid size-7 shrink-0 place-items-center rounded-[7px] border border-input text-sm font-semibold tabular-nums">{i + 1}</span>
                  <div className="min-w-0"><p className="font-semibold">{p.titulo}</p><p className="break-words text-muted-foreground">{p.detalle}</p></div>
                </li>
              ))}
            </ol>
          </Caja>
        </>
      )}
    </Cargada>
  )
}
