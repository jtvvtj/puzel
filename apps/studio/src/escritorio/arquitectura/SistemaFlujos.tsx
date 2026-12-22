/**
 * «Ver cómo viaja un pedido»: los flujos reales que el motor trazó en el código. Al elegir uno se recorre paso a paso
 * (anterior / siguiente, o las flechas del teclado) y cada paso dice qué componente le habla a cuál, con qué protocolo
 * y en qué archivo:línea. Además, el diagrama de secuencia: un carril vertical por componente y una flecha por paso.
 */
import { useEffect, useRef } from 'react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import type { Arquitectura, Evidencia, Flujo } from './modelo'
import { BOTON, BOTON_FUERTE, EnlaceEvidencia, EtiquetaConfianza, etiquetaProtocolo, lugarDe, Rotulo } from './SistemaComun'
import { Panel } from './SistemaPanel'

export function PanelFlujos({ m, flujo, paso, elegir, irA, cerrar, abrir, vista, setVista, angosto }: {
  m: Arquitectura; flujo: Flujo | null; paso: number; elegir: (f: Flujo | null) => void; irA: (n: number) => void; cerrar: () => void
  abrir: (e: Evidencia) => void; vista: 'diagrama' | 'secuencia'; setVista: (v: 'diagrama' | 'secuencia') => void; angosto: boolean
}) {
  const t = useT()
  const nombre = (id: string) => m.componentes.find((c) => c.id === id)?.nombre ?? id
  useEffect(() => {
    if (!flujo) return
    const f = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select')) return
      if (e.key === 'ArrowRight') irA(Math.min(flujo.pasos.length - 1, paso + 1))
      if (e.key === 'ArrowLeft') irA(Math.max(0, paso - 1))
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [flujo, paso, irA])
  if (!flujo)
    return (
      <Panel titulo={t('sistema.flujos.titulo')} cerrar={cerrar} angosto={angosto}>
        {m.flujos.length ? (
          <>
            <p className="text-[12.5px] text-[var(--s-tenue)]">{t('sistema.flujos.elige')}</p>
            <ul className="-mx-1.5" data-testid="sistema-flujos">
              {m.flujos.map((f) => (
                <li key={f.id}>
                  <button type="button" onClick={() => elegir(f)} className="block w-full cursor-pointer rounded-[4px] px-2 py-1.5 text-left hover:bg-[var(--s-chip)]">
                    <span className="block font-medium text-[var(--s-tit)]">{f.nombre}</span>
                    <span className="pz-mono block truncate text-[11.5px] text-[var(--s-tenue)]">{f.disparador} · {t('sistema.flujos.n_pasos', { n: f.pasos.length })}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-[12.5px] text-[var(--s-tenue)]">{t('sistema.flujos.ninguno')}</p>
        )}
      </Panel>
    )
  const p = flujo.pasos[paso]!
  return (
    <Panel titulo={flujo.nombre} cerrar={cerrar} angosto={angosto}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="pz-mono text-[11.5px] text-[var(--s-tenue)]">{flujo.disparador}</span>
        <EtiquetaConfianza c={flujo.confianza} />
      </div>
      <div role="tablist" aria-label={t('sistema.flujos.como_ver')} className="flex w-fit gap-0.5 rounded-[5px] bg-[var(--s-barra)] p-0.5">
        {(['diagrama', 'secuencia'] as const).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={vista === v} onClick={() => setVista(v)} className={cn('h-[24px] cursor-pointer rounded-[4px] px-2.5 text-[12px]', vista === v ? 'bg-[var(--s-chip-h)] text-[var(--s-tit)]' : 'text-[var(--s-tenue)] hover:text-[var(--s-tx)]')}>
            {t(`sistema.flujos.vista_${v}`)}
          </button>
        ))}
      </div>
      <section aria-live="polite" className="rounded-[6px] bg-[var(--s-chip)]/60 p-3">
        <p className="text-[11px] font-semibold tracking-[0.06em] text-[var(--s-tenue)] uppercase">{t('sistema.flujos.paso_de', { n: paso + 1, total: flujo.pasos.length })}</p>
        <p className="mt-1 text-[13.5px] font-medium text-[var(--s-tit)]">{p.accion}</p>
        <p className="mt-1 text-[12.5px]">{nombre(p.de)} <span aria-hidden className="text-[var(--s-tenue)]">→</span><span className="sr-only">{t('sistema.flujos.hacia')}</span> {nombre(p.a)} <span className="pz-mono text-[11px] text-[var(--s-tenue)]">· {etiquetaProtocolo(p.protocolo)}</span></p>
        <div className="-mx-1.5 mt-1.5"><EnlaceEvidencia e={p.evidencia} abrir={abrir} /></div>
      </section>
      <div className="flex gap-2">
        <button type="button" className={BOTON} disabled={paso === 0} onClick={() => irA(paso - 1)}>{t('sistema.flujos.anterior')}</button>
        <button type="button" className={BOTON_FUERTE} disabled={paso >= flujo.pasos.length - 1} onClick={() => irA(paso + 1)}>{t('sistema.flujos.siguiente')}</button>
        <button type="button" className={cn(BOTON, 'ml-auto')} onClick={() => elegir(null)}>{t('sistema.flujos.otro')}</button>
      </div>
      <section>
        <Rotulo>{t('sistema.flujos.todos_pasos')}</Rotulo>
        <ol className="-mx-1.5">
          {flujo.pasos.map((x, i) => (
            <li key={i}>
              <button type="button" aria-current={i === paso ? 'step' : undefined} onClick={() => irA(i)} className={cn('flex w-full cursor-pointer gap-2 rounded-[4px] px-1.5 py-1 text-left', i === paso ? 'bg-[color-mix(in_srgb,var(--s-acento)_18%,transparent)]' : 'hover:bg-[var(--s-chip)]')}>
                <span className="pz-mono w-4 shrink-0 text-right text-[11px] text-[var(--s-tenue)]">{x.n || i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px]">{x.accion}</span>
                  <span className="pz-mono block truncate text-[11px] text-[var(--s-tenue)]">{lugarDe(x.evidencia)}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </Panel>
  )
}

const ANCHO = 168
const ALTO_PASO = 58
/** Diagrama de secuencia: un carril por componente (en el orden en que aparecen) y una flecha por paso. */
export function Secuencia({ m, flujo, paso, irA, abrir }: { m: Arquitectura; flujo: Flujo; paso: number; irA: (n: number) => void; abrir: (e: Evidencia) => void }) {
  const t = useT()
  const carriles: string[] = []
  for (const p of flujo.pasos) for (const id of [p.de, p.a]) if (!carriles.includes(id)) carriles.push(id)
  const x = (id: string) => carriles.indexOf(id) * ANCHO + ANCHO / 2
  const w = carriles.length * ANCHO
  const top = 56
  const h = top + flujo.pasos.length * ALTO_PASO + 24
  const nombre = (id: string) => m.componentes.find((c) => c.id === id)?.nombre ?? id
  const actual = useRef<HTMLDivElement>(null)
  useEffect(() => {
    actual.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [paso])
  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-auto bg-[var(--s-lienzo)] p-5" data-testid="sistema-secuencia">
      <div className="relative mx-auto" style={{ width: w, height: h }}>
        {carriles.map((id) => (
          <div key={id} className="absolute top-0 flex flex-col items-center" style={{ left: x(id) - ANCHO / 2 + 8, width: ANCHO - 16, height: h }}>
            <div className="w-full truncate rounded-[6px] bg-[var(--s-tarjeta)] px-2 py-2 text-center text-[12.5px] font-semibold text-[var(--s-tit)]" title={nombre(id)}>{nombre(id)}</div>
            <div aria-hidden className="w-0 flex-1 border-l border-dashed border-[var(--s-linea)]" />
          </div>
        ))}
        <svg className="pointer-events-none absolute inset-0" width={w} height={h} aria-hidden>
          <defs>
            {(['linea', 'acento'] as const).map((c) => (
              <marker key={c} id={`pz-seq-${c}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto">
                <path d="M0 0 10 5 0 10z" fill={`var(--s-${c})`} />
              </marker>
            ))}
          </defs>
          {flujo.pasos.map((p, i) => {
            const y = top + i * ALTO_PASO + 22
            const a = x(p.de)
            const b = x(p.a)
            const c = i === paso ? 'acento' : 'linea'
            const dd = a === b ? `M${a} ${y} h40 v14 h-36` : `M${a} ${y} H${b + (b > a ? -2 : 2)}`
            return <path key={i} d={dd} fill="none" stroke={`var(--s-${c})`} strokeWidth={i === paso ? 2.2 : 1.5} strokeDasharray={p.protocolo === 'webhook' || p.protocolo === 'cola' ? '6 4' : undefined} markerEnd={`url(#pz-seq-${c})`} />
          })}
        </svg>
        {flujo.pasos.map((p, i) => {
          const y = top + i * ALTO_PASO
          const a = x(p.de)
          const b = x(p.a)
          const izq = Math.min(a, b) + 6
          const ancho = Math.max(Math.abs(b - a) - 12, 150)
          return (
            <div key={i} ref={i === paso ? actual : undefined} className="absolute" style={{ left: a === b ? a + 46 : izq, top: y, width: ancho }}>
              <button type="button" onClick={() => irA(i)} aria-current={i === paso ? 'step' : undefined} className={cn('mx-auto block max-w-full cursor-pointer truncate rounded-[3px] bg-[var(--s-lienzo)] px-1.5 text-center text-[12px]', i === paso ? 'font-semibold text-[var(--s-tit)]' : 'text-[var(--s-tx)] hover:bg-[var(--s-chip)]')}>
                <span className="pz-mono text-[var(--s-tenue)]">{p.n || i + 1}.</span> {p.accion} <span className="pz-mono text-[10.5px] text-[var(--s-tenue)]">{etiquetaProtocolo(p.protocolo)}</span>
              </button>
              <button type="button" onClick={() => abrir(p.evidencia)} title={t('sistema.panel.abrir_en', { lugar: lugarDe(p.evidencia) })} className="pz-mono mx-auto mt-[18px] block max-w-full cursor-pointer truncate bg-[var(--s-lienzo)] px-1 text-center text-[10.5px] text-[var(--s-acento)] hover:underline">{lugarDe(p.evidencia)}</button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
