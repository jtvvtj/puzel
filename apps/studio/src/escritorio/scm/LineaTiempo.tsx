/**
 * La vista «Línea de tiempo» (Timeline) del Explorador, igual a VS Code (src/vs/workbench/contrib/timeline/browser):
 * al pie de las carpetas, con su cabecera de 22 px (plegable, con «Anclar», «Actualizar» y «Filtrar escala de tiempo»),
 * y para el archivo abierto una lista de filas de 22 px que mezcla el «Historial local» (puntos de regreso de Puzel, con
 * quién los hizo) y la «Historia de Git» (commits que tocaron el archivo, con su autor), más nuevos primero; a la derecha
 * la fecha relativa, que no se repite si es la misma de arriba (una rayita). Tocar un elemento abre su diferencia; con el
 * botón derecho, su menú («Comparar con el archivo», «Restaurar contenido», «Copiar hash de confirmación»…).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { pedir, textoDe } from '@/lib/taller'
import { Codicon } from './Codicon'
import { abrirDiferencias } from './diferencias'
import { alCambiarScm, avisarScm } from './evento'
import { conTiempos, desdeContrato, esGenerico, fechaLarga, filtrar, mensajeVacio, pedidoDe, quienDice, type ConTiempo, type Elemento, type Fuente } from './linea-tiempo'
import { Emergentes, preguntar } from './Emergentes'
import { MenuVsc, type GruposVsc } from './MenuVsc'
import type { LineaDeTiempo } from './tipos'
import './decoraciones-git.css'
import './vista.css'

const ALTO = 22
const CLAVE_FUERA = 'puzel-tiempo-fuera'
const CLAVE_ABIERTA = 'puzel-tiempo-abierta'
const CLAVE_ALTO = 'puzel-tiempo-alto'
const nombreDe = (r: string) => r.split('/').pop() || r

/** Pide la línea de tiempo (`scm/linea-tiempo` del contrato: commits con --follow + puntos del Historial local). */
export async function pedirLinea(app: string, ruta: string, cuantos: number): Promise<{ elementos: Elemento[]; hayMas: boolean }> {
  const l = await pedir<LineaDeTiempo>(`/apps/${app}/scm/linea-tiempo?ruta=${encodeURIComponent(ruta)}&cuantos=${cuantos}`)
  return { elementos: desdeContrato(l), hayMas: !!l.hayMas }
}

/** Qué fuentes escondió la persona (se recuerda, como `timeline.excludeSources` de VS Code). */
function useFuera() {
  const [fuera, setFuera] = useState<Set<Fuente>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(CLAVE_FUERA) ?? '[]'))
    } catch {
      return new Set()
    }
  })
  const alternar = (f: Fuente) => setFuera((s) => {
    const n = new Set(s)
    if (n.has(f)) n.delete(f)
    else n.add(f)
    localStorage.setItem(CLAVE_FUERA, JSON.stringify([...n]))
    return n
  })
  return { fuera, alternar }
}

/**
 * El panel entero: cabecera + lista. `ruta` es el archivo abierto (null: ninguno). `hayGit`: la carpeta tiene Git.
 * `alto`/`ponerAlto` y `abierta`/`ponerAbierta` los maneja quien lo pone, para repartir el lugar con las carpetas.
 */
export function LineaTiempo({ app, ruta, hayGit, abierta, alternar }: { app: string; ruta: string | null; hayGit: boolean; abierta: boolean; alternar: () => void }) {
  const t = useT()
  const [anclada, setAnclada] = useState<string | null>(null)
  const [sello, setSello] = useState(0)
  const [menu, setMenu] = useState<{ x: number; y: number; grupos: GruposVsc } | null>(null)
  const { fuera, alternar: alternarFuente } = useFuera()
  const archivo = anclada ?? ruta
  const abrirFiltro = (e: React.MouseEvent) => {
    e.stopPropagation()
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    setMenu({ x: r.left, y: r.bottom, grupos: [[
      { texto: t('pantalla-linea-tiempo.fuente.git'), ayuda: t('pantalla-linea-tiempo.fuente.git_ayuda'), marcada: !fuera.has('git'), hacer: () => alternarFuente('git') },
      { texto: t('pantalla-linea-tiempo.fuente.local'), ayuda: t('pantalla-linea-tiempo.fuente.local_ayuda'), marcada: !fuera.has('local'), hacer: () => alternarFuente('local') },
    ]] })
  }
  const boton = (n: string, dice: string, ayuda: string, hacer: (e: React.MouseEvent) => void, activo?: boolean) => (
    <button type="button" title={`${dice}: ${ayuda}`} aria-label={dice} aria-pressed={activo} onClick={(e) => (e.stopPropagation(), hacer(e))} className="grid size-[22px] cursor-pointer place-items-center rounded-[5px] text-foreground/80 outline-none hover:bg-foreground/10 focus-visible:ring-1 focus-visible:ring-ring">
      <Codicon n={n} />
    </button>
  )
  return (
    <section aria-label={t('pantalla-linea-tiempo.titulo')} data-vista="linea-tiempo" className={cn('group/tiempo flex min-h-0 flex-col border-t', abierta && 'h-full')}>
      <div className="flex h-[22px] shrink-0 items-center pr-2 text-[11px] font-bold text-foreground/90 uppercase select-none">
        <button type="button" aria-expanded={abierta} title={t('pantalla-linea-tiempo.titulo_ayuda')} onClick={alternar} className="flex h-full min-w-0 flex-1 cursor-pointer items-center text-left uppercase outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset">
          <Codicon n={abierta ? 'chevron-down' : 'chevron-right'} className="mx-[2px] !text-[16px]" />
          <span className="min-w-0 flex-1 truncate">{t('pantalla-linea-tiempo.titulo')}</span>
        </button>
        {abierta && (
          <span className="flex items-center gap-px opacity-0 group-focus-within/tiempo:opacity-100 group-hover/tiempo:opacity-100">
            {anclada
              ? boton('pinned', t('pantalla-linea-tiempo.desanclar'), t('pantalla-linea-tiempo.anclar_ayuda'), () => setAnclada(null), true)
              : boton('pin', t('pantalla-linea-tiempo.anclar'), t('pantalla-linea-tiempo.anclar_ayuda'), () => ruta && setAnclada(ruta))}
            {boton('refresh', t('pantalla-linea-tiempo.actualizar'), t('pantalla-linea-tiempo.actualizar_ayuda'), () => setSello((x) => x + 1))}
            {boton('filter', t('pantalla-linea-tiempo.filtrar'), t('pantalla-linea-tiempo.filtrar_ayuda'), abrirFiltro)}
          </span>
        )}
      </div>
      {abierta && <Lista app={app} ruta={archivo} hayGit={hayGit} fuera={fuera} sello={sello} abrirMenu={setMenu} />}
      {menu && <MenuVsc {...menu} alCerrar={() => setMenu(null)} />}
    </section>
  )
}

function Lista({ app, ruta, hayGit, fuera, sello, abrirMenu }: { app: string; ruta: string | null; hayGit: boolean; fuera: ReadonlySet<Fuente>; sello: number; abrirMenu: (m: { x: number; y: number; grupos: GruposVsc }) => void }) {
  const t = useT()
  const [datos, setDatos] = useState<{ ruta: string; elementos: Elemento[]; hayMas: boolean } | null>(null)
  const [error, setError] = useState('')
  const [cuantos, setCuantos] = useState(50)
  const [sel, setSel] = useState<string | null>(null)
  const [ahora, setAhora] = useState(Date.now())
  const caja = useRef<HTMLUListElement>(null)
  useEffect(() => setCuantos(50), [ruta])
  const cargar = useCallback(async () => {
    if (!ruta) return
    try {
      const r = await pedirLinea(app, ruta, cuantos)
      setDatos({ ruta, ...r })
      setError('')
      setAhora(Date.now())
    } catch (e) {
      setError(textoDe(e))
    }
  }, [app, ruta, cuantos])
  useEffect(() => {
    void cargar()
    // VS Code se pone al día cuando cambia el archivo o Git; aquí se mira cada tanto mientras se ve
    const r = setInterval(() => document.visibilityState === 'visible' && void cargar(), 8000)
    // y al momento, cuando otra parte del Control de código cambia el repo (confirmar, descartar, restaurar…)
    const sin = alCambiarScm((d) => (!d.app || d.app === app) && void cargar())
    return () => (clearInterval(r), sin())
  }, [cargar, sello, app])

  const filas = useMemo(() => (datos && datos.ruta === ruta ? conTiempos(filtrar(datos.elementos, fuera), ahora) : null), [datos, ruta, fuera, ahora])
  const clave = (e: Elemento) => `${e.fuente}:${e.id}`
  const abrir = (e: Elemento) => abrirDiferencias(pedidoDe(app, e))
  const copiar = (x: string) => void navigator.clipboard?.writeText(x).then(() => toast(t('pantalla-linea-tiempo.copiado')), () => {})
  const gruposDe = (e: Elemento): GruposVsc => e.fuente === 'local'
    ? [
        [
          { texto: t('pantalla-linea-tiempo.menu.comparar_archivo'), ayuda: t('pantalla-linea-tiempo.menu.comparar_archivo_ayuda'), hacer: () => abrir(e) },
          { texto: t('pantalla-linea-tiempo.menu.comparar_anterior'), hacer: () => abrirDiferencias(pedidoDe(app, e, false)) },
        ],
        [{ texto: t('pantalla-linea-tiempo.menu.restaurar'), ayuda: t('pantalla-linea-tiempo.menu.restaurar_ayuda'), hacer: () => void restaurar(e) }],
      ]
    : [
        [{ texto: t('pantalla-linea-tiempo.menu.abrir_cambios'), hacer: () => abrir(e) }],
        [
          { texto: t('pantalla-linea-tiempo.menu.copiar_hash'), hacer: () => copiar(e.id) },
          { texto: t('pantalla-linea-tiempo.menu.copiar_mensaje'), hacer: () => copiar(e.titulo) },
        ],
      ]
  const menuEn = (e: Elemento, x: number, y: number) => (setSel(clave(e)), abrirMenu({ x, y, grupos: gruposDe(e) }))
  const restaurar = async (e: Elemento) => {
    // la misma pregunta que el resto del Control de código (el diálogo de VS Code)
    if ((await preguntar(t('pantalla-linea-tiempo.restaurar.pregunta', { nombre: nombreDe(e.ruta) }), [t('pantalla-linea-tiempo.restaurar.boton')], t('pantalla-linea-tiempo.restaurar.detalle'))) !== 0) return
    try {
      await pedir(`/apps/${app}/scm/restaurar`, { ruta: e.ruta, fuente: e.fuente, ref: e.id })
      toast(t('pantalla-linea-tiempo.restaurar.listo'))
      // la lista se vuelve a leer con el aviso, igual que la vista, el margen y las diferencias abiertas
      avisarScm({ app })
    } catch (x) {
      toast(`${t('pantalla-linea-tiempo.restaurar.no', { nombre: nombreDe(e.ruta) })} ${textoDe(x)}`)
    }
  }
  // teclado como en las listas de VS Code: flechas, Inicio/Fin, Enter, menú con Mayús+F10
  const teclas = (ev: React.KeyboardEvent, i: number, e: ConTiempo) => {
    const xs = filas ?? []
    const ir = (j: number) => {
      ev.preventDefault()
      const k = Math.max(0, Math.min(xs.length - 1, j))
      setSel(clave(xs[k]!))
      caja.current?.querySelectorAll<HTMLElement>('[role=treeitem]')[k]?.focus()
    }
    if (ev.key === 'ArrowDown') ir(i + 1)
    else if (ev.key === 'ArrowUp') ir(i - 1)
    else if (ev.key === 'Home') ir(0)
    else if (ev.key === 'End') ir(xs.length - 1)
    else if (ev.key === 'Enter' || ev.key === ' ') (ev.preventDefault(), abrir(e))
    else if (ev.key === 'ContextMenu' || (ev.shiftKey && ev.key === 'F10')) {
      ev.preventDefault()
      const r = (ev.currentTarget as HTMLElement).getBoundingClientRect()
      menuEn(e, r.left + 24, r.bottom)
    }
  }

  const mensaje = (m: string) => <p className="px-[22px] pt-[10px] text-[13px] opacity-50">{m}</p>
  if (!ruta) return mensaje(t('pantalla-linea-tiempo.sin_editor'))
  if (error && !filas) return mensaje(error)
  if (!filas) return mensaje(t('pantalla-linea-tiempo.cargando', { nombre: nombreDe(ruta) }))
  if (!filas.length) return mensaje(mensajeVacio(fuera, hayGit))
  return (
    <>
      <ul ref={caja} role="tree" aria-label={t('pantalla-linea-tiempo.titulo')} className="scm-corre min-h-0 flex-1 overflow-y-auto text-[13px]">
        {filas.map((e, i) => {
          const k = clave(e)
          const quien = e.fuente === 'local' ? quienDice(e.autor) : e.autor
          // «Cambios de OpenCode en la terminal» + «OpenCode en la terminal» diría dos veces lo mismo: va solo quién
          const generico = e.fuente === 'local' && esGenerico(e.titulo, e.autor)
          const ayuda = e.fuente === 'local'
            ? `${fechaLarga(e.cuando)}\n\n${e.titulo}${quien ? ` (${quien})` : ''}`
            : `${e.autor}${e.correo ? ` <${e.correo}>` : ''}, ${e.relativoCompleto} (${fechaLarga(e.cuando)})\n\n${e.titulo}${e.mas != null ? `\n\n${t('pantalla-linea-tiempo.puntos.renglones', { mas: e.mas, menos: e.menos ?? 0 })}` : ''}`
          return (
            <li
              key={k}
              role="treeitem"
              aria-level={1}
              aria-selected={sel === k}
              aria-label={t('pantalla-linea-tiempo.aria_item', { tiempo: e.relativoCompleto, titulo: e.titulo })}
              tabIndex={sel === k || (!sel && i === 0) ? 0 : -1}
              title={ayuda}
              data-fuente={e.fuente}
              onClick={() => (setSel(k), abrir(e))}
              onContextMenu={(ev) => (ev.preventDefault(), menuEn(e, ev.clientX, ev.clientY))}
              onKeyDown={(ev) => teclas(ev, i, e)}
              style={{ height: ALTO }}
              className={cn('fila-tiempo relative flex cursor-pointer items-center pr-1 pl-[22px] outline-none focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring', sel === k ? 'bg-accent' : 'hover:bg-accent/60')}
            >
              <Codicon n={e.fuente === 'local' ? 'circle-outline' : 'git-commit'} className="mr-[6px] w-4 shrink-0 !text-[16px]" />
              <span className="min-w-0 flex-1 truncate">
                {generico ? quien : e.titulo}
                {quien && !generico && <span className="ml-[0.5em] text-[0.9em] opacity-70 dark:opacity-70">{quien}</span>}
              </span>
              <span className={cn('mr-1 ml-[2px] shrink-0 overflow-hidden text-ellipsis whitespace-nowrap opacity-50', e.repetido && 'tiempo-repetido')} aria-label={e.relativoCompleto}>
                <span>{e.relativo}</span>
              </span>
            </li>
          )
        })}
        {datos?.hayMas && (
          <li role="treeitem" aria-level={1} tabIndex={-1} onClick={() => setCuantos((n) => n + 50)} onKeyDown={(ev) => ev.key === 'Enter' && setCuantos((n) => n + 50)} style={{ height: ALTO }} className="flex cursor-pointer items-center pl-[22px] text-[13px] opacity-70 hover:bg-accent/60">
            {t('pantalla-linea-tiempo.cargar_mas')}
          </li>
        )}
      </ul>
      <Emergentes />
    </>
  )
}

/** La altura de la línea de tiempo abierta y si está abierta, recordadas (VS Code: el tamaño de cada vista). */
export function usePanelTiempo() {
  const [abierta, setAbierta] = useState(() => localStorage.getItem(CLAVE_ABIERTA) === 'true')
  const [alto, setAlto] = useState(() => Number(localStorage.getItem(CLAVE_ALTO)) || 220)
  useEffect(() => localStorage.setItem(CLAVE_ABIERTA, String(abierta)), [abierta])
  useEffect(() => localStorage.setItem(CLAVE_ALTO, String(Math.round(alto))), [alto])
  return { abierta, alternar: () => setAbierta((x) => !x), alto, ponerAlto: setAlto }
}
/** La raya para agrandar o achicar la línea de tiempo arrastrando (el «sash» de VS Code, 4 px). */
export function Raya({ alto, ponerAlto, etiqueta }: { alto: number; ponerAlto: (n: number) => void; etiqueta: string }) {
  const empezar = (e: React.PointerEvent) => {
    const y0 = e.clientY
    const a0 = alto
    const mover = (m: PointerEvent) => ponerAlto(Math.max(44, Math.min(innerHeight - 160, a0 - (m.clientY - y0))))
    const fin = () => (removeEventListener('pointermove', mover), removeEventListener('pointerup', fin))
    addEventListener('pointermove', mover)
    addEventListener('pointerup', fin)
  }
  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label={etiqueta}
      aria-valuenow={Math.round(alto)}
      tabIndex={0}
      onPointerDown={empezar}
      onKeyDown={(e) => (e.key === 'ArrowUp' ? ponerAlto(alto + 22) : e.key === 'ArrowDown' ? ponerAlto(Math.max(44, alto - 22)) : null)}
      className="relative z-10 -mb-[2px] h-[4px] shrink-0 cursor-ns-resize hover:bg-[#0078d4] focus-visible:bg-[#0078d4]"
    />
  )
}
