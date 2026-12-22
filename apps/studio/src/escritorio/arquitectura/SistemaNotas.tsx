/**
 * «Notas de un ingeniero senior» (plegable) y el aviso de servicios que pueden estar configurados a mano, con sus dos
 * acciones: conectar la cuenta para verlos o agregarlos a mano (formulario simple que guarda vía el motor).
 */
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { textoDe } from '@/lib/taller'
import type { Arquitectura, Componente, ElementoPersona, Evidencia, Nota, TipoComponente } from './modelo'
import { BOTON, BOTON_FUERTE, EnlaceEvidencia, nombreTipo, ordenarNotas } from './SistemaComun'

export function NotasSenior({ m, abrir, elegir }: { m: Arquitectura; abrir: (e: Evidencia) => void; elegir: (id: string) => void }) {
  const t = useT()
  const ns = ordenarNotas(m.notas.filter((n) => n.tipo !== 'consola'))
  if (!ns.length && !m.noSupe.length && !m.cortado) return null
  const nombre = (id: string) => m.componentes.find((c) => c.id === id)?.nombre ?? id
  const riesgos = ns.filter((n) => n.nivel === 'riesgo').length
  return (
    <details className="group shrink-0 bg-[var(--s-panel)]" data-testid="sistema-notas">
      <summary className="flex h-[36px] cursor-pointer list-none items-center gap-2 px-5 text-[12.5px] font-medium select-none">
        <span aria-hidden className="text-[var(--s-tenue)] transition-transform group-open:rotate-90">›</span>
        {t('sistema.notas.titulo')}
        <span className="pz-mono text-[11px] text-[var(--s-tenue)]">{ns.length}</span>
        {riesgos > 0 && <span className="text-[11.5px] text-[var(--s-riesgo)]">{t('sistema.notas.riesgos', { n: riesgos })}</span>}
      </summary>
      <div className="max-h-[38vh] overflow-y-auto px-5 pb-4">
        <p className="mb-3 max-w-[760px] text-[12px] text-[var(--s-tenue)]">{t('sistema.notas.explica')}</p>
        <ol className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(340px,1fr))]">
          {ns.map((n) => <NotaLarga key={n.id} n={n} abrir={abrir} elegir={elegir} nombre={nombre} />)}
        </ol>
        {(m.noSupe.length > 0 || m.cortado) && (
          <div className="mt-4">
            <p className="text-[12px] font-medium">{t('sistema.notas.no_supe', { n: m.noSupe.length })}</p>
            <ul className="mt-1 list-disc pl-5 text-[12px] text-[var(--s-tenue)]">
              {m.cortado && <li>{t('sistema.notas.cortado')}</li>}
              {m.noSupe.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </div>
        )}
      </div>
    </details>
  )
}
function NotaLarga({ n, abrir, elegir, nombre }: { n: Nota; abrir: (e: Evidencia) => void; elegir: (id: string) => void; nombre: (id: string) => string }) {
  const t = useT()
  return (
    <li className="rounded-[6px] bg-[var(--s-lienzo)] p-3">
      <div className="flex items-start gap-2">
        <span aria-hidden className={cn('mt-[5px] inline-block size-2 shrink-0 rounded-full', n.nivel === 'riesgo' ? 'bg-[var(--s-riesgo)]' : n.nivel === 'aviso' ? 'bg-[var(--s-ambar)]' : 'bg-[var(--s-tenue)]')} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-[var(--s-tit)]">{n.titulo}</p>
          <p className="mt-0.5 text-[11px] text-[var(--s-tenue)]">
            <span className="sr-only">{t('sistema.notas.nivel')}: </span>{t(`sistema.nivel.${n.nivel}`)} · <span className="pz-mono">{t(`sistema.nota.${n.tipo}`)}</span>
            {n.origen === 'recomendado' && <> · {t('sistema.origen.recomendado')}</>}
          </p>
          <p className="mt-1.5 text-[12.5px] leading-[18px]">{n.detalle}</p>
          {!!n.componentes.length && (
            <p className="mt-1.5 flex flex-wrap gap-1">
              {n.componentes.map((id) => <button key={id} type="button" onClick={() => elegir(id)} className="h-[20px] cursor-pointer rounded-[3px] bg-[var(--s-chip)] px-1.5 text-[11px] hover:bg-[var(--s-chip-h)]">{nombre(id)}</button>)}
            </p>
          )}
          {!!n.evidencia.length && <div className="-mx-1.5 mt-1">{n.evidencia.slice(0, 3).map((e, i) => <EnlaceEvidencia key={i} e={e} abrir={abrir} />)}</div>}
        </div>
      </div>
    </li>
  )
}

/** Cuando el código usa una nube o hay una cuenta sin conectar: puede haber servicios hechos a mano en su consola. */
export function AvisoConsola({ m, agregar }: { m: Arquitectura; agregar: () => void }) {
  const t = useT()
  const notas = m.notas.filter((n) => n.tipo === 'consola')
  const sinConectar = m.fuentes.filter((f) => f.estado === 'sin-conectar' || f.estado === 'error')
  if (!notas.length && !sinConectar.length) return null
  const nombres = [...new Set(sinConectar.map((f) => f.nombre))]
  return (
    <div role="note" className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-[color-mix(in_srgb,var(--s-ambar)_12%,var(--s-panel))] px-5 py-2.5" data-testid="sistema-consola">
      <p className="min-w-[260px] flex-1 text-[12.5px] leading-[18px]">
        <b className="font-medium text-[var(--s-tit)]">{notas[0]?.titulo ?? t('sistema.consola.titulo')}</b>{' '}
        <span className="text-[var(--s-tx)]">{nombres.length ? t('sistema.consola.cuentas', { cuentas: nombres.join(', ') }) : notas[0]?.detalle ?? ''}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <Link to="/conectar" className={BOTON_FUERTE}>{t('sistema.consola.conectar')}</Link>
        <button type="button" className={BOTON} onClick={agregar}>{t('sistema.consola.agregar')}</button>
      </div>
    </div>
  )
}

const TIPOS: TipoComponente[] = ['base', 'archivos', 'cola', 'cache', 'busqueda', 'funcion', 'worker', 'cron', 'api', 'web', 'cdn', 'dns', 'proxy', 'correo', 'sms', 'pagos', 'ia', 'auth', 'mapas', 'analitica', 'errores', 'logs', 'metricas', 'nube', 'tercero']
const PROVEEDORES = ['AWS', 'Vercel', 'Railway', 'Render', 'Supabase', 'Firebase', 'Cloudflare', 'Netlify', 'Google Cloud', 'Azure', 'DigitalOcean', 'Fly.io', 'Heroku']

/** «Agregar algo que configuré a mano»: proveedor, servicio, qué es, con qué se conecta y región. */
export function FormAgregar({ m, guardar, cerrar }: { m: Arquitectura; guardar: (e: ElementoPersona) => Promise<void>; cerrar: () => void }) {
  const t = useT()
  const [proveedor, setProveedor] = useState('')
  const [servicio, setServicio] = useState('')
  const [tipo, setTipo] = useState<TipoComponente>('base')
  const [conecta, setConecta] = useState<string[]>([])
  const [region, setRegion] = useState('')
  const [nota, setNota] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const posibles = [...m.componentes].sort((a, b) => (a.nombre < b.nombre ? -1 : 1))
  const listo = proveedor.trim() && servicio.trim()
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!listo) return
    setEnviando(true)
    setError('')
    try {
      await guardar({ nombre: servicio.trim(), tipo, proveedor: proveedor.trim(), servicio: servicio.trim(), conectaCon: conecta, ...(region.trim() ? { region: region.trim() } : {}), ...(nota.trim() ? { nota: nota.trim() } : {}) })
    } catch (x) {
      setError(textoDe(x))
    } finally {
      setEnviando(false)
    }
  }
  const campo = 'h-[28px] w-full rounded-[4px] bg-[var(--s-chip)] px-2 text-[12.5px] text-[var(--s-tx)] outline-none placeholder:text-[var(--s-tenue)]'
  return (
    <form onSubmit={enviar} className="flex flex-col gap-3" data-testid="sistema-agregar">
      <p className="text-[12.5px] text-[var(--s-tenue)]">{t('sistema.agregar.explica')}</p>
      <label className="block">
        <span className="mb-1 block text-[12px]">{t('sistema.agregar.proveedor')}</span>
        <input className={campo} list="pz-sis-proveedores" value={proveedor} onChange={(e) => setProveedor(e.target.value)} placeholder="AWS" required />
        <datalist id="pz-sis-proveedores">{PROVEEDORES.map((p) => <option key={p} value={p} />)}</datalist>
      </label>
      <label className="block">
        <span className="mb-1 block text-[12px]">{t('sistema.agregar.servicio')}</span>
        <input className={campo} value={servicio} onChange={(e) => setServicio(e.target.value)} placeholder={t('sistema.agregar.servicio_ej')} required />
      </label>
      <label className="block">
        <span className="mb-1 block text-[12px]">{t('sistema.agregar.tipo')}</span>
        <select className={campo} value={tipo} onChange={(e) => setTipo(e.target.value as TipoComponente)}>
          {TIPOS.map((x) => <option key={x} value={x}>{nombreTipo(x)}</option>)}
        </select>
      </label>
      <fieldset>
        <legend className="mb-1 text-[12px]">{t('sistema.agregar.conecta')}</legend>
        <div className="max-h-[150px] overflow-y-auto rounded-[4px] bg-[var(--s-lienzo)] p-1">
          {posibles.map((c: Componente) => (
            <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-[3px] px-1.5 py-0.5 text-[12.5px] hover:bg-[var(--s-chip)]">
              <input type="checkbox" checked={conecta.includes(c.id)} onChange={(e) => setConecta((xs) => (e.target.checked ? [...xs, c.id] : xs.filter((x) => x !== c.id)))} />
              {c.nombre}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="mb-1 block text-[12px]">{t('sistema.agregar.region')}</span>
        <input className={campo} value={region} onChange={(e) => setRegion(e.target.value)} placeholder="us-east-1" />
      </label>
      <label className="block">
        <span className="mb-1 block text-[12px]">{t('sistema.agregar.nota')}</span>
        <input className={campo} value={nota} onChange={(e) => setNota(e.target.value)} />
      </label>
      {error && <p role="alert" className="text-[12px] text-[var(--s-riesgo)]">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className={BOTON_FUERTE} disabled={!listo || enviando}>{enviando ? t('sistema.agregar.guardando') : t('sistema.agregar.guardar')}</button>
        <button type="button" className={BOTON} onClick={cerrar}>{t('sistema.agregar.cancelar')}</button>
      </div>
      <p className="text-[11px] text-[var(--s-tenue)]">{t('sistema.agregar.donde')}</p>
    </form>
  )
}
