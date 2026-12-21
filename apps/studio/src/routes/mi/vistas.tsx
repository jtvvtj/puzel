/**
 * Las dos vistas que juntan páginas: «Revisar tu app» (Revisar + Pruebas + Reglas para cualquier programa + Código
 * limpio, y de dónde salen las reglas) y «Terminar tu app» (Qué falta + Qué agregar + Publicar). La pestaña va en la
 * dirección (?pestana=), así las páginas viejas llevan directo a la que corresponde.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { ArrowUpRight, RefreshCw, Search } from '@/components/icons'
import { Cabeza, Caja, Dicho, ElegirApp, entrada, Espera, Hoja, Lista, Pestanas, Punto, Renglon, SinApp, useMiApp } from '@/components/piezas-ui'
import { Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { usePedirle } from '@/lib/pedirle'
import { andando, pedir, useDatos, type Resumen } from '@/lib/taller'
import { Limpio, type DatosLimpio } from '@/escritorio/Limpio'
import { Perfil, type DatosPerfil } from '@/escritorio/Perfil'
import { AgregarLe, Falta, GRUPO, Publica, Pruebas, Repetir, Revisar, type Agregar, type DatosFalta, type DatosPruebas, type Revision } from './paginas'

export type PestanaRevisar = 'urgente' | 'como' | 'pruebas' | 'reglas' | 'limpio' | 'fuentes'
export type PestanaTerminar = 'obligatorio' | 'opcional' | 'internet'

/** Lo común: cuál app, si ya está hecha. */
function ConApp({ titulo, para, children }: { titulo: string; para: string; children: (a: Resumen) => ReactNode }) {
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <Hoja titulo={titulo}><Dicho>{error}</Dicho></Hoja> : <SinApp para={para} />
  if (!app.hecha)
    return (
      <Hoja titulo={titulo} acciones={<ElegirApp />}>
        <Dicho tono="azul" titulo={andando(app.fase) ? 'Todavía la estoy haciendo' : 'Todavía no está hecha'}>Cuando termine, aquí verás todo.</Dicho>
      </Hoja>
    )
  return <div key={app.id} className="contents">{children(app)}</div>
}
function usePestana<T extends string>(desde: '/mi/revisar' | '/mi/terminar', validas: readonly T[], porOmision: T): [T, (p: T) => void] {
  const { pestana } = useSearch({ strict: false }) as { pestana?: string }
  const ir = useNavigate()
  const p = validas.includes(pestana as T) ? (pestana as T) : porOmision
  return [p, (x: T) => void ir({ to: desde, search: { pestana: x }, replace: true })]
}

/** Un cuadro de arriba: se toca y lleva a su pestaña. */
function Cuadro({ titulo, valor, nota, estado, activo, alTocar, controla }: { titulo: string; valor: ReactNode; nota?: ReactNode; estado?: 'listo' | 'falta' | 'mal' | 'ahora'; activo: boolean; alTocar: () => void; controla?: string }) {
  return (
    <button type="button" role="tab" aria-selected={activo} aria-controls={controla} onClick={alTocar} className={cn('flex min-w-0 flex-[1_1_190px] cursor-pointer items-start gap-3 rounded-xl border bg-card px-5 py-4 text-left hover:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', activo && 'border-ring ring-1 ring-ring')}>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-muted-foreground">{titulo}</span>
        <span className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-2xl font-semibold tracking-tight tabular-nums">
          {valor}
          {nota && <span className="text-sm font-normal tracking-normal text-muted-foreground">{nota}</span>}
        </span>
      </span>
      {estado && <Punto estado={estado} />}
    </button>
  )
}

// ---------------------------------------------------------------- revisar tu app
const DE_PUZEL = ['urgente', 'como', 'pruebas', 'reglas', 'limpio', 'fuentes'] as const
const DE_CARPETA = ['urgente', 'reglas', 'limpio', 'fuentes'] as const
/** Las que importan más: ataques, claves, permisos, plata y datos de la gente. */
const DELICADO = new Set(['ataques', 'secretos', 'permisos', 'pagos', 'privacidad', 'cuentas', 'contabilidad', 'suscripciones'])
interface Urgente { clave: string; peso: number; titulo: string; detalle: string; pestana: PestanaRevisar; donde: string; pedido: string }

export const RevisarTuAppPage = () => <ConApp titulo="Revisar tu app" para="Cuando tengas una, aquí verás cómo está y qué conviene arreglar.">{(a) => <RevisarTodo a={a} />}</ConApp>
function RevisarTodo({ a }: { a: Resumen }) {
  const deCarpeta = !!a.abierta
  const [pestana, ponerPestana] = usePestana<PestanaRevisar>('/mi/revisar', deCarpeta ? DE_CARPETA : DE_PUZEL, 'urgente')
  const rev = useDatos<Revision>(deCarpeta ? null : `/apps/${a.id}/revision`)
  const pru = useDatos<DatosPruebas>(deCarpeta ? null : `/apps/${a.id}/pruebas`)
  const per = useDatos<DatosPerfil>(`/apps/${a.id}/perfil`)
  const lim = useDatos<DatosLimpio>(`/apps/${a.id}/limpio`)
  const [vez, setVez] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  const pedirle = usePedirle()

  const otraVez = () => (rev.otraVez(), pru.otraVez(), per.otraVez(), lim.otraVez(), setVez((n) => n + 1))
  // las pruebas de uso (las que encienden la app) tienen su propio botón: tardan y llevan a «Tu app»
  const todo = async () => {
    setOcupado(true)
    await Promise.allSettled([pedir(`/apps/${a.id}/perfil`, {}), lim.datos?.modo !== 'apagado' ? pedir(`/apps/${a.id}/limpio`, {}) : null])
    setOcupado(false)
    otraVez()
  }

  // los números de cada cuadro
  const perfil = per.datos?.resultado
  const reglas = perfil ? perfil.secciones.reduce((s, x) => ({ cumple: s.cumple + x.puntaje.cumple, total: s.total + x.puntaje.total }), { cumple: 0, total: 0 }) : null
  const limpio = lim.datos?.resultado
  const porOrdenar = rev.datos ? rev.datos.problemas.length + (rev.datos.colores.length ? 1 : 0) : null
  const pr = pru.datos?.reglas

  const urgentes = useMemo(() => {
    const u: Urgente[] = []
    for (const g of pru.datos?.grupos ?? [])
      for (const p of g.lista)
        if (p.estado === 'falta') u.push({ clave: `p${p.n}`, peso: 100 + (DELICADO.has(g.grupo) ? 30 : 0), titulo: p.regla, detalle: p.detalle, pestana: 'pruebas', donde: `Pruebas · ${GRUPO[g.grupo] ?? g.grupo}`, pedido: `Arregla esto en mi app: ${p.regla}. ${p.detalle} Que no cambie nada más.` })
    for (const s of perfil?.secciones ?? [])
      for (const r of s.reglas)
        if (r.estado === 'falta') u.push({ clave: `r${s.id}${r.id}`, peso: 90 + (/clave|secret|falla|vulner/i.test(r.regla) ? 30 : 0), titulo: r.regla, detalle: r.detalle, pestana: 'reglas', donde: s.titulo, pedido: `Arregla esto en mi app: ${r.regla}. ${r.detalle}${r.donde?.length ? ` Dónde: ${r.donde.slice(0, 6).join(', ')}.` : ''} Que no cambie lo que hace.` })
    for (const r of limpio?.reglas ?? [])
      if (r.estado === 'falta') u.push({ clave: `l${r.id}`, peso: 50 + Math.min(r.problemas, 30), titulo: r.regla, detalle: `${r.problemas} ${r.problemas === 1 ? 'lugar' : 'lugares'} del código`, pestana: 'limpio', donde: 'Código limpio', pedido: `Ordena el código de mi app para cumplir esta regla: ${r.regla}. Hay ${r.problemas} lugares. Que no cambie lo que hace.` })
    for (const p of rev.datos?.problemas ?? []) u.push({ clave: `o${p.archivo}`, peso: 40, titulo: `Conviene ordenar ${p.nombre}`, detalle: p.que.join('. '), pestana: 'como', donde: 'Cómo está hecha', pedido: `Ordena ${p.nombre} (${p.archivo}): ${p.que.join('. ')}. Que no cambie cómo se ve ni lo que hace.` })
    if (rev.datos?.colores.length) u.push({ clave: 'colores', peso: 30, titulo: 'Colores sueltos', detalle: `En ${rev.datos.colores.length} lugares. Juntos, se cambian una sola vez.`, pestana: 'como', donde: 'Cómo está hecha', pedido: `Junta los colores sueltos en un solo lugar, sin que cambie cómo se ve nada. Están en: ${rev.datos.colores.slice(0, 12).map((c) => c.archivo).join(', ')}.` })
    return u.sort((x, y) => y.peso - x.peso)
  }, [pru.datos, perfil, limpio, rev.datos])
  const cargando = (!deCarpeta && (!rev.datos || !pru.datos) && !rev.error && !pru.error) || (!per.datos && !per.error) || (!lim.datos && !lim.error)

  const PANEL = 'revisar-detalle'
  const cuadros: [PestanaRevisar, ReactNode][] = []
  if (!deCarpeta) {
    cuadros.push(['como', <Cuadro key="como" titulo="Cómo está hecha" valor={porOrdenar ?? '…'} nota={porOrdenar == null ? undefined : porOrdenar === 1 ? 'cosa por ordenar' : 'cosas por ordenar'} estado={porOrdenar == null ? undefined : porOrdenar ? 'falta' : 'listo'} activo={pestana === 'como'} alTocar={() => ponerPestana('como')} controla={PANEL} />])
    cuadros.push(['pruebas', <Cuadro key="pruebas" titulo="Pruebas de uso" valor={pr?.total ? pr.cumple : a.tipo === 'pagina' ? 'No necesita' : pru.datos || pru.error ? 'Sin probar' : '…'} nota={pr?.total ? `de ${pr.total} pasadas` : undefined} estado={pr?.total ? (pr.cumple === pr.total ? 'listo' : 'mal') : undefined} activo={pestana === 'pruebas'} alTocar={() => ponerPestana('pruebas')} controla={PANEL} />])
  }
  cuadros.push(['reglas', <Cuadro key="reglas" titulo="Reglas para cualquier programa" valor={reglas ? reglas.cumple : per.datos ? 'Sin revisar' : '…'} nota={reglas ? `de ${reglas.total} cumplidas` : undefined} estado={reglas ? (reglas.cumple === reglas.total ? 'listo' : 'mal') : undefined} activo={pestana === 'reglas'} alTocar={() => ponerPestana('reglas')} controla={PANEL} />])
  cuadros.push(['limpio', <Cuadro key="limpio" titulo="Código limpio" valor={limpio ? limpio.puntaje.cumple : lim.datos?.modo === 'apagado' ? 'Apagado' : lim.datos ? 'Sin revisar' : '…'} nota={limpio ? `de ${limpio.puntaje.total} cumplidas` : undefined} estado={limpio ? (limpio.puntaje.cumple === limpio.puntaje.total ? 'listo' : 'falta') : undefined} activo={pestana === 'limpio'} alTocar={() => ponerPestana('limpio')} controla={PANEL} />])

  const opciones: [PestanaRevisar, string][] = [['urgente', 'Todo lo encontrado'], ...(deCarpeta ? [] : ([['como', 'Cómo está hecha'], ['pruebas', 'Pruebas de uso']] as [PestanaRevisar, string][])), ['reglas', 'Reglas para cualquier programa'], ['limpio', 'Código limpio'], ['fuentes', 'De dónde salen las reglas']]
  return (
    <Hoja
      titulo="Revisar tu app"
      bajada={deCarpeta ? 'Todas las revisiones de tu carpeta en un lugar. Mirar no cambia nada.' : 'Todas las revisiones en un lugar: si funciona bien, cómo está hecha y cómo está escrita. Mirar no cambia nada.'}
      acciones={<><ElegirApp /><Button variant="primary" size="md" disabled={ocupado} onClick={() => void todo()}><RefreshCw className={cn(ocupado && 'motion-safe:animate-spin')} /> {ocupado ? 'Revisando todo… (puede tardar unos minutos)' : 'Revisar todo de nuevo'}</Button></>}
    >
      <div role="tablist" aria-label="Cómo va cada revisión" className="flex flex-wrap gap-4">{cuadros.map(([, c]) => c)}</div>

      <Caja>
        <Cabeza nota={cargando ? 'Mirando…' : urgentes.length > 3 ? `las 3 primeras de ${urgentes.length}` : undefined}>Lo más urgente</Cabeza>
        {urgentes.length ? (
          <Lista>
            {urgentes.slice(0, 3).map((u, i) => (
              <Renglon key={u.clave} antes={<span className="grid size-7 shrink-0 place-items-center rounded-[7px] border border-input text-sm font-semibold tabular-nums">{i + 1}</span>} titulo={u.titulo} detalle={<>{u.donde} · {u.detalle}</>}>
                <span className="flex flex-wrap gap-2">
                  <Button size="md" variant={i === 0 ? 'primary' : 'outline'} onClick={() => pedirle(u.pedido)}>Pedir que lo arregle</Button>
                  <Button size="md" variant="ghost" onClick={() => ponerPestana(u.pestana)}>Ver</Button>
                </span>
              </Renglon>
            ))}
          </Lista>
        ) : (
          <p className="px-5 py-4 text-muted-foreground">{cargando ? 'Estoy juntando lo que encontró cada revisión…' : 'No encontré nada urgente. Si quieres estar segura, toca «Revisar todo de nuevo».'}</p>
        )}
      </Caja>

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-base font-semibold">El detalle</h2>
        <Pestanas etiqueta="Qué revisión ver" valor={pestana} alCambiar={ponerPestana} opciones={opciones} />
      </div>
      <div id={PANEL} role="tabpanel" aria-label={opciones.find(([v]) => v === pestana)?.[1]} className="flex flex-col gap-5">
        {pestana === 'urgente' && (
          urgentes.length > 3 ? (
            <Caja>
              <Cabeza nota={urgentes.length}>Todo lo que encontré, de lo más importante a lo menos</Cabeza>
              <Lista>{urgentes.slice(3, 40).map((u) => <Renglon key={u.clave} antes={<Punto estado="falta" />} titulo={u.titulo} detalle={<>{u.donde} · {u.detalle}</>}><Button size="md" variant="ghost" onClick={() => pedirle(u.pedido)}>Pedir que lo arregle</Button></Renglon>)}</Lista>
            </Caja>
          ) : <p className="text-muted-foreground">No hay nada más: lo que encontré ya está arriba, en «Lo más urgente». Elige una revisión para ver su detalle.</p>
        )}
        {pestana === 'como' && <Revisar key={vez} a={a} d={rev} />}
        {pestana === 'pruebas' && (
          <>
            {a.tipo !== 'pagina' && <div className="flex flex-wrap items-center gap-3"><Repetir a={a} /><span className="text-sm text-muted-foreground">Enciende tu app y la usa como mucha gente a la vez. Tarda unos minutos.</span></div>}
            <Pruebas key={`${vez}${a.fase}`} a={a} d={pru} />
          </>
        )}
        {pestana === 'reglas' && <Perfil key={vez} a={a} datos={per.datos ?? undefined} alCambiar={otraVez} />}
        {pestana === 'limpio' && <Limpio key={vez} a={a} datos={lim.datos ?? undefined} alCambiar={otraVez} />}
        {pestana === 'fuentes' && <Fuentes />}
      </div>
    </Hoja>
  )
}

// ---------------------------------------------------------------- de dónde salen las reglas
interface Fuente { nombre: string; url: string; para: string[]; perfiles: string[]; citas: number }
interface FuentesT { generado: string; enlaces: number; grupos: { id: string; titulo: string; explica: string; fuentes: Fuente[] }[] }
// data/reglas/fuentes.json (lo arma scripts/fuentes-reglas.py): se baja solo al abrir esta pestaña
const URL_FUENTES = Object.values(import.meta.glob<string>('../../../../../data/reglas/fuentes.json', { query: '?url', import: 'default', eager: true }))[0]
function Fuentes() {
  const [f, setF] = useState<FuentesT | null | 'mal'>(null)
  const [q, setQ] = useState('')
  const [todas, setTodas] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (!URL_FUENTES) return void setF('mal')
    fetch(URL_FUENTES).then((r) => (r.ok ? r.json() : Promise.reject(new Error()))).then(setF, () => setF('mal'))
  }, [])
  if (f === 'mal') return <Dicho>No pude abrir la lista de fuentes.</Dicho>
  if (!f) return <Espera>Abriendo la lista…</Espera>
  const n = q.trim().toLowerCase()
  const pasa = (x: Fuente) => !n || x.nombre.toLowerCase().includes(n) || x.para.some((p) => p.toLowerCase().includes(n)) || x.perfiles.some((p) => p.toLowerCase().includes(n))
  return (
    <>
      <p className="max-w-[80ch] text-muted-foreground">Cada regla de Puzel se apoya en normas conocidas, en cómo lo resuelven programas grandes de código abierto y en guías. Aquí están todas, con para qué regla sirvió cada una. Solo las citamos y enlazamos: son de sus autores.</p>
      <label className="flex max-w-xl items-center gap-2">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="sr-only">Buscar una fuente o una regla</span>
        <input type="search" className={entrada} placeholder="Buscar una fuente o una regla" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {f.grupos.map((g) => {
        const lista = g.fuentes.filter(pasa)
        const ver = todas.has(g.id) || n ? lista : lista.slice(0, 12)
        return (
          <Caja key={g.id}>
            <Cabeza nota={`${lista.length} ${lista.length === 1 ? 'fuente' : 'fuentes'}`}>{g.titulo}</Cabeza>
            <p className="px-5 pt-3 text-sm text-muted-foreground">{g.explica}</p>
            {lista.length ? (
              <Lista>
                {ver.map((x) => (
                  <Renglon key={x.url} titulo={<a href={x.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-enlace hover:underline">{x.nombre} <ArrowUpRight className="size-3.5" aria-hidden /></a>} detalle={<>{x.perfiles.join(', ')} · Sirvió para: {x.para.slice(0, 3).join('; ')}{x.para.length > 3 && `; y ${x.para.length - 3} más`}</>} />
                ))}
              </Lista>
            ) : <p className="px-5 py-4 text-muted-foreground">Ninguna coincide.</p>}
            {!n && lista.length > 12 && (
              <div className="border-t px-5 py-3"><Button variant="ghost" onClick={() => setTodas((s) => { const t = new Set(s); if (t.has(g.id)) t.delete(g.id); else t.add(g.id); return t })}>{todas.has(g.id) ? 'Ver menos' : `Ver las ${lista.length}`}</Button></div>
            )}
          </Caja>
        )
      })}
      <p className="text-sm text-muted-foreground">{f.enlaces} enlaces, juntados el {new Intl.DateTimeFormat('es', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(f.generado))}.</p>
    </>
  )
}

// ---------------------------------------------------------------- terminar tu app
const TRAMOS = ['obligatorio', 'opcional', 'internet'] as const
export const TerminarTuAppPage = () => <ConApp titulo="Terminar tu app" para="Cuando tengas una, aquí verás qué le falta para que la use otra gente.">{(a) => <Terminar a={a} />}</ConApp>
function Terminar({ a }: { a: Resumen }) {
  const [tramo, ponerTramo] = usePestana<PestanaTerminar>('/mi/terminar', TRAMOS, 'obligatorio')
  const falta = useDatos<DatosFalta>(`/apps/${a.id}/falta`)
  const agregar = useDatos<Agregar>(`/apps/${a.id}/agregar`)
  // lo que falta (como en el menú); «publicar» es el tramo 3, así que el aviso de ese tramo no la cuenta
  const pendientes = falta.datos ? falta.datos.pasos.filter((p) => !p.listo).length : null
  const antes = falta.datos ? falta.datos.pasos.filter((p) => !p.listo && p.id !== 'publicar').length : 0
  const ideas = agregar.datos?.faltan.length ?? null
  const PANEL = 'terminar-tramo'
  // una función y no un componente: así el cuadro no se vuelve a crear (ni pierde el foco) al cambiar de tramo
  const cuadro = (v: PestanaTerminar, n: number, titulo: string, valor: ReactNode, nota?: ReactNode, estado?: 'listo' | 'falta' | 'mal' | 'ahora') => (
    <Cuadro key={v} titulo={`${n} · ${titulo}`} valor={valor} nota={nota} estado={estado} activo={tramo === v} alTocar={() => ponerTramo(v)} controla={PANEL} />
  )
  return (
    <Hoja titulo={`Terminar ${a.nombre}`} bajada="Primero lo obligatorio para que la use otra gente; después, si quieres, lo que tienen las apps grandes; y al final, ponerla en internet." acciones={<ElegirApp />}>
      <div role="tablist" aria-label="Los tres tramos" className="flex flex-wrap gap-4">
        {cuadro('obligatorio', 1, 'Obligatorio', pendientes ?? '…', pendientes == null ? undefined : pendientes === 0 ? 'no falta nada' : pendientes === 1 ? 'cosa falta' : 'cosas faltan', pendientes == null ? undefined : pendientes ? 'ahora' : 'listo')}
        {cuadro('opcional', 2, 'Opcional', ideas ?? '…', ideas == null ? undefined : ideas === 1 ? 'idea' : 'ideas')}
        {cuadro('internet', 3, 'Ponerla en internet', !falta.datos ? '…' : antes ? 'Todavía no' : 'Lista', antes ? 'primero lo obligatorio' : 'cuando quieras', !falta.datos ? undefined : antes ? 'falta' : 'listo')}
      </div>
      <div id={PANEL} role="tabpanel" aria-label={{ obligatorio: 'Obligatorio', opcional: 'Opcional', internet: 'Ponerla en internet' }[tramo]} className="flex flex-col gap-5">
        {tramo === 'obligatorio' && <Falta a={a} d={falta} />}
        {tramo === 'opcional' && <AgregarLe a={a} d={agregar} />}
        {tramo === 'internet' && (
<Publica a={a} pendientes={antes} alVerFalta={() => ponerTramo('obligatorio')} />
        )}
      </div>
    </Hoja>
  )
}
