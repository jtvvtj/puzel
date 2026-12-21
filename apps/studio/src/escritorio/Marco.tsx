/** La ventana de Puzel: barra con tu app, riel, menú, la página, la barra de abajo y las terminales por encima de todo. */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, Outlet, useNavigate, useRouterState } from '@tanstack/react-router'
import { BookOpen, PanelLeftClose, PanelLeftOpen, Check, ChevronDown, Download, Eye, FileText, FlaskConical, GraduationCap, House, LayoutGrid, LayoutTemplate, ListChecks, Monitor, Plug, Plus, Puzzle, Search, Share2, SlidersHorizontal, StickyNote, Terminal, Type } from '@/components/icons'
import { openPalette } from '@/components/book/overlays'
import { Logo } from '@/components/Puzle'
import { useArrastrarCarpeta } from '@/components/AbrirCarpeta'
import { Punto, useMiApp } from '@/components/piezas-ui'
import { btn, Button, Dialog, toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { andando, ESTADO, pedir, textoDe, useMia, type Version } from '@/lib/taller'
import { pendientes } from '@/lib/notas'
import { escribeComando } from './comando'
import { useNotasDe } from './Notas'
import { aplicar, useAjustes } from './ajustes'
import { conectar, pe, useEstados } from './conexion'
import { BarraGit, IconoGit, useGit } from './Cambios'
import { Terminales } from './Terminal'
import { PermisosServicios } from './PermisosServicios'
import { useVentanas } from './ventanas'

export interface Parte { que: string; bien: boolean | null; detalle: string; arreglo?: string }
interface Cuentas { falta: number; pruebas: number | null; deTantas: number | null; versiones: number }
const arrastra = { WebkitAppRegion: 'drag' } as CSSProperties
const quieto = { WebkitAppRegion: 'no-drag' } as CSSProperties
const foco = 'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'

const RIEL = [['/', 'Tu código y tu app', Puzzle], ['/tus-apps', 'Tus apps', LayoutGrid], ['/archivos', 'Archivos', FileText], ['buscar', 'Buscar', Search], ['/book', 'Piezas', BookOpen]] as const
// «Terminar» junta Qué falta, Qué agregar y Publicar; «Revisar» junta Revisar, Pruebas y Código limpio
const DE_APP = [['/mi/terminar', 'Terminar', ListChecks, 'falta'], ['/mi/revisar', 'Revisar', FlaskConical, ''], ['/notas', 'Notas', StickyNote, 'notas']] as const
const PARA_APP = [['/book', 'Piezas', BookOpen], ['/canvas', 'Diseñar a mano', LayoutTemplate], ['/letras', 'Íconos y letras', Type], ['/hechas', 'Apps ya hechas', Download], ['/aprende', 'Aprende construyendo', GraduationCap]] as const
const DE_PUZEL = [['/conectar', 'Conectar', Plug], ['/computador', 'Mi computador', Monitor], ['/ajustes', 'Ajustes', SlidersHorizontal]] as const

function Item({ to, n, I, cuenta }: { to: string; n: string; I: typeof House; cuenta?: number | null }) {
  return (
    <Link to={to} className={cn('flex h-9 shrink-0 items-center gap-3 rounded-lg border border-transparent px-2.5 font-medium text-foreground/90 hover:bg-accent', foco)} activeProps={{ className: '!border-border bg-card', 'aria-current': 'page' }}>
      <I className="size-[17px] shrink-0 text-enlace" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{n}</span>
      {!!cuenta && <span className="text-sm text-muted-foreground tabular-nums">{cuenta}</span>}
    </Link>
  )
}
/** El selector de arriba: con qué app trabajas. */
function TuApp() {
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
      <button type="button" aria-haspopup="menu" aria-expanded={abierto} onClick={() => setAbierto((x) => !x)} className={cn('flex h-[34px] cursor-pointer items-center gap-2.5 rounded-lg border border-input bg-card px-3 font-medium hover:bg-accent', foco)}>
        <span className="max-w-60 truncate">{app?.nombre ?? 'Elige una app'}</span>
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
      </button>
      {abierto && (
        <div role="menu" aria-label="Tus apps" className="absolute top-10 left-0 z-[70] max-h-[70vh] w-72 overflow-y-auto rounded-xl border border-input bg-popover p-1.5 shadow-[0_24px_60px_rgb(0_0_0/0.45)]">
          {apps.map((a) => (
            <button key={a.id} type="button" role="menuitem" className={fila} onClick={() => (elegir(a.id), setAbierto(false), void ir({ to: '/' }))}>
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{a.nombre}</span><span className="block text-[13px] text-muted-foreground">{ESTADO[a.fase]}</span></span>
              {a.id === app?.id && <Check className="size-4 text-enlace" aria-label="La de ahora" />}
            </button>
          ))}
          <div className="my-1.5 h-px bg-border" />
          <Link to="/crear" search={{}} role="menuitem" className={fila} onClick={() => setAbierto(false)}><Plus className="size-4 text-enlace" aria-hidden /> Crear otra app</Link>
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
  return m < 1 ? 'recién' : m < 60 ? `hace ${m} ${m === 1 ? 'minuto' : 'minutos'}` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} días`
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
      const texto = /^(Claude Code|OpenCode|Terminal)$/.test(e.titulo) ? 'Cambio hecho en la terminal' : e.titulo
      pedir<{ cambio: boolean }>(`/apps/${app.id}/recoger`, { texto }).then((r) => {
        if (!r.cambio) return
        alGuardar()
        toast('Guardé una versión de tu app.', { label: 'Probarla', onClick: () => void pedir(`/apps/${app.id}/recoger`, { probar: true, texto }).then(() => (useMia.getState().elegir(app.id), useMia.getState().cargar()), (x) => toast(textoDe(x))) })
      }, () => {})
    }
  }, [lista, alGuardar])
}
/** Avisos del sistema: solo si Puzel no está a la vista. */
function useAvisos() {
  const lista = useEstados((s) => s.lista)
  const apps = useMia((s) => s.apps)
  const antes = useRef(new Map<string, boolean>())
  useEffect(() => {
    const ahora: [string, boolean, string][] = [...lista.map((e): [string, boolean, string] => [e.id, e.trabajando, e.titulo]), ...(apps ?? []).map((a): [string, boolean, string] => [`app-${a.id}`, andando(a.fase), a.nombre])]
    for (const [id, t, nombre] of ahora) {
      if (antes.current.get(id) && !t && useAjustes.getState().avisar) pe().avisar(`Terminó: ${nombre}`)
      antes.current.set(id, t)
    }
    pe().ocupado(ahora.filter(([, t]) => t).map(([, , n]) => n))
  }, [lista, apps])
}

function TuComputador({ partes, alRevisar, alCerrar }: { partes: Parte[]; alRevisar: () => void; alCerrar: () => void }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    ref.current?.focus()
    const f = (e: Event) => (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest('[data-pc]')) && alCerrar()
    addEventListener('pointerdown', f, true)
    addEventListener('keydown', f, true)
    return () => (removeEventListener('pointerdown', f, true), removeEventListener('keydown', f, true))
  }, [alCerrar])
  return (
    <section ref={ref} role="dialog" aria-label="Tu computador" tabIndex={-1} className="fixed bottom-11 left-4 z-[70] max-h-[75vh] w-[520px] overflow-y-auto rounded-[14px] border border-input bg-card shadow-[0_34px_80px_rgb(0_0_0/0.5)] outline-none">
      <div className="flex items-center gap-3 border-b px-5 py-3"><h2 className="font-semibold">Tu computador</h2><span className="text-sm text-muted-foreground">{partes.filter((p) => p.bien).length} de {partes.length}</span><Button className="ml-auto" onClick={alRevisar}>Revisar de nuevo</Button></div>
      <ul className="divide-y">
        {partes.filter((p) => !p.bien).map((p) => (
          <li key={p.que} className="flex items-center gap-4 px-5 py-3"><Punto estado={p.bien === null ? 'falta' : 'mal'} /><span className="min-w-0 flex-1"><span className="block font-semibold">{p.que}</span><span className="block text-sm break-words text-muted-foreground">{p.detalle}</span></span>{p.arreglo && <Button onClick={() => (alCerrar(), void escribeComando(p.arreglo!))}>Arreglarlo</Button>}</li>
        ))}
        <li className="px-5 py-3 text-sm text-muted-foreground">{partes.every((p) => p.bien) ? 'Está todo lo que hace falta para crear y probar apps.' : '«Arreglarlo» deja el comando escrito en una terminal. Tú aprietas Enter.'}</li>
      </ul>
    </section>
  )
}
/** Al cerrar con algo trabajando, se pregunta. */
function PorCerrar() {
  const [que, setQue] = useState<string[] | null>(null)
  useEffect(() => pe().alCerrar(setQue), [])
  if (!que) return null
  return (
    <Dialog open onClose={() => setQue(null)} title="Puzel está trabajando" className="max-w-lg">
      <div className="space-y-5 px-6 pb-6">
        <p>{que.length === 1 ? <>Todavía no termina <strong>{que[0]}</strong>.</> : <>Todavía no terminan {que.length} cosas: {que.join(', ')}.</>} Puedes cerrar la ventana y te aviso cuando termine.</p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="md" variant="ghost" onClick={() => pe().ventana('salir')}>Detener todo y cerrar</Button>
          <Button size="md" variant="primary" onClick={() => (setQue(null), pe().ventana('esconder'))}>Seguir trabajando</Button>
        </div>
      </div>
    </Dialog>
  )
}

export function MarcoEscritorio({ children }: { children?: ReactNode }) {
  const arrastrando = useArrastrarCarpeta()
  // el menú de la izquierda se puede esconder; quedan los íconos del riel
  const [menuChico, setMenuChico] = useState(() => localStorage.getItem('puzel-menu-chico') === '1')
  useEffect(() => localStorage.setItem('puzel-menu-chico', menuChico ? '1' : '0'), [menuChico])
  const { app } = useMiApp()
  const cargar = useMia((s) => s.cargar)
  const abrir = useVentanas((s) => s.abrir)
  const ir = useNavigate()
  const ruta = useRouterState({ select: (s) => s.location.pathname })
  const [cuentas, setCuentas] = useState<Cuentas | null>(null)
  const [ultima, setUltima] = useState<string | null>(null)
  const [partes, setPartes] = useState<Parte[] | null>(null)
  const [pc, setPc] = useState(false)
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
  useRecoger(contar)
  const notasPendientes = pendientes(useNotasDe(app?.id), () => true)
  useAvisos()
  const mal = partes?.filter((p) => p.bien === false).length ?? 0
  const falta = partes?.filter((p) => !p.bien).length ?? 0
  const prog = estados.map((e) => e.programa).find((p) => p === 'claude' || p === 'opencode' || p === 'codex')
  return (
    <div className="relative flex h-full flex-col overflow-clip bg-fondo text-[15px]">
      <a href="#contenido" onClick={(e) => (e.preventDefault(), document.getElementById('marco')?.focus())} className="sr-only z-[90] rounded-lg bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Saltar al contenido</a>
      <header className="flex h-12 shrink-0 items-center border-b pl-4" style={arrastra} onDoubleClick={(e) => e.target === e.currentTarget && pe().ventana('agrandar')}>
        <Link to="/bienvenida" style={quieto} className={cn('mr-5 flex items-center gap-3.5 rounded-md text-base font-semibold', foco)}><Logo className="size-5" /> Puzel</Link>
        <TuApp />
        <span className="ml-auto flex">
          <Vent n="Minimizar" d="M5 10h10" alPulsar={() => pe().ventana('minimizar')} />
          <Vent n="Agrandar" d="M5.500 5.500h9v9h-9z" alPulsar={() => pe().ventana('agrandar')} />
          <Vent n="Cerrar" d="M5.500 5.500l9 9M14.500 5.500l-9 9" alPulsar={() => pe().ventana('cerrar')} rojo />
        </span>
      </header>
      <div className="flex min-h-0 flex-1">
        <nav aria-label="Accesos rápidos" className="flex w-12 shrink-0 flex-col border-r">
          {RIEL.map(([to, n, I]) =>
            to === 'buscar' ? (
              <span key={to} className="contents">
                <button type="button" aria-label={n} title={`${n} (Ctrl K)`} onClick={openPalette} className={cn('grid h-12 cursor-pointer place-items-center text-muted-foreground hover:text-foreground', foco)}><I className="size-[18px]" /></button>
                {/* Control de código, debajo del explorador y la búsqueda, como en VS Code */}
                <IconoGit />
              </span>
            ) : (
              <Link key={to} to={to} aria-label={n} title={n} activeOptions={{ exact: to === '/' }} onClick={() => to === '/archivos' && useGit.getState().ponerVista('carpetas')} className={cn('grid h-12 place-items-center border-l-2 border-transparent pr-0.5 text-muted-foreground hover:text-foreground', foco)} activeProps={to === '/archivos' && vistaLado === 'cambios' ? {} : { className: '!border-ring !text-enlace', 'aria-current': 'page' }}><I className="size-[18px]" /></Link>
            ),
          )}
          <span className="flex-1" />
          <button type="button" aria-pressed={!menuChico} aria-label={menuChico ? 'Mostrar el menú' : 'Esconder el menú'} title={menuChico ? 'Mostrar el menú' : 'Esconder el menú'} onClick={() => setMenuChico((v) => !v)} className={cn('grid h-12 cursor-pointer place-items-center text-muted-foreground hover:text-foreground', foco)}>
            {menuChico ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
          </button>
        </nav>
        <nav aria-label="Secciones" hidden={menuChico} className="flex w-[268px] shrink-0 flex-col overflow-y-auto border-r px-3.5 py-3.5 [scrollbar-width:thin] max-[1000px]:hidden">
          <button type="button" onClick={() => void abrir('vacia')} className={btn({ variant: 'primary', size: 'md', className: 'w-full text-[15px]' })}><Terminal /> Abrir terminal</button>
          {app && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link to="/mi" className={btn({ size: 'md', className: 'text-[15px]' })}><Eye /> Tu app</Link>
              {!app.abierta && <Link to="/mi/mapa" className={btn({ size: 'md', className: 'text-[15px]' })}><Puzzle /> Mapa</Link>}
              <Link to="/mi/mapa-app" className={btn({ size: 'md', className: 'col-span-2 text-[15px]' })}><Share2 /> Mapa de tu app</Link>
            </div>
          )}
          <hr className="my-2.5 shrink-0" />
          {app ? DE_APP.filter(([to]) => !app.abierta || to === '/notas' || to === '/mi/revisar').map(([to, n, I, c]) => <Item key={to} to={to} n={n} I={I} cuenta={c === 'notas' ? notasPendientes : c ? cuentas?.[c] : null} />) : <><Item to="/bienvenida" n="Empezar" I={House} /><Item to="/crear" n="Crear una app" I={Plus} /></>}
          <hr className="my-2.5 shrink-0" />
          {PARA_APP.map(([to, n, I]) => <Item key={to} to={to} n={n} I={I} />)}
          <span className="min-h-3 flex-1" />
          <hr className="mb-2.5 shrink-0" />
          {DE_PUZEL.map(([to, n, I]) => <Item key={to} to={to} n={n} I={I} />)}
        </nav>
        {/* la terminal anclada donde la persona quiera: la página se acomoda al lado, o queda detrás si va al medio */}
        <div className="flex min-h-0 min-w-0 flex-1">
          <div id="ancla-izquierda" className="contents" />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div id="ancla-arriba" className="contents" />
            {arrastrando && (
              <div aria-hidden className="pointer-events-none fixed inset-3 z-[70] grid place-items-center rounded-2xl border-2 border-dashed border-[#62b4d8] bg-[#62b4d8]/10 text-xl font-semibold text-[#cfeaf6]">Suelta la carpeta para abrirla en Puzel</div>
            )}
            <main id="marco" tabIndex={-1} className="min-h-0 min-w-0 flex-1 overflow-clip bg-background outline-none has-[~#ancla-medio>*]:hidden">{children ?? <Outlet />}</main>
            <div id="ancla-medio" className="contents" />
            <div id="ancla-abajo" className="contents" />
          </div>
          <div id="ancla-derecha" className="contents" />
        </div>
      </div>
      <footer className="flex h-9 shrink-0 items-center gap-5 border-t px-4 text-sm text-muted-foreground">
        {/* la rama y sincronizar, abajo a la izquierda como en VS Code */}
        <span className="-ml-2 flex items-center gap-1"><BarraGit /></span>
        <button type="button" data-pc aria-haspopup="dialog" aria-expanded={pc} onClick={() => partes && setPc((x) => !x)} className={cn('flex cursor-pointer items-center gap-2 rounded', foco, partes && (mal ? 'text-destructive' : falta ? 'text-aviso' : 'text-enlace'))}><Monitor className="size-4" aria-hidden />{!partes ? 'Revisando tu computador…' : falta ? `Tu computador: falta ${falta === 1 ? 'una cosa' : `${falta} cosas`}` : 'Tu computador está listo'}</button>
        {app && andando(app.fase) && ruta !== '/mi' ? <button type="button" onClick={() => void ir({ to: '/mi' })} className={cn('cursor-pointer text-enlace', foco)}>{app.ahora}…</button> : cuentas?.pruebas != null && <span>{cuentas.pruebas} de {cuentas.deTantas} pruebas</span>}
        <span className="ml-auto" />
        {prog && <span>{{ claude: 'Claude Code', opencode: 'OpenCode', codex: 'Codex' }[prog]}</span>}
        {ultima && <span>Guardada {hace(ultima)}</span>}
      </footer>
      {pc && partes && <TuComputador partes={partes} alRevisar={revisar} alCerrar={() => setPc(false)} />}
      <PorCerrar />
      <PermisosServicios />
      <Terminales />
    </div>
  )
}
