/**
 * «Control de código», igual que en VS Code: se abre desde su ícono en la barra de la izquierda y ocupa el lugar del árbol
 * de carpetas. Arriba el mensaje y «Commit» (con sus opciones), después «Cambios preparados» y «Cambios», cada archivo con
 * su letra y sus botones al pasar el mouse; las diferencias se abren como pestañas del editor. Abajo a la izquierda, en
 * la barra de estado: la rama (con su selector) y sincronizar ↓↑. Más el gráfico de commits y los puntos de regreso.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { create } from 'zustand'
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronRight, CloudUpload, Columns2, FileText, GitBranch, Minus, MoreHorizontal, Plus, RefreshCw, Rows2, Search, Undo2, X } from '@/components/icons'
import { Dicho, Espera, useMiApp } from '@/components/piezas-ui'
import { Button, Dialog, toast } from '@/components/ui'
import { Selector } from '@/components/Selector'
import { cn } from '@/lib/cn'
import { t as tr, useT, locale } from '@/lib/idioma'
import { pedir, textoDe } from '@/lib/taller'
import { useAjustes } from './ajustes'
import { escribeComando } from './comando'
import { diferencias, type Renglon } from './diferencias'
import { Puntos } from './Historial'

export type Letra = 'M' | 'U' | 'A' | 'D' | 'R' | 'C'
export interface Entrada { ruta: string; letra: Letra; antes?: string; secreto: boolean }
export interface EstadoGit {
  repo: boolean; rama: string | null; ramas: string[]; upstream: string | null; remoto: string | null; remotos: string[]
  adelante: number; atras: number; sinSubir: number; preparados: Entrada[]; cambios: Entrada[]; choques: Entrada[]
  archivos: { ruta: string; secreto: boolean }[]; stashes: number; aMedias: boolean
}
interface Commit { hash: string; corto: string; autor: string; cuando: string; mensaje: string; refs: string[]; padres: number }

/** El estado de Git de cada app, compartido entre la vista, la barra de la izquierda y la de abajo. */
export const useGit = create<{
  de: Record<string, EstadoGit>; error: Record<string, string>; ocupado: string
  /** qué muestra el lado izquierdo de Archivos y de la pantalla principal */
  vista: 'carpetas' | 'cambios'
  cargar: (id: string, traer?: boolean) => Promise<void>
  poner: (id: string, e: EstadoGit) => void
  ponerVista: (v: 'carpetas' | 'cambios') => void
  hacer: (id: string, que: string, cuerpo?: object, listo?: string) => Promise<boolean>
}>((set, get) => ({
  de: {}, error: {}, ocupado: '',
  vista: localStorage.getItem('puzel-vista-lado') === 'cambios' ? 'cambios' : 'carpetas',
  cargar: async (id, traer) => {
    try {
      const e = await pedir<EstadoGit>(`/apps/${id}/cambios${traer ? '?traer=1' : ''}`)
      set((s) => ({ de: { ...s.de, [id]: e }, error: { ...s.error, [id]: '' } }))
    } catch (x) {
      set((s) => ({ error: { ...s.error, [id]: textoDe(x) } }))
    }
  },
  poner: (id, e) => set((s) => ({ de: { ...s.de, [id]: e } })),
  ponerVista: (vista) => (localStorage.setItem('puzel-vista-lado', vista), set({ vista })),
  /** Una acción de Git; si falla, se dice en un aviso. */
  hacer: async (id, que, cuerpo = {}, listo) => {
    if (get().ocupado) return false
    set({ ocupado: que })
    try {
      get().poner(id, await pedir<EstadoGit>(`/apps/${id}/${que}`, cuerpo))
      if (listo) toast(listo)
      return true
    } catch (x) {
      toast(textoDe(x))
      return false
    } finally {
      set({ ocupado: '' })
    }
  },
}))

/** Las pestañas de diferencias en el editor: «⇄c:ruta» (cambios) o «⇄p:ruta» (preparados). */
export const pestanaDiff = (ruta: string, preparado: boolean) => `⇄${preparado ? 'p' : 'c'}:${ruta}`
export const diffDe = (p: string): { ruta: string; preparado: boolean } | null => (p.startsWith('⇄') && p[2] === ':' ? { ruta: p.slice(3), preparado: p[1] === 'p' } : null)

const COLOR: Record<Letra, string> = { M: 'text-[#e2c08d]', U: 'text-[#73c991]', A: 'text-[#81b88b]', D: 'text-[#c74e39]', R: 'text-[#73c991]', C: 'text-[#e4676b]' }
const DICE: Record<Letra, string> = {
  get M() { return tr('pantalla-archivos.cambios.letra_m') },
  get U() { return tr('pantalla-archivos.cambios.letra_u') },
  get A() { return tr('pantalla-archivos.cambios.letra_a') },
  get D() { return tr('pantalla-archivos.cambios.letra_d') },
  get R() { return tr('pantalla-archivos.cambios.letra_r') },
  get C() { return tr('pantalla-archivos.cambios.letra_c') },
}
const nombre = (r: string) => r.split('/').pop()!
const carpeta = (r: string) => r.split('/').slice(0, -1).join('/')
const cuando = (x: string) => {
  const m = Math.round((Date.now() - new Date(x).getTime()) / 60_000)
  return m < 1 ? tr('pantalla-archivos.comun.reciente') : m < 60 ? tr('pantalla-archivos.comun.hace_minutos', { n: m }) : m < 1440 ? tr('pantalla-archivos.comun.hace_horas', { n: Math.round(m / 60) }) : new Date(x).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })
}

function Icono({ etiqueta, onClick, children, disabled }: { etiqueta: string; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return <button type="button" aria-label={etiqueta} title={etiqueta} disabled={disabled} onClick={(e) => (e.stopPropagation(), onClick())} className="grid size-[22px] shrink-0 cursor-pointer place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40 [&_svg]:size-3.5">{children}</button>
}

/** Un menú chico que se cierra al tocar afuera o con Esc. */
function Menu({ abierto, alCerrar, children, className }: { abierto: boolean; alCerrar: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierto) return
    ref.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    const f = (e: Event) => (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) && alCerrar()
    addEventListener('pointerdown', f, true)
    addEventListener('keydown', f, true)
    return () => (removeEventListener('pointerdown', f, true), removeEventListener('keydown', f, true))
  }, [abierto, alCerrar])
  if (!abierto) return null
  return <div ref={ref} role="menu" className={cn('absolute z-[80] min-w-56 rounded-lg border border-input bg-popover p-1 text-[13px] shadow-[0_18px_50px_rgb(0_0_0/0.45)]', className)}>{children}</div>
}
const Opcion = ({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) => (
  <button type="button" role="menuitem" disabled={disabled} onClick={onClick} className="flex w-full cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-left outline-none hover:bg-accent focus-visible:bg-accent disabled:cursor-default disabled:opacity-45">{children}</button>
)
const Grupo = ({ children }: { children: ReactNode }) => <div className="px-2.5 pt-2 pb-0.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{children}</div>

/** Pide un texto (nombre de rama, remoto…), como la paleta de VS Code. */
function usePedir() {
  const t = useT()
  const [p, setP] = useState<{ titulo: string; campos: { n: string; dice: string; valor?: string }[]; ok: (v: Record<string, string>) => void } | null>(null)
  const [v, setV] = useState<Record<string, string>>({})
  const ui = p && (
    <Dialog open onClose={() => setP(null)} title={p.titulo} className="max-w-md">
      <form className="space-y-3 px-6 pb-6" onSubmit={(e) => (e.preventDefault(), p.ok(v), setP(null))}>
        {p.campos.map((c, i) => (
          <label key={c.n} className="block text-sm">{c.dice}
            <input autoFocus={i === 0} value={v[c.n] ?? ''} onChange={(e) => setV((x) => ({ ...x, [c.n]: e.target.value }))} className="mt-1 h-9 w-full rounded-lg border border-input bg-background px-3 outline-none focus-visible:border-ring" />
          </label>
        ))}
        <div className="flex justify-end gap-2"><Button size="md" variant="ghost" onClick={() => setP(null)}>{t('pantalla-archivos.comun.cancelar')}</Button><Button size="md" variant="primary" type="submit">{t('pantalla-archivos.comun.aceptar')}</Button></div>
      </form>
    </Dialog>
  )
  return { ui, pedirTexto: (titulo: string, campos: { n: string; dice: string; valor?: string }[], ok: (v: Record<string, string>) => void) => (setV(Object.fromEntries(campos.map((c) => [c.n, c.valor ?? '']))), setP({ titulo, campos, ok })) }
}

/** La vista «Control de código». `alVer`: abre las diferencias en una pestaña; `alAbrir`: abre el archivo. */
export function Cambios({ id, nombreApp, alVer, alAbrir, viendo }: { id: string; nombreApp: string; alVer: (ruta: string, preparado: boolean) => void; alAbrir: (ruta: string) => void; viendo: string | null }) {
  const t = useT()
  const e = useGit((s) => s.de[id])
  const error = useGit((s) => s.error[id])
  const ocupado = useGit((s) => s.ocupado)
  const { cargar, hacer } = useGit()
  const [mensaje, setMensaje] = useState('')
  const [plegado, setPlegado] = useState<Record<string, boolean>>(() => JSON.parse(localStorage.getItem('puzel-git-plegado') ?? '{"grafico":true,"puntos":true}'))
  const plegar = (k: string) => setPlegado((x) => (localStorage.setItem('puzel-git-plegado', JSON.stringify({ ...x, [k]: !x[k] })), { ...x, [k]: !x[k] }))
  const [menu, setMenu] = useState<'' | 'mas' | 'commit'>('')
  const [github, setGithub] = useState(false)
  const [salida, setSalida] = useState<string | null>(null)
  const { ui, pedirTexto } = usePedir()
  useEffect(() => {
    void cargar(id, true)
    const r = setInterval(() => document.visibilityState === 'visible' && void cargar(id), 4000)
    return () => clearInterval(r)
  }, [id, cargar])
  const cerrarMenu = useCallback(() => setMenu(''), [])
  if (!e) return error ? <div className="p-3"><Dicho>{error}</Dicho></div> : <Espera>{t('pantalla-archivos.cambios.mirando')}</Espera>
  const h = (que: string, cuerpo?: object, listo?: string) => (setMenu(''), hacer(id, que, cuerpo, listo))
  const hayCambios = e.preparados.length + e.cambios.filter((a) => !a.secreto).length > 0
  const commit = async (despues?: 'subir' | 'sincronizar') => {
    if (!mensaje.trim()) return toast(t('pantalla-archivos.cambios.escribe_mensaje'))
    if (!(await h('commit', { mensaje }, despues ? undefined : t('pantalla-archivos.cambios.commit_listo')))) return
    setMensaje('')
    if (despues) await h(despues, {}, t('pantalla-archivos.cambios.en_github'))
  }
  const descartar = (rutas?: string[]) => {
    const n = rutas?.length ?? e.cambios.length
    if (!window.confirm(n === 1 && rutas ? t('pantalla-archivos.cambios.descartar_uno', { ruta: rutas[0] }) : t('pantalla-archivos.cambios.descartar_varios', { n }))) return
    void h('descartar', rutas ? { rutas } : {}, t('pantalla-archivos.cambios.descartado'))
  }
  // el botón grande, como VS Code: Commit, o Sincronizar / Publicar cuando no hay nada que guardar
  const grande = hayCambios || e.choques.length ? null : e.upstream && (e.adelante || e.atras) ? 'sync' : e.rama && e.remoto && !e.upstream ? 'publicar-rama' : !e.remoto && e.sinSubir ? 'github' : null
  const fila = (a: Entrada, de: 'preparados' | 'cambios' | 'choques') => {
    const preparado = de === 'preparados'
    const clave = (preparado ? 'p:' : 'c:') + a.ruta
    return (
      <li key={clave} className={cn('group/f flex h-[24px] cursor-pointer items-center gap-1.5 pr-1.5 pl-5', viendo === pestanaDiff(a.ruta, preparado) ? 'bg-accent' : 'hover:bg-accent/60')} onClick={() => !a.secreto && alVer(a.ruta, preparado)} title={a.secreto ? t('pantalla-archivos.cambios.secreto_titulo', { ruta: a.ruta }) : t('pantalla-archivos.cambios.fila_titulo', { ruta: a.ruta, letra: DICE[a.letra] })}>
        <span className={cn('min-w-0 flex-1 truncate', a.letra === 'D' && 'line-through', a.secreto && 'text-muted-foreground')}>
          <button type="button" className="cursor-pointer text-left" onClick={(x) => (x.stopPropagation(), !a.secreto && alVer(a.ruta, preparado))} aria-label={t('pantalla-archivos.cambios.ver_cambios', { ruta: a.ruta })}>{nombre(a.ruta)}</button>
          <span className="ml-1.5 text-xs text-muted-foreground">{a.secreto ? t('pantalla-archivos.cambios.tiene_claves') : carpeta(a.ruta)}</span>
        </span>
        <span className="hidden items-center group-focus-within/f:flex group-hover/f:flex">
          {a.letra !== 'D' && <Icono etiqueta={t('pantalla-archivos.cambios.abrir', { ruta: a.ruta })} onClick={() => alAbrir(a.ruta)}><FileText /></Icono>}
          {de === 'cambios' && <Icono etiqueta={t('pantalla-archivos.cambios.descartar_de', { ruta: a.ruta })} onClick={() => descartar([a.ruta])}><Undo2 /></Icono>}
          {de === 'choques' && (['actual', 'entrante', 'ambos'] as const).map((c) => <button key={c} type="button" onClick={(x) => (x.stopPropagation(), void h('resolver', { ruta: a.ruta, cual: c }, t('pantalla-archivos.cambios.choque_resuelto')))} className="cursor-pointer rounded px-1 text-xs text-enlace hover:bg-accent">{c === 'actual' ? t('pantalla-archivos.cambios.actual') : c === 'entrante' ? t('pantalla-archivos.cambios.entrante') : t('pantalla-archivos.cambios.ambos')}</button>)}
          {de !== 'preparados' && de !== 'choques' && <Icono etiqueta={t('pantalla-archivos.cambios.preparar', { ruta: a.ruta })} disabled={a.secreto} onClick={() => void h('preparar', { rutas: [a.ruta] })}><Plus /></Icono>}
          {preparado && <Icono etiqueta={t('pantalla-archivos.cambios.quitar', { ruta: a.ruta })} onClick={() => void h('quitar', { rutas: [a.ruta] })}><Minus /></Icono>}
        </span>
        <span className={cn('w-3.5 shrink-0 text-center font-mono text-xs font-semibold', COLOR[a.letra])} aria-label={DICE[a.letra]}>{a.letra}</span>
      </li>
    )
  }
  const seccion = (k: string, titulo: string, xs: Entrada[], de: 'preparados' | 'cambios' | 'choques', acciones: ReactNode) => (
    <section aria-label={titulo}>
      <div role="button" tabIndex={0} aria-expanded={!plegado[k]} onClick={() => plegar(k)} onKeyDown={(x) => (x.key === 'Enter' || x.key === ' ') && (x.preventDefault(), plegar(k))} className="group/s flex h-[24px] cursor-pointer items-center gap-1 pr-1.5 pl-1 font-semibold hover:bg-accent/60">
        {plegado[k] ? <ChevronRight className="size-4 shrink-0" aria-hidden /> : <ChevronDown className="size-4 shrink-0" aria-hidden />}
        <span className="min-w-0 flex-1 truncate">{titulo}</span>
        <span className="hidden items-center group-focus-within/s:flex group-hover/s:flex">{acciones}</span>
        <span className="rounded-full bg-accent px-1.5 text-xs font-normal tabular-nums">{xs.length}</span>
      </div>
      {!plegado[k] && <ul aria-label={titulo}>{xs.map((a) => fila(a, de))}</ul>}
    </section>
  )
  return (
    <div className="flex min-h-0 flex-1 flex-col text-[13px]">
      {/* la cabecera de la vista, con sus botones como en VS Code */}
      <div className="relative flex h-9 shrink-0 items-center gap-0.5 pr-1.5 pl-4">
        <span className="min-w-0 flex-1 truncate text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{t('pantalla-archivos.cambios.control_codigo')}</span>
        <Icono etiqueta={t('pantalla-archivos.comun.commit')} disabled={!!ocupado} onClick={() => void commit()}><Check /></Icono>
        <Icono etiqueta={t('pantalla-archivos.cambios.volver_mirar')} onClick={() => void cargar(id, true)}><RefreshCw /></Icono>
        <Icono etiqueta={t('pantalla-archivos.cambios.mas_acciones')} onClick={() => setMenu(menu === 'mas' ? '' : 'mas')}><MoreHorizontal /></Icono>
        <Menu abierto={menu === 'mas'} alCerrar={cerrarMenu} className="top-8 right-1">
          <Opcion disabled={!e.upstream} onClick={() => void h('bajar', {}, t('pantalla-archivos.cambios.traje_github'))}>{t('pantalla-archivos.cambios.traer_cambios')}</Opcion>
          <Opcion disabled={!e.remoto} onClick={() => void h('subir', {}, t('pantalla-archivos.cambios.en_github'))}>{t('pantalla-archivos.cambios.subir_cambios')}</Opcion>
          <Opcion disabled={!e.remoto} onClick={() => void h('sincronizar', {}, t('pantalla-archivos.cambios.sincronizado'))}>{t('pantalla-archivos.cambios.sincronizar')}</Opcion>
          <Opcion disabled={!e.remotos.length} onClick={() => void h('traer', {}, t('pantalla-archivos.cambios.revise_novedades'))}>{t('pantalla-archivos.cambios.buscar_novedades')}</Opcion>
          <div className="my-1 h-px bg-border" />
          <Opcion onClick={() => (setMenu(''), void commit())}>{t('pantalla-archivos.comun.commit')}</Opcion>
          <Opcion disabled={!e.sinSubir} onClick={() => void h('deshacer-commit', {}, t('pantalla-archivos.cambios.deshice_commit'))}>{t('pantalla-archivos.cambios.deshacer_commit')}</Opcion>
          <Grupo>{t('pantalla-archivos.cambios.ramas')}</Grupo>
          <Opcion onClick={() => (setMenu(''), pedirTexto(t('pantalla-archivos.cambios.crear_rama_nueva'), [{ n: 'nombre', dice: t('pantalla-archivos.cambios.nombre_rama') }], (v) => void h('rama', { nombre: v.nombre, crear: true }, t('pantalla-archivos.cambios.estas_en_rama', { nombre: v.nombre }))))}>{t('pantalla-archivos.cambios.crear_rama_menu')}</Opcion>
          <Opcion onClick={() => (setMenu(''), document.getElementById('puzel-rama')?.click())}>{t('pantalla-archivos.cambios.cambiar_rama')}</Opcion>
          <Opcion disabled={e.ramas.length < 2} onClick={() => (setMenu(''), pedirTexto(t('pantalla-archivos.cambios.borrar_rama'), [{ n: 'nombre', dice: t('pantalla-archivos.cambios.nombre_con_ramas', { nombres: e.ramas.filter((r) => r !== e.rama).slice(0, 4).join(', ') }) }], (v) => void h('borrar-rama', { nombre: v.nombre }, t('pantalla-archivos.cambios.borre_rama', { nombre: v.nombre }))))}>{t('pantalla-archivos.cambios.borrar_rama_menu')}</Opcion>
          <Grupo>{t('pantalla-archivos.cambios.guardar_aparte')}</Grupo>
          <Opcion disabled={!e.archivos.length} onClick={() => void h('stash', { que: 'guardar' }, t('pantalla-archivos.cambios.guarde_aparte'))}>{t('pantalla-archivos.cambios.guardar_aparte')}</Opcion>
          <Opcion disabled={!e.stashes} onClick={() => void h('stash', { que: 'aplicar' }, t('pantalla-archivos.cambios.aplique_aparte'))}>{t('pantalla-archivos.cambios.aplicar_ultimo')}{e.stashes ? ` · ${e.stashes}` : ''}</Opcion>
          <Opcion disabled={!e.stashes} onClick={() => void h('stash', { que: 'sacar' }, t('pantalla-archivos.cambios.saque_aparte'))}>{t('pantalla-archivos.cambios.sacar_ultimo')}</Opcion>
          <Grupo>{t('pantalla-archivos.cambios.remotos')}</Grupo>
          <Opcion onClick={() => (setMenu(''), pedirTexto(t('pantalla-archivos.cambios.agregar_remoto'), [{ n: 'nombre', dice: t('pantalla-archivos.comun.nombre'), valor: e.remotos.includes('origin') ? '' : 'origin' }, { n: 'url', dice: t('pantalla-archivos.cambios.direccion_remoto') }], (v) => void h('remoto', v, t('pantalla-archivos.cambios.agregue_remoto'))))}>{t('pantalla-archivos.cambios.agregar_remoto_menu')}</Opcion>
          <div className="my-1 h-px bg-border" />
          <Opcion onClick={() => (setMenu(''), void pedir<{ texto: string }>(`/apps/${id}/git-salida`).then((x) => setSalida(x.texto || t('pantalla-archivos.cambios.todavia_nada')), (x) => toast(textoDe(x))))}>{t('pantalla-archivos.cambios.mostrar_salida')}</Opcion>
        </Menu>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-6">
        {/* el mensaje y el botón grande */}
        <div className="space-y-1.5 px-3 pb-2">
          <textarea aria-label={t('pantalla-archivos.cambios.mensaje_commit')} placeholder={t('pantalla-archivos.cambios.mensaje_placeholder', { rama: e.rama ?? t('pantalla-archivos.cambios.esta_rama') })} rows={1} value={mensaje} onChange={(x) => setMensaje(x.target.value)} onInput={(x) => ((x.currentTarget.style.height = 'auto'), (x.currentTarget.style.height = `${Math.min(x.currentTarget.scrollHeight, 160)}px`))} onKeyDown={(x) => x.key === 'Enter' && x.ctrlKey && (x.preventDefault(), void commit())} className="block w-full resize-none overflow-hidden rounded border border-input bg-background px-2 py-1 outline-none focus-visible:border-ring" />
          {grande === 'sync' ? (
            <Button size="sm" variant="primary" className="w-full" disabled={!!ocupado} onClick={() => void h('sincronizar', {}, t('pantalla-archivos.cambios.sincronizado'))}><RefreshCw /> {t('pantalla-archivos.cambios.sincronizar_cambios')} {e.atras ? `${e.atras}↓ ` : ''}{e.adelante ? `${e.adelante}↑` : ''}</Button>
          ) : grande === 'publicar-rama' ? (
            <Button size="sm" variant="primary" className="w-full" disabled={!!ocupado} onClick={() => void h('subir', {}, t('pantalla-archivos.cambios.publique_rama'))}><CloudUpload /> {t('pantalla-archivos.cambios.publicar_rama')}</Button>
          ) : grande === 'github' && !github ? (
            <Button size="sm" variant="primary" className="w-full" onClick={() => setGithub(true)}><CloudUpload /> {t('pantalla-archivos.cambios.publicar_github')}</Button>
          ) : (
            <div className="relative flex">
              <Button size="sm" variant="primary" className="flex-1 rounded-r-none" disabled={!!ocupado || (!hayCambios && !e.choques.length)} onClick={() => void commit()}>{ocupado === 'commit' ? t('pantalla-archivos.comun.guardando') : <><Check /> {t('pantalla-archivos.comun.commit')}</>}</Button>
              <Button size="sm" variant="primary" aria-label={t('pantalla-archivos.cambios.mas_formas_commit')} aria-haspopup="menu" className="rounded-l-none border-l border-l-black/20 px-1.5" disabled={!!ocupado} onClick={() => setMenu(menu === 'commit' ? '' : 'commit')}><ChevronDown /></Button>
              <Menu abierto={menu === 'commit'} alCerrar={cerrarMenu} className="top-9 right-0">
                <Opcion onClick={() => (setMenu(''), void commit())}>{t('pantalla-archivos.comun.commit')}</Opcion>
                <Opcion disabled={!e.remoto} onClick={() => (setMenu(''), void commit('subir'))}>{t('pantalla-archivos.cambios.commit_subir')}</Opcion>
                <Opcion disabled={!e.remoto} onClick={() => (setMenu(''), void commit('sincronizar'))}>{t('pantalla-archivos.cambios.commit_sincronizar')}</Opcion>
                <div className="my-1 h-px bg-border" />
                <Opcion disabled={!e.sinSubir} onClick={() => void h('deshacer-commit', {}, t('pantalla-archivos.cambios.deshice_commit'))}>{t('pantalla-archivos.cambios.deshacer_commit')}</Opcion>
              </Menu>
            </div>
          )}
          {github && <CrearRepo id={id} nombreApp={nombreApp} alCerrar={() => setGithub(false)} alListo={(x) => (useGit.getState().poner(id, x), setGithub(false), toast(t('pantalla-archivos.cambios.repo_creado')))} />}
          {!e.remoto && !github && grande !== 'github' && <button type="button" onClick={() => setGithub(true)} className="block cursor-pointer text-xs text-enlace hover:underline">{t('pantalla-archivos.cambios.sin_github')}</button>}
        </div>
        {e.aMedias && <div className="px-3 pb-2"><Dicho tono="aviso">{t('pantalla-archivos.cambios.a_medias')}</Dicho></div>}
        {!!e.choques.length && seccion('choques', t('pantalla-archivos.cambios.cambios_fusion'), e.choques, 'choques', <Icono etiqueta={t('pantalla-archivos.cambios.preparar_todos')} onClick={() => void h('preparar', {})}><Plus /></Icono>)}
        {!!e.preparados.length && seccion('preparados', t('pantalla-archivos.cambios.cambios_preparados'), e.preparados, 'preparados', <Icono etiqueta={t('pantalla-archivos.cambios.quitar_todos')} onClick={() => void h('quitar', {})}><Minus /></Icono>)}
        {seccion('cambios', t('pantalla-archivos.cambios.titulo_cambios'), e.cambios, 'cambios', <>
          <Icono etiqueta={t('pantalla-archivos.cambios.descartar_todos')} disabled={!e.cambios.length} onClick={() => descartar()}><Undo2 /></Icono>
          <Icono etiqueta={t('pantalla-archivos.cambios.preparar_todos')} disabled={!e.cambios.length} onClick={() => void h('preparar', {})}><Plus /></Icono>
        </>)}
        {!e.cambios.length && !e.preparados.length && !e.choques.length && <p className="px-5 py-1 text-muted-foreground">{t('pantalla-archivos.cambios.sin_cambios')}</p>}
        <div className="mt-3 border-t pt-1">
          <div role="button" tabIndex={0} aria-expanded={!plegado.grafico} onClick={() => plegar('grafico')} onKeyDown={(x) => (x.key === 'Enter' || x.key === ' ') && (x.preventDefault(), plegar('grafico'))} className="flex h-[24px] cursor-pointer items-center gap-1 pl-1 font-semibold hover:bg-accent/60">
            {plegado.grafico ? <ChevronRight className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />} {t('pantalla-archivos.cambios.grafico')}
          </div>
          {!plegado.grafico && <Grafico id={id} sello={`${e.rama}${e.adelante}${e.atras}${e.sinSubir}`} />}
          <div role="button" tabIndex={0} aria-expanded={!plegado.puntos} onClick={() => plegar('puntos')} onKeyDown={(x) => (x.key === 'Enter' || x.key === ' ') && (x.preventDefault(), plegar('puntos'))} className="flex h-[24px] cursor-pointer items-center gap-1 pl-1 font-semibold hover:bg-accent/60">
            {plegado.puntos ? <ChevronRight className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />} {t('pantalla-archivos.cambios.puntos_regreso')}
          </div>
          {!plegado.puntos && (
            <div className="px-2 pb-2">
              <p className="px-1 pb-2 text-xs text-muted-foreground">{t('pantalla-archivos.cambios.explica_puntos')}</p>
              <Puntos id={id} compacto />
            </div>
          )}
        </div>
      </div>
      {ui}
      {salida !== null && (
        <Dialog open onClose={() => setSalida(null)} title={t('pantalla-archivos.cambios.salida_git')} className="max-w-3xl">
          <pre className="mx-6 mb-6 max-h-[60vh] overflow-auto rounded-lg border bg-background p-3 font-mono text-xs whitespace-pre-wrap">{salida}</pre>
        </Dialog>
      )}
    </div>
  )
}

/** El gráfico de commits: autor, fecha y mensaje; al tocar uno, sus archivos. */
function Grafico({ id, sello }: { id: string; sello: string }) {
  const t = useT()
  const [cs, setCs] = useState<Commit[] | null>(null)
  const [abierto, setAbierto] = useState<string | null>(null)
  const [archivos, setArchivos] = useState<{ ruta: string; letra: Letra }[] | null>(null)
  useEffect(() => void pedir<{ commits: Commit[] }>(`/apps/${id}/historial`).then((x) => setCs(x.commits), () => setCs([])), [id, sello])
  useEffect(() => {
    setArchivos(null)
    if (abierto) void pedir<{ archivos: { ruta: string; letra: Letra }[] }>(`/apps/${id}/commit-archivos?hash=${abierto}`).then((x) => setArchivos(x.archivos), () => setArchivos([]))
  }, [id, abierto])
  if (!cs) return <Espera />
  if (!cs.length) return <p className="px-5 py-1 text-muted-foreground">{t('pantalla-archivos.cambios.sin_commits')}</p>
  return (
    <ol aria-label={t('pantalla-archivos.comun.commits')} className="pb-2">
      {cs.map((c, i) => (
        <li key={c.hash}>
          <button type="button" aria-expanded={abierto === c.hash} onClick={() => setAbierto(abierto === c.hash ? null : c.hash)} title={`${c.mensaje}\n${c.autor} · ${new Date(c.cuando).toLocaleString(locale())} · ${c.corto}`} className="flex w-full cursor-pointer items-center gap-2 py-0.5 pr-2 pl-3 text-left hover:bg-accent/60">
            <span aria-hidden className="relative flex w-3 shrink-0 justify-center self-stretch">
              <span className={cn('absolute inset-y-0 w-0.5 bg-[#62b4d8]/50', i === 0 && 'top-1/2', i === cs.length - 1 && 'bottom-1/2')} />
              <span className={cn('relative mt-[7px] size-2.5 rounded-full border-2 border-[#62b4d8]', c.refs.some((r) => r.startsWith('HEAD')) ? 'bg-[#62b4d8]' : 'bg-background')} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate">{c.mensaje}</span>
              <span className="block truncate text-xs text-muted-foreground">{c.autor} · {cuando(c.cuando)}{c.refs.length ? ' · ' : ''}{c.refs.map((r) => <span key={r} className="ml-1 rounded bg-accent px-1 text-[11px] text-foreground">{r.replace('HEAD -> ', '')}</span>)}</span>
            </span>
          </button>
          {abierto === c.hash && (
            <ul className="pb-1 pl-8">
              {!archivos ? <li className="text-muted-foreground">…</li> : archivos.map((a) => <li key={a.ruta} className="flex items-center gap-1.5 pr-2"><span className="min-w-0 flex-1 truncate">{nombre(a.ruta)} <span className="text-xs text-muted-foreground">{carpeta(a.ruta)}</span></span><span className={cn('font-mono text-xs font-semibold', COLOR[a.letra])}>{a.letra}</span></li>)}
            </ul>
          )}
        </li>
      ))}
    </ol>
  )
}

interface Cuentas { cuentas: { usuario: string; activa: boolean }[] | null; nombre: string }
function CrearRepo({ id, nombreApp, alCerrar, alListo }: { id: string; nombreApp: string; alCerrar: () => void; alListo: (e: EstadoGit) => void }) {
  const t = useT()
  const [c, setC] = useState<Cuentas | null>(null)
  const [usuario, setUsuario] = useState('')
  const [nombre, setNombre] = useState(nombreApp)
  const [haciendo, setHaciendo] = useState(false)
  const [mal, setMal] = useState('')
  const mirar = useCallback(() => void pedir<Cuentas>(`/apps/${id}/copia`).then((x) => (setC(x), setNombre((n) => n || x.nombre), setUsuario((u) => u || x.cuentas?.find((y) => y.activa)?.usuario || x.cuentas?.[0]?.usuario || '')), (x) => setMal(textoDe(x))), [id])
  useEffect(mirar, [mirar])
  const crear = async () => {
    setHaciendo(true)
    setMal('')
    try {
      alListo(await pedir<EstadoGit>(`/apps/${id}/github`, { usuario, nombre }))
    } catch (x) {
      setMal(textoDe(x))
    } finally {
      setHaciendo(false)
    }
  }
  return (
    <div className="space-y-2 rounded-lg border bg-card p-2.5">
      <div className="flex items-center"><span className="flex-1 font-semibold">{t('pantalla-archivos.cambios.publicar_github')}</span><Icono etiqueta={t('pantalla-archivos.comun.cerrar')} onClick={alCerrar}><X /></Icono></div>
      {!c ? <Espera /> : c.cuentas === null ? (
        <p className="text-muted-foreground">{t('pantalla-archivos.cambios.falta_programa_github')}</p>
      ) : !c.cuentas.length ? (
        <>
          <p className="text-muted-foreground">{t('pantalla-archivos.cambios.entrar_cuenta_github')}</p>
          <div className="flex gap-1.5"><Button size="xs" onClick={() => void escribeComando('gh auth login --web --git-protocol https')}>{t('pantalla-archivos.cambios.entrar_github')}</Button><Button size="xs" variant="ghost" onClick={mirar}>{t('pantalla-archivos.cambios.ya_entre')}</Button></div>
        </>
      ) : (
        <>
          {c.cuentas.length > 1 && (
            <div>
              <span aria-hidden>{t('pantalla-archivos.comun.cuenta')}</span>
              <Selector tamano="compacto" estilo="campo" etiqueta={t('pantalla-archivos.cambios.cuenta_github')} className="mt-0.5 w-full text-foreground" valor={usuario} onCambio={setUsuario} opciones={c.cuentas.map((x) => ({ valor: x.usuario, texto: x.usuario }))} />
            </div>
          )}
          <label className="block">{t('pantalla-archivos.cambios.nombre_repositorio')}
            <input value={nombre} onChange={(x) => setNombre(x.target.value)} className="mt-0.5 h-7 w-full rounded border border-input bg-background px-2 outline-none focus-visible:border-ring" />
          </label>
          <p className="text-xs text-muted-foreground">{t('pantalla-archivos.cambios.privado')}</p>
          <Button size="xs" variant="primary" disabled={haciendo || !nombre.trim() || !usuario} onClick={() => void crear()}>{haciendo ? t('pantalla-archivos.comun.publicando') : t('pantalla-archivos.cambios.publicar_en', { usuario })}</Button>
        </>
      )}
      {mal && <Dicho>{mal}</Dicho>}
    </div>
  )
}

/** Renglones lado a lado: lo de antes a la izquierda y lo de ahora a la derecha, alineados. */
type Par = { izq: { n: number; t: string; sale: boolean } | null; der: { n: number; t: string; entra: boolean } | null; cambio: boolean }
function aLadoALado(rs: Renglon[]): Par[] {
  const out: Par[] = []
  let [a, b] = [1, 1]
  for (let i = 0; i < rs.length; ) {
    if (rs[i]!.tipo === 'igual') {
      out.push({ izq: { n: a++, t: rs[i]!.texto, sale: false }, der: { n: b++, t: rs[i]!.texto, entra: false }, cambio: false })
      i++
      continue
    }
    const sale: string[] = []
    const entra: string[] = []
    while (i < rs.length && rs[i]!.tipo !== 'igual') (rs[i]!.tipo === 'sale' ? sale : entra).push(rs[i++]!.texto)
    for (let k = 0; k < Math.max(sale.length, entra.length); k++) out.push({ izq: k < sale.length ? { n: a++, t: sale[k]!, sale: true } : null, der: k < entra.length ? { n: b++, t: entra[k]!, entra: true } : null, cambio: true })
  }
  return out
}

/** Las diferencias de un archivo, en una pestaña del editor: lado a lado o en línea, con flechas al cambio siguiente. */
export function Diferencias({ id, ruta, preparado, alAbrir }: { id: string; ruta: string; preparado: boolean; alAbrir: () => void }) {
  const t = useT()
  const [d, setD] = useState<{ antes: string; despues: string; binario: boolean; grande: boolean; letra: Letra } | null>(null)
  const [mal, setMal] = useState('')
  const [lado, setLado] = useState(() => localStorage.getItem('puzel-diff-lado') !== '0')
  const caja = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(-1)
  const sello = useGit((s) => JSON.stringify([...(s.de[id]?.cambios ?? []), ...(s.de[id]?.preparados ?? [])].filter((a) => a.ruta === ruta)))
  const hacer = useGit((s) => s.hacer)
  const choque = useGit((s) => !!s.de[id]?.choques.some((a) => a.ruta === ruta))
  useEffect(() => {
    setMal('')
    void pedir<NonNullable<typeof d>>(`/apps/${id}/diferencia?ruta=${encodeURIComponent(ruta)}${preparado ? '&preparado=1' : ''}`).then(setD, (x) => setMal(textoDe(x)))
  }, [id, ruta, preparado, sello])
  const rs = useMemo(() => (d && !d.binario && !d.grande ? diferencias(d.antes, d.despues) : []), [d])
  const pares = useMemo(() => aLadoALado(rs), [rs])
  const ir = (paso: number) => {
    const bloques = [...(caja.current?.querySelectorAll<HTMLElement>('[data-inicio]') ?? [])]
    if (!bloques.length) return
    const n = (i + paso + bloques.length) % bloques.length
    setI(n)
    bloques[n]!.scrollIntoView({ block: 'center' })
  }
  const linea = (n: number | undefined, t: string | undefined, clase: string, signo: string) => (
    <div className={cn('flex min-h-[21px]', clase)}>
      <span className="w-11 shrink-0 pr-2 text-right text-muted-foreground/70 select-none">{n ?? ''}</span>
      <span className="w-4 shrink-0 text-muted-foreground select-none">{signo}</span>
      <span className="min-w-0 flex-1 pr-3 whitespace-pre-wrap">{t ?? ''}</span>
    </div>
  )
  let k = 0
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-8 shrink-0 items-center gap-1 border-b px-3 text-[12px] text-muted-foreground">
        <span className="min-w-0 flex-1 truncate">{ruta} · {preparado ? t('pantalla-archivos.cambios.entre_commit_preparado') : t('pantalla-archivos.cambios.entre_antes_ahora')}</span>
        <Icono etiqueta={t('pantalla-archivos.cambios.cambio_anterior')} onClick={() => ir(-1)}><ArrowUp /></Icono>
        <Icono etiqueta={t('pantalla-archivos.cambios.cambio_siguiente')} onClick={() => ir(1)}><ArrowDown /></Icono>
        <Icono etiqueta={lado ? t('pantalla-archivos.cambios.ver_en_linea') : t('pantalla-archivos.cambios.ver_lado_a_lado')} onClick={() => setLado((x) => (localStorage.setItem('puzel-diff-lado', x ? '0' : '1'), !x))}>{lado ? <Rows2 /> : <Columns2 />}</Icono>
        <Icono etiqueta={t('pantalla-archivos.cambios.abrir', { ruta })} onClick={alAbrir}><FileText /></Icono>
      </div>
      {choque && (
        <div role="alert" className="flex flex-wrap items-center gap-2 border-b border-aviso/60 bg-aviso/10 px-4 py-1.5 text-sm">
          <span className="mr-auto">{t('pantalla-archivos.cambios.choques_versiones')}</span>
          {(['actual', 'entrante', 'ambos'] as const).map((c) => <Button key={c} size="xs" onClick={() => void hacer(id, 'resolver', { ruta, cual: c }, t('pantalla-archivos.cambios.choque_resuelto'))}>{c === 'actual' ? t('pantalla-archivos.cambios.aceptar_actual') : c === 'entrante' ? t('pantalla-archivos.cambios.aceptar_entrante') : t('pantalla-archivos.cambios.aceptar_ambos')}</Button>)}
        </div>
      )}
      {mal ? <div className="p-4">{/no está en la lista/.test(mal) ? <p className="text-muted-foreground">{preparado ? t('pantalla-archivos.cambios.ya_no_preparados') : t('pantalla-archivos.cambios.ya_no_cambios')}</p> : <Dicho>{mal}</Dicho>}</div> : !d ? <Espera /> : d.binario ? <p className="p-6 text-muted-foreground">{t('pantalla-archivos.cambios.no_texto')}</p> : d.grande ? <p className="p-6 text-muted-foreground">{t('pantalla-archivos.cambios.muy_grande')}</p> : (
        <div ref={caja} aria-label={t('pantalla-archivos.cambios.diferencias_en', { ruta })} className="min-h-0 flex-1 overflow-auto py-1 font-mono text-[13px] leading-[21px]">
          {lado ? (
            pares.map((p, j) => {
              const inicio = p.cambio && !pares[j - 1]?.cambio
              return (
                <div key={j} data-inicio={inicio ? k++ : undefined} className="grid grid-cols-2">
                  <div className="border-r">{linea(p.izq?.n, p.izq?.t, p.izq?.sale ? 'bg-destructive/15' : p.cambio ? 'bg-[repeating-linear-gradient(-45deg,transparent_0_6px,color-mix(in_srgb,var(--foreground)_5%,transparent)_6px_7px)]' : '', p.izq?.sale ? '−' : '')}</div>
                  <div>{linea(p.der?.n, p.der?.t, p.der?.entra ? 'bg-[#73c991]/15' : p.cambio ? 'bg-[repeating-linear-gradient(-45deg,transparent_0_6px,color-mix(in_srgb,var(--foreground)_5%,transparent)_6px_7px)]' : '', p.der?.entra ? '+' : '')}</div>
                </div>
              )
            })
          ) : (
            (() => {
              let [a, b] = [1, 1]
              return rs.map((r, j) => {
                const inicio = r.tipo !== 'igual' && rs[j - 1]?.tipo === 'igual'
                const n = r.tipo === 'entra' ? b++ : r.tipo === 'sale' ? a++ : (a++, b++)
                return <div key={j} data-inicio={inicio || (j === 0 && r.tipo !== 'igual') ? k++ : undefined}>{linea(n, r.texto, r.tipo === 'sale' ? 'bg-destructive/15' : r.tipo === 'entra' ? 'bg-[#73c991]/15' : '', r.tipo === 'sale' ? '−' : r.tipo === 'entra' ? '+' : '')}</div>
              })
            })()
          )}
        </div>
      )}
    </div>
  )
}

/** El ícono de Control de código para la barra de actividad, con el número de cambios. */
export function IconoGit({ className }: { className?: string }) {
  const t = useT()
  const { app } = useMiApp()
  const n = useGit((s) => (app ? s.de[app.id]?.archivos.length ?? 0 : 0))
  const vista = useGit((s) => s.vista)
  const ruta = useRouterState({ select: (s) => s.location.pathname })
  const ir = useNavigate()
  const activo = vista === 'cambios' && (ruta === '/' || ruta === '/archivos')
  if (!app) return null
  return (
    <button type="button" aria-label={n ? t('pantalla-archivos.cambios.control_codigo_cambios', { n }) : t('pantalla-archivos.cambios.control_codigo')} title={n ? t('pantalla-archivos.cambios.control_codigo_numero', { n }) : t('pantalla-archivos.cambios.control_codigo')} aria-pressed={activo} onClick={() => (useGit.getState().ponerVista('cambios'), ruta !== '/' && ruta !== '/archivos' && void ir({ to: '/archivos' }))} className={cn('relative grid h-12 cursor-pointer place-items-center border-l-2 pr-0.5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', activo ? 'border-ring text-enlace' : 'border-transparent text-muted-foreground', className)}>
      <GitBranch className="size-[18px]" />
      {!!n && <span className="absolute top-2 right-1.5 min-w-4 rounded-full bg-[#62b4d8] px-1 text-center text-[10px] leading-4 font-semibold text-[#0b1a22] tabular-nums">{n > 99 ? '99+' : n}</span>}
    </button>
  )
}

const CLAVE_AVISO = (id: string) => `puzel-aviso-github:${id}`
/** Abajo a la izquierda, como VS Code: la rama (abre el selector) y sincronizar ↓↑, o publicar. Y el aviso, una vez. */
export function BarraGit() {
  const t = useT()
  const { app } = useMiApp()
  const id = app?.id ?? null
  const e = useGit((s) => (id ? s.de[id] : undefined))
  const ocupado = useGit((s) => s.ocupado)
  const { cargar, hacer } = useGit()
  const quiereAviso = useAjustes((s) => s.avisoGitHub)
  const ruta = useRouterState({ select: (s) => s.location.pathname })
  const ir = useNavigate()
  const [, pulso] = useState(0)
  const [ramas, setRamas] = useState(false)
  const [q, setQ] = useState('')
  const caja = useRef<HTMLDivElement>(null)
  // cuando la app cambia de momento (p. ej. termina de copiarse y se hace su primer guardado), se vuelve a mirar
  const momento = `${app?.fase ?? ''}|${app?.pausa ?? ''}`
  useEffect(() => {
    if (!id) return
    void cargar(id)
    const r = setInterval(() => document.visibilityState === 'visible' && void cargar(id), 30_000)
    const f = () => void cargar(id)
    addEventListener('focus', f)
    return () => (clearInterval(r), removeEventListener('focus', f))
  }, [id, cargar, momento])
  useEffect(() => {
    if (!ramas) return
    const f = (x: Event) => (x instanceof KeyboardEvent ? x.key === 'Escape' : !caja.current?.contains(x.target as Node)) && setRamas(false)
    addEventListener('pointerdown', f, true)
    addEventListener('keydown', f, true)
    return () => (removeEventListener('pointerdown', f, true), removeEventListener('keydown', f, true))
  }, [ramas])
  if (!id || !e?.repo) return null
  const verPanel = () => (useGit.getState().ponerVista('cambios'), ruta !== '/' && ruta !== '/archivos' && void ir({ to: '/archivos' }))
  const pendientes = e.sinSubir + e.archivos.filter((a) => !a.secreto).length
  let guardado: { desde?: number; callado?: number } = {}
  try {
    guardado = JSON.parse(localStorage.getItem(CLAVE_AVISO(id)) ?? '{}')
  } catch {}
  if (pendientes && !guardado.desde) localStorage.setItem(CLAVE_AVISO(id), JSON.stringify((guardado = { ...guardado, desde: Date.now() })))
  if (!pendientes && guardado.desde) localStorage.setItem(CLAVE_AVISO(id), JSON.stringify((guardado = { callado: 0 })))
  const bastante = pendientes >= 8 || (pendientes > 0 && !!guardado.desde && Date.now() - guardado.desde > 2 * 3600_000)
  const avisar = quiereAviso && bastante && pendientes >= (guardado.callado ?? 0)
  const ahoraNo = () => (localStorage.setItem(CLAVE_AVISO(id), JSON.stringify({ ...guardado, callado: pendientes + 15 })), pulso((n) => n + 1))
  const subirlos = async () => {
    if (!e.remoto) return verPanel()
    if (e.archivos.some((a) => !a.secreto) && !(await hacer(id, 'commit', { mensaje: 'Cambios guardados desde Puzel' }))) return
    await hacer(id, 'sincronizar', {}, t('pantalla-archivos.cambios.en_github'))
  }
  const filtradas = e.ramas.filter((r) => r.toLowerCase().includes(q.trim().toLowerCase()))
  const crear = () => void hacer(id, 'rama', { nombre: q.trim(), crear: true }, t('pantalla-archivos.cambios.estas_en_rama', { nombre: q.trim() })).then((ok) => ok && (setRamas(false), setQ('')))
  const boton = 'flex cursor-pointer items-center gap-1.5 rounded px-1 hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
  return (
    <>
      <div ref={caja} className="relative">
        <button id="puzel-rama" type="button" aria-haspopup="dialog" aria-expanded={ramas} onClick={() => setRamas((x) => !x)} title={t('pantalla-archivos.cambios.titulo_rama', { rama: e.rama ?? t('pantalla-archivos.cambios.ninguna') })} className={boton}>
          <GitBranch className="size-4" aria-hidden />
          <span className="max-w-40 truncate">{e.rama ?? t('pantalla-archivos.cambios.sin_rama')}{e.archivos.length ? '*' : ''}</span>
        </button>
        {ramas && (
          <div role="dialog" aria-label={t('pantalla-archivos.cambios.elegir_rama')} className="absolute bottom-8 left-0 z-[80] w-80 rounded-lg border border-input bg-popover p-1.5 text-[13px] text-foreground shadow-[0_-18px_50px_rgb(0_0_0/0.45)]">
            <div className="flex items-center gap-1.5 rounded border border-input bg-background px-2"><Search className="size-3.5 text-muted-foreground" aria-hidden /><input autoFocus aria-label={t('pantalla-archivos.cambios.buscar_rama')} placeholder={t('pantalla-archivos.cambios.elige_rama')} value={q} onChange={(x) => setQ(x.target.value)} onKeyDown={(x) => x.key === 'Enter' && (e.ramas.includes(q.trim()) ? q.trim() !== e.rama && void hacer(id, 'rama', { nombre: q.trim() }).then((ok) => ok && setRamas(false)) : q.trim() && crear())} className="h-7 min-w-0 flex-1 bg-transparent outline-none" /></div>
            <button type="button" disabled={!q.trim() || e.ramas.includes(q.trim()) || !!ocupado} onClick={crear} className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-accent disabled:cursor-default disabled:opacity-50"><Plus className="size-3.5" aria-hidden /> {t('pantalla-archivos.cambios.crear_rama_nueva')}{q.trim() ? ` «${q.trim()}»` : '…'}</button>
            <div className="mt-1 px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{t('pantalla-archivos.cambios.ramas')}</div>
            <ul className="max-h-60 overflow-y-auto">
              {filtradas.map((r) => (
                <li key={r}><button type="button" disabled={r === e.rama || !!ocupado} onClick={() => void hacer(id, 'rama', { nombre: r }, t('pantalla-archivos.cambios.estas_en_rama', { nombre: r })).then((ok) => ok && setRamas(false))} className="flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1 text-left hover:bg-accent disabled:cursor-default"><GitBranch className="size-3.5 text-muted-foreground" aria-hidden /><span className="min-w-0 flex-1 truncate">{r}</span>{r === e.rama && <Check className="size-3.5 text-enlace" aria-label={t('pantalla-archivos.cambios.la_de_ahora')} />}</button></li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {e.upstream ? (
        <button type="button" disabled={!!ocupado} onClick={() => void hacer(id, 'sincronizar', {}, t('pantalla-archivos.cambios.sincronizado'))} title={t('pantalla-archivos.cambios.sincronizar_titulo', { atras: e.atras, adelante: e.adelante })} aria-label={t('pantalla-archivos.cambios.sincronizar_detalle', { atras: e.atras, adelante: e.adelante })} className={boton}>
          <RefreshCw className={cn('size-3.5', (ocupado === 'sincronizar' || ocupado === 'subir' || ocupado === 'bajar') && 'animate-spin')} aria-hidden />
          <span className="tabular-nums">{e.atras}↓ {e.adelante}↑</span>
        </button>
      ) : (
        <button type="button" onClick={() => (e.remoto ? void hacer(id, 'subir', {}, t('pantalla-archivos.cambios.publique_rama')) : verPanel())} title={e.remoto ? t('pantalla-archivos.cambios.publicar_rama_github') : t('pantalla-archivos.cambios.publicar_github')} className={boton}>
          <CloudUpload className="size-4" aria-hidden />{e.remoto ? t('pantalla-archivos.cambios.publicar_rama') : t('pantalla-archivos.cambios.publicar_github')}
        </button>
      )}
      {avisar && (
        <span role="status" className="flex items-center gap-2 rounded-full border border-aviso/50 bg-aviso/10 py-0.5 pr-1 pl-3 text-foreground">
          {t('pantalla-archivos.cambios.tienes_cambios', { n: pendientes })}
          <button type="button" onClick={() => void subirlos()} className="cursor-pointer rounded-full bg-primary px-2.5 py-0.5 text-primary-foreground hover:opacity-90">{e.remoto ? t('pantalla-archivos.cambios.subirlos') : t('pantalla-archivos.cambios.crear_repositorio')}</button>
          <button type="button" onClick={ahoraNo} className="cursor-pointer rounded-full px-2 py-0.5 text-muted-foreground hover:text-foreground">{t('pantalla-archivos.cambios.ahora_no')}</button>
        </span>
      )}
    </>
  )
}
