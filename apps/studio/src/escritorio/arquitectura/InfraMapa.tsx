/**
 * «Infraestructura · Mapa global»: franjas por ubicación real (personas en el mundo, borde, región del servidor, región de
 * los datos y servicios), una tarjeta por parte con su logo, rol, región, costo y origen, y flechas con su interacción:
 * pedidos de personas (sólidas), publicación automática desde GitHub (punteadas) y lo que falta conectar (ámbar).
 * Abajo, la latencia estimada para una persona en un país (se explica de dónde sale).
 */
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import CircleHelp from 'lucide-react/icons/circle-help'
import { cn } from '@/lib/cn'
import { useIdioma, useT } from '@/lib/idioma'
import { latencia, nombreZona, planoMapa, textoCosto, unidadDe, type Flecha, type Tarjeta } from './infra-modelo'
import { esGlobal, lugarDePais, lugarDeRegion, PAISES_CONOCIDOS } from './infra-regiones'
import { EtiquetaOrigen, IconoParte, LogoProveedor, nombreProveedor } from './InfraPiezas'
import type { Arquitectura, Componente } from './infra-tipos'

const LOCALE = { es: 'es', en: 'en', zh: 'zh-Hans' } as const

export function InfraMapa({ m, elegida, elegir, pais, setPais }: { m: Arquitectura; elegida: string | null; elegir: (id: string | null) => void; pais: string; setPais: (p: string) => void }) {
  const t = useT()
  const plano = useMemo(() => planoMapa(m), [m])
  const caja = useRef<HTMLDivElement>(null)
  const [k, setK] = useState(1)
  useLayoutEffect(() => {
    const el = caja.current
    if (!el) return
    const ajustar = () => setK(Math.min(1.2, Math.max(0.75, Math.min((el.clientWidth - 40) / plano.w, (el.clientHeight - 28) / plano.h))))
    ajustar()
    const ro = new ResizeObserver(ajustar)
    ro.observe(el)
    return () => ro.disconnect()
  }, [plano.w])
  const comp = (id: string) => m.componentes.find((c) => c.id === id)
  const nombreTarjeta = (tj: Tarjeta) => (tj.id === 'personas' ? t('arquitectura-infra.mapa.personas') : tj.ci ? 'GitHub Actions' : comp(tj.componentes[0]!)?.nombre ?? tj.id)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={caja} className="relative min-h-0 flex-1 overflow-auto bg-[var(--i-mapa)]" data-prueba="mapa">
        <div className="flex min-h-full w-max min-w-full items-center justify-center">
        <div className="relative shrink-0" style={{ width: plano.w * k + 40, height: plano.h * k + 28 }}>
          <div className="absolute top-[14px] left-[20px] origin-top-left" style={{ width: plano.w, height: plano.h, transform: `scale(${k})` }}>
            {plano.franjas.map((f, i) => (
              <div key={f.id} className="absolute top-0 rounded-md" style={{ left: f.x, width: f.w, height: plano.h, background: i % 2 ? 'var(--i-franja2)' : 'var(--i-franja1)' }}>
                <div className="absolute top-3 right-3 left-3.5 truncate text-[11px] font-semibold tracking-[0.06em] text-[var(--i-tx3)] uppercase" title={f.titulo}>{f.titulo}</div>
              </div>
            ))}
            <svg className="pointer-events-none absolute inset-0 overflow-visible" width={plano.w} height={plano.h}>
              <defs>
                <marker id="pz-infra-punta" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 8 4 0 8z" fill="var(--i-linea)" /></marker>
                <marker id="pz-infra-punta-falta" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 8 4 0 8z" fill="var(--i-ambar)" /></marker>
              </defs>
              {plano.flechas.map((f) => <Linea key={f.id} f={f} titulo={aria(f, nombreTarjeta, plano.tarjetas, t)} />)}
            </svg>
            {plano.flechas.filter((f) => f.etiqueta).map((f) => (
              <span key={f.id} aria-hidden className={cn('pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded px-1 text-[12px] leading-4 whitespace-nowrap', f.estilo === 'falta' ? 'text-[var(--i-ambar)]' : 'text-[var(--i-tx2)]')} style={{ left: f.etiquetaEn.x, top: f.etiquetaEn.y, background: 'var(--i-mapa)' }}>
                {f.etiqueta}
              </span>
            ))}
            {plano.tarjetas.map((tj) => <TarjetaMapa key={tj.id} tj={tj} m={m} nombre={nombreTarjeta(tj)} elegida={tj.componentes.includes(elegida ?? '') || elegida === tj.id} elegir={elegir} />)}
          </div>
        </div>
        </div>
      </div>
      <Pie m={m} pais={pais} setPais={setPais} />
    </div>
  )
}

function aria(f: Flecha, nombre: (t: Tarjeta) => string, ts: Tarjeta[], t: ReturnType<typeof useT>) {
  const de = ts.find((x) => x.id === f.de)
  const a = ts.find((x) => x.id === f.a)
  const que = f.estilo === 'publicacion' ? t('arquitectura-infra.flecha.publica') : f.interacciones.map((i) => i.nota ?? i.protocolo).join('; ')
  return t(f.estilo === 'falta' ? 'arquitectura-infra.flecha.aria_falta' : 'arquitectura-infra.flecha.aria', { de: de ? nombre(de) : f.de, a: a ? nombre(a) : f.a, que })
}

function Linea({ f, titulo }: { f: Flecha; titulo: string }) {
  const d = f.puntos.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ')
  const falta = f.estilo === 'falta'
  return (
    <path d={d} role="img" aria-label={titulo} data-flecha={f.id} data-estilo={f.estilo} fill="none" stroke={falta ? 'var(--i-ambar)' : 'var(--i-linea)'} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={f.estilo === 'pedido' ? undefined : '4 4'} markerEnd={`url(#pz-infra-punta${falta ? '-falta' : ''})`}>
      <title>{titulo}</title>
    </path>
  )
}

function TarjetaMapa({ tj, m, nombre, elegida, elegir }: { tj: Tarjeta; m: Arquitectura; nombre: string; elegida: boolean; elegir: (id: string | null) => void }) {
  const t = useT()
  const c: Componente | undefined = m.componentes.find((x) => x.id === tj.componentes[0])
  const u = c ? unidadDe(m, c.id) : null
  const otros = tj.componentes.length - 1
  let rol: string
  let costo: ReturnType<typeof textoCosto> | null = null
  if (tj.id === 'personas') rol = tj.componentes.map((id) => m.componentes.find((x) => x.id === id)?.nombre).filter(Boolean).join(' · ') || t('arquitectura-infra.mapa.celular_computador')
  else if (tj.ci) rol = t('arquitectura-infra.mapa.publica_al_subir')
  else {
    const reg = u?.region ?? c?.detalle?.region ?? c?.cuenta?.region
    const l = lugarDeRegion(reg)
    rol = [c?.nombre, esGlobal(reg) ? t('arquitectura-infra.region.global') : l ? `${nombreZona(l)} (${reg})` : reg].filter(Boolean).join(' · ')
    costo = textoCosto(u?.costo, u?.origen === 'cuenta' || u?.origen === 'persona' ? u.origen : c?.origen === 'cuenta' || c?.origen === 'persona' ? c.origen : undefined)
  }
  const prov = u ? nombreProveedor(u.proveedor, c) : c?.proveedor?.nombre
  const titulo = tj.id === 'personas' || tj.ci ? nombre : prov || nombre
  const falta = c?.estado === 'falta'
  const id = tj.ci ? 'ci' : tj.id === 'personas' ? 'personas' : c!.id
  const ciDecl = tj.ci ? m.despliegue.declarado.find((d) => d.tipo === 'github-actions') : null
  return (
    <button
      type="button"
      aria-pressed={elegida}
      data-tarjeta={id}
      onClick={() => elegir(elegida ? null : id)}
      className={cn('absolute flex cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left', elegida ? 'bg-[var(--i-sel)]' : 'bg-[var(--i-tarjeta)] hover:bg-[var(--i-chip)]')}
      style={{ left: tj.x, top: tj.y, width: tj.w, height: tj.h }}
      aria-label={[titulo, nombre !== titulo ? nombre : null, rol, costo ? `${costo.cifra} ${costo.nota}` : null].filter(Boolean).join('. ')}
    >
      {tj.id === 'personas' ? <IconoParte capa="personas" personas tam={36} /> : tj.ci ? <LogoProveedor id="github" capa="servidor" tam={36} /> : <LogoProveedor id={u?.proveedor ?? c?.proveedor?.id} nombre={prov} tipo={c?.tipo} capa={c!.capa} tam={36} />}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-baseline gap-1.5">
          <b className="truncate font-semibold text-[var(--i-tx-f)]">{titulo}</b>
          {costo && <span className={cn('pz-mono shrink-0 text-[12px]', costo.gratis ? 'text-[var(--i-verde)]' : 'text-[var(--i-tx-f)]')}>{costo.cifra}</span>}
        </span>
        <span className={cn('truncate text-[12px]', falta ? 'text-[var(--i-ambar)]' : 'text-[var(--i-tx3)]')}>
          {falta ? `${c?.nombre} · ${t('arquitectura-infra.estado.falta')}` : rol}{otros > 0 ? ` +${otros}` : ''}
        </span>
        {c && tj.id !== 'personas' && <span className="mt-0.5"><EtiquetaOrigen origen={c.origen === 'cuenta' || c.origen === 'persona' || !u ? c.origen : u.origen} fecha={c.cuenta?.fecha} chica /></span>}
        {ciDecl && <span className="mt-0.5"><EtiquetaOrigen origen="config" chica /></span>}
      </span>
    </button>
  )
}

function Pie({ m, pais, setPais }: { m: Arquitectura; pais: string; setPais: (p: string) => void }) {
  const t = useT()
  const idioma = useIdioma((s) => s.idioma)
  const [ayuda, setAyuda] = useState(false)
  const nombres = useMemo(() => {
    const dn = new Intl.DisplayNames([LOCALE[idioma]], { type: 'region' })
    return PAISES_CONOCIDOS.map((p) => ({ p, n: dn.of(p) ?? p })).sort((a, b) => a.n.localeCompare(b.n, LOCALE[idioma]))
  }, [idioma])
  const l = latencia(m, pais)
  const hayAlgo = l.pagina != null || l.datos != null
  return (
    <div className="flex-none bg-[var(--i-banda)] text-[12px]">
      <div className="flex min-h-10 flex-wrap items-center gap-x-5 gap-y-1.5 px-5 py-2 text-[var(--i-tx)]">
        <span className="flex items-center gap-1.5"><span aria-hidden className="w-3.5 border-t-[1.5px] border-solid border-[var(--i-linea)]" />{t('arquitectura-infra.leyenda.pedido')}</span>
        <span className="flex items-center gap-1.5"><span aria-hidden className="w-3.5 border-t-[1.5px] border-dashed border-[var(--i-linea)]" />{t('arquitectura-infra.leyenda.publicacion')}</span>
        <span className="flex items-center gap-1.5"><span aria-hidden className="w-3.5 border-t-[1.5px] border-dashed border-[var(--i-ambar)]" />{t('arquitectura-infra.leyenda.falta')}</span>
        <span className="ml-auto flex flex-wrap items-center gap-2 text-[var(--i-tx2)]" data-prueba="latencia">
          <label className="flex items-center gap-1.5">
            {t('arquitectura-infra.latencia.persona_en')}
            <select value={lugarDePais(pais) ? pais : ''} onChange={(e) => setPais(e.target.value)} className="h-6 cursor-pointer rounded bg-[var(--i-chip)] px-1.5 text-[12px] text-[var(--i-tx)]">
              {!lugarDePais(pais) && <option value="">{t('arquitectura-infra.latencia.elige_pais')}</option>}
              {nombres.map(({ p, n }) => <option key={p} value={p}>{n}</option>)}
            </select>
          </label>
          {lugarDePais(pais) && (hayAlgo ? (
            <span className="pz-mono text-[var(--i-tx)]">
              {l.pagina != null && t('arquitectura-infra.latencia.pagina', { ms: l.pagina })}
              {l.pagina != null && l.datos != null && ' · '}
              {l.datos != null && t('arquitectura-infra.latencia.datos', { ms: l.datos })}
            </span>
          ) : <span>{t('arquitectura-infra.latencia.sin_region')}</span>)}
          <button type="button" aria-expanded={ayuda} onClick={() => setAyuda((x) => !x)} aria-label={t('arquitectura-infra.latencia.de_donde')} title={t('arquitectura-infra.latencia.de_donde')} className="grid size-6 cursor-pointer place-items-center rounded hover:bg-[var(--i-chip)]">
            <CircleHelp aria-hidden className="size-3.5" />
          </button>
        </span>
      </div>
      {ayuda && (
        <p className="m-0 px-5 pb-2.5 leading-relaxed text-[var(--i-tx2)]" data-prueba="latencia-ayuda">
          {t('arquitectura-infra.latencia.explicacion')}{' '}
          {l.base.borde ? t('arquitectura-infra.latencia.explicacion_borde') : ''}{' '}
          {l.base.servidor || l.base.datos ? t('arquitectura-infra.latencia.regiones_usadas', { servidor: l.base.servidor ?? '—', datos: l.base.datos ?? '—' }) : ''}
        </p>
      )}
    </div>
  )
}
