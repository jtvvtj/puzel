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
import { useT, locale } from '@/lib/idioma'
import { usePedirle } from '@/lib/pedirle'
import { andando, pedir, useDatos, type Resumen } from '@/lib/taller'
import { Limpio, type DatosLimpio } from '@/escritorio/Limpio'
import { Perfil, type DatosPerfil } from '@/escritorio/Perfil'
import { AgregarLe, Falta, GRUPO, Publica, Pruebas, Repetir, Revisar, SinTerminar, type Agregar, type DatosFalta, type DatosPruebas, type Revision } from './paginas'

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
        <SinTerminar app={app} />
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

export const RevisarTuAppPage = () => {
  const t = useT()
  return <ConApp titulo={t('pantalla-revisar.revisar.titulo')} para={t('pantalla-revisar.revisar.titulo_vacio')}>{(a) => <RevisarTodo a={a} />}</ConApp>
}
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
  const t = useT()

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
        if (p.estado === 'falta') u.push({ clave: `p${p.n}`, peso: 100 + (DELICADO.has(g.grupo) ? 30 : 0), titulo: p.regla, detalle: p.detalle, pestana: 'pruebas', donde: `${t('pantalla-revisar.revisar.pruebas')} · ${GRUPO[g.grupo] ?? g.grupo}`, pedido: `Arregla esto en mi app: ${p.regla}. ${p.detalle} Que no cambie nada más.` })
    for (const s of perfil?.secciones ?? [])
      for (const r of s.reglas)
        if (r.estado === 'falta') u.push({ clave: `r${s.id}${r.id}`, peso: 90 + (/clave|secret|falla|vulner/i.test(r.regla) ? 30 : 0), titulo: r.regla, detalle: r.detalle, pestana: 'reglas', donde: s.titulo, pedido: `Arregla esto en mi app: ${r.regla}. ${r.detalle}${r.donde?.length ? ` Dónde: ${r.donde.slice(0, 6).join(', ')}.` : ''} Que no cambie lo que hace.` })
    for (const r of limpio?.reglas ?? [])
      if (r.estado === 'falta') u.push({ clave: `l${r.id}`, peso: 50 + Math.min(r.problemas, 30), titulo: r.regla, detalle: t('pantalla-revisar.revisar.lugares_del_codigo', { n: r.problemas }), pestana: 'limpio', donde: t('pantalla-revisar.comun.codigo_limpio'), pedido: `Ordena el código de mi app para cumplir esta regla: ${r.regla}. Hay ${r.problemas} lugares. Que no cambie lo que hace.` })
    for (const p of rev.datos?.problemas ?? []) u.push({ clave: `o${p.archivo}`, peso: 40, titulo: t('pantalla-revisar.revisar.conviene_ordenar', { nombre: p.nombre }), detalle: p.que.join('. '), pestana: 'como', donde: t('pantalla-revisar.comun.como_esta_hecha'), pedido: `Ordena ${p.nombre} (${p.archivo}): ${p.que.join('. ')}. Que no cambie cómo se ve ni lo que hace.` })
    if (rev.datos?.colores.length) u.push({ clave: 'colores', peso: 30, titulo: t('pantalla-revisar.revisar.colores_sueltos'), detalle: t('pantalla-revisar.revisar.colores_sueltos_detalle', { n: rev.datos.colores.length }), pestana: 'como', donde: t('pantalla-revisar.comun.como_esta_hecha'), pedido: `Junta los colores sueltos en un solo lugar, sin que cambie cómo se ve nada. Están en: ${rev.datos.colores.slice(0, 12).map((c) => c.archivo).join(', ')}.` })
    return u.sort((x, y) => y.peso - x.peso)
  }, [pru.datos, perfil, limpio, rev.datos, t])
  const cargando = (!deCarpeta && (!rev.datos || !pru.datos) && !rev.error && !pru.error) || (!per.datos && !per.error) || (!lim.datos && !lim.error)

  const PANEL = 'revisar-detalle'
  const cuadros: [PestanaRevisar, ReactNode][] = []
  if (!deCarpeta) {
    cuadros.push(['como', <Cuadro key="como" titulo={t('pantalla-revisar.comun.como_esta_hecha')} valor={porOrdenar ?? '…'} nota={porOrdenar == null ? undefined : t('pantalla-revisar.revisar.cosas_por_ordenar', { n: porOrdenar })} estado={porOrdenar == null ? undefined : porOrdenar ? 'falta' : 'listo'} activo={pestana === 'como'} alTocar={() => ponerPestana('como')} controla={PANEL} />])
    cuadros.push(['pruebas', <Cuadro key="pruebas" titulo={t('pantalla-revisar.comun.pruebas_uso')} valor={pr?.total ? pr.cumple : a.tipo === 'pagina' ? t('pantalla-revisar.revisar.no_necesita') : pru.datos || pru.error ? t('pantalla-revisar.revisar.sin_probar') : '…'} nota={pr?.total ? t('pantalla-revisar.revisar.de_pasadas', { n: pr.total }) : undefined} estado={pr?.total ? (pr.cumple === pr.total ? 'listo' : 'mal') : undefined} activo={pestana === 'pruebas'} alTocar={() => ponerPestana('pruebas')} controla={PANEL} />])
  }
  cuadros.push(['reglas', <Cuadro key="reglas" titulo={t('pantalla-revisar.comun.reglas_cualquier_programa')} valor={reglas ? reglas.cumple : per.datos ? t('pantalla-revisar.comun.sin_revisar') : '…'} nota={reglas ? t('pantalla-revisar.revisar.de_cumplidas', { n: reglas.total }) : undefined} estado={reglas ? (reglas.cumple === reglas.total ? 'listo' : 'mal') : undefined} activo={pestana === 'reglas'} alTocar={() => ponerPestana('reglas')} controla={PANEL} />])
  cuadros.push(['limpio', <Cuadro key="limpio" titulo={t('pantalla-revisar.comun.codigo_limpio')} valor={limpio ? limpio.puntaje.cumple : lim.datos?.modo === 'apagado' ? t('pantalla-revisar.comun.apagado') : lim.datos ? t('pantalla-revisar.comun.sin_revisar') : '…'} nota={limpio ? t('pantalla-revisar.revisar.de_cumplidas', { n: limpio.puntaje.total }) : undefined} estado={limpio ? (limpio.puntaje.cumple === limpio.puntaje.total ? 'listo' : 'falta') : undefined} activo={pestana === 'limpio'} alTocar={() => ponerPestana('limpio')} controla={PANEL} />])

  const opciones: [PestanaRevisar, string][] = [['urgente', t('pantalla-revisar.revisar.todo_lo_encontrado')], ...(deCarpeta ? [] : ([['como', t('pantalla-revisar.comun.como_esta_hecha')], ['pruebas', t('pantalla-revisar.comun.pruebas_uso')]] as [PestanaRevisar, string][])), ['reglas', t('pantalla-revisar.comun.reglas_cualquier_programa')], ['limpio', t('pantalla-revisar.comun.codigo_limpio')], ['fuentes', t('pantalla-revisar.revisar.de_donde_salen')]]
  return (
    <Hoja
      titulo={t('pantalla-revisar.revisar.titulo')}
      bajada={deCarpeta ? t('pantalla-revisar.revisar.bajada_carpeta') : t('pantalla-revisar.revisar.bajada')}
      acciones={<><ElegirApp /><Button variant="primary" size="md" disabled={ocupado} onClick={() => void todo()}><RefreshCw className={cn(ocupado && 'motion-safe:animate-spin')} /> {ocupado ? t('pantalla-revisar.revisar.revisando_todo') : t('pantalla-revisar.revisar.revisar_todo_de_nuevo')}</Button></>}
    >
      <div role="tablist" aria-label={t('pantalla-revisar.revisar.aria_cuadros')} className="flex flex-wrap gap-4">{cuadros.map(([, c]) => c)}</div>

      <Caja>
        <Cabeza nota={cargando ? t('pantalla-revisar.revisar.mirando') : urgentes.length > 3 ? t('pantalla-revisar.revisar.las_tres_primeras', { n: urgentes.length }) : undefined}>{t('pantalla-revisar.revisar.lo_mas_urgente')}</Cabeza>
        {urgentes.length ? (
          <Lista>
            {urgentes.slice(0, 3).map((u, i) => (
              <Renglon key={u.clave} antes={<span className="grid size-7 shrink-0 place-items-center rounded-[7px] border border-input text-sm font-semibold tabular-nums">{i + 1}</span>} titulo={u.titulo} detalle={<>{u.donde} · {u.detalle}</>}>
                <span className="flex flex-wrap gap-2">
                  <Button size="md" variant={i === 0 ? 'primary' : 'outline'} onClick={() => pedirle(u.pedido)}>{t('pantalla-revisar.revisar.pedir_arreglo')}</Button>
                  <Button size="md" variant="ghost" onClick={() => ponerPestana(u.pestana)}>{t('pantalla-revisar.comun.ver')}</Button>
                </span>
              </Renglon>
            ))}
          </Lista>
        ) : (
          <p className="px-5 py-4 text-muted-foreground">{cargando ? t('pantalla-revisar.revisar.juntando') : t('pantalla-revisar.revisar.nada_urgente')}</p>
        )}
      </Caja>

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-base font-semibold">{t('pantalla-revisar.revisar.el_detalle')}</h2>
        <Pestanas etiqueta={t('pantalla-revisar.revisar.que_revision_ver')} valor={pestana} alCambiar={ponerPestana} opciones={opciones} />
      </div>
      <div id={PANEL} role="tabpanel" aria-label={opciones.find(([v]) => v === pestana)?.[1]} className="flex flex-col gap-5">
        {pestana === 'urgente' && (
          urgentes.length > 3 ? (
            <Caja>
              <Cabeza nota={urgentes.length}>{t('pantalla-revisar.revisar.todo_lo_encontrado_titulo')}</Cabeza>
              <Lista>{urgentes.slice(3, 40).map((u) => <Renglon key={u.clave} antes={<Punto estado="falta" />} titulo={u.titulo} detalle={<>{u.donde} · {u.detalle}</>}><Button size="md" variant="ghost" onClick={() => pedirle(u.pedido)}>{t('pantalla-revisar.revisar.pedir_arreglo')}</Button></Renglon>)}</Lista>
            </Caja>
          ) : <p className="text-muted-foreground">{t('pantalla-revisar.revisar.nada_mas')}</p>
        )}
        {pestana === 'como' && <Revisar key={vez} a={a} d={rev} />}
        {pestana === 'pruebas' && (
          <>
            {a.tipo !== 'pagina' && <div className="flex flex-wrap items-center gap-3"><Repetir a={a} /><span className="text-sm text-muted-foreground">{t('pantalla-revisar.revisar.en_uso_descripcion')}</span></div>}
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
  const t = useT()
  const [f, setF] = useState<FuentesT | null | 'mal'>(null)
  const [q, setQ] = useState('')
  const [todas, setTodas] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (!URL_FUENTES) return void setF('mal')
    fetch(URL_FUENTES).then((r) => (r.ok ? r.json() : Promise.reject(new Error()))).then(setF, () => setF('mal'))
  }, [])
  if (f === 'mal') return <Dicho>{t('pantalla-revisar.fuentes.no_pude_abrir')}</Dicho>
  if (!f) return <Espera>{t('pantalla-revisar.fuentes.abriendo')}</Espera>
  const n = q.trim().toLowerCase()
  const pasa = (x: Fuente) => !n || x.nombre.toLowerCase().includes(n) || x.para.some((p) => p.toLowerCase().includes(n)) || x.perfiles.some((p) => p.toLowerCase().includes(n))
  return (
    <>
      <p className="max-w-[80ch] text-muted-foreground">{t('pantalla-revisar.fuentes.explicacion')}</p>
      <label className="flex max-w-xl items-center gap-2">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="sr-only">{t('pantalla-revisar.fuentes.buscar')}</span>
        <input type="search" className={entrada} placeholder={t('pantalla-revisar.fuentes.buscar')} value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {f.grupos.map((g) => {
        const lista = g.fuentes.filter(pasa)
        const ver = todas.has(g.id) || n ? lista : lista.slice(0, 12)
        return (
          <Caja key={g.id}>
            <Cabeza nota={t('pantalla-revisar.fuentes.fuentes', { n: lista.length })}>{g.titulo}</Cabeza>
            <p className="px-5 pt-3 text-sm text-muted-foreground">{g.explica}</p>
            {lista.length ? (
              <Lista>
                {ver.map((x) => (
                  <Renglon key={x.url} titulo={<a href={x.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-enlace hover:underline">{x.nombre} <ArrowUpRight className="size-3.5" aria-hidden /></a>} detalle={<>{x.perfiles.join(', ')} · {t('pantalla-revisar.fuentes.sirvio_para', { para: x.para.slice(0, 3).join('; ') })}{x.para.length > 3 && t('pantalla-revisar.fuentes.y_n_mas', { n: x.para.length - 3 })}</>} />
                ))}
              </Lista>
            ) : <p className="px-5 py-4 text-muted-foreground">{t('pantalla-revisar.fuentes.ninguna_coincide')}</p>}
            {!n && lista.length > 12 && (
              <div className="border-t px-5 py-3"><Button variant="ghost" onClick={() => setTodas((s) => { const nuevo = new Set(s); if (nuevo.has(g.id)) nuevo.delete(g.id); else nuevo.add(g.id); return nuevo })}>{todas.has(g.id) ? t('pantalla-revisar.fuentes.ver_menos') : t('pantalla-revisar.fuentes.ver_las', { n: lista.length })}</Button></div>
            )}
          </Caja>
        )
      })}
      <p className="text-sm text-muted-foreground">{t('pantalla-revisar.fuentes.enlaces_juntados', { n: f.enlaces, fecha: new Intl.DateTimeFormat(locale(), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(f.generado)) })}</p>
    </>
  )
}

// ---------------------------------------------------------------- terminar tu app
const TRAMOS = ['obligatorio', 'opcional', 'internet'] as const
export const TerminarTuAppPage = () => {
  const t = useT()
  return <ConApp titulo={t('pantalla-revisar.terminar.titulo')} para={t('pantalla-revisar.terminar.titulo_vacio')}>{(a) => <Terminar a={a} />}</ConApp>
}
function Terminar({ a }: { a: Resumen }) {
  const t = useT()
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
    <Hoja titulo={t('pantalla-revisar.terminar.titulo_app', { nombre: a.nombre })} bajada={t('pantalla-revisar.terminar.bajada')} acciones={<ElegirApp />}>
      <div role="tablist" aria-label={t('pantalla-revisar.terminar.aria_tramos')} className="flex flex-wrap gap-4">
        {cuadro('obligatorio', 1, t('pantalla-revisar.terminar.obligatorio'), pendientes ?? '…', pendientes == null ? undefined : pendientes === 0 ? t('pantalla-revisar.terminar.no_falta_nada') : pendientes === 1 ? t('pantalla-revisar.terminar.cosa_falta') : t('pantalla-revisar.terminar.cosas_faltan'), pendientes == null ? undefined : pendientes ? 'ahora' : 'listo')}
        {cuadro('opcional', 2, t('pantalla-revisar.terminar.opcional'), ideas ?? '…', ideas == null ? undefined : t('pantalla-revisar.terminar.ideas', { n: ideas }))}
        {cuadro('internet', 3, t('pantalla-revisar.terminar.ponerla_internet'), !falta.datos ? '…' : antes ? t('pantalla-revisar.terminar.todavia_no') : t('pantalla-revisar.terminar.lista'), antes ? t('pantalla-revisar.terminar.primero_obligatorio') : t('pantalla-revisar.terminar.cuando_quieras'), !falta.datos ? undefined : antes ? 'falta' : 'listo')}
      </div>
      <div id={PANEL} role="tabpanel" aria-label={{ obligatorio: t('pantalla-revisar.terminar.obligatorio'), opcional: t('pantalla-revisar.terminar.opcional'), internet: t('pantalla-revisar.terminar.ponerla_internet') }[tramo]} className="flex flex-col gap-5">
        {tramo === 'obligatorio' && <Falta a={a} d={falta} />}
        {tramo === 'opcional' && <AgregarLe a={a} d={agregar} />}
        {tramo === 'internet' && (
<Publica a={a} pendientes={antes} alVerFalta={() => ponerTramo('obligatorio')} />
        )}
      </div>
    </Hoja>
  )
}
