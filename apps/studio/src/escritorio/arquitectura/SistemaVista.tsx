/**
 * «Diseño del sistema» de una app: el diagrama GENERADO desde su modelo real (GET /apps/:id/arquitectura), con panel
 * lateral de evidencia, «Ver cómo viaja un pedido» (paso a paso y diagrama de secuencia) y las notas de un ingeniero
 * senior. Nada se dibuja si no está en el modelo: lo que no aparece no se da por inexistente (aviso de consola).
 */
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { IR, pendientes, tomarIr } from '@/lib/notas'
import type { Resumen } from '@/lib/taller'
import { useNotasDe } from '../Notas'
import { entradaDe } from './armar'
import { disponer, type Tarjeta } from './disposicion'
import { agregarElemento, quitarElemento } from './fuente'
import { franjaDe, FRANJAS, lineaDetalle, type Arquitectura, type Evidencia, type Flujo, type Franja } from './modelo'
import { abrirEvidencia, BOTON, CSS_SISTEMA, etiquetaProtocolo, nombreEstado, nombreFranja } from './SistemaComun'
import { SistemaDiagrama, type Resalte } from './SistemaDiagrama'
import { PanelFlujos, Secuencia } from './SistemaFlujos'
import { Cuadrito, MarcaOrigen } from './SistemaIconos'
import { AvisoConsola, FormAgregar, NotasSenior } from './SistemaNotas'
import { Panel, PanelComponente, PanelFlecha, PanelGrupo } from './SistemaPanel'

type Elegida = { tipo: 'tarjeta' | 'flecha'; id: string } | null
type Modo = 'nada' | 'flujos' | 'agregar'

function useAngosto(ref: React.RefObject<HTMLElement | null>) {
  const [angosto, setAngosto] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setAngosto((e?.contentRect.width ?? 1000) < 760))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return angosto
}

export function SistemaVista({ a, m, poner }: { a: Resumen; m: Arquitectura; poner: (m: Arquitectura) => void }) {
  const t = useT()
  const ir = useNavigate()
  const caja = useRef<HTMLDivElement>(null)
  const angosto = useAngosto(caja)
  const [expandidas, setExpandidas] = useState<Franja[]>([])
  const disp = useMemo(() => disponer(entradaDe(m, expandidas, etiquetaProtocolo)), [m, expandidas, t])
  const comps = useMemo(() => new Map(m.componentes.map((c) => [c.id, c])), [m])
  // desde «Notas»: queda elegida la pieza de la nota
  const [elegida, setElegida] = useState<Elegida>(() => {
    const x = tomarIr(IR.infra)
    return x && comps.has(x) ? { tipo: 'tarjeta', id: x } : null
  })
  const [modo, setModo] = useState<Modo>('nada')
  const [flujo, setFlujo] = useState<Flujo | null>(null)
  const [paso, setPaso] = useState(0)
  const [vistaFlujo, setVistaFlujo] = useState<'diagrama' | 'secuencia'>('diagrama')
  const notas = useNotasDe(a.id)
  const abrir = useCallback((e: Evidencia) => abrirEvidencia(a.id, e, (x) => void ir({ to: x })), [a.id, ir])

  const elegir = (x: Elegida) => {
    setElegida(x)
    if (x) setModo('nada')
  }
  const elegirComp = (id: string) => {
    // si está dentro de un grupo «N más», se muestra su panel igual (la tarjeta del grupo queda marcada)
    elegir({ tipo: 'tarjeta', id })
  }
  const expandir = (f: Franja) => setExpandidas((xs) => (xs.includes(f) ? xs : [...xs, f]))
  const [grupo, setGrupo] = useState<Tarjeta | null>(null)

  // el paso del flujo: qué tarjetas y qué flecha se resaltan
  const resalte: Resalte | null = useMemo(() => {
    if (modo !== 'flujos' || !flujo) return null
    const p = flujo.pasos[paso]
    if (!p) return null
    const de = disp.donde[p.de] ?? p.de
    const aa = disp.donde[p.a] ?? p.a
    const ida = disp.flechas.filter((f) => f.de === de && f.a === aa)
    const vuelta = disp.flechas.filter((f) => f.de === aa && f.a === de)
    const porProtocolo = (xs: typeof ida) => xs.find((f) => f.ids.some((id) => m.interacciones.find((i) => i.id === id)?.protocolo === p.protocolo)) ?? xs[0]
    const f = porProtocolo(ida) ?? porProtocolo(vuelta) ?? null
    return { tarjetas: new Set([de, aa]), flecha: f?.id ?? null, inversa: !!f && f.de !== de, clave: `${flujo.id}:${paso}` }
  }, [modo, flujo, paso, disp, m])

  const guardar = async (e: Parameters<typeof agregarElemento>[1]) => {
    const nuevo = await agregarElemento(a.id, e)
    poner(nuevo)
    setModo('nada')
  }
  const quitar = (id: string) => void quitarElemento(a.id, id).then((x) => (poner(x), setElegida(null)), () => {})

  const comp = elegida?.tipo === 'tarjeta' ? comps.get(elegida.id) : undefined
  const flecha = elegida?.tipo === 'flecha' ? disp.flechas.find((f) => f.id === elegida.id) : undefined
  const marcada: Elegida = elegida?.tipo === 'tarjeta' ? { tipo: 'tarjeta', id: disp.donde[elegida.id] ?? elegida.id } : elegida
  const notasDe = (id: string) => pendientes(notas, (l) => l.tipo === 'infra' && (l.id === id || (disp.tarjetas.find((x) => x.id === id)?.grupo ?? []).includes(l.id)))

  const panel =
    modo === 'flujos' ? (
      <PanelFlujos m={m} flujo={flujo} paso={paso} elegir={(f) => (setFlujo(f), setPaso(0))} irA={setPaso} cerrar={() => (setModo('nada'), setFlujo(null))} abrir={abrir} vista={vistaFlujo} setVista={setVistaFlujo} angosto={angosto} />
    ) : modo === 'agregar' ? (
      <Panel titulo={t('sistema.agregar.titulo')} cerrar={() => setModo('nada')} angosto={angosto}>
        <FormAgregar m={m} guardar={guardar} cerrar={() => setModo('nada')} />
      </Panel>
    ) : grupo ? (
      <PanelGrupo m={m} tj={grupo} cerrar={() => setGrupo(null)} expandir={() => (expandir(grupo.franja), setGrupo(null))} elegir={(id) => (setGrupo(null), elegirComp(id))} angosto={angosto} />
    ) : comp ? (
      <PanelComponente m={m} c={comp} app={a.id} abrir={abrir} cerrar={() => setElegida(null)} elegirFlecha={(id) => elegir({ tipo: 'flecha', id })} flechas={disp.flechas} quitar={quitar} angosto={angosto} />
    ) : flecha ? (
      <PanelFlecha m={m} f={flecha} abrir={abrir} cerrar={() => setElegida(null)} elegirTarjeta={elegirComp} angosto={angosto} />
    ) : null

  const hayFlujos = m.flujos.length > 0
  return (
    <div ref={caja} className="pz-sis flex min-h-0 flex-1 flex-col" data-testid="sistema">
      <style>{CSS_SISTEMA}</style>
      <div className="flex shrink-0 flex-wrap items-center gap-2 px-5 pb-2.5">
        <span className="min-w-0 flex-1 truncate text-[12px] text-[var(--s-tenue)]">
          {t('sistema.resumen', { componentes: m.componentes.length, conexiones: m.interacciones.length, flujos: m.flujos.length })}
          {m.stack.frameworks.length > 0 && <span className="pz-mono"> · {m.stack.frameworks.map((f) => f.nombre).join(', ')}</span>}
        </span>
        <button type="button" className={BOTON} onClick={() => (setModo(modo === 'agregar' ? 'nada' : 'agregar'), setElegida(null), setGrupo(null))} aria-pressed={modo === 'agregar'}>
          {t('sistema.agregar.boton')}
        </button>
        <button type="button" className={cn(BOTON, modo === 'flujos' && 'bg-[var(--s-chip-h)]')} aria-pressed={modo === 'flujos'} onClick={() => (modo === 'flujos' ? (setModo('nada'), setFlujo(null)) : (setModo('flujos'), setElegida(null), setGrupo(null), m.flujos.length === 1 && (setFlujo(m.flujos[0]!), setPaso(0))))} data-testid="sistema-viaje">
          <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg>
          {t('sistema.viaje.boton')}
          {hayFlujos && <span className="pz-mono text-[11px] text-[var(--s-tenue)]">{m.flujos.length}</span>}
        </button>
      </div>
      <AvisoConsola m={m} agregar={() => (setModo('agregar'), setElegida(null), setGrupo(null))} />
      <div className="relative flex min-h-0 flex-1">
        {!m.componentes.length ? (
          <div className="flex flex-1 items-center justify-center bg-[var(--s-lienzo)] p-8 text-center text-[13px] text-[var(--s-tenue)]">{t('sistema.vacio')}</div>
        ) : angosto ? (
          <ListaAngosta m={m} elegir={elegirComp} />
        ) : modo === 'flujos' && flujo && vistaFlujo === 'secuencia' ? (
          <Secuencia m={m} flujo={flujo} paso={paso} irA={setPaso} abrir={abrir} />
        ) : (
          <SistemaDiagrama
            disp={disp}
            comps={comps}
            elegida={marcada}
            resalte={resalte}
            alElegir={(x) => (setGrupo(null), elegir(x))}
            alExpandir={(tj) => (setElegida(null), setModo('nada'), setGrupo(tj))}
            notasDe={notasDe}
            barra={(z) => <Barra z={z} expandidas={expandidas} plegar={() => setExpandidas([])} />}
          />
        )}
        {panel}
      </div>
      <NotasSenior m={m} abrir={abrir} elegir={elegirComp} />
    </div>
  )
}

function Barra({ z, expandidas, plegar }: { z: { acercar: () => void; alejar: () => void; todo: () => void }; expandidas: Franja[]; plegar: () => void }) {
  const t = useT()
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-x-5 gap-y-1 bg-[var(--s-barra)]/95 px-5 py-2 text-[12px]" onPointerDown={(e) => e.stopPropagation()}>
      <span className="flex items-center gap-2"><span aria-hidden className="inline-block w-[18px] border-t-[1.5px] border-[var(--s-linea)]" />{t('sistema.leyenda.sincrona')}</span>
      <span className="flex items-center gap-2"><span aria-hidden className="inline-block w-[18px] border-t-[1.5px] border-dashed border-[var(--s-linea)]" />{t('sistema.leyenda.asincrona')}</span>
      <span className="flex items-center gap-2"><span aria-hidden className="inline-block w-[18px] border-t-[1.5px] border-dashed border-[var(--s-ambar)]" />{t('sistema.leyenda.falta')}</span>
      <span className="flex items-center gap-3 text-[var(--s-tenue)]">
        {(['codigo', 'config', 'cuenta', 'persona', 'recomendado'] as const).map((o) => <span key={o} className="flex items-center gap-1"><MarcaOrigen origen={o} />{t(`sistema.origen.${o}`)}</span>)}
      </span>
      <div className="pointer-events-auto ml-auto flex gap-0.5">
        {expandidas.length > 0 && <button type="button" className={cn(BOTON, 'mr-2 h-[26px]')} onClick={plegar}>{t('sistema.grupo.agrupar')}</button>}
        <button type="button" aria-label={t('sistema.zoom.acercar')} onClick={z.acercar} className={cn(BOTON, 'h-[26px] w-[28px] justify-center px-0 text-[15px]')}>+</button>
        <button type="button" aria-label={t('sistema.zoom.alejar')} onClick={z.alejar} className={cn(BOTON, 'h-[26px] w-[28px] justify-center px-0 text-[15px]')}>−</button>
        <button type="button" onClick={z.todo} className={cn(BOTON, 'h-[26px]')}>{t('sistema.zoom.ver_todo')}</button>
      </div>
    </div>
  )
}

/** Pantallas angostas: lo mismo, en lista por franja. */
function ListaAngosta({ m, elegir }: { m: Arquitectura; elegir: (id: string) => void }) {
  const t = useT()
  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[var(--s-lienzo)] p-4">
      {FRANJAS.map((f) => {
        const cs = m.componentes.filter((c) => franjaDe(c) === f)
        if (!cs.length) return null
        return (
          <section key={f}>
            <h2 className="mb-1.5 text-[11px] font-semibold tracking-[0.06em] text-[var(--s-tenue)] uppercase">{nombreFranja(f)}</h2>
            <ul className="space-y-1">
              {cs.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => elegir(c.id)} className="flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] bg-[var(--s-tarjeta)] px-3 py-2 text-left">
                    <Cuadrito c={c} franja={f} />
                    <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{c.nombre}</b><span className="block truncate text-[12px] text-[var(--s-tenue)]">{lineaDetalle(c, t) || nombreEstado(c.estado)}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
