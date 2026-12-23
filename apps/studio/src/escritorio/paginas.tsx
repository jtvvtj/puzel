/** Las páginas que solo tienen sentido en el programa, y las nuevas: la mesa de trabajo, bienvenida, tus apps, archivos, versiones y ajustes. */
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ArrowUpRight, Download, FolderOpen, Sparkles, X, Monitor, Package, Plus, RefreshCw, Smartphone, StickyNote } from '@/components/icons'
import { AbrirCarpeta } from '@/components/AbrirCarpeta'
import { Historial } from './Historial'
import { BorrarApp } from '@/components/BorrarApp'
import { Logo } from '@/components/Puzle'
import { Cabeza, Caja, Dicho, Espera, Etiqueta, Foto, Hoja, Lista, Pestanas, Punto, Renglon, SinApp, useMiApp } from '@/components/piezas-ui'
import { btn, Button } from '@/components/ui'
import { Selector } from '@/components/Selector'
import { LogoIA } from '@/components/ElegirModelo'
import { cn } from '@/lib/cn'
import { IDIOMAS, locale, useIdioma, useT, type Idioma } from '@/lib/idioma'
import { andando, detalleDe, ESTADO, pedir, textoDe, useDatos, useMia, type AppT, type Resumen, type Version } from '@/lib/taller'
import { MiAppPage, Versiones } from '@/routes/mi/MiAppPage'
import { SinTerminar } from '@/routes/mi/paginas'
import { SIMPLE } from '@/lib/computador'
import { useAjustes, type AjustesT } from './ajustes'
import { Archivos, type PanelLado } from './Archivos'
import { dejarBorrador } from '@/lib/borrador-chat'
import { Anotar } from './Notas'
import { IR, tomarIr } from '@/lib/notas'
import { hayEscritorio, useEstados } from './conexion'
import { escribeComando } from './comando'
import type { Parte } from './Marco'
import { Simbolo } from './Terminal'
import { useVentanas } from './ventanas'
import { VerDetalle } from './VerDetalle'

// ---------------------------------------------------------------- la mesa: tu código y tu app, con la terminal encima
export function MesaPage() {
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (error && !app) return <Hoja titulo="Puzel"><Dicho>{error}</Dicho></Hoja>
  if (!app) return <BienvenidaPage />
  // mientras se hace por primera vez, lo que importa es el avance
  return app.hecha ? <Mesa key={app.id} app={app} /> : <MiAppPage />
}
function Mesa({ app }: { app: Resumen }) {
  // el mismo editor de «Archivos», con las carpetas escondidas, y la app funcionando al lado
  return <Archivos a={app} compacto lado={(p) => <AppAlLado app={app} panel={p} />} />
}
/** Lo que el motor sabe de una carpeta tuya para mostrarla aquí (ver packages/puzel/src/lado-abierta.ts). */
interface LadoAbierta { tipo: 'web' | 'otra' | 'nada'; marco?: string | null; leeme: string | null; pedido: string; imagen: { ruta: string; cuando: string; src: string } | null; direccion: string | null }

/** Tu app funcionando, con pagos y correos de prueba. En una carpeta tuya, lo que la IA encendió contigo. */
export function AppAlLado({ app, panel, className }: { app: Resumen; panel?: PanelLado; className?: string }) {
  const t = useT()
  const [vista, setVista] = useState<string | null>(null)
  const [estado, setEstado] = useState<'abriendo' | 'lista' | 'mal'>('abriendo')
  const [error, setError] = useState('')
  const [detalle, setDetalle] = useState('')
  const [cel, setCel] = useState(false)
  const [vez, setVez] = useState(0)
  // desde «Notas»: se abre en la página de la nota
  const [pagina] = useState(() => { const p = tomarIr(IR.pagina(app.id)) ?? ''; return /^\/(?!\/)\S*$/.test(p) ? p : '' })
  const lado = useLado(app)
  // una carpeta tuya: Puzel la enciende solo si es una app web (Vite con Vue, Svelte o React, Next, Nuxt, Astro o SvelteKit)
  const enciende = !app.abierta || lado?.tipo === 'web'
  const abrir = useCallback(
    async (rearmar: boolean) => {
      setEstado('abriendo')
      setError('')
      setDetalle('')
      try {
        // en una carpeta tuya no se rearma: se apaga y se vuelve a encender
        if (rearmar && app.abierta) await pedir(`/apps/${app.id}/cerrar`, {})
        const a = await pedir<AppT>(`/apps/${app.id}/${rearmar && !app.abierta ? 'refrescar' : 'abrir'}`, {})
        setVista(a.vista?.url ?? null)
        setVez((n) => n + 1)
        setEstado('lista')
      } catch (e) {
        setEstado('mal')
        setError(textoDe(e))
        setDetalle(detalleDe(e))
      }
    },
    [app.id, app.abierta],
  )
  useEffect(() => void (enciende && abrir(false)), [abrir, enciende])
  const ancho = cel ? 390 : 1180
  // lo que anunció la IA se muestra en el marco; si no, la última imagen
  const url = enciende ? vista : (lado?.direccion ?? null)
  const pedirIa = () => {
    if (!lado || !panel) return
    dejarBorrador(app.id, lado.pedido)
    panel.abrirIa()
  }
  return (
    <section aria-label={t('pantalla-ajustes-2.asivaquedando.titulo')} className={cn('flex w-full min-w-0 flex-col bg-fondo', className)}>
      <div className="flex h-12 shrink-0 items-center bg-fondo pr-2 pl-4">
        <h2 className="truncate font-semibold">{t('pantalla-ajustes-2.asivaquedando.titulo')}</h2>
        <span className="ml-auto flex">
          {url && <Anotar app={app.id} conPagina ligada={() => ({ tipo: 'pagina', ruta: paginaQueSeVe(app.nombre) ?? (pagina || '/') })} className={btn({ variant: 'ghost', size: 'icon-sm' })}><StickyNote aria-label={t('pantalla-ajustes-2.asivaquedando.anotar')} /></Anotar>}
          {url && <Button variant="ghost" size="icon-sm" aria-label={cel ? t('pantalla-ajustes-2.asivaquedando.ver_computador') : t('pantalla-ajustes-2.asivaquedando.ver_celular')} title={cel ? t('pantalla-ajustes-2.asivaquedando.ver_computador') : t('pantalla-ajustes-2.asivaquedando.ver_celular')} onClick={() => setCel((x) => !x)}>{cel ? <Monitor /> : <Smartphone />}</Button>}
          {enciende && <Button variant="ghost" size="icon-sm" aria-label={t('pantalla-ajustes-2.asivaquedando.rearmar')} title={t('pantalla-ajustes-2.asivaquedando.rearmar')} disabled={estado === 'abriendo'} onClick={() => void abrir(true)}><RefreshCw className={cn(estado === 'abriendo' && 'motion-safe:animate-spin')} /></Button>}
          {url && <a className={btn({ variant: 'ghost', size: 'icon-sm' })} aria-label={t('pantalla-ajustes-2.asivaquedando.abrir_aparte')} title={t('pantalla-ajustes-2.asivaquedando.abrir_aparte')} href={url} target="_blank" rel="noreferrer"><ArrowUpRight /></a>}
          {panel && <Button variant="ghost" size="icon-sm" aria-label={t('pantalla-ajustes-2.asivaquedando.cerrar')} title={t('pantalla-ajustes-2.asivaquedando.cerrar')} onClick={panel.cerrar}><X /></Button>}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden bg-fondo p-4">
        {enciende && estado !== 'mal' ? (
          !vista ? <Espera>{lado?.marco ? t('pantalla-ajustes-2.asivaquedando.encendiendo_marco', { marco: lado.marco }) : t('pantalla-ajustes-2.asivaquedando.encendiendo')}</Espera> : <Marquito url={pagina && vista ? new URL(pagina, vista).href : vista} ancho={ancho} clave={`${vez}${cel}`} nombre={app.nombre} />
        ) : !app.abierta ? (
          <Dicho der={<Button onClick={() => void abrir(true)}>{t('pantalla-ajustes-2.asivaquedando.reintentar')}</Button>}>{error}<VerDetalle detalle={detalle} /></Dicho>
        ) : !lado ? (
          <Espera>{t('pantalla-ajustes-2.asivaquedando.mirando_carpeta')}</Espera>
        ) : (
          <TuCarpeta lado={lado} url={url} ancho={ancho} clave={`${vez}${cel}`} nombre={app.nombre} problema={lado.tipo === 'web' ? error : ''} alPedir={panel ? pedirIa : undefined} />
        )}
      </div>
    </section>
  )
}
/** Lo que dice el motor de una carpeta tuya; se mira de nuevo cada tanto por si la IA dejó una imagen o una dirección. */
function useLado(app: Resumen): LadoAbierta | null {
  const [l, setL] = useState<LadoAbierta | null>(null)
  useEffect(() => {
    if (!app.abierta) return
    let vivo = true
    let ya = ''
    let src = ''
    const mirar = () =>
      document.visibilityState === 'visible' &&
      void pedir<LadoAbierta>(`/apps/${app.id}/lado?ya=${encodeURIComponent(ya)}`).then((x) => {
        if (!vivo) return
        if (x.imagen) {
          if (x.imagen.src) src = x.imagen.src
          ya = `${x.imagen.ruta}@${x.imagen.cuando}`
          x = { ...x, imagen: { ...x.imagen, src } }
        }
        setL((antes) => (JSON.stringify(antes) === JSON.stringify(x) ? antes : x))
      }, () => {})
    mirar()
    const r = setInterval(mirar, 5000)
    return () => (vivo = false, clearInterval(r))
  }, [app.id, app.abierta])
  return l
}
/** Una carpeta tuya que Puzel no enciende solo: se le pide a la IA, y se ve lo que salga. */
function TuCarpeta({ lado, url, ancho, clave, nombre, problema, alPedir }: { lado: LadoAbierta; url: string | null; ancho: number; clave: string; nombre: string; problema: string; alPedir?: () => void }) {
  const t = useT()
  if (url) return <Marquito url={url} ancho={ancho} clave={clave} nombre={nombre} />
  if (lado.tipo === 'nada')
    return (
      <div className="max-h-full space-y-2 overflow-y-auto rounded-xl bg-card px-5 py-4 [overflow-wrap:anywhere]">
        <p className="font-semibold">{t('pantalla-ajustes-2.tucarpeta.nada')}</p>
        <p className="text-muted-foreground">{t('pantalla-ajustes-2.tucarpeta.trae')}{lado.leeme ? <>{t('pantalla-ajustes-2.tucarpeta.como')}<strong className="text-foreground">{lado.leeme}</strong>{t('pantalla-ajustes-2.tucarpeta.cierra')}</> : t('pantalla-ajustes-2.tucarpeta.textos')}{t('pantalla-ajustes-2.tucarpeta.fin')}</p>
      </div>
    )
  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto [scrollbar-width:thin]">
      <div className="shrink-0 space-y-3 rounded-xl bg-card px-5 py-4 [overflow-wrap:anywhere]">
        <p className="font-semibold">{t('pantalla-ajustes-2.tucarpeta.es_tuya')}</p>
        <p className="text-muted-foreground">{t('pantalla-ajustes-2.tucarpeta.no_enciende')}{lado.leeme && <>{t('pantalla-ajustes-2.tucarpeta.va_leer')} <strong className="text-foreground">{lado.leeme}</strong>{t('pantalla-ajustes-2.tucarpeta.para_saber')}</>}</p>
        {problema && <p className="text-sm text-muted-foreground">{t('pantalla-ajustes-2.tucarpeta.problema', { problema })}</p>}
        {alPedir && <Button variant="primary" size="md" onClick={alPedir} className="h-auto min-h-10 max-w-full shrink py-2 text-left whitespace-normal"><Sparkles /> <span className="min-w-0">{t('pantalla-ajustes-2.tucarpeta.pedir_ia')}</span></Button>}
        <p className="text-sm text-muted-foreground">{t('pantalla-ajustes-2.tucarpeta.explica')}</p>
      </div>
      {lado.imagen?.src && (
        <figure className="flex min-h-48 flex-1 flex-col gap-2">
          <img src={lado.imagen.src} draggable={false} alt={t('pantalla-ajustes-2.tucarpeta.imagen_alt', { ruta: lado.imagen.ruta })} className="min-h-0 flex-1 rounded-xl bg-white object-contain [image-rendering:pixelated]" />
          <figcaption className="truncate text-sm text-muted-foreground" title={lado.imagen.ruta}>{lado.imagen.ruta}</figcaption>
        </figure>
      )}
    </div>
  )
}
/** La página que se está viendo en tu app, si el navegador deja saberla. */
function paginaQueSeVe(nombre: string): string | null {
  try {
    const f = [...document.querySelectorAll('iframe')].find((x) => x.title === `${nombre}, funcionando`)
    const p = f?.contentWindow?.location.pathname
    return p && p.startsWith('/') ? p + (f!.contentWindow!.location.search || '') : null
  } catch {
    return null
  }
}
/** Se ve como en una pantalla de verdad, achicada para que quepa. */
function Marquito({ url, ancho, clave, nombre }: { url: string; ancho: number; clave: string; nombre: string }) {
  const [caja, setCaja] = useState<HTMLDivElement | null>(null)
  const [t, setT] = useState({ w: 0, h: 0 })
  useEffect(() => {
    if (!caja) return
    const o = new ResizeObserver(([e]) => e && setT({ w: e.contentRect.width, h: e.contentRect.height }))
    o.observe(caja)
    return () => o.disconnect()
  }, [caja])
  const k = t.w ? Math.min(1, t.w / ancho) : 1
  return (
    <div ref={setCaja} className="h-full overflow-hidden">
      <iframe key={clave} src={url} title={`${nombre}, funcionando`} sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox" className="origin-top-left rounded-xl border-0 bg-white" style={{ width: ancho, height: t.h / k, transform: `scale(${k})`, marginInline: ancho < t.w ? (t.w - ancho) / 2 : 0 }} />
    </div>
  )
}

// ---------------------------------------------------------------- bienvenida
export function BienvenidaPage() {
  const t = useT()
  const { apps } = useMiApp()
  const { elegir } = useMia()
  const ir = useNavigate()
  const O = [
    { i: <Plus />, t: t('pantalla-ajustes-2.bienvenida.crear'), d: t('pantalla-ajustes-2.bienvenida.crear_detalle'), a: <Link to="/crear" search={{}} className={btn({ variant: 'primary', size: 'md' })}>{t('pantalla-ajustes-2.bienvenida.empezar')}</Link> },
    { i: <Download />, t: t('pantalla-ajustes-2.bienvenida.ya_hecha'), d: t('pantalla-ajustes-2.bienvenida.ya_hecha_detalle'), a: <Link to="/hechas" search={{}} className={btn({ size: 'md' })}>{t('pantalla-ajustes-2.bienvenida.elegir')}</Link> },
    { i: <FolderOpen />, t: t('pantalla-ajustes-2.bienvenida.abrir_tuya'), d: t('pantalla-ajustes-2.bienvenida.abrir_tuya_detalle'), a: <AbrirCarpeta variant="ghost" /> },
    { i: <Package />, t: t('pantalla-ajustes-2.bienvenida.buscar_pieza'), d: t('pantalla-ajustes-2.bienvenida.buscar_pieza_detalle'), a: <Link to="/book" search={{}} className={btn({ size: 'md' })}>{t('pantalla-ajustes-2.bienvenida.mirar')}</Link> },
  ]
  const terminal = hayEscritorio()
  // con algo a la derecha (terminales o tus apps), en un área ancha va en dos columnas
  const dos = terminal || !!apps?.length
  return (
    // centrado «seguro»: si cabe queda al medio (un poco más arriba), si no, empieza arriba con aire y se desplaza
    <div className="@container h-full overflow-y-auto">
      <div className={cn('mx-auto flex min-h-full w-full flex-col px-8 pt-12 pb-20', dos ? 'max-w-[760px] @min-[1120px]:max-w-[1200px] @min-[1120px]:px-12' : 'max-w-[760px]')}>
        <div className={cn('my-auto grid gap-12', dos && '@min-[1120px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @min-[1120px]:gap-x-12')}>
          <div data-bloque="titulo" className={cn('flex items-center gap-5', dos && '@min-[1120px]:col-span-2')}>
            <Logo className="size-[70px] shrink-0" />
            <div>
              <h1 className="text-[32px] leading-tight font-semibold tracking-tight">{t('pantalla-ajustes-2.bienvenida.titulo')}</h1>
              <p className="mt-1.5 text-[17px] text-muted-foreground">{t('pantalla-ajustes-2.bienvenida.bajada')}</p>
            </div>
          </div>
          <div data-bloque="opciones"><Caja><Lista>{O.map((o) => <Renglon key={o.t} antes={<span className="text-enlace [&_svg]:size-5">{o.i}</span>} titulo={o.t} detalle={o.d}>{o.a}</Renglon>)}</Lista></Caja></div>
          {dos && (
            <div className="flex min-w-0 flex-col gap-12">
              {terminal && (
                <section data-bloque="terminal">
                  <h2 className="mb-4 font-semibold">{t('pantalla-ajustes-2.bienvenida.terminal_titulo')}</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {([['claude', 'Claude Code'], ['opencode', 'OpenCode'], ['codex', 'Codex'], ['vacia', 'Terminal']] as const).map(([q, n]) => (
                      <button key={q} type="button" onClick={() => void useVentanas.getState().abrir(q)} className="flex h-[50px] min-w-0 cursor-pointer items-center justify-center gap-3 rounded-[10px] bg-[#0c0d0e] px-3 font-medium whitespace-nowrap text-white hover:bg-[#1d1f21] dark:bg-[var(--boton-gris)] dark:hover:bg-[var(--boton-gris-encima)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"><Simbolo e={{ programa: q === 'vacia' ? '' : q, simbolo: '' }} />{q === 'vacia' ? t('pantalla-ajustes-2.bienvenida.terminal_vacia') : n}</button>
                    ))}
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">{t('pantalla-ajustes-2.bienvenida.terminal_ojo')}</p>
                </section>
              )}
              {!!apps?.length && (
                <section data-bloque="apps">
                  <h2 className="mb-4 font-semibold">{t('pantalla-ajustes-2.tus_apps')}</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {apps.slice(0, 4).map((a) => (
                      <button key={a.id} type="button" onClick={() => (elegir(a.id), void ir({ to: '/' }))} className="flex min-w-0 cursor-pointer items-center gap-3 rounded-[11px] bg-card p-3 text-left hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"><Portada a={a} className="h-14 !w-[88px] rounded-md" /><span className="min-w-0"><span className="block truncate font-semibold">{a.nombre}</span><span className="block text-sm text-muted-foreground">{ESTADO[a.fase]}</span></span></button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
function Portada({ a, className }: { a: Resumen; className?: string }) {
  const t = useT()
  const { datos } = useDatos<{ versiones: Version[] }>(a.hecha ? `/apps/${a.id}` : null)
  const v = datos?.versiones.find((x) => x.foto)
  return <Foto ruta={a.hecha && !datos ? null : v ? `/apps/${a.id}/foto/${v.id}/computador` : null} alt={t('pantalla-ajustes-2.portada.de', { nombre: a.nombre })} sin={a.hecha ? t('pantalla-ajustes-2.portada.sin_foto') : t('pantalla-ajustes-2.portada.construccion')} className={cn('shrink-0 text-xs [&_svg]:size-4', className)} />
}

// ---------------------------------------------------------------- tus apps
export function TusAppsPage() {
  const t = useT()
  const { apps, app, error } = useMiApp()
  const { elegir } = useMia()
  const ir = useNavigate()
  if (!apps) return <Espera />
  return (
    <Hoja titulo={t('pantalla-ajustes-2.tus_apps')} bajada={t('pantalla-ajustes-2.tusapps.bajada')}>
      {error && <Dicho>{error}</Dicho>}
      <ul className="grid gap-5 sm:grid-cols-2">
        {apps.map((a) => (
          <li key={a.id} className={cn('overflow-hidden rounded-[13px] bg-card', a.id === app?.id && 'bg-ring/12')}>
            <Portada a={a} className="!h-[196px] text-sm" />
            <div className="flex flex-wrap items-center gap-3 p-4">
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{a.nombre}</span><span className="block text-sm text-muted-foreground">{a.abierta ? t('pantalla-ajustes-2.tusapps.carpeta_tuya') : andando(a.fase) ? `${a.ahora}…` : ESTADO[a.fase]}{a.reglas ? t('pantalla-ajustes-2.tusapps.reglas', { cumple: a.reglas.cumple, total: a.reglas.total }) : ''}</span></span>
              {a.id === app?.id ? <Etiqueta azul>{t('pantalla-ajustes-2.tusapps.actual')}</Etiqueta> : <Button size="md" onClick={() => (elegir(a.id), void ir({ to: '/' }))}>{t('pantalla-ajustes-2.tusapps.trabajar')}</Button>}
              <BorrarApp a={a} chico />
            </div>
          </li>
        ))}
        <li className="grid min-h-[262px] place-items-center rounded-[13px] bg-card">
          <div className="flex flex-col items-center gap-3"><Link to="/crear" search={{}} className={btn({ variant: 'primary', size: 'md' })}><Plus /> {t('pantalla-ajustes-2.bienvenida.crear')}</Link><Link to="/hechas" search={{}} className={btn({ variant: 'ghost', size: 'md' })}>{t('pantalla-ajustes-2.tusapps.ya_hecha')}</Link><AbrirCarpeta /><span className="text-sm text-muted-foreground">{t('pantalla-ajustes-2.tusapps.arrastra')}</span></div>
        </li>
      </ul>
    </Hoja>
  )
}

// ---------------------------------------------------------------- tu computador
function Actualizar() {
  const t = useT()
  const [x, setX] = useState<{ haciendo?: string; nueva?: string | null; error?: string }>({})
  const buscar = () => {
    setX({ haciendo: t('pantalla-ajustes-2.actualizar.buscando') })
    window.puzelEscritorio!.actualizar('buscar').then((r) => setX({ nueva: r?.nueva ?? null }), (e) => setX({ error: limpiaError(e) }))
  }
  const poner = () => {
    setX((z) => ({ ...z, haciendo: t('pantalla-ajustes-2.actualizar.bajando') }))
    window.puzelEscritorio!.actualizar('poner').catch((e) => setX({ error: limpiaError(e) }))
  }
  return (
    <>
      {x.nueva ? <Button size="md" variant="primary" disabled={!!x.haciendo} onClick={poner}><Download /> {x.haciendo ?? t('pantalla-ajustes-2.actualizar.poner', { nueva: x.nueva })}</Button> : <Button size="md" variant="primary" disabled={!!x.haciendo} onClick={buscar}><Download /> {x.haciendo ?? t('pantalla-ajustes-2.actualizar.boton')}</Button>}
      {(x.error || x.nueva === null) && <span role="status" className="w-full text-sm text-muted-foreground">{x.error ?? t('pantalla-ajustes-2.actualizar.al_dia')}</span>}
    </>
  )
}
const limpiaError = (e: unknown) => textoDe(e).replace(/^Error invoking remote method '\w+': (Error: )?/, '')
/** La pestaña «Tu computador» de Ajustes: qué tienes para crear y probar apps, y actualizar Puzel. */
function TuComputador() {
  const t = useT()
  const { datos, error, otraVez } = useDatos<{ partes: Parte[] }>('/computador')
  const aj = useDatos<{ carpeta: string }>('/ajustes')
  const { apps } = useMiApp()
  const terminales = useEstados((s) => s.lista)
  const mal = datos?.partes.filter((p) => !p.bien).length ?? 0
  // la barra de abajo dice lo mismo que esta pestaña
  useEffect(() => void (datos && dispatchEvent(new CustomEvent('puzel:computador', { detail: datos.partes }))), [datos])
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="min-w-0 flex-[1_1_260px]">
          <h2 className="text-xl font-semibold">{!datos ? t('pantalla-ajustes-2.tucomputador.revisando') : mal ? (mal === 1 ? t('pantalla-ajustes-2.tucomputador.falta_una') : t('pantalla-ajustes-2.tucomputador.falta_varias', { n: mal })) : t('pantalla-ajustes-2.tucomputador.listo')}</h2>
          <p className="text-muted-foreground">{t('pantalla-ajustes-2.tucomputador.bajada')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5"><Button size="md" onClick={otraVez}><RefreshCw /> {t('pantalla-ajustes-2.tucomputador.revisar')}</Button><Actualizar /></div>
      </div>
      {error && <Dicho>{error}</Dicho>}
      <div className="flex flex-wrap items-start gap-5">
        <Caja className="flex-[3_1_420px]">
          <Cabeza nota={datos && t('pantalla-sueltos-1.tucomputador.cuantas_partes', { bien: datos.partes.filter((p) => p.bien).length, total: datos.partes.length })}>{t('pantalla-ajustes-2.tucomputador.titulo')}</Cabeza>
          {datos ? (
            <Lista>
              {datos.partes.map((p) => (
                <Renglon key={p.que} antes={<Punto estado={p.bien ? 'listo' : p.bien === null ? 'falta' : 'mal'} />} titulo={SIMPLE[p.que] ?? p.que} detalle={p.detalle}>{!p.bien && p.arreglo && <Button size="md" onClick={() => void escribeComando(p.arreglo!)}>{t('pantalla-ajustes-2.tucomputador.arreglar')}</Button>}</Renglon>
              ))}
            </Lista>
          ) : !error && <Espera>{t('pantalla-ajustes-2.tucomputador.estoy_revisando')}</Espera>}
        </Caja>
        <div className="flex min-w-0 flex-[2_1_300px] flex-col gap-5">
          <Caja>
            <Cabeza>{t('pantalla-ajustes-2.tucomputador.donde')}</Cabeza>
            <div className="space-y-3 px-5 py-4"><p>{apps?.length === 1 ? t('pantalla-ajustes-2.tucomputador.una_app') : t('pantalla-ajustes-2.tucomputador.varias_apps', { n: apps?.length ?? 0 })}{t('pantalla-ajustes-2.tucomputador.es_carpeta')}<span className="mt-0.5 block text-sm break-all text-muted-foreground select-all">{aj.datos?.carpeta}</span></p><Button size="md" onClick={() => window.puzelEscritorio!.abrirCarpeta()}><FolderOpen /> {t('pantalla-ajustes-2.abrir_carpeta')}</Button></div>
          </Caja>
          <Caja>
            <Cabeza>{t('pantalla-ajustes-2.tucomputador.terminales')}</Cabeza>
            {terminales.length ? <Lista>{terminales.map((e) => <Renglon key={e.id} antes={<Simbolo e={e} />} titulo={e.titulo} detalle={e.trabajando ? t('pantalla-ajustes-2.tucomputador.trabajando') : e.aviso ? t('pantalla-ajustes-2.tucomputador.termino') : t('pantalla-ajustes-2.tucomputador.esperando')}><Button onClick={() => useVentanas.getState().mostrar(e.id)}>{t('pantalla-ajustes-2.tucomputador.ver')}</Button></Renglon>)}</Lista> : <p className="px-5 py-4 text-muted-foreground">{t('pantalla-ajustes-2.tucomputador.sin_terminales')}</p>}
          </Caja>
        </div>
      </div>
    </>
  )
}

/** Lo común de las páginas que necesitan una app hecha. */
function ConApp({ children, para, titulo }: { children: (a: Resumen) => ReactNode; para: string; titulo: string }) {
  const { app, apps } = useMiApp()
  if (!apps) return <Espera />
  // sin app, la invitación a elegir una; con una app que todavía se está armando, lo que falta (como en Revisar y Terminar)
  if (!app) return <SinApp para={para} />
  if (!app.hecha) return <Hoja titulo={titulo}><SinTerminar app={app} /></Hoja>
  return children(app)
}

// ---------------------------------------------------------------- archivos
export const ArchivosPage = () => {
  const t = useT()
  return <ConApp titulo={t('pantalla-ajustes-2.archivos.titulo')} para={t('pantalla-ajustes-2.archivos.para')}>{(a) => <Archivos key={a.id} a={a} />}</ConApp>
}

// ---------------------------------------------------------------- versiones
export const VersionesPage = () => {
  const t = useT()
  return <ConApp titulo={t('pantalla-ajustes-2.versiones.titulo')} para={t('pantalla-ajustes-2.versiones.para')}>{(a) => <Historial key={a.id} id={a.id} />}</ConApp>
}
function MisVersiones({ id }: { id: string }) {
  const t = useT()
  const d = useDatos<AppT>(`/apps/${id}`)
  const [volviendo, setVolviendo] = useState(false)
  const [error, setError] = useState('')
  const volver = async (version: string) => {
    setVolviendo(true)
    setError('')
    try {
      await pedir(`/apps/${id}/volver`, { version })
      d.otraVez()
    } catch (e) {
      setError(textoDe(e))
    } finally {
      setVolviendo(false)
    }
  }
  if (!d.datos) return d.error ? <Hoja titulo={t('pantalla-ajustes-2.versiones.titulo')}><Dicho>{d.error}</Dicho></Hoja> : <Espera />
  return (
    <Hoja titulo={t('pantalla-ajustes-2.versiones.titulo')} bajada={t('pantalla-ajustes-2.versiones.bajada')}>
      {error && <Dicho>{error}</Dicho>}
      {volviendo && <p role="status" className="text-enlace">{t('pantalla-ajustes-2.versiones.volviendo')}</p>}
      {d.datos.versiones.length ? <Versiones a={d.datos} ocupado={volviendo || andando(d.datos.fase)} alVolver={(v) => void volver(v)} todas /> : <p className="text-muted-foreground">{t('pantalla-ajustes-2.versiones.vacias')}</p>}
    </Hoja>
  )
}

// ---------------------------------------------------------------- ajustes
const Tecla = ({ children }: { children: ReactNode }) => <kbd className="inline-block min-w-[34px] rounded-[7px] bg-[var(--boton-gris)] px-2 py-1 text-center font-sans text-sm">{children}</kbd>
export function AjustesPage() {
  const t = useT()
  const { ver } = useSearch({ strict: false }) as { ver?: 'computador' }
  const ir = useNavigate()
  const pestanas = hayEscritorio() ? <Pestanas etiqueta={t('pantalla-ajustes-2.ajustes.que_ajustar')} valor={ver ?? 'general'} alCambiar={(v) => void ir({ to: '/ajustes', search: v === 'computador' ? { ver: v } : {}, replace: true })} opciones={[['general', t('pantalla-ajustes-2.ajustes.general')], ['computador', <><Monitor /> {t('pantalla-ajustes-2.tucomputador.titulo')}</>]]} /> : null
  if (ver === 'computador' && hayEscritorio()) return <Hoja titulo={t('pantalla-ajustes-2.ajustes.titulo')} bajada={t('pantalla-ajustes-2.ajustes.bajada')} ancho="max-w-[920px]">{pestanas}<TuComputador /></Hoja>
  return <AjustesGenerales pestanas={pestanas} />
}
function AjustesGenerales({ pestanas }: { pestanas: ReactNode }) {
  const t = useT()
  const idioma = useIdioma((x) => x.idioma)
  const ponerIdioma = useIdioma((x) => x.poner)
  const a = useAjustes()
  const { datos, error, otraVez } = useDatos<{ tope: number; carpeta: string }>('/ajustes')
  const [captura, setCaptura] = useState(false)
  const [mal, setMal] = useState('')
  useEffect(() => {
    if (!captura) return
    const f = (e: KeyboardEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (e.key === 'Escape') return setCaptura(false)
      if (/^(Control|Shift|Alt|Meta)/.test(e.key) || e.repeat) return
      if (!e.ctrlKey && !e.altKey && !/^F\d+$/.test(e.key)) return setMal(t('pantalla-ajustes-2.ajustes.mal_ctrl'))
      if (e.ctrlKey && !e.altKey && !e.shiftKey && /^[acdklrvxz]$/i.test(e.key)) return setMal(t('pantalla-ajustes-2.ajustes.mal_atajo'))
      a.poner({ tecla: { ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, code: e.code, dice: e.key.length === 1 ? e.key.toUpperCase().replace('Ñ', 'ñ') : e.key } })
      setMal('')
      setCaptura(false)
    }
    addEventListener('keydown', f, true)
    return () => removeEventListener('keydown', f, true)
  }, [captura, a])
  return (
    <Hoja titulo={t('pantalla-ajustes-2.ajustes.titulo')} bajada={t('pantalla-ajustes-2.ajustes.bajada')} ancho="max-w-[920px]">
      {pestanas}
      <Caja>
        <Cabeza>{t('pantalla-ajustes-2.ajustes.como_se_ve')}</Cabeza>
        <Lista>
          <Renglon titulo={<label htmlFor="idioma">{t('ajustes.idioma.titulo')}</label>} detalle={t('ajustes.idioma.explica')}><Selector id="idioma" etiqueta={t('ajustes.idioma.titulo')} estilo="campo" tamano="grande" className="h-10 min-w-40" valor={idioma} onCambio={(v) => ponerIdioma(v as Idioma)} opciones={IDIOMAS.map((x) => ({ valor: x.id, texto: x.nombre }))} /></Renglon>
          <Renglon titulo={t('pantalla-ajustes-2.ajustes.colores')} detalle={t('pantalla-ajustes-2.ajustes.colores_detalle')}><Pestanas etiqueta={t('pantalla-ajustes-2.ajustes.colores')} valor={a.colores} alCambiar={(colores) => a.poner({ colores })} opciones={[['auto', t('pantalla-ajustes-2.ajustes.auto')], ['oscuro', t('pantalla-ajustes-2.ajustes.oscuro')], ['claro', t('pantalla-ajustes-2.ajustes.claro')]]} /></Renglon>
          {hayEscritorio() && <Renglon titulo={t('pantalla-ajustes-2.ajustes.tamano_letra')} detalle={t('pantalla-ajustes-2.ajustes.tamano_letra_detalle')}><Pestanas etiqueta={t('pantalla-ajustes-2.ajustes.tamano_letra')} valor={String(a.letra) as '1'} alCambiar={(x) => a.poner({ letra: Number(x) as AjustesT['letra'] })} opciones={[['1', t('pantalla-ajustes-2.ajustes.normal')], ['1.15' as '1', t('pantalla-ajustes-2.ajustes.grande')], ['1.3' as '1', t('pantalla-ajustes-2.ajustes.muy_grande')]]} /></Renglon>}
        </Lista>
      </Caja>
      <Caja>
        <Cabeza>{t('pantalla-ajustes-2.ajustes.ia_gasto')}</Cabeza>
        <Lista>
          {hayEscritorio() && <Renglon titulo={<label htmlFor="quien">{t('pantalla-ajustes-2.ajustes.quien_escribe')}</label>} detalle={t('pantalla-ajustes-2.ajustes.quien_detalle')}><Selector id="quien" etiqueta={t('pantalla-ajustes-2.ajustes.quien_escribe')} estilo="campo" tamano="grande" className="h-10 min-w-48" valor={a.agente} onCambio={(v) => a.poner({ agente: v as AjustesT['agente'] })} opciones={[{ valor: 'claude', texto: 'Claude Code', icono: <LogoIA agente="claude" /> }, { valor: 'opencode', texto: 'OpenCode', icono: <LogoIA agente="opencode" /> }, { valor: 'codex', texto: 'Codex', icono: <LogoIA agente="codex" /> }]} /></Renglon>}
          <Renglon titulo={<label htmlFor="tope">{t('pantalla-ajustes-2.ajustes.parar')}</label>} detalle={t('pantalla-ajustes-2.ajustes.parar_detalle')}><Selector id="tope" etiqueta={t('pantalla-ajustes-2.ajustes.parar')} estilo="campo" tamano="grande" className="h-10 min-w-32" disabled={!datos} valor={String(datos?.tope ?? 0.5)} onCambio={(v) => void pedir('/ajustes', { tope: Number(v) }).then(otraVez, (x) => setMal(textoDe(x)))} opciones={[0.2, 0.5, 1, 2, 5].map((n) => ({ valor: String(n), texto: 'US$' + n.toLocaleString(locale(), { minimumFractionDigits: 2 }) }))} /></Renglon>
        </Lista>
      </Caja>
      {hayEscritorio() && (
        <Caja>
          <Cabeza>{t('pantalla-ajustes-2.ajustes.la_terminal')}</Cabeza>
          <Lista>
            <Renglon titulo={t('pantalla-ajustes-2.ajustes.mostrar_esconder')} detalle={captura ? t('pantalla-ajustes-2.ajustes.captura_detalle') : t('pantalla-ajustes-2.ajustes.tecla_detalle')}>
              <span className="flex items-center gap-1.5" aria-live="polite">{captura ? <span className="text-enlace">{t('pantalla-ajustes-2.ajustes.esperando')}</span> : <>{a.tecla.ctrl && <Tecla>Ctrl</Tecla>}{a.tecla.alt && <Tecla>Alt</Tecla>}{a.tecla.shift && <Tecla>{t('pantalla-ajustes-2.ajustes.mayus')}</Tecla>}<Tecla>{a.tecla.dice}</Tecla></>}</span>
              <Button size="md" onClick={() => (setMal(''), setCaptura((x) => !x))}>{captura ? t('pantalla-ajustes-2.ajustes.cancelar') : t('pantalla-ajustes-2.ajustes.cambiar')}</Button>
            </Renglon>
            <Renglon titulo={t('pantalla-ajustes-2.ajustes.solo_app')} detalle={t('pantalla-ajustes-2.ajustes.solo_app_detalle')}><label className="inline-flex cursor-pointer items-center"><input type="checkbox" className="puzel-check !size-5" checked={a.soloApp} onChange={(e) => a.poner({ soloApp: e.target.checked })} /><span className="sr-only">{t('pantalla-ajustes-2.ajustes.solo_app')}</span></label></Renglon>
            <Renglon titulo={t('pantalla-ajustes-2.ajustes.avisar')} detalle={t('pantalla-ajustes-2.ajustes.avisar_detalle')}><label className="inline-flex cursor-pointer items-center gap-2"><input type="checkbox" className="puzel-check !size-5" checked={a.avisar} onChange={(e) => a.poner({ avisar: e.target.checked })} /><span className="sr-only">{t('pantalla-ajustes-2.ajustes.avisar')}</span></label></Renglon>
            <Renglon titulo={t('pantalla-ajustes-2.ajustes.aviso_github')} detalle={t('pantalla-ajustes-2.ajustes.aviso_github_detalle')}><label className="inline-flex cursor-pointer items-center gap-2"><input type="checkbox" className="puzel-check !size-5" checked={a.avisoGitHub} onChange={(e) => a.poner({ avisoGitHub: e.target.checked })} /><span className="sr-only">{t('pantalla-ajustes-2.ajustes.aviso_github')}</span></label></Renglon>
          </Lista>
        </Caja>
      )}
      <Caja>
        <Cabeza>{t('pantalla-ajustes-2.tus_apps')}</Cabeza>
        <Lista><Renglon titulo={t('pantalla-ajustes-2.ajustes.donde_guardan')} detalle={<span className="select-all">{datos?.carpeta ?? '…'}</span>}>{hayEscritorio() && datos && <Button size="md" onClick={() => window.puzelEscritorio!.abrirCarpeta()}><FolderOpen /> {t('pantalla-ajustes-2.abrir_carpeta')}</Button>}</Renglon></Lista>
      </Caja>
      {(mal || error) && <Dicho>{mal || error}</Dicho>}
    </Hoja>
  )
}
