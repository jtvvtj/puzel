/**
 * Panel lateral del «Diseño del sistema»: qué es lo que se tocó (una tarjeta, una flecha o un grupo «N más»), con su
 * evidencia (archivo:línea que abre el editor), confianza, origen y las notas de ingeniería que le corresponden.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { Anotar } from '../Notas'
import type { Flecha, Tarjeta } from './disposicion'
import { lineaDetalle, type Arquitectura, type Componente, type Evidencia, type Interaccion, type Nota } from './modelo'
import { BOTON, EnlaceEvidencia, EtiquetaConfianza, EtiquetaOrigen, etiquetaProtocolo, nombreEstado, nombreTipo, ordenarNotas, PuntoEstado, queEsTipo, Rotulo } from './SistemaComun'
import { Cuadrito } from './SistemaIconos'
import { franjaDe } from './modelo'

export function Panel({ titulo, cerrar, children, angosto, cabeza }: { titulo: string; cerrar: () => void; children: ReactNode; angosto: boolean; cabeza?: ReactNode }) {
  const t = useT()
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    ref.current?.focus()
  }, [titulo])
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && cerrar()
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [cerrar])
  return (
    <aside ref={ref} tabIndex={-1} aria-label={titulo} className={cn('flex min-h-0 flex-col bg-[var(--s-panel)] outline-none', angosto ? 'absolute inset-0 z-20' : 'w-[372px] shrink-0')} data-testid="sistema-panel">
      <div className="flex shrink-0 items-start gap-3 px-4 pt-4 pb-3">
        {cabeza}
        <h2 className="min-w-0 flex-1 text-[14px] leading-5 font-semibold text-[var(--s-tit)]">{titulo}</h2>
        <button type="button" onClick={cerrar} aria-label={t('sistema.panel.cerrar')} className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-[4px] text-[16px] text-[var(--s-tenue)] hover:bg-[var(--s-chip)]">×</button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-5">{children}</div>
    </aside>
  )
}

const MAX = 30
function Evidencias({ xs, abrir }: { xs: Evidencia[]; abrir: (e: Evidencia) => void }) {
  const t = useT()
  const [todas, setTodas] = useState(false)
  if (!xs.length) return <p className="text-[12px] text-[var(--s-tenue)]">{t('sistema.panel.sin_evidencia')}</p>
  const ver = todas ? xs : xs.slice(0, 6)
  return (
    <div>
      <ul className="-mx-1.5">{ver.map((e, i) => <li key={`${e.archivo}:${e.linea}:${i}`}><EnlaceEvidencia e={e} abrir={abrir} /></li>)}</ul>
      {xs.length > ver.length && <button type="button" className="mt-1 cursor-pointer text-[12px] text-[var(--s-acento)] hover:underline" onClick={() => setTodas(true)}>{t('sistema.panel.ver_mas', { n: xs.length - ver.length })}</button>}
    </div>
  )
}

export function NotasCortas({ ns }: { ns: Nota[] }) {
  const t = useT()
  if (!ns.length) return null
  return (
    <section>
      <Rotulo>{t('sistema.panel.notas_senior')}</Rotulo>
      <ul className="space-y-2">
        {ordenarNotas(ns).map((n) => (
          <li key={n.id} className="rounded-[6px] bg-[var(--s-chip)]/60 px-3 py-2">
            <p className="flex items-baseline gap-2 text-[12.5px] font-medium text-[var(--s-tit)]">
              <span aria-hidden className={cn('mt-[3px] inline-block size-2 shrink-0 rounded-full', n.nivel === 'riesgo' ? 'bg-[var(--s-riesgo)]' : n.nivel === 'aviso' ? 'bg-[var(--s-ambar)]' : 'bg-[var(--s-tenue)]')} />
              <span>{n.titulo}</span>
            </p>
            <p className="mt-0.5 pl-4 text-[11px] text-[var(--s-tenue)]">{t(`sistema.nota.${n.tipo}`)} · {t(`sistema.nivel.${n.nivel}`)}</p>
            <p className="mt-1 pl-4 text-[12px] leading-[17px]">{n.detalle}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Rastro({ x }: { x: { origen: Componente['origen']; origenes: Componente['origenes']; confianza: Componente['confianza'] } & { cuenta?: Componente['cuenta'] } }) {
  const t = useT()
  const otros = x.origenes.filter((o) => o !== x.origen)
  return (
    <section>
      <Rotulo>{t('sistema.panel.de_donde')}</Rotulo>
      <div className="flex flex-wrap gap-1.5">
        <EtiquetaOrigen origen={x.origen} fecha={x.origen === 'cuenta' ? x.cuenta?.fecha : undefined} />
        {otros.map((o) => <EtiquetaOrigen key={o} origen={o} fecha={o === 'cuenta' ? x.cuenta?.fecha : undefined} />)}
        <EtiquetaConfianza c={x.confianza} />
      </div>
    </section>
  )
}

export function PanelComponente({ m, c, app, abrir, cerrar, elegirFlecha, flechas, quitar, angosto }: {
  m: Arquitectura; c: Componente; app: string; abrir: (e: Evidencia) => void; cerrar: () => void
  elegirFlecha: (id: string) => void; flechas: Flecha[]; quitar: (id: string) => void; angosto: boolean
}) {
  const t = useT()
  const nombre = (id: string) => m.componentes.find((x) => x.id === id)?.nombre ?? id
  const sale = m.interacciones.filter((i) => i.de === c.id)
  const entra = m.interacciones.filter((i) => i.a === c.id)
  const flechaDe = (i: Interaccion) => flechas.find((f) => f.ids.includes(i.id))
  const notas = m.notas.filter((n) => n.componentes.includes(c.id))
  const det = lineaDetalle(c, t)
  const rutas = c.detalle?.rutas ?? []
  const tablas = c.detalle?.tablas ?? []
  return (
    <Panel titulo={c.nombre} cerrar={cerrar} angosto={angosto} cabeza={<Cuadrito c={c} franja={franjaDe(c)} />}>
      <div className="space-y-1">
        <p className="text-[12px] text-[var(--s-tenue)]">{[nombreTipo(c.tipo), c.proveedor?.servicio ?? c.proveedor?.nombre, c.tecnologia].filter(Boolean).join(' · ')}</p>
        <p className="flex items-center gap-1.5 text-[12px]"><PuntoEstado e={c.estado} />{nombreEstado(c.estado)}{det && <span className="pz-mono text-[var(--s-tenue)]">· {det}</span>}</p>
      </div>
      <p className="text-[13px] leading-[19px]">{queEsTipo(c.tipo)}</p>
      <Rastro x={c} />
      <section>
        <Rotulo>{t('sistema.panel.evidencia')}</Rotulo>
        <Evidencias xs={c.evidencia} abrir={abrir} />
      </section>
      <NotasCortas ns={notas} />
      {(!!sale.length || !!entra.length) && (
        <section>
          <Rotulo>{t('sistema.panel.se_conecta')}</Rotulo>
          <ul className="-mx-1.5">
            {[...entra.map((i) => ({ i, otro: i.de, flecha: '←' })), ...sale.map((i) => ({ i, otro: i.a, flecha: '→' }))].map(({ i, otro, flecha }) => {
              const f = flechaDe(i)
              return (
                <li key={i.id}>
                  <button type="button" disabled={!f} onClick={() => f && elegirFlecha(f.id)} className="flex w-full cursor-pointer items-center gap-2 rounded-[4px] px-1.5 py-1 text-left hover:bg-[var(--s-chip)] disabled:cursor-default">
                    <span aria-hidden className="pz-mono w-3 text-[var(--s-tenue)]">{flecha}</span>
                    <span className="min-w-0 flex-1 truncate">{nombre(otro)}</span>
                    <span className={cn('pz-mono text-[11px]', i.estado === 'falta' ? 'text-[var(--s-ambar)]' : 'text-[var(--s-tenue)]')}>{etiquetaProtocolo(i.protocolo)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      {!!rutas.length && (
        <section>
          <Rotulo>{t('sistema.panel.rutas', { n: rutas.length })}</Rotulo>
          <ul className="-mx-1.5">
            {rutas.slice(0, MAX).map((r, i) => (
              <li key={i}>
                <button type="button" onClick={() => abrir({ archivo: r.archivo, linea: r.linea, extracto: '' })} title={t('sistema.panel.abrir_en', { lugar: `${r.archivo}:${r.linea}` })} className="flex w-full cursor-pointer items-baseline gap-2 rounded-[4px] px-1.5 py-0.5 text-left hover:bg-[var(--s-chip)]">
                  <span className="pz-mono w-12 shrink-0 text-[11px] font-medium text-[var(--f-datos)]">{r.metodo}</span>
                  <span className="pz-mono min-w-0 flex-1 truncate text-[12px]">{r.ruta}</span>
                  {r.protegida === true && <span className="text-[10px] text-[var(--s-tenue)]">{t('sistema.panel.protegida')}</span>}
                </button>
              </li>
            ))}
          </ul>
          {rutas.length > MAX && <p className="mt-1 text-[12px] text-[var(--s-tenue)]">{t('sistema.panel.y_mas', { n: rutas.length - MAX })}</p>}
        </section>
      )}
      {!!tablas.length && (
        <section>
          <Rotulo>{t('sistema.panel.tablas', { n: tablas.length })}</Rotulo>
          <ul className="-mx-1.5">
            {tablas.slice(0, MAX).map((x) => (
              <li key={x.nombre}>
                <button type="button" onClick={() => abrir(x.evidencia)} className="flex w-full cursor-pointer items-baseline gap-2 rounded-[4px] px-1.5 py-0.5 text-left hover:bg-[var(--s-chip)]">
                  <span className="pz-mono min-w-0 flex-1 truncate text-[12px]">{x.nombre}</span>
                  <span className="text-[11px] text-[var(--s-tenue)]">{t('sistema.panel.campos', { n: x.campos.length })}{x.indices.length ? ` · ${t('sistema.panel.indices', { n: x.indices.length })}` : ''}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!!c.detalle?.tareas?.length && (
        <section>
          <Rotulo>{t('sistema.panel.tareas')}</Rotulo>
          <ul className="space-y-0.5">{c.detalle.tareas.map((x) => <li key={x.nombre} className="flex gap-2"><span className="min-w-0 flex-1 truncate">{x.nombre}</span>{x.cada && <span className="pz-mono text-[11px] text-[var(--s-tenue)]">{x.cada}</span>}</li>)}</ul>
        </section>
      )}
      {!!(c.detalle?.colas?.length || c.detalle?.recursos?.length) && (
        <section>
          <Rotulo>{t('sistema.panel.recursos')}</Rotulo>
          <p className="pz-mono text-[12px] break-words">{[...(c.detalle?.colas ?? []), ...(c.detalle?.recursos ?? [])].join(', ')}</p>
        </section>
      )}
      {!!c.secretos?.length && (
        <section>
          <Rotulo>{t('sistema.panel.secretos')}</Rotulo>
          <p className="pz-mono text-[12px] break-words">{c.secretos.join(', ')}</p>
          <p className="mt-1 text-[11px] text-[var(--s-tenue)]">{t('sistema.panel.secretos_nota')}</p>
        </section>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        <Anotar app={app} ligada={{ tipo: 'infra', id: c.id, nombre: c.nombre }} className={BOTON} />
        {c.origen === 'persona' && <button type="button" className={BOTON} onClick={() => quitar(c.id)}>{t('sistema.panel.quitar')}</button>}
      </div>
    </Panel>
  )
}

export function PanelFlecha({ m, f, abrir, cerrar, elegirTarjeta, angosto }: { m: Arquitectura; f: Flecha; abrir: (e: Evidencia) => void; cerrar: () => void; elegirTarjeta: (id: string) => void; angosto: boolean }) {
  const t = useT()
  const inter = m.interacciones.filter((i) => f.ids.includes(i.id))
  const nombre = (id: string) => m.componentes.find((x) => x.id === id)?.nombre ?? id
  const titulo = t('sistema.panel.flecha_titulo', { de: nombre(inter[0]?.de ?? f.de), a: nombre(inter[0]?.a ?? f.a) })
  return (
    <Panel titulo={titulo} cerrar={cerrar} angosto={angosto}>
      {inter.map((i) => {
        const notas = m.notas.filter((n) => n.componentes.includes(i.de) && n.componentes.includes(i.a))
        return (
          <div key={i.id} className="flex flex-col gap-4">
            <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-[12.5px]">
              <dt className="text-[var(--s-tenue)]">{t('sistema.panel.desde')}</dt>
              <dd><button type="button" className="cursor-pointer text-[var(--s-acento)] hover:underline" onClick={() => elegirTarjeta(i.de)}>{nombre(i.de)}</button></dd>
              <dt className="text-[var(--s-tenue)]">{t('sistema.panel.hacia')}</dt>
              <dd><button type="button" className="cursor-pointer text-[var(--s-acento)] hover:underline" onClick={() => elegirTarjeta(i.a)}>{nombre(i.a)}</button></dd>
              <dt className="text-[var(--s-tenue)]">{t('sistema.panel.protocolo')}</dt>
              <dd className="pz-mono">{etiquetaProtocolo(i.protocolo)}</dd>
              <dt className="text-[var(--s-tenue)]">{t('sistema.panel.modo')}</dt>
              <dd>{t(`sistema.modo.${i.modo}`)}</dd>
              <dt className="text-[var(--s-tenue)]">{t('sistema.panel.acceso')}</dt>
              <dd>{t(`sistema.acceso.${i.acceso}`)}</dd>
              <dt className="text-[var(--s-tenue)]">{t('sistema.panel.estado')}</dt>
              <dd className="flex items-center gap-1.5"><PuntoEstado e={i.estado} />{nombreEstado(i.estado)}</dd>
              {i.nota && <><dt className="text-[var(--s-tenue)]">{t('sistema.panel.que_hace')}</dt><dd className="pz-mono text-[12px] break-words">{i.nota}</dd></>}
            </dl>
            <p className="text-[12.5px] leading-[18px] text-[var(--s-tenue)]">{t(`sistema.protocolo_que.${i.protocolo}`)}</p>
            <Rastro x={i} />
            <section>
              <Rotulo>{t('sistema.panel.evidencia')}</Rotulo>
              <Evidencias xs={i.evidencia} abrir={abrir} />
            </section>
            <NotasCortas ns={notas} />
          </div>
        )
      })}
    </Panel>
  )
}

export function PanelGrupo({ m, tj, cerrar, expandir, elegir, angosto }: { m: Arquitectura; tj: Tarjeta; cerrar: () => void; expandir: () => void; elegir: (id: string) => void; angosto: boolean }) {
  const t = useT()
  const cs = (tj.grupo ?? []).map((id) => m.componentes.find((c) => c.id === id)).filter((c): c is Componente => !!c)
  return (
    <Panel titulo={t('sistema.grupo.mas', { n: cs.length })} cerrar={cerrar} angosto={angosto}>
      <button type="button" className={BOTON} onClick={expandir}>{t('sistema.grupo.mostrar_todas')}</button>
      <ul className="-mx-1.5">
        {cs.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => elegir(c.id)} className="flex w-full cursor-pointer items-center gap-2.5 rounded-[4px] px-1.5 py-1 text-left hover:bg-[var(--s-chip)]">
              <Cuadrito c={c} franja={franjaDe(c)} tam={26} />
              <span className="min-w-0 flex-1 truncate">{c.nombre}</span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
