/** La ventana de Puzel: barra con tu app, riel, menú, la página, la barra de abajo y las terminales por encima de todo. */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, Outlet, useNavigate } from '@tanstack/react-router'
import { BookOpen, PanelLeftClose, PanelLeftOpen, Check, ChevronDown, Download, Eye, FileText, FlaskConical, House, LayoutGrid, LayoutTemplate, ListChecks, Monitor, Network, Plug, Plus, Puzzle, Search, ShieldCheck, SlidersHorizontal, StickyNote, Store, Terminal, UsersRound } from '@/components/icons'
import { openPalette } from '@/components/book/overlays'
import { Logo } from '@/components/Puzle'
import { useArrastrarCarpeta } from '@/components/AbrirCarpeta'
import { useMiApp } from '@/components/piezas-ui'
import { btn, Button, Dialog, toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { avisoEquipo, enVela, teNecesita } from '@/lib/dos-ia'
import { locale, t as tr, useT } from '@/lib/idioma'
import { andando, ESTADO, pedir, textoDe, useMia, type Version } from '@/lib/taller'
import { pendientes } from '@/lib/notas'
import { dichoComputador } from '@/lib/computador'
import { useNotasDe } from './Notas'
import { aplicar, useAjustes } from './ajustes'
import { conectar, pe, useEstados } from './conexion'
import { BarraGit, IconoGit, useGit } from './Cambios'
import { Terminales } from './Terminal'
import { AvisoCelular } from './AvisoCelular'
import { PermisosServicios } from './PermisosServicios'
import { useVentanas } from './ventanas'
import { BarraApps, useAvisoTermino } from './BarraApps'
import { esperaRevision, IndicadorApp } from '@/components/EstadoApp'

export interface Parte { que: string; bien: boolean | null; detalle: string; arreglo?: string }
interface Cuentas { falta: number; pruebas: number | null; deTantas: number | null; versiones: number }
const arrastra = { WebkitAppRegion: 'drag' } as CSSProperties
const quieto = { WebkitAppRegion: 'no-drag' } as CSSProperties
const foco = 'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'

const RIEL = () => [['/', tr('pantalla-marco.riel.codigo'), Puzzle], ['/tus-apps', tr('pantalla-marco.comun.tus_apps'), LayoutGrid], ['/archivos', tr('pantalla-marco.riel.archivos'), FileText], ['buscar', tr('pantalla-marco.riel.buscar'), Search], ['/book', tr('pantalla-marco.riel.piezas'), BookOpen]] as const
// «Terminar» junta Qué falta, Qué agregar y Publicar; «Revisar» junta Revisar, Pruebas y Código limpio
const DE_APP = () => [['/mi/terminar', tr('pantalla-marco.menu.terminar'), ListChecks, 'falta'], ['/mi/revisar', tr('pantalla-marco.menu.revisar'), FlaskConical, ''], ['/mi/ciberseguridad', tr('pantalla-marco.menu.ciberseguridad'), ShieldCheck, ''], ['/mi/equipo', tr('pantalla-equipo.titulo'), UsersRound, ''], ['/notas', tr('pantalla-marco.menu.notas'), StickyNote, 'notas']] as const
const PARA_APP = () => [['/book', tr('pantalla-marco.riel.piezas'), BookOpen], ['/canvas', tr('pantalla-marco.menu.disenar'), LayoutTemplate], ['/hechas', tr('pantalla-marco.menu.hechas'), Download], ['/conexiones', tr('tienda.menu'), Store]] as const
// «Tu computador» es una pestaña de Ajustes; la barra de abajo lleva ahí
const DE_PUZEL = () => [['/conectar', tr('pantalla-marco.menu.conectar'), Plug], ['/ajustes', tr('pantalla-marco.menu.ajustes'), SlidersHorizontal]] as const

function Item({ to, n, I, cuenta }: { to: string; n: string; I: typeof House; cuenta?: number | null }) {
  return (
    <Link to={to} className={cn('flex h-9 shrink-0 items-center gap-3 rounded-lg px-2.5 font-medium text-foreground/90 hover:bg-[var(--lado-encima)]', foco)} activeProps={{ className: '!bg-[var(--lado-activo)] text-foreground', 'aria-current': 'page' }}>
      <I className="size-[17px] shrink-0 text-enlace" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{n}</span>
      {!!cuenta && <span className="text-sm text-muted-foreground tabular-nums">{cuenta}</span>}
    </Link>
  )
}
/** El selector de arriba: con qué app trabajas. */
function TuApp() {
  const t = useT()
  const { apps, app } = useMiApp()
  const { elegir } = useMia()
  const ir = useNavigate()
  const [abierto, setAbierto] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierto) return
    ref.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    const f = (e: Event) => (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) && setAbierto(false)
    addEventListener('pointerdown', f, true)
    addEventListener('keydown', f, true)
    return () => (removeEventListener('pointerdown', f, true), removeEventListener('keydown', f, true))
  }, [abierto])
  if (!apps?.length) return null
  const fila = cn('flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-accent', foco)
  return (
    <div ref={ref} className="relative" style={quieto}>
      <button type="button" aria-haspopup="menu" aria-expanded={abierto} onClick={() => setAbierto((x) => !x)} className={cn('flex h-[34px] cursor-pointer items-center gap-2.5 rounded-lg bg-[var(--boton-gris)] px-3 font-medium hover:bg-[var(--boton-gris-encima)]', foco)}>
        <span className="max-w-60 truncate">{app?.nombre ?? t('pantalla-marco.tuapp.elige')}</span>
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
      </button>
      {abierto && (
        <div role="menu" aria-label={t('pantalla-marco.comun.tus_apps')} className="absolute top-10 left-0 z-[70] max-h-[70vh] w-72 overflow-y-auto rounded-xl bg-popover p-1.5 shadow-[0_8px_28px_rgb(0_0_0/0.3)]">
          {apps.map((a) => (
            <button key={a.id} type="button" role="menuitem" className={fila} onClick={() => (elegir(a.id), setAbierto(false), void ir({ to: '/' }))}>
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{a.nombre}</span><span className="block text-[13px] text-muted-foreground">{ESTADO[a.fase]}</span></span>
              <IndicadorApp app={a} />
              {a.id === app?.id && <Check className="size-4 text-enlace" aria-label={t('pantalla-marco.tuapp.de_ahora')} />}
            </button>
          ))}
          <div className="my-1.5 h-px bg-border" />
          <Link to="/crear" search={{}} role="menuitem" className={fila} onClick={() => setAbierto(false)}><Plus className="size-4 text-enlace" aria-hidden /> {t('pantalla-marco.tuapp.crear_otra')}</Link>
        </div>
      )}
    </div>
  )
}
const Vent = ({ n, d, alPulsar, rojo }: { n: string; d: string; alPulsar: () => void; rojo?: boolean }) => (
  <button type="button" aria-label={n} title={n} onClick={alPulsar} style={quieto} className={cn('grid h-12 w-[46px] cursor-pointer place-items-center text-muted-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring', rojo ? 'hover:bg-[#b5443b] hover:text-white' : 'hover:bg-accent hover:text-foreground')}>
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><path d={d} /></svg>
  </button>
)
const hace = (x: string) => {
  const m = Math.round((Date.now() - new Date(x).getTime()) / 60_000)
  return m < 1 ? tr('pantalla-marco.comun.reciente') : m < 60 ? tr('pantalla-marco.comun.hace_minutos', { n: m }) : m < 1440 ? tr('pantalla-marco.comun.hace_horas', { n: Math.round(m / 60) }) : tr('pantalla-marco.comun.hace_dias', { n: Math.round(m / 1440) })
}
/** Cuando la IA de la terminal termina, se guarda una versión de la app; probarla queda a un botón. */
function useRecoger(alGuardar: () => void) {
  const lista = useEstados((s) => s.lista)
  const antes = useRef(new Map<string, boolean>())
  useEffect(() => {
    for (const e of lista) {
      const trabajaba = antes.current.get(e.id)
      antes.current.set(e.id, e.trabajando || (e.programa !== '' && e.programa !== 'otro' && e.programa !== 'claude'))
      // el historial anota quién trabajaba cuando cambió algo
      const prog = ({ claude: 'Claude Code', opencode: 'OpenCode', codex: 'Codex' } as Record<string, string>)[e.programa]
      if (prog && !!trabajaba !== !!antes.current.get(e.id)) void pedir('/actividad', { carpeta: e.carpeta, quien: `${prog} en la terminal`, trabajando: !!antes.current.get(e.id) }).catch(() => {})
      if (!trabajaba || antes.current.get(e.id)) continue
      const app = useMia.getState().apps?.find((a) => e.carpeta.endsWith(`/${a.id}`))
      if (!app?.hecha || andando(app.fase)) continue
      const texto = /^(Claude Code|OpenCode|Codex|Terminal)$/.test(e.titulo) ? tr('pantalla-marco.recoger.cambio_terminal') : e.titulo
      pedir<{ cambio: boolean }>(`/apps/${app.id}/recoger`, { texto }).then((r) => {
        if (!r.cambio) return
        alGuardar()
        toast(tr('pantalla-marco.recoger.version_guardada'), { label: tr('pantalla-marco.recoger.probarla'), onClick: () => void pedir(`/apps/${app.id}/recoger`, { probar: true, texto }).then(() => (useMia.getState().elegir(app.id), useMia.getState().cargar()), (x) => toast(textoDe(x))) })
      }, () => {})
    }
  }, [lista, alGuardar])
}
/** Avisos del sistema: solo si Puzel no está a la vista. */
function useAvisos() {
  const lista = useEstados((s) => s.lista)
  const apps = useMia((s) => s.apps)
  const antes = useRef(new Map<string, boolean>())
  const entreDos = useRef(new Set<string>())
  useEffect(() => {
    const ahora: [string, boolean, string][] = [...lista.map((e): [string, boolean, string] => [e.id, e.trabajando, e.titulo]), ...(apps ?? []).map((a): [string, boolean, string] => [`app-${a.id}`, andando(a.fase), a.nombre])]
    for (const [id, t, nombre] of ahora) {
      const a = apps?.find((x) => `app-${x.id}` === id)
      // el de dos IA dice por qué pararon: terminaron, falta aprobar, se acabó el cupo o necesitan a la persona
      const dice = a && entreDos.current.has(id) ? avisoEquipo(a, Date.now(), tr, locale()) : tr('pantalla-marco.avisos.termino', { nombre })
      if (antes.current.get(id) && !t && dice && useAjustes.getState().avisar) pe().avisar(dice)
      antes.current.set(id, t)
      if (a?.equipo?.andando) entreDos.current.add(id)
      else entreDos.current.delete(id)
    }
    // si van a seguir solas cuando vuelva el cupo, cerrar también corta ese trabajo
    const esperan = (apps ?? []).filter((a) => a.equipo?.estado === 'esperando' && a.equipo.retomarSola && a.equipo.espera !== null).map((a) => a.nombre)
    pe().ocupado([...ahora.filter(([, t]) => t).map(([, , n]) => n), ...esperan])
  }, [lista, apps])
  // que el computador no se duerma mientras trabajan dos IA. La cuenta se rehace cada minuto: la espera puede ser larga
  useEffect(() => {
    const ver = () => pe().despierto(enVela(apps ?? [], Date.now()))
    ver()
    const reloj = setInterval(ver, 60_000)
    return () => clearInterval(reloj)
  }, [apps])
}

/** Al cerrar con algo trabajando, se pregunta. */
function PorCerrar() {
  const t = useT()
  const [que, setQue] = useState<string[] | null>(null)
  useEffect(() => pe().alCerrar(setQue), [])
  if (!que) return null
  return (
    <Dialog open onClose={() => setQue(null)} title={t('pantalla-marco.cerrar.titulo')} className="max-w-lg">
      <div className="space-y-5 px-6 pb-6">
        <p>{que.length === 1 ? <>{t('pantalla-marco.cerrar.termina_uno')}<strong>{que[0]}</strong>{t('pantalla-marco.cerrar.aviso_uno')}</> : <>{t('pantalla-marco.cerrar.termina_varios', { n: que.length })}{que.join(', ')}{t('pantalla-marco.cerrar.aviso_varios')}</>}</p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="md" variant="ghost" onClick={() => pe().ventana('salir')}>{t('pantalla-marco.cerrar.detener')}</Button>
          <Button size="md" variant="primary" onClick={() => (setQue(null), pe().ventana('esconder'))}>{t('pantalla-marco.cerrar.seguir')}</Button>
        </div>
      </div>
    </Dialog>
  )
}

export function MarcoEscritorio({ children }: { children?: ReactNode }) {
  const t = useT()
  const arrastrando = useArrastrarCarpeta()
  // el menú de la izquierda se puede esconder; quedan los íconos del riel
  const [menuChico, setMenuChico] = useState(() => localStorage.getItem('puzel-menu-chico') === '1')
  useEffect(() => localStorage.setItem('puzel-menu-chico', menuChico ? '1' : '0'), [menuChico])
  const { app } = useMiApp()
  const cargar = useMia((s) => s.cargar)
  const abrir = useVentanas((s) => s.abrir)
  const [cuentas, setCuentas] = useState<Cuentas | null>(null)
  const [ultima, setUltima] = useState<string | null>(null)
  const [partes, setPartes] = useState<Parte[] | null>(null)
  const [, pulso] = useState(0)
  const estados = useEstados((s) => s.lista)
  const vistaLado = useGit((s) => s.vista)
  const id = app?.hecha ? app.id : null
  const contar = useCallback(() => {
    if (!id) return (setCuentas(null), setUltima(null))
    void pedir<Cuentas>(`/apps/${id}/resumen`).then(setCuentas, () => setCuentas(null))
    void pedir<{ versiones: Version[] }>(`/apps/${id}`).then((a) => setUltima(a.versiones[0]?.cuando ?? null), () => {})
  }, [id])
  useEffect(contar, [contar, app?.fase])
  const revisar = useCallback(() => void pedir<{ partes: Parte[] }>('/computador').then((x) => setPartes(x.partes), () => {}), [])
  // cuando se revisa de nuevo en Ajustes › Tu computador, la barra de abajo se pone al día
  useEffect(() => {
    const f = (e: Event) => setPartes((e as CustomEvent<Parte[]>).detail)
    addEventListener('puzel:computador', f)
    return () => removeEventListener('puzel:computador', f)
  }, [])
  useEffect(() => {
    conectar()
    aplicar()
    const sis = matchMedia('(prefers-color-scheme: dark)')
    sis.addEventListener('change', aplicar)
    const r = setTimeout(revisar, 3000)
    const p = setInterval(() => pulso((n) => n + 1), 30_000)
    return () => (sis.removeEventListener('change', aplicar), clearTimeout(r), clearInterval(p))
  }, [revisar])
  // la terminal que espera parte en la carpeta de tu app
  useEffect(() => pe().enviar({ t: 'carpeta', id: app?.id ?? null }), [app?.id])
  // mientras se hace o se prueba una app, se mira cómo va
  const algunaAnda = useMia((s) => !!s.apps?.some((a) => andando(a.fase)))
  useEffect(() => {
    if (!algunaAnda) return
    const r = setInterval(() => void cargar(), 2500)
    return () => clearInterval(r)
  }, [algunaAnda, cargar])
  // las que esperan cupo siguen solas más tarde: se mira de vez en cuando
  const algunaEspera = useMia((s) => !!s.apps?.some((a) => a.equipo?.estado === 'esperando'))
  useEffect(() => {
    if (!algunaEspera || algunaAnda) return
    const r = setInterval(() => void cargar(), 20_000)
    return () => clearInterval(r)
  }, [algunaEspera, algunaAnda, cargar])
  useRecoger(contar)
  const notasPendientes = pendientes(useNotasDe(app?.id), () => true)
  useAvisos()
  useAvisoTermino()
  const hayAvance = useMia((s) => !!s.apps?.some((a) => andando(a.fase) || esperaRevision(a) || teNecesita(a.equipo)))
  const mal = partes?.filter((p) => p.bien === false).length ?? 0
  const falta = partes?.filter((p) => !p.bien).length ?? 0
  const prog = estados.map((e) => e.programa).find((p) => p === 'claude' || p === 'opencode' || p === 'codex')
  return (
    <div className="relative flex h-full flex-col overflow-clip bg-fondo text-[15px]">
      <a href="#contenido" onClick={(e) => (e.preventDefault(), document.getElementById('marco')?.focus())} className="sr-only z-[90] rounded-lg bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">{t('pantalla-marco.marco.saltar')}</a>
      <header className="flex h-12 shrink-0 items-center pl-4" style={arrastra} onDoubleClick={(e) => e.target === e.currentTarget && pe().ventana('agrandar')}>
        <Link to="/bienvenida" style={quieto} className={cn('mr-5 flex items-center gap-3.5 rounded-md text-base font-semibold', foco)}><Logo className="size-5" /> Puzel</Link>
        <TuApp />
        <span className="ml-auto flex">
          <Vent n={t('pantalla-marco.marco.minimizar')} d="M5 10h10" alPulsar={() => pe().ventana('minimizar')} />
          <Vent n={t('pantalla-marco.marco.agrandar')} d="M5.500 5.500h9v9h-9z" alPulsar={() => pe().ventana('agrandar')} />
          <Vent n={t('pantalla-marco.marco.cerrar')} d="M5.500 5.500l9 9M14.500 5.500l-9 9" alPulsar={() => pe().ventana('cerrar')} rojo />
        </span>
      </header>
      <div className="flex min-h-0 flex-1">
        <nav aria-label={t('pantalla-marco.riel.aria')} className="flex w-12 shrink-0 flex-col">
          {RIEL().map(([to, n, I]) =>
            to === 'buscar' ? (
              <span key={to} className="contents">
                <button type="button" aria-label={n} title={t('pantalla-marco.riel.buscar_titulo')} onClick={openPalette} className={cn('grid h-12 cursor-pointer place-items-center text-muted-foreground hover:text-foreground', foco)}><I className="size-[18px]" /></button>
                {/* Control de código, debajo del explorador y la búsqueda, como en VS Code */}
                <IconoGit />
              </span>
            ) : (
              <Link key={to} to={to} aria-label={n} title={n} activeOptions={{ exact: to === '/' }} onClick={() => to === '/archivos' && useGit.getState().ponerVista('carpetas')} className={cn('grid h-12 place-items-center border-l-2 border-transparent pr-0.5 text-muted-foreground hover:text-foreground', foco)} activeProps={to === '/archivos' && vistaLado === 'cambios' ? {} : { className: '!border-ring !text-enlace', 'aria-current': 'page' }}><I className="size-[18px]" /></Link>
            ),
          )}
          <span className="flex-1" />
          <button type="button" aria-pressed={!menuChico} aria-label={menuChico ? t('pantalla-marco.menu.mostrar') : t('pantalla-marco.menu.esconder')} title={menuChico ? t('pantalla-marco.menu.mostrar') : t('pantalla-marco.menu.esconder')} onClick={() => setMenuChico((v) => !v)} className={cn('grid h-12 cursor-pointer place-items-center text-muted-foreground hover:text-foreground', foco)}>
            {menuChico ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
          </button>
        </nav>
        <nav aria-label={t('pantalla-marco.menu.secciones')} hidden={menuChico} className="flex w-[268px] shrink-0 flex-col overflow-y-auto px-3.5 py-3.5 [scrollbar-width:thin] max-[1000px]:hidden">
          <button type="button" onClick={() => void abrir('vacia')} className={btn({ variant: 'primary', size: 'md', className: 'w-full text-[15px]' })}><Terminal /> {t('pantalla-marco.menu.abrir_terminal')}</button>
          {app && (
            <div className="mt-2 grid gap-2">
              <Link to="/mi" className={btn({ size: 'md', className: 'text-[15px]' })}><Eye /> {t('pantalla-marco.menu.tu_app')}</Link>
              {!app.abierta && <Link to="/mi/mapa" className={btn({ size: 'md', className: 'text-[15px]' })}><Puzzle /> {t('pantalla-marco.menu.mapa_piezas')}</Link>}
              <Link to="/mi/mapa-app" className={btn({ size: 'md', className: 'text-[15px]' })}><Network /> {t('pantalla-marco.menu.arquitectura')}</Link>
            </div>
          )}
          <div aria-hidden className="h-4 shrink-0" />
          {app ? DE_APP().filter(([to]) => !app.abierta || to === '/notas' || to === '/mi/revisar' || to === '/mi/ciberseguridad').map(([to, n, I, c]) => <Item key={to} to={to} n={n} I={I} cuenta={c === 'notas' ? notasPendientes : c ? cuentas?.[c] : null} />) : <><Item to="/bienvenida" n={t('pantalla-marco.menu.empezar')} I={House} /><Item to="/crear" n={t('pantalla-marco.comun.crear_app')} I={Plus} /></>}
          <div aria-hidden className="h-4 shrink-0" />
          {PARA_APP().map(([to, n, I]) => <Item key={to} to={to} n={n} I={I} />)}
          <span className="min-h-3 flex-1" />
          <div aria-hidden className="h-2.5 shrink-0" />
          {DE_PUZEL().map(([to, n, I]) => <Item key={to} to={to} n={n} I={I} />)}
        </nav>
        {/* la terminal anclada donde la persona quiera: la página se acomoda al lado, o queda detrás si va al medio */}
        <div className="flex min-h-0 min-w-0 flex-1">
          <div id="ancla-izquierda" className="contents" />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div id="ancla-arriba" className="contents" />
            {arrastrando && (
              <div aria-hidden className="pointer-events-none fixed inset-3 z-[70] grid place-items-center rounded-xl bg-[#62b4d8]/20 text-xl font-semibold text-[#cfeaf6]">{t('pantalla-marco.arrastrar.suelta')}</div>
            )}
            <main id="marco" tabIndex={-1} className="min-h-0 min-w-0 flex-1 overflow-clip bg-background outline-none has-[~#ancla-medio>*]:hidden">{children ?? <Outlet />}</main>
            <div id="ancla-medio" className="contents" />
            <div id="ancla-abajo" className="contents" />
          </div>
          <div id="ancla-derecha" className="contents" />
        </div>
      </div>
      <footer className="flex h-9 shrink-0 items-center gap-5 px-4 text-sm text-muted-foreground">
        {/* la rama y sincronizar, abajo a la izquierda como en VS Code */}
        <span className="-ml-2 flex items-center gap-1"><BarraGit /></span>
        <Link to="/ajustes" search={{ ver: 'computador' }} title={t('pantalla-marco.pie.computador_titulo')} className={cn('flex min-w-0 items-center gap-2 rounded', foco, partes && (mal ? 'text-destructive' : falta ? 'text-aviso' : 'text-enlace'))}><Monitor className="size-4 shrink-0" aria-hidden /><span className="truncate">{!partes ? t('pantalla-marco.pie.revisando') : dichoComputador(partes)}</span></Link>
        {hayAvance ? <BarraApps /> : cuentas?.pruebas != null && <span className="shrink-0 whitespace-nowrap">{t('pantalla-marco.pie.pruebas', { hechas: cuentas.pruebas, total: cuentas.deTantas })}</span>}
        <span className="ml-auto" />
        <AvisoCelular />
        {prog && <span>{{ claude: 'Claude Code', opencode: 'OpenCode', codex: 'Codex' }[prog]}</span>}
        {ultima && <span>{t('pantalla-marco.pie.guardada', { cuando: hace(ultima) })}</span>}
      </footer>
      <PorCerrar />
      <PermisosServicios />
      <Terminales />
    </div>
  )
}
