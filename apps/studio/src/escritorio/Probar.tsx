/** Probar en tu app: las letras y los íconos se ven al instante; un cambio se hace en una copia y se compara con la de ahora. */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import * as L from '@/components/icons'
import { Dicho, entrada, Espera, Hoja, Pestanas, SinApp, useMiApp } from '@/components/piezas-ui'
import { PreviewFrame } from '@/components/PreviewFrame'
import { btn, Button, toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { andando, pedir, textoDe, useMia, type AppT, type Opciones, type Resumen } from '@/lib/taller'
import { pe } from './conexion'
import { pedirEnTerminal } from './pedir'
import { ICONOS_BOTON, LETRAS } from './letras'

/** La app abierta, con sus datos de prueba. */
function useAbierta(id: string) {
  const [x, setX] = useState<{ url: string | null; error: string }>({ url: null, error: '' })
  const abrir = useCallback(() => {
    setX({ url: null, error: '' })
    pedir<AppT>(`/apps/${id}/abrir`, {}).then((a) => setX({ url: a.vista?.url ?? null, error: '' }), (e) => setX({ url: null, error: textoDe(e) }))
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
  <div className="flex min-h-[66px] shrink-0 flex-wrap items-center gap-3 border-t bg-card px-6 py-3"><p className="min-w-0 flex-[1_1_240px] text-sm text-muted-foreground">{dice}</p>{children}</div>
)

// ---------------------------------------------------------------- letras e íconos
export function LetrasEnMiApp() {
  const { app, apps } = useMiApp()
  if (!apps) return <Espera />
  if (!app?.hecha) return <SinApp para="Con una app hecha, aquí la verás con cada letra y cada ícono antes de elegir." />
  return <LetrasDe key={app.id} app={app} />
}
const tarjeta = (on: boolean) => cn('block w-full shrink-0 cursor-pointer rounded-[11px] border bg-card px-4 py-3 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', on ? 'border-ring ring-1 ring-ring' : 'hover:border-input')
const aBase64 = (b: ArrayBuffer) => {
  let s = ''
  const u = new Uint8Array(b)
  for (let i = 0; i < u.length; i += 32_768) s += String.fromCharCode(...u.subarray(i, i + 32_768))
  return btoa(s)
}
/** Un ícono como texto, para ponerlo en la página de la app. */
function svgDe(I: ComponentType<{ className?: string }>): string {
  const d = document.createElement('div')
  const r = createRoot(d)
  flushSync(() => r.render(<I />))
  const s = d.innerHTML
  r.unmount()
  return s
}
function LetrasDe({ app }: { app: Resumen }) {
  const { url, error, abrir } = useAbierta(app.id)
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
      toast(`Tu app ya usa la letra ${l.nombre}. Si te arrepientes, está en «Versiones».`)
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
      <aside className="flex w-[260px] shrink-0 flex-col gap-3 overflow-y-auto border-r p-4">
        <h1 className="sr-only">Íconos y letras</h1>
        <Pestanas etiqueta="Qué mirar" valor={que} alCambiar={setQue} opciones={[['letras', <><L.Type /> Letras</>], ['iconos', <><L.Heart /> Íconos</>]]} />
        {que === 'letras' ? (
          LETRAS.map((x, n) => (
            <button key={x.nombre} type="button" aria-pressed={n === letra} onClick={() => setLetra(n === letra ? null : n)} className={tarjeta(n === letra)}>
              <span className="block truncate text-xl font-semibold" style={{ fontFamily: `"${x.familia}"` }}>{app.nombre}</span>
              <span className="mt-1 block text-sm"><span className="font-medium">{x.nombre}</span> <span className="text-muted-foreground">{x.dice}</span></span>
            </button>
          ))
        ) : (
          <>
            <input type="search" aria-label="Buscar un ícono" placeholder="Busca: casa, corazón…" value={q} onChange={(e) => setQ(e.target.value)} className={cn(entrada, '!py-2 !text-sm')} />
            <h2 className="text-sm font-semibold">{boton ? `Para el botón «${boton}»` : 'Para tus botones'}</h2>
            {ver.map(([x, n]) => (
              <button key={x.nombre} type="button" aria-pressed={n === icono} onClick={() => setIcono(n === icono ? null : n)} className={cn(tarjeta(n === icono), 'flex items-center gap-3')}><x.I className="size-5 text-enlace" aria-hidden /><span className="font-medium">{x.nombre}</span></button>
            ))}
            {!ver.length && <p className="text-sm text-muted-foreground">No tengo uno así. Pídelo en la terminal.</p>}
          </>
        )}
      </aside>
      <section aria-label="Cómo queda" className="flex min-w-0 flex-1 flex-col">
        <div className="tgh-dots min-h-0 flex-1 overflow-auto bg-fondo p-6">
          {mal && <div className="mb-4"><Dicho>{mal}</Dicho></div>}
          {error ? <Dicho der={<Button onClick={abrir}>Intentar de nuevo</Button>}>{error}</Dicho> : !url ? <Espera>Encendiendo tu app…</Espera> : <div className="flex gap-6"><Pagina url={url} ancho={1180} alto={1000} elegida titulo={que === 'letras' && l ? `Tu app con la letra ${l.nombre}` : i ? `Tu app con ${i.nombre.toLowerCase()} en los botones` : 'Tu app, como está hoy'} alCargar={() => setVez((n) => n + 1)} /></div>}
        </div>
        <Pie dice={elegido ? 'Es una prueba. Nada cambia en tu app hasta que aceptes.' : 'Elige una y mírala puesta en tu app.'}>
          <Button size="md" disabled={!elegido || poniendo} onClick={() => (setLetra(null), setIcono(null))}>Quitarla</Button>
          <Button size="md" variant="primary" disabled={!elegido || poniendo} onClick={() => void usar()}><L.Check /> {poniendo ? 'Poniéndola…' : que === 'letras' ? 'Usar esta letra' : 'Pedir este ícono'}</Button>
        </Pie>
      </section>
    </div>
  )
}

// ---------------------------------------------------------------- un cambio, en una copia
const MEDIDA = { computador: [1180, 900], tablet: [820, 1000], celular: [390, 780] } as const
export function ProbarPage() {
  const { app, apps } = useMiApp()
  if (!apps) return <Espera />
  if (!app?.hecha) return <SinApp para="Con una app hecha, aquí puedes probar cambios sin tocarla." />
  return <ProbarEn key={app.id} app={app} />
}
function ProbarEn({ app }: { app: Resumen }) {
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
        alUsar={() => void hacer('usarprueba').then((ok) => ok && (toast('Listo, ya está en tu app. La de antes quedó en «Versiones».'), void useMia.getState().cargar(), void ir({ to: '/' })))}
        alDejar={() => void hacer('dejarprueba')} />
    )
  return (
    <Hoja titulo="Probar un cambio" bajada="Lo hago en una copia de tu app. La tuya no se toca hasta que veas cómo queda y digas que sí." ancho="max-w-[1000px]">
      {error && <Dicho>{error}</Dicho>}
      {p && anda ? (
        <Dicho tono="azul" titulo={`${(p.ahora || 'Trabajando').replace(/[.…]+$/, '')}…`} der={<Button size="md" disabled={haciendo} onClick={() => void hacer('dejarprueba')}>Dejarlo</Button>}>Estoy haciendo el cambio en la copia. Puedes seguir en otra página. {p.avisoGasto}</Dicho>
      ) : (
        <>
          {p && <Dicho titulo="Esta vez no resultó" der={<Button size="md" disabled={haciendo} onClick={() => void hacer('dejarprueba')}>Borrar la prueba</Button>}>{p.error || 'La prueba quedó a medias.'} Tu app sigue igual.</Dicho>}
          {pieza && <div className="overflow-hidden rounded-xl border bg-card"><PreviewFrame id={pieza} height={320} lazy={false} showLoader /></div>}
          <form className="space-y-4" onSubmit={(e) => (e.preventDefault(), texto.trim() && void hacer('probar', { texto, agente: con?.agente, modelo: con?.modelo }))}>
            <div><label htmlFor="que-probar" className="mb-2 block font-semibold">Qué quieres probar</label><textarea id="que-probar" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} className={entrada} placeholder="Por ejemplo: pon la foto más grande en la portada" /></div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-[1_1_260px]"><label htmlFor="quien-prueba" className="mb-2 block font-semibold">Quién lo hace</label><select id="quien-prueba" value={con?.modelo ?? ''} onChange={(e) => setQuien(e.target.value)} className="tgh-select h-11 w-full rounded-lg border border-input bg-background pr-9 pl-3 outline-none focus-visible:ring-2 focus-visible:ring-ring">{op?.constructores.map((c) => <option key={c.modelo} value={c.modelo}>{c.titulo}</option>)}</select></div>
              <Button type="submit" size="lg" variant="primary" disabled={haciendo || !texto.trim() || !con}>{haciendo ? 'Haciendo la copia…' : 'Probarlo en una copia'}</Button>
            </div>
          </form>
        </>
      )}
      {pieza && <Link to="/book" search={{}} className={btn({ variant: 'ghost', className: 'self-start' })}>Elegir otra pieza</Link>}
    </Hoja>
  )
}
function Comparar({ app, p, error, ocupado, alUsar, alDejar }: { app: Resumen; p: AppT; error: string; ocupado: boolean; alUsar: () => void; alDejar: () => void }) {
  const hoy = useAbierta(app.id)
  const nueva = useAbierta(p.id)
  const [vista, setVista] = useState<'queda' | 'ambas'>('ambas')
  const [en, setEn] = useState<'todo' | keyof typeof MEDIDA>('computador')
  const tam = (en === 'todo' ? ['computador', 'celular'] : [en]) as (keyof typeof MEDIDA)[]
  const mal = error || hoy.error || nueva.error
  const bajo = useRef(p.cambios?.at(-1) ?? '')
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-b px-5 py-2.5">
        <h1 className="sr-only">Antes y después</h1>
        <Pestanas etiqueta="Qué mirar" valor={vista} alCambiar={setVista} opciones={[['queda', <><L.Eye /> Cómo queda</>], ['ambas', <><L.PanelRight /> Antes y después</>]]} />
        <Pestanas etiqueta="En qué pantalla" valor={en} alCambiar={setEn} opciones={[['todo', 'Todo'], ['computador', <><L.Monitor /> Computador</>], ['tablet', <><L.Tablet /> Tablet</>], ['celular', <><L.Smartphone /> Celular</>]]} />
      </div>
      <div className="tgh-dots min-h-0 flex-1 space-y-5 overflow-auto bg-fondo p-6">
        {mal && <Dicho>{mal}</Dicho>}
        {p.detalles.length > 0 && <Dicho tono="aviso" titulo="Encontré algo al probarlo">{p.detalles.slice(0, 3).map((d) => `${d.donde}: ${d.que}`).join(' · ')}</Dicho>}
        <div className="mx-auto flex max-w-[1800px] items-start justify-center gap-6">
          {vista === 'ambas' && (hoy.url ? tam.map((t) => <Pagina key={`a${t}`} url={hoy.url!} titulo="Antes: como está hoy" ancho={MEDIDA[t][0]} alto={MEDIDA[t][1]} />) : <Espera>Encendiendo tu app…</Espera>)}
          {nueva.url ? tam.map((t) => <Pagina key={`b${t}`} url={nueva.url!} titulo={`Después: ${bajo.current || 'con el cambio'}`} elegida ancho={MEDIDA[t][0]} alto={MEDIDA[t][1]} />) : !mal && <Espera>Encendiendo la copia…</Espera>}
        </div>
      </div>
      <Pie dice={`Es una prueba. Nada cambia en tu app hasta que aceptes.${p.reglas ? ` La copia pasa ${p.reglas.cumple} de ${p.reglas.total} pruebas.` : ''}`}>
        <Button size="md" disabled={ocupado} onClick={alDejar}>Dejarla como está</Button>
        <Button size="md" variant="primary" disabled={ocupado} onClick={alUsar}><L.Check /> {ocupado ? 'Un momento…' : 'Me gusta el después'}</Button>
      </Pie>
    </div>
  )
}
