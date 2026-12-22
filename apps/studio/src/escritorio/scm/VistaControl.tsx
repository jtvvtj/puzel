/**
 * La vista «Control de código fuente», como en VS Code (src/vs/workbench/contrib/scm/browser/scmViewPane.ts y
 * extensions/git; medidas y textos en docs/scm/vscode-referencia.md): barra de título con sus acciones y el menú «…»
 * (con submenús), la caja del mensaje (Ctrl+Enter confirma), el botón azul (Confirmar con su desplegable / Publicar
 * Branch / Sincronizar cambios), los grupos con contador y acciones al pasar el mouse, filas de 22 px con ícono,
 * nombre, carpeta atenuada, acciones y la letra de color, en lista o en árbol, con teclado, selección múltiple y menú
 * contextual. Abajo, las secciones plegables «Gráfico» y «Puntos de regreso».
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Dialog } from '@/components/ui'
import { Dicho, Espera } from '@/components/piezas-ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { Puntos } from '../Historial'
import * as A from './acciones'
import { leerScm } from './api'
import { carpetaDe, claveArchivo, filas as armarFilas, nombreDe, objetivo, seleccionar, type Fila, type GrupoVista, type Modo, type Orden } from './arbol'
import { Codicon } from './Codicon'
import { colorDe, VARIABLE } from './decoraciones-git'
import { Emergentes, MenuScm, type GruposMenu, type ItemMenu } from './Emergentes'
import { sincronizando, useGit } from './estado'
import { alCambiarScm, pideEstado } from './evento'
import { SeccionGrafico } from './Grafico'
import { IconoArchivo, IconoCarpeta } from './IconoArchivo'
import { PublicarGithub } from './PublicarGithub'
import type { Cambio, EstadoScm } from './tipos'
import './vista.css'
import './decoraciones-git.css'

const ALTO = 22
const guardado = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k)
    return v === null ? d : (JSON.parse(v) as T)
  } catch {
    return d
  }
}
function useRecordado<T>(k: string, d: T) {
  const [v, setV] = useState<T>(() => guardado(k, d))
  useEffect(() => localStorage.setItem(k, JSON.stringify(v)), [k, v])
  return [v, setV] as const
}

export interface PropsVista {
  id: string
  nombreApp: string
  /** abre las diferencias del archivo en una pestaña (lado índice si `preparado`) */
  alVer: (ruta: string, preparado: boolean) => void
  /** abre el archivo en el editor */
  alAbrir: (ruta: string) => void
  /** la pestaña activa del editor (para marcar su archivo, como scm.autoReveal) */
  viendo: string | null
}

export function VistaControl({ id, nombreApp, alVer, alAbrir, viendo }: PropsVista) {
  const t = useT()
  const e = useGit((s) => s.de[id])
  const error = useGit((s) => s.error[id])
  const ocupado = useGit((s) => s.ocupado)
  const cargar = useGit((s) => s.cargar)
  const [modo, setModo] = useRecordado<Modo>('puzel-scm-modo', 'lista')
  const [orden, setOrden] = useRecordado<Orden>('puzel-scm-orden', 'ruta')
  const [verInternos, setVerInternos] = useRecordado('puzel-scm-internos', false)
  const [plegadasL, setPlegadas] = useRecordado<string[]>(`puzel-scm-plegadas:${id}`, [])
  const plegadas = useMemo(() => new Set(plegadasL), [plegadasL])
  const [paneles, setPaneles] = useRecordado<{ grafico: boolean; puntos: boolean; altoGrafico: number; altoPuntos: number }>('puzel-scm-paneles', { grafico: false, puntos: false, altoGrafico: 260, altoPuntos: 220 })
  const [menu, setMenu] = useState<{ x: number; y: number; grupos: GruposMenu; etiqueta?: string } | null>(null)
  const [github, setGithub] = useState(false)
  const [salida, setSalida] = useState<string | null>(null)
  useEffect(() => (A.useGithub.poner(() => setGithub(true)), () => A.useGithub.poner(null)), [])
  useEffect(() => {
    const f = () => setVerInternos(true)
    document.addEventListener('puzel-scm-internos', f)
    return () => document.removeEventListener('puzel-scm-internos', f)
  }, [setVerInternos])
  useEffect(() => {
    void cargar(id, true)
    const r = setInterval(() => document.visibilityState === 'visible' && void cargar(id), 4000)
    const f = () => void cargar(id)
    addEventListener('focus', f)
    const sin = alCambiarScm((d) => pideEstado(d, id) && void cargar(id))
    return () => (clearInterval(r), removeEventListener('focus', f), sin())
  }, [id, cargar])
  const cerrarMenu = useCallback(() => setMenu(null), [])
  const abrirMenu = (x: number, y: number, grupos: GruposMenu, etiqueta?: string) => setMenu({ x, y, grupos, etiqueta })
  const verSalida = () => void leerScm<{ texto: string }>(id, 'salida').then((x) => setSalida(x.texto), (x) => setSalida(String(x?.message ?? x)))

  if (!e) return <div className="flex min-h-0 flex-1 flex-col"><Titulo />{error ? <div className="p-3"><Dicho>{error}</Dicho></div> : <Espera>{t('pantalla-scm.vista.mirando')}</Espera>}</div>
  if (!e.repo) {
    return (
      <div className="flex min-h-0 flex-1 flex-col text-[13px]">
        <Titulo />
        <div className="space-y-3 px-5 py-2">
          <p className="leading-[1.4]">{t('pantalla-scm.vista.sin_repo')}</p>
          <button type="button" className="scm-boton w-full" disabled={!!ocupado} onClick={() => void useGit.getState().hacer(id, 'iniciar')}>{t('pantalla-scm.vista.iniciar')}</button>
        </div>
      </div>
    )
  }

  // el menú «…» del título, con el orden y los grupos de VS Code (git/package.json «scm/title» + scmViewPane «Ver y ordenar»)
  const hayRemoto = e.remotos.length > 0
  const menuMas = (): GruposMenu => [
    [{
      texto: t('pantalla-scm.vista.ver_y_ordenar'), sub: [
        [{ texto: t('pantalla-scm.vista.ver_lista'), marcada: modo === 'lista', hacer: () => setModo('lista'), ayuda: t('pantalla-scm.ayuda.lista') }, { texto: t('pantalla-scm.vista.ver_arbol'), marcada: modo === 'arbol', hacer: () => setModo('arbol'), ayuda: t('pantalla-scm.ayuda.arbol') }],
        (['nombre', 'ruta', 'estado'] as const).map((o) => ({ texto: t(`pantalla-scm.vista.ordenar_${o}`), marcada: orden === o, desactivada: modo === 'arbol', hacer: () => setOrden(o) })),
        [{ texto: t('pantalla-scm.vista.ver_internos'), marcada: verInternos, hacer: () => setVerInternos(!verInternos), ayuda: t('pantalla-scm.ayuda.internos') }],
      ],
    }],
    [
      { texto: t('pantalla-scm.menu.extraer'), desactivada: !e.upstream, hacer: () => void A.extraer(id) },
      { texto: t('pantalla-scm.menu.insertar'), desactivada: !e.rama, hacer: () => void A.insertar(id) },
      { texto: t('pantalla-scm.menu.desproteger'), hacer: () => void A.desproteger(id) },
      { texto: t('pantalla-scm.menu.capturar'), desactivada: !hayRemoto, hacer: () => void A.capturar(id) },
    ],
    [
      { texto: t('pantalla-scm.menu.sub_confirmar'), sub: [[
        { texto: t('pantalla-scm.menu.confirmar'), hacer: () => void confirmarCon({}) },
        { texto: t('pantalla-scm.menu.confirmar_almacenados'), hacer: () => void confirmarCon({ soloAlmacenados: true }) },
        { texto: t('pantalla-scm.menu.confirmar_todo'), hacer: () => void confirmarCon({ todo: true }) },
        { texto: t('pantalla-scm.menu.deshacer'), desactivada: !e.head, hacer: () => void A.deshacer(id) },
        { texto: t('pantalla-scm.menu.anular_rebase'), desactivada: e.operacion !== 'rebase', hacer: () => void A.abortar(id) },
      ], [
        { texto: t('pantalla-scm.menu.confirmar_modificar'), desactivada: !e.head, hacer: () => void confirmarCon({ enmendar: true }) },
        { texto: t('pantalla-scm.menu.confirmar_almacenados_modificar'), desactivada: !e.head, hacer: () => void confirmarCon({ enmendar: true, soloAlmacenados: true }) },
        { texto: t('pantalla-scm.menu.confirmar_todo_modificar'), desactivada: !e.head, hacer: () => void confirmarCon({ enmendar: true, todo: true }) },
      ]] },
      { texto: t('pantalla-scm.menu.sub_cambios'), sub: [[
        { texto: t('pantalla-scm.menu.almacenar_todo'), hacer: () => void A.almacenar(id) },
        { texto: t('pantalla-scm.menu.quitar_todo'), desactivada: !e.grupos.indice.length, hacer: () => void A.quitar(id) },
        { texto: t('pantalla-scm.menu.descartar_todo'), hacer: () => void A.descartar(id, 'todos') },
      ]] },
      { texto: t('pantalla-scm.menu.sub_extraer_insertar'), sub: [
        [{ texto: t('pantalla-scm.menu.sincronizar'), desactivada: !hayRemoto, hacer: () => void A.sincronizar(id) }],
        [{ texto: t('pantalla-scm.menu.extraer'), desactivada: !e.upstream, hacer: () => void A.extraer(id) }, { texto: t('pantalla-scm.menu.extraer_rebase'), desactivada: !e.upstream, hacer: () => void A.extraer(id, true) }],
        [{ texto: t('pantalla-scm.menu.insertar'), desactivada: !e.rama, hacer: () => void A.insertar(id) }],
        [{ texto: t('pantalla-scm.menu.capturar'), desactivada: !hayRemoto, hacer: () => void A.capturar(id) }, { texto: t('pantalla-scm.menu.capturar_podar'), desactivada: !hayRemoto, hacer: () => void A.capturar(id, { podar: true }) }, { texto: t('pantalla-scm.menu.capturar_todos'), desactivada: !hayRemoto, hacer: () => void A.capturar(id, { todos: true }) }],
      ] },
      { texto: t('pantalla-scm.menu.sub_rama'), sub: [
        [{ texto: t('pantalla-scm.menu.combinar'), hacer: () => void A.combinar(id) }],
        [{ texto: t('pantalla-scm.menu.crear_rama'), hacer: () => void A.crearRama(id) }, { texto: t('pantalla-scm.menu.crear_rama_desde'), hacer: () => void A.crearRama(id, '', true) }],
        [{ texto: t('pantalla-scm.menu.renombrar_rama'), desactivada: !e.rama, hacer: () => void A.renombrarRama(id) }, { texto: t('pantalla-scm.menu.borrar_rama'), hacer: () => void A.borrarRama(id) }, { texto: t('pantalla-scm.menu.borrar_rama_remota'), desactivada: !hayRemoto, hacer: () => void A.borrarRama(id, true) }],
        [{ texto: t('pantalla-scm.menu.publicar_rama'), desactivada: !e.rama || !!e.upstream, hacer: () => void A.publicar(id) }],
      ] },
      { texto: t('pantalla-scm.menu.sub_remoto'), sub: [[{ texto: t('pantalla-scm.menu.agregar_remoto'), hacer: () => void A.agregarRemoto(id) }]] },
      { texto: t('pantalla-scm.menu.sub_guardar'), sub: [
        [{ texto: t('pantalla-scm.menu.guardar'), hacer: () => void A.guardar(id) }, { texto: t('pantalla-scm.menu.guardar_con_nuevos'), hacer: () => void A.guardar(id, { incluirNuevos: true }) }, { texto: t('pantalla-scm.menu.guardar_almacenados'), hacer: () => void A.guardar(id, { soloAlmacenados: true }) }],
        [{ texto: t('pantalla-scm.menu.aplicar_ultimo'), desactivada: !e.stashes, hacer: () => void A.usarStash(id, 'aplicar', true) }, { texto: t('pantalla-scm.menu.aplicar'), desactivada: !e.stashes, hacer: () => void A.usarStash(id, 'aplicar') }],
        [{ texto: t('pantalla-scm.menu.sacar_ultimo'), desactivada: !e.stashes, hacer: () => void A.usarStash(id, 'sacar', true) }, { texto: t('pantalla-scm.menu.sacar'), desactivada: !e.stashes, hacer: () => void A.usarStash(id, 'sacar') }],
        [{ texto: t('pantalla-scm.menu.borrar_guardado'), desactivada: !e.stashes, hacer: () => void A.usarStash(id, 'borrar') }, { texto: t('pantalla-scm.menu.borrar_guardados'), desactivada: !e.stashes, hacer: () => void A.borrarTodosLosStash(id) }],
        [{ texto: t('pantalla-scm.menu.recuperar'), ayuda: t('pantalla-scm.ayuda.recuperar'), hacer: () => void A.recuperarBorrado(id) }],
      ] },
      { texto: t('pantalla-scm.menu.sub_etiquetas'), sub: [[{ texto: t('pantalla-scm.menu.crear_etiqueta'), desactivada: !e.head, hacer: () => void A.crearEtiqueta(id) }]] },
    ],
    [{ texto: t('pantalla-scm.menu.salida'), hacer: verSalida }],
  ]
  const confirmarCon = (o: A.OpcionesConfirmar) => document.dispatchEvent(new CustomEvent('puzel-scm-confirmar', { detail: o }))

  return (
    <div className="scm-vista flex min-h-0 flex-1 flex-col text-[13px]">
      <Titulo>
        <button type="button" className="scm-herr" aria-label={modo === 'lista' ? t('pantalla-scm.vista.ver_arbol') : t('pantalla-scm.vista.ver_lista')} title={`${modo === 'lista' ? t('pantalla-scm.vista.ver_arbol') : t('pantalla-scm.vista.ver_lista')}\n${modo === 'lista' ? t('pantalla-scm.ayuda.arbol') : t('pantalla-scm.ayuda.lista')}`} onClick={() => setModo(modo === 'lista' ? 'arbol' : 'lista')}><Codicon n={modo === 'lista' ? 'list-tree' : 'list-flat'} /></button>
        <button type="button" className="scm-herr" aria-label={t('pantalla-scm.vista.confirmar')} title={`${t('pantalla-scm.vista.confirmar')}\n${t('pantalla-scm.ayuda.confirmar')}`} disabled={!!ocupado} onClick={() => confirmarCon({})}><Codicon n="check" /></button>
        <button type="button" className="scm-herr" aria-label={t('pantalla-scm.vista.actualizar')} title={`${t('pantalla-scm.vista.actualizar')}\n${t('pantalla-scm.ayuda.actualizar')}`} onClick={() => void cargar(id, true)}><Codicon n="refresh" /></button>
        <button type="button" className="scm-herr" aria-label={t('pantalla-scm.vista.mas_acciones')} title={`${t('pantalla-scm.vista.mas_acciones')}\n${t('pantalla-scm.ayuda.mas')}`} aria-haspopup="menu" aria-expanded={menu?.etiqueta === 'mas'} onClick={(x) => {
          const r = x.currentTarget.getBoundingClientRect()
          abrirMenu(r.left, r.bottom + 2, menuMas(), 'mas')
        }}><Codicon n="ellipsis" /></button>
      </Titulo>
      <Cuerpo id={id} e={e} modo={modo} orden={orden} verInternos={verInternos} plegadas={plegadas} setPlegadas={setPlegadas} abrirMenu={abrirMenu} alVer={alVer} alAbrir={alAbrir} viendo={viendo} github={github ? <PublicarGithub id={id} nombreApp={nombreApp} alCerrar={() => setGithub(false)} /> : null} />
      <Panel titulo={null} abierto={paneles.grafico} alto={paneles.altoGrafico} ponerAlto={(n) => setPaneles((p) => ({ ...p, altoGrafico: n }))}>
        <SeccionGrafico id={id} abierto={paneles.grafico} alPlegar={() => setPaneles((p) => ({ ...p, grafico: !p.grafico }))} sello={`${e.head?.hash}|${e.rama}|${e.adelante}|${e.atras}`} alAbrirArchivo={alAbrir} />
      </Panel>
      <Panel titulo={t('pantalla-archivos.cambios.puntos_regreso')} abierto={paneles.puntos} alPlegar={() => setPaneles((p) => ({ ...p, puntos: !p.puntos }))} alto={paneles.altoPuntos} ponerAlto={(n) => setPaneles((p) => ({ ...p, altoPuntos: n }))}>
        <div className="px-2 pb-2">
          <p className="px-1 pb-2 text-xs text-muted-foreground">{t('pantalla-archivos.cambios.explica_puntos')}</p>
          <Puntos id={id} compacto />
        </div>
      </Panel>
      {menu && <MenuScm x={menu.x} y={menu.y} grupos={menu.grupos} alCerrar={cerrarMenu} etiqueta={menu.etiqueta === 'mas' ? t('pantalla-scm.vista.mas_acciones') : menu.etiqueta} />}
      {salida !== null && (
        <Dialog open onClose={() => setSalida(null)} title={t('pantalla-scm.menu.salida')} className="max-w-3xl">
          <pre className="mx-6 mb-6 max-h-[60vh] overflow-auto rounded-lg border bg-background p-3 font-mono text-xs whitespace-pre-wrap">{salida || '—'}</pre>
        </Dialog>
      )}
      <Emergentes />
    </div>
  )
}

function Titulo({ children }: { children?: ReactNode }) {
  const t = useT()
  return (
    <div className="scm-titulo">
      <h2 title={t('pantalla-scm.vista.titulo')}>{t('pantalla-scm.vista.titulo')}</h2>
      <div className="flex items-center gap-0.5">{children}</div>
    </div>
  )
}

/** Una sección de abajo (el «pane» de VS Code): encabezado de 22 px que pliega, y al abrirla su raya para cambiar el alto. */
function Panel({ titulo, abierto, alPlegar, alto, ponerAlto, children }: { titulo: string | null; abierto: boolean; alPlegar?: () => void; alto: number; ponerAlto: (n: number) => void; children: ReactNode }) {
  const empezar = (x: React.PointerEvent) => {
    const y0 = x.clientY
    const a0 = alto
    const mover = (m: PointerEvent) => ponerAlto(Math.max(66, Math.min(innerHeight - 200, a0 - (m.clientY - y0))))
    const fin = () => (removeEventListener('pointermove', mover), removeEventListener('pointerup', fin))
    addEventListener('pointermove', mover)
    addEventListener('pointerup', fin)
  }
  return (
    <section aria-label={titulo ?? undefined} className="relative flex shrink-0 flex-col" style={abierto ? { height: alto } : undefined}>
      {abierto && <div role="separator" aria-orientation="horizontal" tabIndex={0} onPointerDown={empezar} onKeyDown={(k) => (k.key === 'ArrowUp' ? ponerAlto(alto + 22) : k.key === 'ArrowDown' ? ponerAlto(Math.max(66, alto - 22)) : null)} className="absolute inset-x-0 -top-[2px] z-10 h-[4px] cursor-ns-resize hover:bg-[var(--scm-foco)] focus-visible:bg-[var(--scm-foco)]" />}
      {titulo !== null && (
        <div role="button" tabIndex={0} aria-expanded={abierto} className="scm-panel" onClick={alPlegar} onKeyDown={(k) => (k.key === 'Enter' || k.key === ' ') && (k.preventDefault(), alPlegar?.())}>
          <Codicon n={abierto ? 'chevron-down' : 'chevron-right'} />
          <span className="truncate">{titulo}</span>
        </div>
      )}
      {(abierto || titulo === null) && <div className={cn('scm-corre min-h-0 flex-1 overflow-y-auto', titulo === null && !abierto && 'contents')}>{children}</div>}
    </section>
  )
}

// ── El cuerpo: caja, botón y árbol ───────────────────────────────────────────────────────────────────────────────────
interface PropsCuerpo {
  id: string
  e: EstadoScm
  modo: Modo
  orden: Orden
  verInternos: boolean
  plegadas: ReadonlySet<string>
  setPlegadas: (f: (x: string[]) => string[]) => void
  abrirMenu: (x: number, y: number, g: GruposMenu, etiqueta?: string) => void
  alVer: PropsVista['alVer']
  alAbrir: PropsVista['alAbrir']
  viendo: string | null
  github: ReactNode
}
const COLOR = (c: Cambio) => `var(${VARIABLE[colorDe(c.estado)]})`
const TACHADO = (c: Cambio) => c.estado === 'DELETED' || c.estado === 'INDEX_DELETED' || c.estado === 'BOTH_DELETED' || c.estado === 'DELETED_BY_US' || c.estado === 'DELETED_BY_THEM'

function Cuerpo({ id, e, modo, orden, verInternos, plegadas, setPlegadas, abrirMenu, alVer, alAbrir, viendo, github }: PropsCuerpo) {
  const t = useT()
  const ocupado = useGit((s) => s.ocupado)
  const textoEstado = useCallback((c: Cambio) => t(`pantalla-scm.estado.${c.estado}`), [t])
  const fs = useMemo(() => armarFilas(e.grupos, { modo, orden, verInternos, plegadas, textoEstado }), [e.grupos, modo, orden, verInternos, plegadas, textoEstado])
  const claves = useMemo(() => fs.map((f) => f.clave), [fs])
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [ancla, setAncla] = useState<string | null>(null)
  const [foco, setFoco] = useState<string | null>(null)
  const arbol = useRef<HTMLDivElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const uid = useId()
  // lo que ya no está, sale de la selección
  useEffect(() => {
    setSel((s) => (([...s].every((k) => claves.includes(k))) ? s : new Set([...s].filter((k) => claves.includes(k)))))
    setFoco((f) => (f && !claves.includes(f) ? null : f))
  }, [claves])
  // scm.autoReveal: el archivo de la pestaña de diferencias activa queda elegido
  useEffect(() => {
    const m = viendo && /^⇄([cp]):(.*)$/.exec(viendo)
    if (!m) return
    const g: GrupoVista = m[1] === 'p' ? 'indice' : e.grupos.merge.some((c) => c.ruta === m[2]) ? 'merge' : 'cambios'
    const k = claveArchivo(g, m[2]!)
    if (claves.includes(k)) (setSel(new Set([k])), setFoco(k), setAncla(k))
  }, [viendo]) // eslint-disable-line react-hooks/exhaustive-deps

  const alternar = (k: string) => setPlegadas((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))
  const ver = (c: Cambio) => !c.secreto && alVer(c.ruta, c.grupo === 'indice')
  const abrirFila = (f: Fila) => (f.tipo === 'archivo' ? ver(f.cambio) : alternar(f.clave))

  // ── las acciones de cada cosa, como los menús de git/package.json ──
  const enGrupo = (g: GrupoVista, xs: Cambio[]) => ({
    abrirArchivo: { texto: t('pantalla-scm.accion.abrir_archivo'), icono: 'go-to-file', ayuda: t('pantalla-scm.ayuda.abrir_archivo'), hacer: () => xs.filter((c) => !TACHADO(c)).forEach((c) => alAbrir(c.ruta)), desactivada: xs.every(TACHADO) },
    abrirCambios: { texto: t('pantalla-scm.accion.abrir_cambios'), icono: 'compare-changes', ayuda: t('pantalla-scm.ayuda.abrir_cambios'), hacer: () => xs.forEach(ver) },
    descartar: { texto: t('pantalla-scm.accion.descartar'), icono: 'discard', ayuda: t('pantalla-scm.ayuda.descartar'), hacer: () => void A.descartar(id, xs) },
    almacenar: { texto: t('pantalla-scm.accion.almacenar'), icono: 'add', ayuda: t('pantalla-scm.ayuda.almacenar'), hacer: () => void A.almacenar(id, xs), desactivada: xs.every((c) => c.secreto) },
    quitar: { texto: t('pantalla-scm.accion.quitar'), icono: 'remove', ayuda: t('pantalla-scm.ayuda.quitar'), hacer: () => void A.quitar(id, xs) },
    ignorar: { texto: t('pantalla-scm.accion.ignorar'), hacer: () => void A.ignorar(id, xs), desactivada: xs.every((c) => c.interno) },
    explorador: { texto: t('pantalla-scm.accion.mostrar_explorador'), hacer: () => (useGit.getState().ponerVista('carpetas'), xs[0] && alAbrir(xs[0].ruta)) },
    g,
  })
  type Acc = { texto: string; icono?: string; ayuda?: string; hacer: () => void; desactivada?: boolean }
  const enLinea = (f: Fila, xs: Cambio[]): Acc[] => {
    const a = enGrupo(f.grupo, xs)
    if (f.tipo === 'grupo') {
      const vacio = !f.recursos.length
      if (f.grupo === 'merge') return [{ texto: t('pantalla-scm.accion.almacenar_merge'), icono: 'add', ayuda: t('pantalla-scm.ayuda.almacenar'), hacer: () => void A.almacenar(id, f.recursos), desactivada: vacio }]
      if (f.grupo === 'indice') return [{ texto: t('pantalla-scm.menu.quitar_todo'), icono: 'remove', ayuda: t('pantalla-scm.ayuda.quitar'), hacer: () => void A.quitar(id), desactivada: vacio }]
      return [
        { texto: t('pantalla-scm.menu.descartar_todo'), icono: 'discard', ayuda: t('pantalla-scm.ayuda.descartar'), hacer: () => void A.descartar(id, verInternos ? f.recursos : 'todos'), desactivada: vacio },
        { texto: t('pantalla-scm.menu.almacenar_todo'), icono: 'add', ayuda: t('pantalla-scm.ayuda.almacenar'), hacer: () => void (verInternos ? A.almacenar(id, f.recursos) : A.almacenar(id)), desactivada: vacio },
      ]
    }
    if (f.tipo === 'carpeta') return f.grupo === 'indice' ? [a.quitar] : f.grupo === 'merge' ? [a.almacenar] : [a.descartar, a.almacenar]
    if (f.grupo === 'indice') return [a.abrirArchivo, a.quitar]
    if (f.grupo === 'merge') return [a.abrirArchivo, a.almacenar]
    return e.head ? [a.abrirArchivo, a.descartar, a.almacenar] : [a.abrirArchivo, a.almacenar]
  }
  const menuDe = (f: Fila, xs: Cambio[]): GruposMenu => {
    const a = enGrupo(f.grupo, xs)
    const it = (x: Acc): ItemMenu => ({ texto: x.texto, ayuda: x.ayuda, hacer: x.hacer, desactivada: x.desactivada })
    if (f.tipo === 'grupo') {
      const ls = enLinea(f, xs).map(it).sort((p, q) => p.texto.localeCompare(q.texto))
      return [ls, modo === 'arbol' ? [{ texto: t('pantalla-scm.vista.contraer_todo'), hacer: () => setPlegadas((x) => [...new Set([...x, ...fs.filter((y) => y.tipo === 'carpeta' && y.grupo === f.grupo).map((y) => y.clave)])]) }] : []]
    }
    if (f.tipo === 'carpeta') return [f.grupo === 'indice' ? [it(a.quitar)] : f.grupo === 'merge' ? [it(a.almacenar)] : [it(a.descartar), it(a.almacenar), it(a.ignorar)]]
    if (f.grupo === 'merge') return [[it(a.abrirArchivo)], [it(a.almacenar)], [it(a.explorador)]]
    if (f.grupo === 'indice') return [[it(a.abrirCambios), it(a.abrirArchivo)], [it(a.quitar)], [it(a.explorador)]]
    return [[it(a.abrirCambios), it(a.abrirArchivo)], [...(e.head ? [it(a.descartar)] : []), it(a.almacenar), it(a.ignorar)], [it(a.explorador)]]
  }
  const accionesDe = (f: Fila) => objetivo(fs, sel, f)

  // ── ratón y teclado, como las listas de VS Code ──
  const clic = (f: Fila, m: React.MouseEvent) => {
    arbol.current?.focus({ preventScroll: true })
    const r = seleccionar(claves, sel, ancla, f.clave, { ctrl: m.ctrlKey || m.metaKey, shift: m.shiftKey })
    setSel(r.sel)
    setAncla(r.ancla)
    setFoco(f.clave)
    if (!m.ctrlKey && !m.metaKey && !m.shiftKey) abrirFila(f)
  }
  const menuEn = (f: Fila, x: number, y: number) => {
    if (!sel.has(f.clave)) (setSel(new Set([f.clave])), setAncla(f.clave))
    setFoco(f.clave)
    const xs = sel.has(f.clave) ? accionesDe(f) : f.tipo === 'archivo' ? [f.cambio] : f.recursos
    abrirMenu(x, y, menuDe(f, xs), f.tipo === 'archivo' ? nombreDe(f.cambio.ruta) : f.tipo === 'carpeta' ? f.nombre : undefined)
  }
  const tecla = (k: React.KeyboardEvent) => {
    if (!fs.length) return
    const i = Math.max(0, foco ? claves.indexOf(foco) : -1)
    const f = fs[i]!
    const ir = (j: number, extender = k.shiftKey) => {
      const n = Math.max(0, Math.min(fs.length - 1, j))
      const c = claves[n]!
      setFoco(c)
      if (extender) setSel(seleccionar(claves, sel, ancla ?? c, c, { shift: true }).sel)
      else (setSel(new Set([c])), setAncla(c))
      k.preventDefault()
    }
    const padre = () => {
      for (let j = i - 1; j >= 0; j--) if (fs[j]!.nivel < f.nivel) return j
      return i
    }
    switch (k.key) {
      case 'ArrowDown': return ir(i + 1)
      case 'ArrowUp': return ir(i - 1)
      case 'Home': return ir(0)
      case 'End': return ir(fs.length - 1)
      case 'PageDown': return ir(i + Math.floor((scroll.current?.clientHeight ?? 220) / ALTO))
      case 'PageUp': return ir(i - Math.floor((scroll.current?.clientHeight ?? 220) / ALTO))
      case 'ArrowRight':
        k.preventDefault()
        if (f.tipo !== 'archivo') return f.abierta ? ir(i + 1, false) : alternar(f.clave)
        return
      case 'ArrowLeft':
        k.preventDefault()
        if (f.tipo !== 'archivo' && f.abierta) return alternar(f.clave)
        return ir(padre(), false)
      case 'Enter':
        k.preventDefault()
        return abrirFila(f)
      case ' ':
        k.preventDefault()
        return f.tipo === 'archivo' ? ver(f.cambio) : alternar(f.clave)
      case 'a':
        if (k.ctrlKey || k.metaKey) (k.preventDefault(), setSel(new Set(fs.filter((x) => x.tipo === 'archivo').map((x) => x.clave))))
        return
      case 'Escape':
        return setSel(new Set())
      case 'ContextMenu':
      case 'F10':
        if (k.key === 'F10' && !k.shiftKey) return
        k.preventDefault()
        {
          const r = document.getElementById(`${uid}-${i}`)?.getBoundingClientRect()
          if (r) menuEn(f, r.left + 24, r.bottom)
        }
    }
  }
  // que la fila con foco se vea
  useLayoutEffect(() => {
    if (!foco || !scroll.current || !arbol.current) return
    const i = claves.indexOf(foco)
    if (i < 0) return
    const top = arbol.current.offsetTop + i * ALTO
    const s = scroll.current
    if (top < s.scrollTop) s.scrollTop = top
    else if (top + ALTO > s.scrollTop + s.clientHeight) s.scrollTop = top + ALTO - s.clientHeight
  }, [foco, claves])
  // solo se pintan las filas que se ven (VS Code usa una lista virtual)
  const [ventana, setVentana] = useState({ desde: 0, hasta: 80 })
  const medir = useCallback(() => {
    const s = scroll.current
    const a = arbol.current
    if (!s || !a) return
    const arriba = s.scrollTop - a.offsetTop
    setVentana({ desde: Math.max(0, Math.floor(arriba / ALTO) - 20), hasta: Math.ceil((arriba + s.clientHeight) / ALTO) + 20 })
  }, [])
  useLayoutEffect(medir, [medir, fs.length])
  useEffect(() => {
    const ro = new ResizeObserver(medir)
    if (scroll.current) ro.observe(scroll.current)
    return () => ro.disconnect()
  }, [medir])

  const ocultos = verInternos ? 0 : e.internos
  return (
    <div ref={scroll} onScroll={medir} className="scm-corre min-h-0 flex-1 overflow-y-auto pb-2">
      <Caja id={id} e={e} />
      <BotonAccion id={id} e={e} abrirMenu={abrirMenu} />
      {github && <div className="pr-3 pb-2 pl-[11px]">{github}</div>}
      <div
        ref={arbol}
        role="tree"
        aria-label={t('pantalla-scm.vista.aria')}
        aria-multiselectable="true"
        aria-activedescendant={foco && claves.includes(foco) ? `${uid}-${claves.indexOf(foco)}` : undefined}
        tabIndex={0}
        onKeyDown={tecla}
        onFocus={() => !foco && fs[0] && setFoco(fs[0].clave)}
        className="scm-arbol relative outline-none"
        style={{ height: fs.length * ALTO }}
      >
        {fs.slice(ventana.desde, ventana.hasta).map((f, j) => {
          const i = ventana.desde + j
          return (
            <FilaVista
              key={f.clave}
              id={`${uid}-${i}`}
              f={f}
              top={i * ALTO}
              modo={modo}
              elegida={sel.has(f.clave)}
              conFoco={foco === f.clave}
              acciones={enLinea(f, accionesDe(f))}
              ocupado={!!ocupado}
              onClick={(m) => clic(f, m)}
              onMenu={(m) => (m.preventDefault(), menuEn(f, m.clientX, m.clientY))}
              alternar={() => alternar(f.clave)}
              posicion={{ n: i + 1, de: fs.length }}
            />
          )
        })}
      </div>
      {ocultos > 0 && (
        <button type="button" title={t('pantalla-scm.ayuda.internos')} onClick={() => document.dispatchEvent(new CustomEvent('puzel-scm-internos'))} className="flex h-[22px] w-full shrink-0 cursor-pointer items-center gap-1.5 overflow-hidden pl-[38px] pr-2 text-left text-[12px] whitespace-nowrap text-muted-foreground hover:bg-[var(--scm-hover)]">
          <Codicon n="eye-closed" /> <span className="min-w-0 truncate">{t('pantalla-scm.vista.internos_ocultos', { n: ocultos })}</span>
        </button>
      )}
    </div>
  )
}

function FilaVista({ id, f, top, modo, elegida, conFoco, acciones, ocupado, onClick, onMenu, alternar, posicion }: { id: string; f: Fila; top: number; modo: Modo; elegida: boolean; conFoco: boolean; acciones: { texto: string; icono?: string; ayuda?: string; hacer: () => void; desactivada?: boolean }[]; ocupado: boolean; onClick: (m: React.MouseEvent) => void; onMenu: (m: React.MouseEvent) => void; alternar: () => void; posicion: { n: number; de: number } }) {
  const t = useT()
  const sangria = 8 + (f.nivel - 1) * 8
  const botones = (
    <span className="scm-acciones" onPointerDown={(x) => x.stopPropagation()}>
      {acciones.filter((a) => a.icono).map((a) => (
        <button key={a.texto} type="button" tabIndex={-1} className="scm-accion" aria-label={a.texto} title={a.ayuda ? `${a.texto}\n${a.ayuda}` : a.texto} disabled={ocupado || a.desactivada} onClick={(x) => (x.stopPropagation(), a.hacer())}><Codicon n={a.icono!} /></button>
      ))}
    </span>
  )
  const comun = { id, role: 'treeitem', 'aria-level': f.nivel, 'aria-selected': elegida, 'aria-posinset': posicion.n, 'aria-setsize': posicion.de, onClick, onContextMenu: onMenu, style: { top, position: 'absolute' as const, left: 0, right: 0, paddingLeft: sangria } }
  if (f.tipo === 'grupo') {
    const titulo = t(`pantalla-scm.grupo.${f.grupo}`)
    return (
      <div {...comun} aria-expanded={f.abierta} aria-label={`${titulo}, ${f.n}`} title={t(`pantalla-scm.ayuda.grupo_${f.grupo}`)} className={cn('scm-fila', conFoco && 'scm-foco')}>
        <span className={cn('scm-giro', !f.abierta && 'plegada')} onClick={(x) => (x.stopPropagation(), alternar())}><Codicon n="chevron-down" /></span>
        <span className="min-w-0 flex-1 truncate">{titulo}</span>
        {botones}
        <span className="scm-contador">{f.n}</span>
      </div>
    )
  }
  if (f.tipo === 'carpeta') {
    return (
      <div {...comun} aria-expanded={f.abierta} aria-label={f.nombre} title={f.ruta} className={cn('scm-fila', conFoco && 'scm-foco')}>
        <span className={cn('scm-giro', !f.abierta && 'plegada')} onClick={(x) => (x.stopPropagation(), alternar())}><Codicon n="chevron-down" /></span>
        <IconoCarpeta abierta={f.abierta} />
        <span className="min-w-0 flex-1 truncate">{f.nombre}</span>
        {botones}
        {f.letra && <span className="scm-letra" style={{ color: `var(${VARIABLE[colorDe(f.recursos.find((c) => c.letra === f.letra)!.estado)]})` }}>{f.letra}</span>}
      </div>
    )
  }
  const c = f.cambio
  const estado = t(`pantalla-scm.estado.${c.estado}`)
  const carpeta = carpetaDe(c.ruta)
  return (
    <div {...comun} aria-label={`${nombreDe(c.ruta)}${carpeta ? `, ${carpeta}` : ''}, ${estado}`} title={c.secreto ? `${c.ruta} • ${t('pantalla-scm.fila.tiene_claves')}` : `${c.ruta} • ${estado}`} className={cn('scm-fila', conFoco && 'scm-foco', c.interno && 'opacity-70')}>
      <span className="scm-giro" />
      <IconoArchivo nombre={nombreDe(c.ruta)} />
      <span className={cn('flex min-w-0 flex-1 items-baseline overflow-hidden', TACHADO(c) && 'scm-tachado')}>
        <span className="shrink-0 whitespace-pre">{nombreDe(c.ruta)}</span>
        {modo === 'lista' && (c.secreto ? <span className="scm-desc">{t('pantalla-scm.fila.tiene_claves')}</span> : carpeta && <span className="scm-desc">{carpeta}</span>)}
      </span>
      {botones}
      <span className="scm-letra" style={{ color: COLOR(c) }} title={estado}>{c.letra}</span>
    </div>
  )
}

// ── La caja del mensaje ──────────────────────────────────────────────────────────────────────────────────────────────
function Caja({ id, e }: { id: string; e: EstadoScm }) {
  const t = useT()
  const ocupado = useGit((s) => s.ocupado)
  const clave = `puzel-scm-mensaje:${id}`
  const [m, setM] = useState(() => sessionStorage.getItem(clave) ?? '')
  const [historia] = useState<string[]>(() => guardado(`puzel-scm-historia:${id}`, []))
  const [pos, setPos] = useState(-1)
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => sessionStorage.setItem(clave, m), [clave, m])
  // el mensaje de la fusión (MERGE_MSG) se propone si la caja está vacía, como VS Code
  useEffect(() => void (e.mensajeSugerido && !m && setM(e.mensajeSugerido)), [e.mensajeSugerido]) // eslint-disable-line react-hooks/exhaustive-deps
  // alto: de 1 a 10 renglones de 20 px (+4)
  useLayoutEffect(() => {
    const a = ref.current
    if (!a) return
    a.style.height = '0px'
    a.style.height = `${Math.min(204, Math.max(24, a.scrollHeight + 2))}px`
  }, [m])
  const confirmar = useCallback(async (o: A.OpcionesConfirmar = {}) => {
    const actual = ref.current?.value ?? ''
    if (await A.confirmar(id, actual, o)) {
      if (actual.trim()) localStorage.setItem(`puzel-scm-historia:${id}`, JSON.stringify([actual.trim(), ...historia.filter((h) => h !== actual.trim())].slice(0, 20)))
      setM('')
      setPos(-1)
    }
  }, [id, historia])
  // el ✓ del título, el menú «Confirmar» y el botón grande llegan aquí, para usar el mensaje escrito
  useEffect(() => {
    const f = (x: Event) => void confirmar((x as CustomEvent<A.OpcionesConfirmar>).detail ?? {})
    document.addEventListener('puzel-scm-confirmar', f)
    return () => document.removeEventListener('puzel-scm-confirmar', f)
  }, [confirmar])
  const placeholder = e.rama ? t('pantalla-scm.entrada.placeholder', { rama: e.rama }) : t('pantalla-scm.entrada.placeholder_sin_rama')
  const tecla = (k: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const a = k.currentTarget
    if (k.key === 'Enter' && (k.ctrlKey || k.metaKey)) return (k.preventDefault(), void confirmar())
    if (k.key === 'Escape' && m) return (k.preventDefault(), setM(''), setPos(-1))
    // ↑ al principio / ↓ al final (o con Alt): los mensajes de antes
    const alPrincipio = a.selectionStart === 0 && a.selectionEnd === 0
    const alFinal = a.selectionStart === a.value.length
    if (k.key === 'ArrowUp' && (alPrincipio || k.altKey) && pos + 1 < historia.length) return (k.preventDefault(), setPos(pos + 1), setM(historia[pos + 1]!))
    if (k.key === 'ArrowDown' && (alFinal || k.altKey) && pos >= 0) return (k.preventDefault(), setPos(pos - 1), setM(pos - 1 >= 0 ? historia[pos - 1]! : ''))
  }
  return (
    <div className="flex items-center py-[5px] pr-3 pl-[11px]">
      <textarea
        ref={ref}
        rows={1}
        aria-label={`${t('pantalla-scm.entrada.aria')}: ${placeholder}`}
        title={t('pantalla-scm.ayuda.mensaje')}
        placeholder={placeholder}
        value={m}
        disabled={ocupado === 'confirmar'}
        spellCheck={false}
        onChange={(x) => (setM(x.target.value), setPos(-1))}
        onKeyDown={tecla}
        className="scm-caja"
      />
    </div>
  )
}

// ── El botón azul (actionButton.ts) ──────────────────────────────────────────────────────────────────────────────────
const CLAVE_POST = 'puzel-scm-despues'
function BotonAccion({ id, e, abrirMenu }: { id: string; e: EstadoScm; abrirMenu: PropsCuerpo['abrirMenu'] }) {
  const t = useT()
  const ocupado = useGit((s) => s.ocupado)
  const [despues, setDespues] = useState<'' | 'subir' | 'sincronizar'>(() => (localStorage.getItem(CLAVE_POST) as '' | 'subir' | 'sincronizar') || '')
  const hayParaConfirmar = !!e.grupos.indice.length || [...e.grupos.arbol, ...e.grupos.sinSeguir].some((c) => !c.interno && !c.secreto) || (!!e.operacion && !e.grupos.merge.length)
  const confirmando = ocupado === 'confirmar'
  const sinc = sincronizando(ocupado)
  const confirmar = (o: A.OpcionesConfirmar) => document.dispatchEvent(new CustomEvent('puzel-scm-confirmar', { detail: o }))
  const fila = (hijo: ReactNode) => <div className="flex h-9 items-center pr-3 pl-[11px]">{hijo}</div>

  // Publicar Branch (rama sin upstream) → Sincronizar cambios (adelante o atrás) → Confirmar deshabilitado
  if (!hayParaConfirmar && e.rama && e.head && !e.upstream && !e.operacion) {
    return fila(
      <button type="button" className="scm-boton w-full" disabled={sinc || !!ocupado} title={`${sinc ? t('pantalla-scm.boton.publicando', { rama: e.rama }) : t('pantalla-scm.boton.publicar_tt', { rama: e.rama })}\n${t('pantalla-scm.ayuda.publicar')}`} onClick={() => void A.publicar(id)}>
        <Codicon n={sinc ? 'sync' : 'cloud-upload'} className={cn(sinc && 'animate-spin')} style={{ margin: '0 4px 0 0' }} />
        <span className="truncate">{t('pantalla-scm.boton.publicar')}</span>
      </button>,
    )
  }
  if (!hayParaConfirmar && e.upstream && (e.adelante || e.atras) && !e.operacion) {
    const tt = sinc ? t('pantalla-scm.boton.sincronizando') : e.atras && e.adelante ? t('pantalla-scm.boton.sincronizar_tt_ambos', { atras: e.atras, adelante: e.adelante, remoto: e.upstream.remoto, rama: e.upstream.rama }) : e.atras ? t('pantalla-scm.boton.sincronizar_tt_bajar', { n: e.atras, remoto: e.upstream.remoto, rama: e.upstream.rama }) : t('pantalla-scm.boton.sincronizar_tt_subir', { n: e.adelante, remoto: e.upstream.remoto, rama: e.upstream.rama })
    return fila(
      <button type="button" className="scm-boton w-full" disabled={sinc || !!ocupado} title={`${tt}\n${t('pantalla-scm.ayuda.sincronizar')}`} aria-label={`${t('pantalla-scm.boton.sincronizar')} ${e.atras ? `${e.atras}↓` : ''} ${e.adelante ? `${e.adelante}↑` : ''}`.trim()} onClick={() => void A.sincronizar(id)}>
        <Codicon n="sync" className={cn(sinc && 'animate-spin')} style={{ margin: '0 4px 0 0' }} />
        <span className="truncate">{t('pantalla-scm.boton.sincronizar')}</span>
        {e.atras > 0 && <span className="ml-1.5 flex items-center">{e.atras}<Codicon n="arrow-down" className="scm-flecha" /></span>}
        {e.adelante > 0 && <span className="ml-1 flex items-center">{e.adelante}<Codicon n="arrow-up" className="scm-flecha" /></span>}
      </button>,
    )
  }
  const continuar = !!e.operacion
  const principal = continuar ? { texto: t('pantalla-scm.boton.continuar'), icono: 'check', tt: t('pantalla-scm.boton.continuar_tt') } : despues === 'subir' ? { texto: t('pantalla-scm.boton.confirmar_insertar'), icono: 'arrow-up', tt: t('pantalla-scm.boton.confirmar_insertar_tt') } : despues === 'sincronizar' ? { texto: t('pantalla-scm.boton.confirmar_sincronizar'), icono: 'sync', tt: t('pantalla-scm.boton.confirmar_sincronizar_tt') } : { texto: t('pantalla-scm.boton.confirmar'), icono: 'check', tt: e.rama ? t('pantalla-scm.boton.confirmar_tt_en', { rama: e.rama }) : t('pantalla-scm.boton.confirmar_tt') }
  const desactivado = !hayParaConfirmar || confirmando || !!e.grupos.merge.length && !continuar
  const elegirDespues = (d: '' | 'subir' | 'sincronizar') => (setDespues(d), localStorage.setItem(CLAVE_POST, d), confirmar(d ? { despues: d } : {}))
  return fila(
    <div className="flex w-full min-w-0">
      <button type="button" className={cn('scm-boton min-w-0 flex-1', !continuar && 'rounded-r-none')} disabled={desactivado} title={`${confirmando ? t('pantalla-scm.boton.confirmando') : principal.tt}\n${t('pantalla-scm.ayuda.confirmar')}`} onClick={() => confirmar(despues && !continuar ? { despues } : {})}>
        <Codicon n={confirmando && despues ? 'sync' : principal.icono} className={cn(confirmando && despues && 'animate-spin')} />
        <span className="truncate">{principal.texto}</span>
      </button>
      {!continuar && (
        <>
          <span aria-hidden className={cn('flex h-7 items-center bg-[var(--scm-boton)] py-1', desactivado && 'opacity-40')}><span className="h-full w-px bg-[var(--scm-boton-separador)]" /></span>
          <button type="button" className="scm-boton rounded-l-none !px-1" aria-label={t('pantalla-scm.vista.mas_acciones')} title={t('pantalla-scm.vista.mas_acciones')} aria-haspopup="menu" disabled={desactivado} onClick={(x) => {
            const r = x.currentTarget.getBoundingClientRect()
            abrirMenu(r.right - 200, r.bottom + 2, [
              [
                ...(despues ? [{ texto: t('pantalla-scm.boton.confirmar'), hacer: () => elegirDespues('') }] : []),
                { texto: t('pantalla-scm.boton.confirmar_modificar'), desactivada: !e.head, hacer: () => confirmar({ enmendar: true }) },
              ],
              [
                ...(despues !== 'subir' ? [{ texto: t('pantalla-scm.boton.confirmar_insertar'), ayuda: t('pantalla-scm.boton.confirmar_insertar_tt'), desactivada: !e.remotos.length, hacer: () => elegirDespues('subir') }] : []),
                ...(despues !== 'sincronizar' ? [{ texto: t('pantalla-scm.boton.confirmar_sincronizar'), ayuda: t('pantalla-scm.boton.confirmar_sincronizar_tt'), desactivada: !e.remotos.length, hacer: () => elegirDespues('sincronizar') }] : []),
              ],
            ], t('pantalla-scm.vista.mas_acciones'))
          }}><Codicon n="chevron-down" /></button>
        </>
      )}
    </div>,
  )
}
