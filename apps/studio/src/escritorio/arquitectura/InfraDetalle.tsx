/**
 * El panel con el detalle de una parte de la infraestructura: dónde corre y dónde correría, sus costos por escenario,
 * de dónde sale cada dato (evidencia archivo:línea, la cuenta leída o lo que agregó la persona), con qué se habla y las
 * notas de escala y costo del modelo.
 */
import { useEffect, useRef, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import X from 'lucide-react/icons/x'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { destinoCambiar, dondeAhora, fechaCorta, filas, interaccionesDe, notasDe, textoRegion, unidadDe } from './infra-modelo'
import { abrirEnArchivos, BOTON, BOTON_FUERTE, EtiquetaEstado, EtiquetaOrigen, IconoParte, LogoProveedor, nombreProveedor, Rotulo } from './InfraPiezas'
import type { Arquitectura, Evidencia } from './infra-tipos'

export function InfraDetalle({ m, id, cerrar, quitar, ejemplo }: { m: Arquitectura; id: string; cerrar: () => void; quitar?: (id: string) => void; ejemplo?: boolean }) {
  const t = useT()
  const ref = useRef<HTMLElement>(null)
  useEffect(() => ref.current?.focus(), [id])
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && cerrar()
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [cerrar])
  const marco = (titulo: string, cuerpo: ReactNode, cabeza?: ReactNode) => (
    <aside ref={ref} tabIndex={-1} aria-label={t('arquitectura-infra.detalle.sobre', { nombre: titulo })} className="flex w-[380px] shrink-0 flex-col gap-4 overflow-y-auto bg-[var(--i-banda)] p-5 outline-none" data-prueba="detalle">
      <div className="flex items-start gap-3">
        {cabeza}
        <h2 className="m-0 min-w-0 flex-1 text-[15px] leading-tight font-semibold text-[var(--i-tx-f)]">{titulo}</h2>
        <button type="button" onClick={cerrar} aria-label={t('arquitectura-infra.detalle.cerrar')} className="grid size-7 cursor-pointer place-items-center rounded hover:bg-[var(--i-chip)]"><X aria-hidden className="size-4" /></button>
      </div>
      {cuerpo}
    </aside>
  )

  if (id === 'personas') {
    const clientes = m.componentes.filter((c) => c.capa === 'cliente' && !unidadDe(m, c.id))
    return marco(t('arquitectura-infra.mapa.personas'), (
      <>
        <p className="m-0 leading-relaxed text-[var(--i-tx2)]">{t('arquitectura-infra.detalle.personas')}</p>
        {clientes.map((c) => (
          <Seccion key={c.id} titulo={c.nombre}>
            {c.tecnologia && <p className="m-0 text-[var(--i-tx)]">{c.tecnologia}</p>}
            <ListaEvidencia app={m.app.id} ev={c.evidencia} />
          </Seccion>
        ))}
      </>
    ), <IconoParte capa="personas" personas tam={36} />)
  }
  if (id === 'ci') {
    const d = m.despliegue.declarado.find((x) => x.tipo === 'github-actions')
    return marco('GitHub Actions', (
      <>
        <EtiquetaOrigen origen="config" />
        <p className="m-0 leading-relaxed text-[var(--i-tx)]">{d?.resumen}</p>
        <p className="m-0 leading-relaxed text-[var(--i-tx2)]">{t('arquitectura-infra.detalle.ci')}</p>
        <Seccion titulo={t('arquitectura-infra.detalle.evidencia')}><ListaEvidencia app={m.app.id} ev={d?.evidencia ?? []} /></Seccion>
      </>
    ), <LogoProveedor id="github" capa="servidor" tam={36} />)
  }

  const c = m.componentes.find((x) => x.id === id)
  if (!c) return null
  const u = unidadDe(m, c.id)
  const f = filas(m).find((x) => x.c.id === c.id)
  const prov = u ? nombreProveedor(u.proveedor, c) : c.proveedor?.nombre
  const { salen, llegan } = interaccionesDe(m, c.id)
  const nombre = (x: string) => m.componentes.find((y) => y.id === x)?.nombre ?? x
  const notas = notasDe(m, c.id)
  const ahora = dondeAhora(c, m)
  return marco(c.nombre, (
    <>
      <div className="flex flex-wrap gap-1.5">
        <EtiquetaEstado estado={c.estado} />
        {c.origenes.map((o) => <EtiquetaOrigen key={o} origen={o} fecha={o === 'cuenta' ? c.cuenta?.fecha : undefined} />)}
        <span className="inline-flex h-5 items-center rounded bg-[var(--i-chip)] px-1.5 text-[12px] text-[var(--i-tx2)]">{t(`arquitectura-infra.confianza.${c.confianza}`)}</span>
      </div>
      {ejemplo && <p className="m-0 text-[12px] text-[var(--i-ambar)]">{t('arquitectura-infra.ejemplo.aviso_corto')}</p>}
      {c.tecnologia && <p className="m-0 text-[var(--i-tx)]">{c.tecnologia}</p>}

      <Seccion titulo={t('arquitectura-infra.tabla.ahora')}>
        <p className={cn('m-0', ahora.texto.includes('localhost') && 'pz-mono text-[12px]')}>{ahora.texto}</p>
      </Seccion>
      <Seccion titulo={t('arquitectura-infra.tabla.al_publicarla')}>
        {u ? (
          <div className="flex flex-col gap-1">
            <p className="m-0 font-medium text-[var(--i-tx-f)]">{prov}{u.servicio && u.servicio !== prov ? ` · ${u.servicio}` : ''}</p>
            <p className="m-0 text-[var(--i-tx2)]">{[u.plan, textoRegion(u.region)].filter(Boolean).join(' · ')}</p>
            <span><EtiquetaOrigen origen={u.origen} /></span>
            {u.origen === 'recomendado' && <p className="m-0 text-[12px] text-[var(--i-tx3)]">{m.despliegue.receta ? t('arquitectura-infra.detalle.receta', { receta: m.despliegue.receta.nombre }) : t('arquitectura-infra.detalle.recomendado')}</p>}
            <ListaEvidencia app={m.app.id} ev={u.evidencia} />
            {u.costo.fuente && <p className="pz-mono m-0 truncate text-[11px] text-[var(--i-tx3)]" title={u.costo.fuente}>{u.costo.fuente}</p>}
          </div>
        ) : <p className="m-0 text-[var(--i-tx3)]">{t('arquitectura-infra.tabla.sin_plan')}</p>}
      </Seccion>
      {f && (
        <Seccion titulo={t('arquitectura-infra.fila.costos')}>
          {f.escenarios.map((e) => (
            <div key={e.id} className="flex items-baseline justify-between gap-3">
              <span className="text-[var(--i-tx2)]">{t(`arquitectura-infra.cifras.${e.id}`)}</span>
              <span className="flex flex-col items-end">
                <span className={cn('pz-mono', e.costo.gratis ? 'text-[var(--i-verde)]' : 'text-[var(--i-tx-f)]')}>{e.costo.cifra}</span>
                <span className="text-[11px] text-[var(--i-tx3)]">{e.costo.nota}</span>
              </span>
            </div>
          ))}
        </Seccion>
      )}
      {c.cuenta && (
        <Seccion titulo={t('arquitectura-infra.detalle.cuenta')}>
          <p className="m-0 text-[var(--i-tx)]">{t('arquitectura-infra.detalle.cuenta_leida', { proveedor: c.cuenta.proveedor.toUpperCase(), fecha: fechaCorta(c.cuenta.fecha) })}</p>
          {c.cuenta.recurso && <p className="pz-mono m-0 text-[12px] text-[var(--i-tx2)]">{c.cuenta.recurso}</p>}
        </Seccion>
      )}
      {!!notas.length && (
        <Seccion titulo={t('arquitectura-infra.detalle.notas')}>
          {notas.map((n) => (
            <div key={n.id} className="flex flex-col gap-0.5">
              <span className={cn('font-medium', n.nivel === 'riesgo' ? 'text-[var(--i-rojo)]' : n.nivel === 'aviso' ? 'text-[var(--i-ambar)]' : 'text-[var(--i-tx-f)]')}>{n.titulo}</span>
              <span className="leading-snug text-[var(--i-tx2)]">{n.detalle}</span>
              {n.origen === 'recomendado' && <span className="text-[11px] text-[var(--i-tx3)]">{t('arquitectura-infra.origen.recomendado')}</span>}
              <ListaEvidencia app={m.app.id} ev={n.evidencia} />
            </div>
          ))}
        </Seccion>
      )}
      {(salen.length > 0 || llegan.length > 0) && (
        <Seccion titulo={t('arquitectura-infra.detalle.se_habla')}>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {[...salen.map((i) => ({ i, flecha: '→', otro: i.a })), ...llegan.map((i) => ({ i, flecha: '←', otro: i.de }))].map(({ i, flecha, otro }) => (
              <li key={i.id + flecha} className="flex flex-col">
                <span><span aria-hidden className="text-[var(--i-tx3)]">{flecha} </span><span className="sr-only">{flecha === '→' ? t('arquitectura-infra.detalle.hacia') : t('arquitectura-infra.detalle.desde')} </span><span className="text-[var(--i-tx-f)]">{nombre(otro)}</span> <span className="pz-mono text-[12px] text-[var(--i-tx2)]">{i.protocolo}</span>{i.modo === 'asincrona' && <span className="text-[12px] text-[var(--i-tx3)]"> · {t('arquitectura-infra.detalle.asincrona')}</span>}{i.estado === 'falta' && <span className="text-[12px] text-[var(--i-ambar)]"> · {t('arquitectura-infra.estado.falta')}</span>}</span>
                {i.nota && <span className="pz-mono truncate pl-4 text-[11px] text-[var(--i-tx3)]" title={i.nota}>{i.nota}</span>}
              </li>
            ))}
          </ul>
        </Seccion>
      )}
      {!!c.secretos?.length && (
        <Seccion titulo={t('arquitectura-infra.detalle.secretos')}>
          <p className="pz-mono m-0 text-[12px] break-words text-[var(--i-tx2)]">{c.secretos.join(', ')}</p>
        </Seccion>
      )}
      <Seccion titulo={t('arquitectura-infra.detalle.evidencia')}>
        {c.evidencia.length ? <ListaEvidencia app={m.app.id} ev={c.evidencia} /> : <p className="m-0 text-[var(--i-tx3)]">{c.origen === 'persona' ? t('arquitectura-infra.fila.persona_sin_evidencia') : t('arquitectura-infra.fila.sin_evidencia')}</p>}
      </Seccion>
      <div className="flex flex-wrap gap-2">
        <Link {...destinoCambiar(c)} className={BOTON_FUERTE}>{t('arquitectura-infra.tabla.cambiar')}</Link>
        {c.origen === 'persona' && quitar && <button type="button" className={BOTON} onClick={() => quitar(c.id)}>{t('arquitectura-infra.detalle.quitar')}</button>}
      </div>
    </>
  ), <LogoProveedor id={u?.proveedor ?? c.proveedor?.id} nombre={prov} tipo={c.tipo} capa={c.capa} tam={36} />)
}

const Seccion = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="flex flex-col gap-1.5">
    <Rotulo>{titulo}</Rotulo>
    {children}
  </section>
)

function ListaEvidencia({ app, ev }: { app: string; ev: Evidencia[] }) {
  const t = useT()
  const ir = useNavigate()
  if (!ev.length) return null
  return (
    <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
      {ev.slice(0, 8).map((e, i) => (
        <li key={i} className="min-w-0">
          <button type="button" onClick={() => (abrirEnArchivos(app, e.archivo), void ir({ to: '/archivos' }))} title={t('arquitectura-infra.detalle.abrir', { archivo: e.archivo })} className="pz-mono flex w-full min-w-0 cursor-pointer flex-col rounded px-1.5 py-1 text-left text-[12px] hover:bg-[var(--i-chip)]">
            <span className="truncate text-[var(--i-acento)]">{e.archivo}{e.linea ? `:${e.linea}` : ''}</span>
            {e.extracto && <span className="truncate text-[11px] text-[var(--i-tx3)]">{e.extracto}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}
