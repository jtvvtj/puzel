/** Probar en tu app: las letras y los íconos se ven al instante; un cambio se hace en una copia y se compara con la de ahora. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import * as L from '@/components/icons'
import { Dicho, entrada, Espera, Hoja, Pestanas, SinApp, useMiApp } from '@/components/piezas-ui'
import { PreviewFrame } from '@/components/PreviewFrame'
import { ElegirModelo } from '@/components/ElegirModelo'
import { btn, Button, toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { t as tr, useT } from '@/lib/idioma'
import { andando, detalleDe, pedir, textoDe, useMia, type AppT, type Opciones, type Resumen } from '@/lib/taller'
import { pe } from './conexion'
import { pedirEnTerminal } from './pedir'
import { ICONOS_BOTON, LETRAS, svgDe } from './letras'
import { VerDetalle } from './VerDetalle'

/** La app abierta, con sus datos de prueba. */
function useAbierta(id: string) {
  const [x, setX] = useState<{ url: string | null; error: string; detalle: string }>({ url: null, error: '', detalle: '' })
  const abrir = useCallback(() => {
    setX({ url: null, error: '', detalle: '' })
    pedir<AppT>(`/apps/${id}/abrir`, {}).then((a) => setX({ url: a.vista?.url ?? null, error: '', detalle: '' }), (e) => setX({ url: null, error: textoDe(e), detalle: detalleDe(e) }))
  }, [id])
  useEffect(abrir, [abrir])
  return { ...x, abrir }
}
/** Una página web a su tamaño de verdad, achicada para que quepa. */
export function Pagina({ url, titulo, ancho, alto, elegida, alCargar }: { url: string; titulo: string; ancho: number; alto: number; elegida?: boolean; alCargar?: () => void }) {
  const [caja, setCaja] = useState<HTMLDivElement | null>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    if (!caja) return
    const o = new ResizeObserver(([e]) => e && setW(e.contentRect.width))
    o.observe(caja)
    return () => o.disconnect()
  }, [caja])
  const k = w ? Math.min(1, w / ancho) : 1
  return (
    <figure className="min-w-0" style={{ flex: `${ancho} 1 0` }}>
      <figcaption className={cn('mb-2 truncate text-sm font-medium', elegida ? 'text-enlace' : 'text-muted-foreground')}>{titulo}</figcaption>
      <div ref={setCaja} className={cn('overflow-hidden rounded-md bg-white outline-2', elegida ? 'outline-ring' : 'outline-transparent')} style={{ height: alto * k }}>
        <iframe src={url} title={titulo} onLoad={alCargar} sandbox="allow-scripts allow-same-origin allow-forms allow-modals" className="origin-top-left border-0" style={{ width: ancho, height: alto, transform: `scale(${k})` }} />
      </div>
    </figure>
  )
}
const Pie = ({ dice, children }: { dice: string; children: React.ReactNode }) => (
  <div className="flex min-h-[66px] shrink-0 flex-wrap items-center gap-3 bg-card px-6 py-3"><p className="min-w-0 flex-[1_1_240px] text-sm text-muted-foreground">{dice}</p>{children}</div>
)

// ---------------------------------------------------------------- letras e íconos
export function LetrasEnMiApp() {
  const tr = useT()
  const { app, apps } = useMiApp()
  if (!apps) return <Espera />
  if (!app?.hecha) return <SinApp para={tr('pantalla-mapas.letras.sin_app')} />
  return <LetrasDe key={app.id} app={app} />
}
const tarjeta = (on: boolean) => cn('block w-full shrink-0 cursor-pointer rounded-[11px] bg-card px-4 py-3 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', on ? 'bg-ring/15' : 'hover:bg-accent')
const aBase64 = (b: ArrayBuffer) => {
  let s = ''
  const u = new Uint8Array(b)
  for (let i = 0; i < u.length; i += 32_768) s += String.fromCharCode(...u.subarray(i, i + 32_768))
  return btoa(s)
}
function LetrasDe({ app }: { app: Resumen }) {
  const tr = useT()
  const { url, error, detalle, abrir } = useAbierta(app.id)
  const [que, setQue] = useState<'letras' | 'iconos'>('letras')
  const [letra, setLetra] = useState<number | null>(null)
  const [icono, setIcono] = useState<number | null>(null)
  const [q, setQ] = useState('')
  const [boton, setBoton] = useState('')
  const [poniendo, setPoniendo] = useState(false)
  const [mal, setMal] = useState('')
  const [vez, setVez] = useState(0)
  useEffect(() => void Promise.all(LETRAS.map((l) => l.cargar())).catch(() => {}), [])
  const l = letra === null ? null : LETRAS[letra]!
  const i = icono === null ? null : ICONOS_BOTON[icono]!
  const pintar = useCallback(async () => {
    const datos = l ? aBase64(await (await fetch(l.archivo)).arrayBuffer()) : null
    setBoton(await pe().pintar({ letra: l && datos ? { nombre: l.nombre, datos } : null, icono: i ? svgDe(i.I) : null }))
  }, [l, i])
  useEffect(() => {
    if (url) void pintar()
  }, [pintar, url, vez])
  const usar = async () => {
    if (que === 'iconos' && i) return void pedirEnTerminal(`Pon el ícono de ${i.nombre.toLowerCase()} (${i.lucide} de lucide-react) en todos los botones que dicen «${boton || 'el principal'}», al lado del texto. No cambies nada más.`)
    if (!l) return
    setPoniendo(true)
    setMal('')
    try {
      const [archivo, licencia] = await Promise.all([fetch(l.archivo).then((r) => r.arrayBuffer()), l.licencia()])
      await pedir(`/apps/${app.id}/letra`, { nombre: l.nombre, woff2: aBase64(archivo), licencia })
      toast(tr('pantalla-mapas.letras.toast', { letra: l.nombre }))
      setLetra(null)
      void useMia.getState().cargar()
      abrir()
    } catch (e) {
      setMal(textoDe(e))
    } finally {
      setPoniendo(false)
    }
  }
  const ver = ICONOS_BOTON.map((x, n) => [x, n] as const).filter(([x]) => !q.trim() || `${x.nombre} ${x.busca}`.toLowerCase().includes(q.trim().toLowerCase()))
  const elegido = que === 'letras' ? l : i
  return (
    <div className="flex h-full min-h-0">
      <aside className="flex w-[260px] shrink-0 flex-col gap-3 overflow-y-auto bg-fondo p-4">
        <h1 className="sr-only">{tr('pantalla-mapas.letras.aria_titulo')}</h1>
        <Pestanas etiqueta={tr('pantalla-mapas.comun.que_mirar')} valor={que} alCambiar={setQue} opciones={[['letras', <><L.Type /> {tr('pantalla-mapas.letras.letras')}</>], ['iconos', <><L.Heart /> {tr('pantalla-mapas.letras.iconos')}</>]]} />
        {que === 'letras' ? (
          LETRAS.map((x, n) => (
            <button key={x.nombre} type="button" aria-pressed={n === letra} onClick={() => setLetra(n === letra ? null : n)} className={tarjeta(n === letra)}>
              <span className="block truncate text-xl font-semibold" style={{ fontFamily: `"${x.familia}"` }}>{app.nombre}</span>
              <span className="mt-1 block text-sm"><span className="font-medium">{x.nombre}</span> <span className="text-muted-foreground">{x.dice}</span></span>
            </button>
          ))
        ) : (
          <>
            <input type="search" aria-label={tr('pantalla-mapas.letras.buscar_aria')} placeholder={tr('pantalla-mapas.letras.buscar_placeholder')} value={q} onChange={(e) => setQ(e.target.value)} className={cn(entrada, '!py-2 !text-sm')} />
            <h2 className="text-sm font-semibold">{boton ? tr('pantalla-mapas.letras.para_boton', { boton }) : tr('pantalla-mapas.letras.para_botones')}</h2>
            {ver.map(([x, n]) => (
              <button key={x.nombre} type="button" aria-pressed={n === icono} onClick={() => setIcono(n === icono ? null : n)} className={cn(tarjeta(n === icono), 'flex items-center gap-3')}><x.I className="size-5 text-enlace" aria-hidden /><span className="font-medium">{x.nombre}</span></button>
            ))}
            {!ver.length && <p className="text-sm text-muted-foreground">{tr('pantalla-mapas.letras.sin_icono')}</p>}
          </>
        )}
      </aside>
      <section aria-label={tr('pantalla-mapas.comun.como_queda')} className="flex min-w-0 flex-1 flex-col">
        <div className="puzel-dots min-h-0 flex-1 overflow-auto bg-fondo p-6">
          {mal && <div className="mb-4"><Dicho>{mal}</Dicho></div>}
          {error ? <Dicho der={<Button onClick={abrir}>{tr('pantalla-mapas.comun.intentar_de_nuevo')}</Button>}>{error}<VerDetalle detalle={detalle} /></Dicho> : !url ? <Espera>{tr('pantalla-mapas.comun.encendiendo_app')}</Espera> : <div className="flex gap-6"><Pagina url={url} ancho={1180} alto={1000} elegida titulo={que === 'letras' && l ? tr('pantalla-mapas.letras.vista_letra', { letra: l.nombre }) : i ? tr('pantalla-mapas.letras.vista_icono', { icono: i.nombre.toLowerCase() }) : tr('pantalla-mapas.letras.vista_actual')} alCargar={() => setVez((n) => n + 1)} /></div>}
        </div>
        <Pie dice={elegido ? tr('pantalla-mapas.comun.prueba_aviso') : tr('pantalla-mapas.letras.elige')}>
          <Button size="md" disabled={!elegido || poniendo} onClick={() => (setLetra(null), setIcono(null))}>{tr('pantalla-mapas.letras.quitar')}</Button>
          <Button size="md" variant="primary" disabled={!elegido || poniendo} onClick={() => void usar()}><L.Check /> {poniendo ? tr('pantalla-mapas.letras.poniendo') : que === 'letras' ? tr('pantalla-mapas.letras.usar') : tr('pantalla-mapas.letras.pedir_icono')}</Button>
        </Pie>
      </section>
    </div>
  )
}

// ---------------------------------------------------------------- un cambio, en una copia
const MEDIDA = { computador: [1180, 900], tablet: [820, 1000], celular: [390, 780] } as const
export function ProbarPage() {
  const tr = useT()
  const { app, apps } = useMiApp()
  if (!apps) return <Espera />
  if (!app?.hecha) return <SinApp para={tr('pantalla-mapas.probar.sin_app')} />
  return <ProbarEn key={app.id} app={app} />
}
function ProbarEn({ app }: { app: Resumen }) {
  const tr = useT()
  const { pieza, titulo, texto: pedido } = useSearch({ from: '/probar' })
  const ir = useNavigate()
  const [p, setP] = useState<AppT | null | undefined>(undefined)
  const [op, setOp] = useState<Opciones | null>(null)
  const [quien, setQuien] = useState(app.modelo)
  const [texto, setTexto] = useState(pedido ?? (pieza ? `Pon la pieza «${titulo ?? pieza}» (${pieza}) en la portada, con los colores de mi app.` : ''))
  const [error, setError] = useState('')
  const [haciendo, setHaciendo] = useState(false)
  const ver = useCallback(() => pedir<{ prueba: AppT | null }>(`/apps/${app.id}/prueba`).then((x) => setP(x.prueba), (e) => (setError(textoDe(e)), setP(null))), [app.id])
  useEffect(() => void (ver(), pedir<Opciones>('/opciones').then(setOp, () => {})), [ver])
  const anda = andando(p?.fase)
  useEffect(() => {
    if (!anda) return
    const r = setInterval(() => void ver(), 2000)
    return () => clearInterval(r)
  }, [anda, ver])
  const hacer = async (que: string, x: object = {}) => {
    setHaciendo(true)
    setError('')
    try {
      await pedir(`/apps/${app.id}/${que}`, x)
      await ver()
      return true
    } catch (e) {
      setError(textoDe(e))
      return false
    } finally {
      setHaciendo(false)
    }
  }
  const con = useMemo(() => op?.constructores.find((c) => c.modelo === quien) ?? op?.constructores[0], [op, quien])
  if (p === undefined) return <Espera />
  if (p && !anda && p.fase !== 'fallo' && p.fase !== 'detenida')
    return (
      <Comparar app={app} p={p} error={error} ocupado={haciendo}
        alUsar={() => void hacer('usarprueba').then((ok) => ok && (toast(tr('pantalla-mapas.probar.toast_listo')), void useMia.getState().cargar(), void ir({ to: '/' })))}
        alDejar={() => void hacer('dejarprueba')} />
    )
  return (
    <Hoja titulo={tr('pantalla-mapas.probar.titulo')} bajada={tr('pantalla-mapas.probar.bajada')} ancho="max-w-[1000px]">
      {error && <Dicho>{error}</Dicho>}
      {p && anda ? (
        <Dicho tono="azul" titulo={`${(p.ahora || tr('pantalla-mapas.comun.trabajando')).replace(/[.…]+$/, '')}…`} der={<Button size="md" disabled={haciendo} onClick={() => void hacer('dejarprueba')}>{tr('pantalla-mapas.probar.dejarlo')}</Button>}>{tr('pantalla-mapas.probar.haciendo')} {p.avisoGasto}</Dicho>
      ) : (
        <>
          {p && <Dicho titulo={tr('pantalla-mapas.probar.no_resulto')} der={<Button size="md" disabled={haciendo} onClick={() => void hacer('dejarprueba')}>{tr('pantalla-mapas.probar.borrar')}</Button>}>{p.error || tr('pantalla-mapas.probar.a_medias')} {tr('pantalla-mapas.probar.app_igual')}</Dicho>}
          {pieza && <div className="overflow-hidden rounded-xl bg-card"><PreviewFrame id={pieza} height={320} lazy={false} showLoader /></div>}
          <form className="space-y-4" onSubmit={(e) => (e.preventDefault(), texto.trim() && void hacer('probar', { texto, agente: con?.agente, modelo: con?.modelo }))}>
            <div><label htmlFor="que-probar" className="mb-2 block font-semibold">{tr('pantalla-mapas.probar.que_probar')}</label><textarea id="que-probar" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} className={entrada} placeholder={tr('pantalla-mapas.probar.placeholder')} /></div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-[1_1_260px]"><label htmlFor="quien-prueba" className="mb-2 block font-semibold">{tr('pantalla-mapas.probar.quien')}</label><ElegirModelo id="quien-prueba" opciones={op?.constructores ?? []} valor={con?.modelo ?? ''} alElegir={(c) => setQuien(c.modelo)} /></div>
              <Button type="submit" size="lg" variant="primary" disabled={haciendo || !texto.trim() || !con}>{haciendo ? tr('pantalla-mapas.probar.haciendo_copia') : tr('pantalla-mapas.probar.probar_copia')}</Button>
            </div>
          </form>
        </>
      )}
      {pieza && <Link to="/book" search={{}} className={btn({ variant: 'ghost', className: 'self-start' })}>{tr('pantalla-mapas.probar.otra_pieza')}</Link>}
    </Hoja>
  )
}
function Comparar({ app, p, error, ocupado, alUsar, alDejar }: { app: Resumen; p: AppT; error: string; ocupado: boolean; alUsar: () => void; alDejar: () => void }) {
  const tr = useT()
  const hoy = useAbierta(app.id)
  const nueva = useAbierta(p.id)
  const [vista, setVista] = useState<'queda' | 'ambas'>('ambas')
  const [en, setEn] = useState<'todo' | keyof typeof MEDIDA>('computador')
  const tam = (en === 'todo' ? ['computador', 'celular'] : [en]) as (keyof typeof MEDIDA)[]
  const mal = error || hoy.error || nueva.error
  const bajo = useRef(p.cambios?.at(-1) ?? '')
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-3 bg-fondo px-5 py-2.5">
        <h1 className="sr-only">{tr('pantalla-mapas.comparar.antes_despues')}</h1>
        <Pestanas etiqueta={tr('pantalla-mapas.comun.que_mirar')} valor={vista} alCambiar={setVista} opciones={[['queda', <><L.Eye /> {tr('pantalla-mapas.comun.como_queda')}</>], ['ambas', <><L.PanelRight /> {tr('pantalla-mapas.comparar.antes_despues')}</>]]} />
        <Pestanas etiqueta={tr('pantalla-mapas.comparar.en_pantalla')} valor={en} alCambiar={setEn} opciones={[['todo', tr('pantalla-mapas.comparar.todo')], ['computador', <><L.Monitor /> {tr('pantalla-mapas.comparar.computador')}</>], ['tablet', <><L.Tablet /> {tr('pantalla-mapas.comparar.tablet')}</>], ['celular', <><L.Smartphone /> {tr('pantalla-mapas.comparar.celular')}</>]]} />
      </div>
      <div className="puzel-dots min-h-0 flex-1 space-y-5 overflow-auto bg-fondo p-6">
        {mal && <Dicho>{mal}</Dicho>}
        {p.detalles.length > 0 && <Dicho tono="aviso" titulo={tr('pantalla-mapas.comparar.encontre')}>{p.detalles.slice(0, 3).map((d) => `${d.donde}: ${d.que}`).join(' · ')}</Dicho>}
        <div className="mx-auto flex max-w-[1800px] items-start justify-center gap-6">
          {vista === 'ambas' && (hoy.url ? tam.map((t) => <Pagina key={`a${t}`} url={hoy.url!} titulo={tr('pantalla-mapas.comparar.antes')} ancho={MEDIDA[t][0]} alto={MEDIDA[t][1]} />) : <Espera>{tr('pantalla-mapas.comun.encendiendo_app')}</Espera>)}
          {nueva.url ? tam.map((t) => <Pagina key={`b${t}`} url={nueva.url!} titulo={tr('pantalla-mapas.comparar.despues', { cambio: bajo.current || tr('pantalla-mapas.comparar.con_cambio') })} elegida ancho={MEDIDA[t][0]} alto={MEDIDA[t][1]} />) : !mal && <Espera>{tr('pantalla-mapas.comun.encendiendo_copia')}</Espera>}
        </div>
      </div>
      <Pie dice={`${tr('pantalla-mapas.comun.prueba_aviso')}${p.reglas ? ` ${tr('pantalla-mapas.comparar.reglas', { cumple: p.reglas.cumple, total: p.reglas.total })}` : ''}`}>
        <Button size="md" disabled={ocupado} onClick={alDejar}>{tr('pantalla-mapas.comparar.dejar')}</Button>
        <Button size="md" variant="primary" disabled={ocupado} onClick={alUsar}><L.Check /> {ocupado ? tr('pantalla-mapas.comparar.un_momento') : tr('pantalla-mapas.comparar.me_gusta')}</Button>
      </Pie>
    </div>
  )
}
