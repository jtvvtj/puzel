/**
 * «Infraestructura · Tabla»: arriba las tres cifras (ahora, al publicarla, con N personas) y debajo una fila por
 * componente: dónde corre hoy, dónde correría (proveedor, plan, región), cuánto cuesta, de dónde sale el dato y
 * «Cambiar». Cada fila se despliega con sus costos por escenario, su evidencia y las notas de escala y costo.
 */
import { Fragment, useState } from 'react'
import { Link } from '@tanstack/react-router'
import ChevronRight from 'lucide-react/icons/chevron-right'
import Monitor from 'lucide-react/icons/monitor'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { cifras, filas, notasDe, textoRegion, type Fila } from './infra-modelo'
import { BOTON, EtiquetaOrigen, IconoParte, LogoProveedor, nombreProveedor, Rotulo } from './InfraPiezas'
import type { Arquitectura } from './infra-tipos'

const COLUMNAS = 'grid-cols-[minmax(190px,1.2fr)_minmax(150px,1fr)_minmax(200px,1.6fr)_minmax(130px,0.9fr)_minmax(130px,0.9fr)_88px]'

export function Cifras({ m }: { m: Arquitectura }) {
  const t = useT()
  const cs = cifras(m)
  return (
    <div className="grid grid-cols-3 gap-[2px] bg-[var(--i-fondo)]" data-prueba="cifras">
      {cs.map((c) => (
        <div key={c.id} className="flex min-w-0 flex-col gap-1 bg-[var(--i-banda)] px-5 py-3.5">
          <Rotulo>{t(`arquitectura-infra.cifras.${c.id}`)}</Rotulo>
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="pz-mono text-[20px] text-[var(--i-tx-f)]">{c.cifra}</span>
            <span className="text-[var(--i-tx2)]">{c.detalle}</span>
          </span>
          {c.id === 'crecer' && (
            <span className="text-[12px] leading-snug text-[var(--i-tx3)]">
              {c.supuestos.length ? c.supuestos.join(' ') : t('arquitectura-infra.cifras.sin_supuesto')}
            </span>
          )}
          {c.id !== 'crecer' && c.supuestos.length > 0 && <span className="text-[12px] leading-snug text-[var(--i-tx3)]">{c.supuestos.join(' ')}</span>}
        </div>
      ))}
    </div>
  )
}

export function InfraTabla({ m, elegida, elegir }: { m: Arquitectura; elegida: string | null; elegir: (id: string | null) => void }) {
  const t = useT()
  const fs = filas(m)
  const [abiertas, setAbiertas] = useState<Set<string>>(() => new Set())
  const alternar = (id: string) => setAbiertas((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  return (
    <div role="table" aria-label={t('arquitectura-infra.tabla.titulo')} className="min-w-[980px]">
      <div role="row" className={cn('grid h-8 items-center gap-3 bg-[var(--i-cab)] px-5', COLUMNAS)}>
        {(['parte', 'ahora', 'al_publicarla', 'costo', 'origen'] as const).map((k) => <span key={k} role="columnheader"><Rotulo>{t(`arquitectura-infra.tabla.${k}`)}</Rotulo></span>)}
        <span role="columnheader" aria-label={t('arquitectura-infra.tabla.acciones')} />
      </div>
      {fs.map((f, i) => (
        <Fragment key={f.c.id}>
          <FilaInfra f={f} m={m} par={i % 2 === 1} abierta={abiertas.has(f.c.id)} alternar={() => alternar(f.c.id)} elegida={elegida === f.c.id} verDetalle={() => elegir(f.c.id)} />
        </Fragment>
      ))}
      {!fs.length && <p className="px-5 py-6 text-[var(--i-tx2)]">{t('arquitectura-infra.tabla.vacia')}</p>}
      <p className="m-0 px-5 py-3.5 text-[12px] text-[var(--i-tx3)]">{t('arquitectura-infra.tabla.pie')}</p>
    </div>
  )
}

function FilaInfra({ f, m, par, abierta, alternar, elegida, verDetalle }: { f: Fila; m: Arquitectura; par: boolean; abierta: boolean; alternar: () => void; elegida: boolean; verDetalle: () => void }) {
  const t = useT()
  const u = f.unidad
  const region = textoRegion(u?.region)
  const prov = u ? nombreProveedor(u.proveedor, f.c) : f.c.proveedor?.nombre
  const notas = notasDe(m, f.c.id).filter((n) => n.tipo === 'escala' || n.tipo === 'falla-unica' || n.tipo === 'consola' || n.tipo === 'cache' || n.tipo === 'cola' || n.tipo === 'indice')
  const panel = `fila-${f.c.id.replace(/[^a-z0-9-]/gi, '-')}`
  return (
    <div role="rowgroup" data-fila={f.c.id}>
      <div
        role="row"
        className={cn('grid min-h-[62px] cursor-pointer items-center gap-3 px-5 py-2', COLUMNAS, elegida ? 'bg-[var(--i-sel)]' : par ? 'bg-[var(--i-alt)]' : 'bg-[var(--i-fondo)]', 'hover:bg-[var(--i-sel)]')}
        onClick={(e) => !(e.target as HTMLElement).closest('a') && alternar()}
      >
        <span role="cell" className="flex min-w-0 items-center gap-2.5">
          <button type="button" aria-expanded={abierta} aria-controls={panel} onClick={(e) => (e.stopPropagation(), alternar())} className="flex min-w-0 cursor-pointer items-center gap-2.5 text-left">
            <ChevronRight aria-hidden className={cn('size-3.5 shrink-0 text-[var(--i-tx3)] transition-transform motion-reduce:transition-none', abierta && 'rotate-90')} />
            <IconoParte tipo={f.c.tipo} capa={f.c.capa} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium text-[var(--i-tx-f)]">{f.c.nombre}</span>
              {f.c.tecnologia && <span className="truncate text-[12px] text-[var(--i-tx3)]">{f.c.tecnologia}</span>}
            </span>
          </button>
        </span>
        <span role="cell" className="flex min-w-0 items-center gap-2 text-[var(--i-tx2)]">
          {f.ahoraLocal && <Monitor aria-hidden className="size-3.5 shrink-0 text-[var(--i-tx3)]" strokeWidth={1.8} />}
          <span className={cn('truncate', /localhost|:\d{2,5}$/.test(f.ahora) && 'pz-mono text-[12px]', (f.c.estado === 'falta' || f.c.estado === 'prueba') && !f.ahora.includes('localhost') && 'text-[var(--i-ambar)]')}>{f.ahora}</span>
        </span>
        <span role="cell" className="flex min-w-0 items-center gap-2.5">
          {u ? (
            <>
              <LogoProveedor id={u.proveedor} nombre={prov} tipo={f.c.tipo} capa={f.c.capa} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-medium text-[var(--i-tx-f)]">{prov}{u.servicio && u.servicio !== prov ? <span className="font-normal text-[var(--i-tx2)]"> · {u.servicio}</span> : null}</span>
                <span className="truncate text-[12px] text-[var(--i-tx3)]">{[u.plan, region].filter(Boolean).join(' · ')}</span>
              </span>
            </>
          ) : (
            <span className="text-[var(--i-tx3)]">{t('arquitectura-infra.tabla.sin_plan')}</span>
          )}
        </span>
        <span role="cell" className="flex min-w-0 flex-col gap-0.5">
          <span className={cn('pz-mono', f.costo.gratis ? 'text-[var(--i-verde)]' : 'text-[var(--i-tx-f)]')}>{f.costo.cifra}</span>
          <span className="truncate text-[11px] text-[var(--i-tx3)]" title={f.costo.nota}>{f.costo.nota}</span>
        </span>
        <span role="cell" className="min-w-0"><EtiquetaOrigen origen={f.origen} fecha={f.c.cuenta?.fecha} /></span>
        <span role="cell" className="flex justify-end">
          <Link {...f.cambiar} className={BOTON} aria-label={t('arquitectura-infra.tabla.cambiar_de', { nombre: f.c.nombre })}>{t('arquitectura-infra.tabla.cambiar')}</Link>
        </span>
      </div>
      {abierta && (
        <div id={panel} role="row" className={cn('grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] gap-6 px-5 pt-1 pb-4 pl-[52px]', par ? 'bg-[var(--i-alt)]' : 'bg-[var(--i-fondo)]')}>
          <div role="cell" className="flex flex-col gap-1.5">
            <Rotulo>{t('arquitectura-infra.fila.costos')}</Rotulo>
            {f.escenarios.map((e) => (
              <span key={e.id} className="flex items-baseline justify-between gap-3">
                <span className="text-[var(--i-tx2)]">{t(`arquitectura-infra.cifras.${e.id}`)}</span>
                <span className={cn('pz-mono', e.costo.gratis ? 'text-[var(--i-verde)]' : 'text-[var(--i-tx-f)]')} title={e.costo.nota}>{e.costo.cifra}</span>
              </span>
            ))}
          </div>
          <div role="cell" className="flex min-w-0 flex-col gap-1.5">
            <Rotulo>{t('arquitectura-infra.fila.por_que')}</Rotulo>
            {(u?.evidencia.length ? u.evidencia : f.c.evidencia).slice(0, 3).map((e, i) => (
              <span key={i} className="pz-mono truncate text-[12px] text-[var(--i-tx2)]" title={e.extracto}>{e.archivo}{e.linea ? `:${e.linea}` : ''} <span className="text-[var(--i-tx3)]">{e.extracto}</span></span>
            ))}
            {!(u?.evidencia.length || f.c.evidencia.length) && <span className="text-[var(--i-tx3)]">{f.origen === 'recomendado' ? t('arquitectura-infra.fila.recomendado_sin_evidencia') : f.origen === 'persona' ? t('arquitectura-infra.fila.persona_sin_evidencia') : t('arquitectura-infra.fila.sin_evidencia')}</span>}
          </div>
          <div role="cell" className="flex min-w-0 flex-col gap-1.5">
            <Rotulo>{t('arquitectura-infra.fila.escala')}</Rotulo>
            {notas.slice(0, 3).map((n) => (
              <span key={n.id} className="text-[12px] leading-snug"><span className={cn('font-medium', n.nivel === 'riesgo' ? 'text-[var(--i-rojo)]' : n.nivel === 'aviso' ? 'text-[var(--i-ambar)]' : 'text-[var(--i-tx-f)]')}>{n.titulo}.</span> <span className="text-[var(--i-tx2)]">{n.detalle}</span></span>
            ))}
            {!notas.length && <span className="text-[var(--i-tx3)]">{t('arquitectura-infra.fila.sin_notas')}</span>}
            <button type="button" onClick={verDetalle} className="mt-1 w-fit cursor-pointer text-[12px] text-[var(--i-acento)] hover:underline">{t('arquitectura-infra.fila.ver_detalle')}</button>
          </div>
        </div>
      )}
    </div>
  )
}
