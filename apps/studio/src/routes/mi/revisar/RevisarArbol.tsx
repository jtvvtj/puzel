/**
 * «Revisar tu app», diseño B (árbol de problemas, como el panel «Problemas» de VS Code): a la izquierda, todo lo que
 * encontraron las cuatro revisiones agrupado por tipo, por archivo o por urgencia; a la derecha, el detalle de lo elegido.
 * Al elegir un grupo de tipo se ve su revisión completa (lo que antes eran las pestañas de «El detalle»: la ficha de
 * arranque, el modo del código limpio, las pruebas por tema…); abajo a la izquierda, «De dónde salen las reglas».
 * Arriba, el selector de vistas: «Revisión» (el árbol) y «Mis reglas» (?pestana=mias, en MisReglas.tsx).
 * La lógica (juntar, agrupar, teclado) está en arbol.ts.
 */
import '@fontsource-variable/jetbrains-mono'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { AlertTriangle, ArrowUpRight, BookOpen, ChevronRight, FileText, RefreshCw } from '@/components/icons'
import { Dicho, ElegirApp, Espera } from '@/components/piezas-ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { abrirEnArchivos, IR } from '@/lib/notas'
import { usePedirle } from '@/lib/pedirle'
import { andando, pedir, textoDe, useDatos, type Resumen } from '@/lib/taller'
import { Limpio, type DatosLimpio } from '@/escritorio/Limpio'
import { Perfil, type DatosPerfil } from '@/escritorio/Perfil'
import { GRUPO, Pruebas, Repetir, Revisar, type DatosPruebas, type Revision } from '../paginas'
import { agrupar, avances, elegidoDePestana, filas, hallazgos, MODOS, nodoDe, tecla, urgenciaDe, vistaDePestana, type Fila, type Grupo, type Hallazgo, type Lugar, type Modo, type Tipo, type Urgencia, type Vista } from './arbol'
import { cargarFuentes, Fuentes, nombreDeFuente, type FuentesT } from './Fuentes'
import { MisReglas, Resumen as ResumenMias } from './MisReglas'
import { comprobable, queFallan } from './mis-reglas'
import { TODAS, useMisReglas, type UsoMisReglas } from './useMisReglas'

const MONO: CSSProperties = { fontFamily: "'JetBrains Mono Variable', 'JetBrains Mono', var(--font-mono)" }
/** Colores por tipo, con contraste AA sobre los fondos de Puzel (claro: blanco y #f6f8f9; oscuro: #121314 y #1c1d1f). */
const COLORES = '[--rv-reglas:#9a6200] [--rv-estructura:#6a46c0] [--rv-pruebas:#1a68b8] [--rv-limpio:#23794a] [--rv-mias:#a8327a] [--rv-alta:#b3261e] [--rv-media:#9a6200] [--rv-baja:#4e585d] dark:[--rv-reglas:#e3ab4b] dark:[--rv-estructura:#b39dff] dark:[--rv-pruebas:#6cb0f5] dark:[--rv-limpio:#5fc584] dark:[--rv-mias:#f08fc4] dark:[--rv-alta:#f28b82] dark:[--rv-media:#e3ab4b] dark:[--rv-baja:#a5a9ac]'
/** Íconos del diseño (trazo de 24×24). */
const ICONO: Record<Tipo, string> = {
  reglas: 'M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z',
  estructura: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13v7M13 16.5h7',
  pruebas: 'M8 5l11 7-11 7z',
  limpio: 'M5 12l4.5 4.5L19 7',
  mias: 'M5 19l1-4L16 5l3 3L9 18zM13.5 7.5l3 3',
}
const color = (c: string): CSSProperties => ({ ['--c' as string]: `var(--rv-${c})` })
/** Botones planos: rellenos, sin borde ni sombra. */
const BOTON = 'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[4px] px-3.5 text-[13px] whitespace-nowrap outline-none focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-[#3574f0] disabled:cursor-default disabled:opacity-60 [&_svg]:size-3.5'
const AZUL = 'bg-[#2f6fd6] font-medium text-white hover:bg-[#295fbd]'
const GRIS = 'bg-foreground/[0.07] text-foreground hover:bg-foreground/[0.11]'
const SUAVE = 'bg-transparent text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground'
const MARCA_SEL = 'bg-[color-mix(in_oklab,#2f6fd6_15%,transparent)] dark:bg-[color-mix(in_oklab,#3574f0_24%,transparent)]'

function Cuadrito({ c, d, chico }: { c: string; d?: string; chico?: boolean }) {
  return (
    <span aria-hidden style={color(c)} className={cn('flex shrink-0 items-center justify-center rounded-[4px] bg-[color-mix(in_oklab,var(--c)_14%,transparent)] text-(--c) dark:bg-[color-mix(in_oklab,var(--c)_20%,transparent)]', chico ? 'size-4' : 'size-[18px]')}>
      {d ? (
        <svg width={chico ? 11 : 12} height={chico ? 11 : 12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
      ) : (
        <FileText className={chico ? 'size-[11px]' : 'size-3'} />
      )}
    </span>
  )
}
const ultimo = (ruta: string) => ruta.split('/').pop() || ruta

type Eleccion = { h: string } | { g: string } | 'fuentes'
const LLAVE_MODO = 'puzel-revisar-agrupar'
const modoGuardado = (): Modo => {
  try {
    const m = localStorage.getItem(LLAVE_MODO) as Modo | null
    return m && MODOS.includes(m) ? m : 'tipo'
  } catch {
    return 'tipo'
  }
}

/** Las dos vistas. Las que ya se abrieron quedan armadas (escondidas), para no perder lo escrito ni lo elegido al cambiar. */
export function RevisarArbol({ a }: { a: Resumen }) {
  const t = useT()
  const { pestana } = useSearch({ strict: false }) as { pestana?: string }
  const ir = useNavigate()
  const vista = vistaDePestana(pestana)
  const [abiertas, setAbiertas] = useState<ReadonlySet<Vista>>(new Set([vista]))
  if (!abiertas.has(vista)) setAbiertas(new Set([...abiertas, vista]))
  const mias = useMisReglas(a.id)
  const irA = (v: Vista) => void ir({ to: '/mi/revisar', search: v === 'mias' ? { pestana: 'mias' } : {}, replace: true })
  const VISTAS: [Vista, string][] = [['revision', t('pantalla-mis-reglas.vista.revision')], ['mias', t('pantalla-mis-reglas.vista.mias')]]
  return (
    <div className={cn('flex h-full min-h-0 flex-col', COLORES)}>
      <header className="flex min-h-[52px] shrink-0 flex-wrap items-center gap-x-5 gap-y-1.5 bg-fondo px-4 py-1.5">
        <h1 className="text-[15px] font-semibold">{t('pantalla-revisar.revisar.titulo')}</h1>
        <nav aria-label={t('pantalla-mis-reglas.vista.aria')} className="flex gap-1">
          {VISTAS.map(([v, nombre]) => (
            <button key={v} type="button" aria-current={v === vista ? 'page' : undefined} onClick={() => v !== vista && irA(v)} className={cn('inline-flex h-9 cursor-pointer items-center gap-2 rounded-[6px] px-3.5 text-sm font-medium whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:outline-ring', v === vista ? 'bg-[var(--pestana-activa)] text-foreground' : 'text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground')}>
              {nombre}
              {v === 'mias' && !!mias.datos?.reglas.length && <span className="text-xs text-muted-foreground tabular-nums">{mias.datos.reglas.length}</span>}
            </button>
          ))}
        </nav>
        {/* en el programa la app se elige arriba, en la barra de la ventana */}
        {!window.puzelEscritorio && <div className="ml-auto empty:hidden max-sm:ml-0"><ElegirApp /></div>}
      </header>
      {abiertas.has('revision') && <div className={cn('min-h-0 flex-1', vista !== 'revision' && 'hidden')}><Arbol a={a} pestana={pestana} mias={mias} alVerMias={() => irA('mias')} /></div>}
      {abiertas.has('mias') && <div className={cn('min-h-0 flex-1', vista !== 'mias' && 'hidden')}><MisReglas a={a} m={mias} /></div>}
    </div>
  )
}

function Arbol({ a, pestana, mias, alVerMias }: { a: Resumen; pestana: string | undefined; mias: UsoMisReglas; alVerMias: () => void }) {
  const t = useT()
  const deCarpeta = !!a.abierta
  const ir = useNavigate()
  const rev = useDatos<Revision>(deCarpeta ? null : `/apps/${a.id}/revision`)
  const pru = useDatos<DatosPruebas>(deCarpeta ? null : `/apps/${a.id}/pruebas`)
  const per = useDatos<DatosPerfil>(`/apps/${a.id}/perfil`)
  const lim = useDatos<DatosLimpio>(`/apps/${a.id}/limpio`)
  const [vez, setVez] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  const [modo, ponerModo] = useState<Modo>(modoGuardado)
  const [cerrados, setCerrados] = useState<ReadonlySet<string>>(new Set())
  const [sel, setSel] = useState<Eleccion | null>(null)
  const [foco, setFoco] = useState('')
  const [fuentes, setFuentes] = useState<FuentesT | null>(null)
  const filasDom = useRef(new Map<string, HTMLDivElement>())
  const conTeclado = useRef(false)

  const otraVez = () => (rev.otraVez(), pru.otraVez(), per.otraVez(), lim.otraVez(), void mias.recargar(), setVez((n) => n + 1))
  // «Revisar de nuevo»: las reglas generales, el código limpio y las reglas de la persona que tienen prueba (las pruebas de uso encienden la app: tienen su botón)
  const todo = async () => {
    setOcupado(true)
    await Promise.allSettled([pedir(`/apps/${a.id}/perfil`, {}), lim.datos?.modo !== 'apagado' ? pedir(`/apps/${a.id}/limpio`, {}) : null])
    // después y no a la vez: las dos necesitan la app quieta
    if (mias.datos?.reglas.some((r) => comprobable(r, deCarpeta))) await mias.comprobar()
    setOcupado(false)
    otraVez()
  }
  const cambiarModo = (m: Modo) => {
    ponerModo(m)
    try {
      localStorage.setItem(LLAVE_MODO, m)
    } catch {}
  }

  // las direcciones de antes (?pestana=como, pruebas, reglas, limpio, fuentes) abren esa revisión
  useEffect(() => {
    const e = elegidoDePestana(pestana)
    if (e === 'fuentes') setSel('fuentes')
    else if (e) (ponerModo('tipo'), setSel({ g: `t:${e.grupo}` }), setFoco(`t:${e.grupo}`))
  }, [pestana])
  useEffect(() => void cargarFuentes().then(setFuentes, () => {}), [])

  const lista = useMemo(() => hallazgos({ deCarpeta, pagina: a.tipo === 'pagina', rev: rev.datos, pru: pru.datos, per: per.datos, lim: lim.datos, mias: mias.datos }, t, (g) => GRUPO[g] ?? g), [deCarpeta, a.tipo, rev.datos, pru.datos, per.datos, lim.datos, mias.datos, t])
  const cuanto = useMemo(() => avances({ deCarpeta, pagina: a.tipo === 'pagina', rev: rev.datos, pru: pru.datos, per: per.datos, lim: lim.datos, mias: mias.datos }), [deCarpeta, a.tipo, rev.datos, pru.datos, per.datos, lim.datos, mias.datos])
  const grupos = useMemo(() => agrupar(lista, modo, deCarpeta), [lista, modo, deCarpeta])
  const vistas = useMemo(() => filas(grupos, cerrados), [grupos, cerrados])
  const cargando = (!deCarpeta && (!rev.datos || !pru.datos) && !rev.error && !pru.error) || (!per.datos && !per.error) || (!lim.datos && !lim.error) || (!mias.datos && !mias.error)

  // lo elegido: si ya no está (se arregló), el primero de la lista
  const elegido: Eleccion | null = sel === 'fuentes' || (sel && 'g' in sel && grupos.some((g) => g.clave === sel.g)) || (sel && 'h' in sel && lista.some((h) => h.clave === sel.h)) ? sel : lista[0] ? { h: lista[0].clave } : null
  const hElegido = elegido && elegido !== 'fuentes' && 'h' in elegido ? lista.find((h) => h.clave === elegido.h)! : null
  const gElegido = elegido && elegido !== 'fuentes' && 'g' in elegido ? grupos.find((g) => g.clave === elegido.g)! : null
  const focoReal = vistas.some((f) => f.nodo === foco) ? foco : (vistas.find((f) => (f.nivel === 2 ? f.h === hElegido : f.grupo === gElegido)) ?? vistas[0])?.nodo ?? ''
  // en «Por archivo» un hallazgo puede salir en varios archivos: se marca el que tiene el foco (o el primero)
  const nodoSel = hElegido ? (vistas.find((x) => x.nodo === focoReal && x.nivel === 2 && x.h === hElegido) ?? vistas.find((x) => x.nivel === 2 && x.h === hElegido))?.nodo : gElegido?.clave
  useEffect(() => {
    if (conTeclado.current) filasDom.current.get(focoReal)?.focus()
    conTeclado.current = false
  }, [focoReal])

  const abrir = (g: string, si: boolean) => setCerrados((c) => { const n = new Set(c); if (si) n.delete(g); else n.add(g); return n })
  const elegirFila = (f: Fila) => {
    setFoco(f.nodo)
    if (f.nivel === 2) setSel({ h: f.h.clave })
    else {
      setSel({ g: f.grupo.clave })
      if (f.grupo.items.length) abrir(f.grupo.clave, !f.abierto)
    }
  }
  const alTeclear = (e: KeyboardEvent) => {
    const f = vistas.find((x) => x.nodo === focoReal)
    if (!f) return
    if (e.key === 'Enter' || e.key === ' ') return void (e.preventDefault(), elegirFila(f))
    const r = tecla(vistas, focoReal, e.key)
    if (!r) return
    e.preventDefault()
    if (r.abrir) abrir(r.abrir, true)
    if (r.cerrar) abrir(r.cerrar, false)
    conTeclado.current = true
    setFoco(r.foco)
    const nueva = vistas.find((x) => x.nodo === r.foco)
    if (nueva?.nivel === 2) setSel({ h: nueva.h.clave })
  }

  const nombreGrupo = (g: Grupo) => (g.tipo ? nombreTipo(t, g.tipo) : g.urgencia ? nombreUrgencia(t, g.urgencia) : g.ruta || t('pantalla-revisar.arbol.toda_la_app'))
  const MODO_TXT: Record<Modo, string> = { tipo: t('pantalla-revisar.arbol.por_tipo'), archivo: t('pantalla-revisar.arbol.por_archivo'), urgencia: t('pantalla-revisar.arbol.por_urgencia') }

  return (
    <div className="flex h-full min-h-0 text-[13px] max-md:flex-col">
      <p id="revisar-bajada" className="sr-only">{deCarpeta ? t('pantalla-revisar.revisar.bajada_carpeta') : t('pantalla-revisar.revisar.bajada')}</p>
      {/* ---------------- izquierda: el árbol */}
      <section aria-describedby="revisar-bajada" className="flex min-h-0 w-[min(520px,46%)] shrink-0 flex-col bg-card max-md:max-h-[55%] max-md:w-full">
        <div className="flex h-[52px] shrink-0 items-center gap-2.5 px-4">
          <h2 className="text-[13px] font-semibold">{t('pantalla-revisar.arbol.lo_encontrado')}</h2>
          <span style={MONO} className="text-xs text-muted-foreground tabular-nums">{cargando && !lista.length ? '…' : t('pantalla-revisar.arbol.por_ver', { n: lista.length })}</span>
          <button type="button" className={cn(BOTON, AZUL, 'ml-auto h-7 px-3 text-xs')} disabled={ocupado} onClick={() => void todo()} title={t('pantalla-revisar.revisar.revisar_todo_de_nuevo')}>
            <RefreshCw aria-hidden className={cn(ocupado && 'motion-safe:animate-spin')} /> {ocupado ? t('pantalla-revisar.limpio.revisando') : t('pantalla-revisar.comun.revisar_de_nuevo')}
          </button>
        </div>
        {(mias.error || mias.fallos[TODAS]) && <p role="alert" className="mx-4 mb-2.5 text-xs break-words text-destructive">{t('pantalla-mis-reglas.vista.mias')}: {mias.error || mias.fallos[TODAS]}</p>}
        <div role="radiogroup" aria-label={t('pantalla-revisar.arbol.agrupar')} className="mx-4 mb-2.5 flex gap-0.5 rounded-[5px] bg-foreground/[0.06] p-0.5">
          {MODOS.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={modo === m} onClick={() => cambiarModo(m)} className={cn('h-[26px] flex-1 cursor-pointer rounded-[4px] text-xs outline-none focus-visible:outline-1 focus-visible:outline-[#3574f0]', modo === m ? 'bg-background text-foreground' : 'text-muted-foreground hover:text-foreground')}>{MODO_TXT[m]}</button>
          ))}
        </div>
        <div role="tree" aria-label={t('pantalla-revisar.arbol.lo_encontrado')} onKeyDown={alTeclear} className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {vistas.map((f, i) => {
            const activo = f.nodo === nodoSel
            const comun = {
              ref: (el: HTMLDivElement | null) => void (el ? filasDom.current.set(f.nodo, el) : filasDom.current.delete(f.nodo)),
              role: 'treeitem',
              tabIndex: f.nodo === focoReal ? 0 : -1,
              'aria-level': f.nivel,
              'aria-selected': activo,
              onClick: () => elegirFila(f),
              onFocus: () => setFoco(f.nodo),
            } as const
            if (f.nivel === 1) {
              const g = f.grupo
              const av = g.tipo ? cuanto[g.tipo] : null
              return (
                <div key={f.nodo} {...comun} aria-expanded={g.items.length ? f.abierto : undefined} data-grupo={g.tipo ?? g.urgencia ?? 'archivo'} className={cn('flex h-[30px] cursor-pointer items-center gap-2 rounded-[4px] px-2 outline-none select-none focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-[#3574f0]', i > 0 && 'mt-1.5', activo ? MARCA_SEL : 'bg-foreground/[0.045] hover:bg-foreground/[0.07]')}>
                  <ChevronRight aria-hidden className={cn('size-3 shrink-0 text-muted-foreground transition-transform', f.abierto && 'rotate-90', !g.items.length && 'opacity-40')} />
                  {g.tipo ? <Cuadrito chico c={g.tipo} d={ICONO[g.tipo]} /> : g.urgencia ? <span aria-hidden style={color(g.urgencia)} className="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-[color-mix(in_oklab,var(--c)_14%,transparent)] text-(--c)"><AlertTriangle className="size-[11px]" /></span> : <Cuadrito chico c="baja" />}
                  <span className="min-w-0 truncate font-semibold" style={g.ruta ? MONO : undefined}>{nombreGrupo(g)}</span>
                  {g.tipo ? (
                    <>
                      <span style={MONO} className="shrink-0 text-[11px] text-muted-foreground tabular-nums" aria-label={av ? t('pantalla-revisar.arbol.avance', av) : undefined}>{av ? `${av.cumple}/${av.total}` : g.tipo === 'limpio' && lim.datos?.modo === 'apagado' ? t('pantalla-revisar.comun.apagado') : cargando ? '…' : ''}</span>
                      <span aria-hidden className="ml-auto h-1 w-16 shrink-0 overflow-hidden rounded-[2px] bg-foreground/[0.1]">
                        <span style={{ ...color(g.tipo), width: `${av?.total ? Math.round((av.cumple / av.total) * 100) : 0}%` }} className="block h-1 bg-(--c)" />
                      </span>
                    </>
                  ) : (
                    <span style={MONO} className="ml-auto shrink-0 text-[11px] text-muted-foreground tabular-nums">{g.items.length}</span>
                  )}
                </div>
              )
            }
            const h = f.h
            const l = h.lugares[0]
            const derecha = modo === 'archivo' ? (h.lugares.find((x) => x.ruta === f.grupo.ruta)?.linea ? `:${h.lugares.find((x) => x.ruta === f.grupo.ruta)!.linea}` : '') : l ? ultimo(l.ruta) : h.tema
            return (
              <div key={f.nodo} {...comun} data-tipo={h.tipo} className={cn('flex min-h-[30px] cursor-pointer items-center gap-2 rounded-[4px] py-1 pr-2 pl-10 outline-none select-none focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-[#3574f0]', activo ? MARCA_SEL : 'hover:bg-foreground/[0.05]')}>
                <span aria-hidden style={color(h.tipo)} className="size-1.5 shrink-0 rounded-full bg-(--c)" />
                <span className="min-w-0 flex-1 truncate">{h.titulo}</span>
                {derecha && <span style={l || modo === 'archivo' ? MONO : undefined} title={l?.ruta} className={cn('max-w-[45%] shrink-0 truncate text-[11px]', activo ? 'text-foreground/80' : 'text-muted-foreground')}>{derecha}</span>}
              </div>
            )
          })}
          {!cargando && !lista.length && <p className="px-3 py-4 text-muted-foreground">{t('pantalla-revisar.arbol.nada')}</p>}
        </div>
        <div className="shrink-0 px-2 pb-2">
          <button type="button" aria-pressed={elegido === 'fuentes'} onClick={() => setSel('fuentes')} className={cn('flex h-[30px] w-full cursor-pointer items-center gap-2 rounded-[4px] px-2 text-left text-muted-foreground outline-none hover:text-foreground focus-visible:outline-1 focus-visible:outline-[#3574f0]', elegido === 'fuentes' ? cn(MARCA_SEL, 'text-foreground') : 'hover:bg-foreground/[0.05]')}>
            <BookOpen aria-hidden className="size-3.5" /> {t('pantalla-revisar.revisar.de_donde_salen')}
          </button>
        </div>
      </section>

      {/* ---------------- derecha: el detalle */}
      <main aria-live="polite" className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-background">
        {elegido === 'fuentes' ? (
          <Panel cabeza={<><BookOpen aria-hidden className="size-4 text-muted-foreground" /><span className="text-xs font-semibold">{t('pantalla-revisar.revisar.de_donde_salen')}</span></>}>
            <div className="flex max-w-[1000px] flex-col gap-5 text-[14px]"><Fuentes /></div>
          </Panel>
        ) : hElegido ? (
          <Detalle key={hElegido.clave} a={a} h={hElegido} fuentes={fuentes} mias={mias} alVerMias={alVerMias} alRevisar={otraVez} irA={(x) => void ir({ to: x })} />
        ) : gElegido ? (
          <Panel cabeza={<>{gElegido.tipo ? <Cuadrito c={gElegido.tipo} d={ICONO[gElegido.tipo]} /> : <Cuadrito c={gElegido.urgencia ?? 'baja'} />}<span style={color(gElegido.tipo ?? gElegido.urgencia ?? 'baja')} className="text-xs font-semibold text-(--c)">{gElegido.tipo ? nombreTipo(t, gElegido.tipo) : gElegido.urgencia ? nombreUrgencia(t, gElegido.urgencia) : t('pantalla-revisar.arbol.archivo')}</span>{gElegido.ruta !== undefined && <><span className="text-tenue">·</span><span style={MONO} className="truncate text-xs text-muted-foreground">{gElegido.ruta || t('pantalla-revisar.arbol.toda_la_app')}</span></>}</>}>
            {gElegido.tipo ? (
              <div className="flex max-w-[1100px] flex-col gap-5 text-[14px]">
                {gElegido.tipo === 'estructura' && <Revisar key={vez} a={a} d={rev} />}
                {gElegido.tipo === 'pruebas' && (
                  <>
                    {a.tipo !== 'pagina' && <div className="flex flex-wrap items-center gap-3"><Repetir a={a} /><span className="text-sm text-muted-foreground">{t('pantalla-revisar.revisar.en_uso_descripcion')}</span></div>}
                    <Pruebas key={`${vez}${a.fase}`} a={a} d={pru} />
                  </>
                )}
                {gElegido.tipo === 'reglas' && <Perfil key={vez} a={a} datos={per.datos ?? undefined} alCambiar={otraVez} />}
                {gElegido.tipo === 'limpio' && <Limpio key={vez} a={a} datos={lim.datos ?? undefined} alCambiar={otraVez} />}
                {gElegido.tipo === 'mias' && <GrupoMias m={mias} deCarpeta={deCarpeta} alVer={alVerMias} />}
              </div>
            ) : (
              <>
                <h2 className="text-xl leading-[1.3] font-semibold" style={gElegido.ruta ? MONO : undefined}>{nombreGrupo(gElegido)}</h2>
                <p className="text-muted-foreground">{t('pantalla-revisar.arbol.cuantos', { n: gElegido.items.length })}</p>
                <ul className="flex max-w-[720px] flex-col gap-0.5">
                  {gElegido.items.map((h) => (
                    <li key={h.clave}>
                      <button type="button" onClick={() => setSel({ h: h.clave })} className="flex min-h-[30px] w-full cursor-pointer items-center gap-2 rounded-[4px] px-2 py-1 text-left outline-none hover:bg-foreground/[0.05] focus-visible:outline-1 focus-visible:outline-[#3574f0]">
                        <span aria-hidden style={color(h.tipo)} className="size-1.5 shrink-0 rounded-full bg-(--c)" />
                        <span className="min-w-0 flex-1 truncate">{h.titulo}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{nombreTipo(t, h.tipo, true)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {gElegido.ruta && <div><button type="button" className={cn(BOTON, GRIS)} onClick={() => abrirArchivo(a.id, { ruta: gElegido.ruta! }, (x) => void ir({ to: x }))}>{t('pantalla-revisar.arbol.abrir_archivo')}</button></div>}
              </>
            )}
          </Panel>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-muted-foreground">{cargando ? <Espera>{t('pantalla-revisar.revisar.juntando')}</Espera> : lista.length ? t('pantalla-revisar.arbol.elige') : t('pantalla-revisar.arbol.nada')}</div>
        )}
      </main>
    </div>
  )
}

function nombreTipo(t: ReturnType<typeof useT>, k: Tipo, corto = false) {
  if (k === 'estructura') return corto ? t('pantalla-revisar.arbol.tipo_estructura') : t('pantalla-revisar.comun.como_esta_hecha')
  if (k === 'pruebas') return t('pantalla-revisar.comun.pruebas_uso')
  if (k === 'reglas') return t('pantalla-revisar.arbol.tipo_reglas')
  if (k === 'mias') return t('pantalla-mis-reglas.vista.mias')
  return t('pantalla-revisar.comun.codigo_limpio')
}
const nombreUrgencia = (t: ReturnType<typeof useT>, u: Urgencia) => (u === 'alta' ? t('pantalla-revisar.arbol.urgente') : u === 'media' ? t('pantalla-revisar.arbol.importante') : t('pantalla-revisar.arbol.puede_esperar'))

/** Abre el archivo en «Archivos» (en su renglón, si se sabe). */
function abrirArchivo(app: string, l: Lugar, irA: (a: string) => void) {
  abrirEnArchivos(app, l.ruta)
  if (l.linea)
    try {
      localStorage.setItem(IR.renglon(app), JSON.stringify({ ruta: l.ruta, desde: l.linea, hasta: l.linea }))
    } catch {}
  irA('/archivos')
}

function Panel({ cabeza, children }: { cabeza: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="flex h-[52px] shrink-0 items-center gap-2.5 px-6">{cabeza}</div>
      <div className="flex min-h-0 flex-1 flex-col gap-[18px] px-6 pt-1 pb-6">{children}</div>
    </>
  )
}
const Rotulo = ({ children }: { children: ReactNode }) => <span className="text-[11px] font-semibold tracking-[.05em] text-muted-foreground uppercase">{children}</span>

/** El grupo «Mis reglas» del árbol: cómo van y el paso a la lista, que es donde se escriben y cambian. */
function GrupoMias({ m, deCarpeta, alVer }: { m: UsoMisReglas; deCarpeta: boolean; alVer: () => void }) {
  const t = useT()
  const boton = <button type="button" className={cn(BOTON, AZUL)} onClick={alVer}>{t('pantalla-mis-reglas.arbol.ver')}</button>
  if (!m.datos) return m.error ? <Dicho der={<button type="button" className={cn(BOTON, GRIS)} onClick={() => void m.recargar()}>{t('pantalla-revisar.comun.reintentar')}</button>}>{m.error}</Dicho> : <Espera />
  const fallan = queFallan(m.datos, deCarpeta).length
  return (
    <>
      <h2 className="text-xl leading-[1.3] font-semibold">{!m.datos.reglas.length ? t('pantalla-mis-reglas.arbol.ninguna') : fallan ? t('pantalla-mis-reglas.arbol.fallan', { n: fallan }) : t('pantalla-mis-reglas.arbol.no_fallan')}</h2>
      {m.datos.reglas.length ? <ResumenMias reglas={m.datos.reglas} deCarpeta={deCarpeta} /> : <p className="max-w-[60ch] text-muted-foreground">{t('pantalla-mis-reglas.vacio.texto')}</p>}
      <div>{boton}</div>
    </>
  )
}

/** El detalle de un hallazgo. */
function Detalle({ a, h, fuentes, mias, alVerMias, alRevisar, irA }: { a: Resumen; h: Hallazgo; fuentes: FuentesT | null; mias: UsoMisReglas; alVerMias: () => void; alRevisar: () => void; irA: (x: string) => void }) {
  const t = useT()
  const pedirle = usePedirle()
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [todos, setTodos] = useState(false)
  const l = h.lugares[0]
  const comprobandoMia = !!h.mia && (!!mias.datos?.comprobando || !!mias.haciendo[h.mia.id])
  const correr = (ruta: string, despues: () => void) => {
    setOcupado(true)
    setError('')
    pedir(ruta, {}).then(despues, (e) => setError(textoDe(e))).finally(() => setOcupado(false))
  }
  let host = ''
  try {
    host = h.fuente ? new URL(h.fuente.url).hostname.replace(/^www\./, '') : ''
  } catch {}
  const fuente = h.mia ? t('pantalla-mis-reglas.arbol.fuente_tu') : h.fuente ? (h.fuente.nombre ?? nombreDeFuente(fuentes, h.fuente.url) ?? host) : 'Puzel'
  const ver = todos ? h.lugares : h.lugares.slice(0, 12)
  return (
    <Panel
      cabeza={
        <>
          <Cuadrito c={h.tipo} d={ICONO[h.tipo]} />
          <span style={color(h.tipo)} className="shrink-0 text-xs font-semibold text-(--c)">{nombreTipo(t, h.tipo, true)}</span>
          <span aria-hidden className="text-tenue">·</span>
          <span style={l ? MONO : undefined} className="min-w-0 truncate text-xs text-muted-foreground" title={l?.ruta}>{l ? `${l.ruta}${l.linea ? `:${l.linea}` : ''}` : h.tema}</span>
          <span style={color(urgenciaDe(h))} className="ml-auto shrink-0 text-xs text-(--c)">{nombreUrgencia(t, urgenciaDe(h))}</span>
        </>
      }
    >
      <h2 className="max-w-[720px] text-xl leading-[1.3] font-semibold text-balance">{h.titulo}</h2>
      <p className="max-w-[640px] text-[14px] leading-[1.6] text-foreground/85">{h.detalle}</p>
      {h.porque && <p className="-mt-2 max-w-[640px] text-[13px] leading-[1.6] text-muted-foreground">{t('pantalla-revisar.perfil.por_que_importa', { porque: h.porque })}</p>}
      {h.mia && <p className="-mt-2 max-w-[640px] text-[13px] leading-[1.6] text-muted-foreground">{t('pantalla-mis-reglas.regla.prueba', { prueba: h.mia.prueba })}</p>}
      {h.mia?.vieja && <p className="max-w-[640px] rounded-[6px] bg-aviso/10 px-3.5 py-2.5 text-[13px] leading-[1.6]">{t('pantalla-mis-reglas.regla.vieja_explica')}</p>}
      {h.ejemplo && (
        <div className="flex flex-col gap-1.5">
          <Rotulo>{t('pantalla-revisar.arbol.como_se_arregla')}</Rotulo>
          <div style={MONO} className="max-w-[720px] rounded-[6px] bg-card px-4 py-3.5 text-[12.5px] leading-[21px]">
            <a href={h.ejemplo.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-enlace hover:underline">{t('pantalla-mi-3.pruebas.asi_lo_hace', { repo: h.ejemplo.repo.split('/')[1] ?? h.ejemplo.repo })} <ArrowUpRight aria-hidden className="size-3.5" /></a>
            <div className="truncate text-muted-foreground">{h.ejemplo.url}</div>
          </div>
        </div>
      )}
      {!!h.lugares.length && (
        <div className="flex flex-col gap-1.5">
          <Rotulo>{t('pantalla-revisar.arbol.donde')}</Rotulo>
          <ul style={MONO} className="flex max-w-[720px] flex-col rounded-[6px] bg-card px-2 py-2 text-[12.5px] leading-[21px]">
            {ver.map((x) => (
              <li key={`${x.ruta}:${x.linea ?? ''}:${x.nota ?? ''}`}>
                <button type="button" onClick={() => abrirArchivo(a.id, x, irA)} aria-label={t('pantalla-revisar.arbol.abrir_en', { ruta: x.linea ? t('pantalla-revisar.limpio.archivo_renglon', { archivo: x.ruta, linea: x.linea }) : x.ruta })} className="flex w-full cursor-pointer items-baseline gap-3 rounded-[4px] px-2 text-left outline-none hover:bg-foreground/[0.06] focus-visible:outline-1 focus-visible:outline-[#3574f0]">
                  <span className="shrink-0 break-all text-foreground">{x.ruta}{x.linea ? <span className="text-muted-foreground">:{x.linea}</span> : null}</span>
                  {x.nota && <span className="min-w-0 truncate font-sans text-[12.5px] text-muted-foreground">{x.nota}</span>}
                </button>
              </li>
            ))}
            {h.lugares.length > 12 && (
              <li><button type="button" onClick={() => setTodos((x) => !x)} className="cursor-pointer rounded-[4px] px-2 font-sans text-enlace hover:underline">{todos ? t('pantalla-revisar.fuentes.ver_menos') : t('pantalla-revisar.arbol.y_mas', { n: h.lugares.length - 12 })}</button></li>
            )}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {h.accion === 'probar' ? (
          <button type="button" className={cn(BOTON, AZUL)} disabled={ocupado || andando(a.fase)} onClick={() => correr(`/apps/${a.id}/revisar`, () => irA('/mi'))}><RefreshCw aria-hidden /> {t('pantalla-revisar.arbol.probar_ahora')}</button>
        ) : h.accion ? (
          <button type="button" className={cn(BOTON, AZUL)} disabled={ocupado} onClick={() => correr(`/apps/${a.id}/${h.accion}`, alRevisar)}><RefreshCw aria-hidden className={cn(ocupado && 'motion-safe:animate-spin')} /> {ocupado ? t('pantalla-revisar.limpio.revisando') : t('pantalla-revisar.perfil.revisar_ahora')}</button>
        ) : (
          h.pedido && <button type="button" className={cn(BOTON, AZUL)} onClick={() => pedirle(h.pedido!)}>{t('pantalla-revisar.revisar.pedir_arreglo')}</button>
        )}
        {l && <button type="button" className={cn(BOTON, GRIS)} onClick={() => abrirArchivo(a.id, l, irA)}>{t('pantalla-revisar.arbol.abrir_archivo')}</button>}
        {h.fuente && <a href={h.fuente.url} target="_blank" rel="noreferrer" className={cn(BOTON, SUAVE)}>{t('pantalla-revisar.comun.para_saber_mas')} <ArrowUpRight aria-hidden /></a>}
        {h.mia && (
          <>
            <button type="button" className={cn(BOTON, GRIS)} aria-disabled={comprobandoMia} onClick={() => comprobandoMia || void mias.comprobar(h.mia!.id)}><RefreshCw aria-hidden className={cn(comprobandoMia && 'motion-safe:animate-spin')} /> {comprobandoMia ? t('pantalla-mis-reglas.estado.comprobando') : t('pantalla-mis-reglas.accion.comprobar_de_nuevo')}</button>
            <button type="button" className={cn(BOTON, SUAVE)} onClick={alVerMias}>{t('pantalla-mis-reglas.arbol.ver')}</button>
            {mias.fallos[h.mia.id] && <span role="alert" className="basis-full text-sm text-destructive">{mias.fallos[h.mia.id]}</span>}
          </>
        )}
        {error && <span role="alert" className="basis-full text-sm text-destructive">{error}</span>}
      </div>
      {!h.accion && <div className="mt-auto flex flex-wrap gap-x-7 gap-y-1 pt-3.5 text-xs text-muted-foreground">
        {h.regla && <span>{t('pantalla-revisar.arbol.regla')} <span style={MONO} className="text-foreground/80">{h.regla}</span></span>}
        <span>{t('pantalla-revisar.arbol.fuente')} {h.fuente ? <a href={h.fuente.url} target="_blank" rel="noreferrer" className="text-enlace hover:underline">{fuente}</a> : <span className="text-foreground/80">{fuente}</span>}</span>
      </div>}
    </Panel>
  )
}
