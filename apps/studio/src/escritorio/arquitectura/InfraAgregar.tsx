/**
 * «Agregar algo que configuré a mano»: para lo que la persona armó en la consola de AWS, Vercel, Railway… y no está en
 * el repo. Se guarda en .puzel/arquitectura.json (POST /apps/:id/arquitectura { accion: 'agregar' }) y aparece con la
 * etiqueta «lo agregaste tú»; su costo se muestra como «lo que indicaste», sin estimar nada.
 */
import { useState, type FormEvent, type InputHTMLAttributes } from 'react'
import X from 'lucide-react/icons/x'
import { useT } from '@/lib/idioma'
import { BOTON, BOTON_FUERTE, Rotulo } from './InfraPiezas'
import type { Arquitectura, ElementoPersona, TipoComponente } from './infra-tipos'

const TIPOS: TipoComponente[] = ['cdn', 'dns', 'proxy', 'web', 'api', 'funcion', 'worker', 'cron', 'base', 'cache', 'archivos', 'cola', 'busqueda', 'auth', 'correo', 'ia', 'analitica', 'logs', 'metricas', 'errores', 'nube', 'tercero']
const CAMPO = 'h-7 w-full rounded bg-[var(--i-chip)] px-2 text-[13px] text-[var(--i-tx)] placeholder:text-[var(--i-tx3)]'

export function InfraAgregar({ m, cerrar, guardar, ocupado, ejemplo }: { m: Arquitectura; cerrar: () => void; guardar: (e: ElementoPersona) => void | Promise<void>; ocupado: boolean; ejemplo: boolean }) {
  const t = useT()
  const [f, setF] = useState({ nombre: '', tipo: 'nube' as TipoComponente, proveedor: '', servicio: '', region: '', costo: '', nota: '', conecta: '' })
  const poner = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const costo = f.costo.trim() ? Number(f.costo.replace(',', '.')) : undefined
  const valido = f.nombre.trim().length > 0 && (costo === undefined || (Number.isFinite(costo) && costo >= 0))
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!valido) return
    void guardar({
      nombre: f.nombre.trim().slice(0, 80), tipo: f.tipo,
      proveedor: f.proveedor.trim() || undefined, servicio: f.servicio.trim() || undefined, region: f.region.trim() || undefined,
      costoMes: costo, nota: f.nota.trim() || undefined, conectaCon: f.conecta ? [f.conecta] : undefined,
    })
  }
  const campo = (k: keyof typeof f, etiqueta: string, extra: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="flex flex-col gap-1">
      <Rotulo>{etiqueta}</Rotulo>
      <input value={f[k]} onChange={poner(k)} className={CAMPO} {...extra} />
    </label>
  )
  return (
    <aside aria-label={t('arquitectura-infra.agregar.titulo')} className="flex w-[380px] shrink-0 flex-col gap-3 overflow-y-auto bg-[var(--i-banda)] p-5" data-prueba="agregar">
      <div className="flex items-start gap-3">
        <h2 className="m-0 flex-1 text-[15px] font-semibold text-[var(--i-tx-f)]">{t('arquitectura-infra.agregar.titulo')}</h2>
        <button type="button" onClick={cerrar} aria-label={t('arquitectura-infra.detalle.cerrar')} className="grid size-7 cursor-pointer place-items-center rounded hover:bg-[var(--i-chip)]"><X aria-hidden className="size-4" /></button>
      </div>
      <p className="m-0 leading-relaxed text-[var(--i-tx2)]">{t('arquitectura-infra.agregar.explica')}</p>
      <form onSubmit={enviar} className="flex flex-col gap-3">
        {campo('nombre', t('arquitectura-infra.agregar.nombre'), { required: true, placeholder: t('arquitectura-infra.agregar.nombre_ej'), maxLength: 80 })}
        <label className="flex flex-col gap-1">
          <Rotulo>{t('arquitectura-infra.agregar.tipo')}</Rotulo>
          <select value={f.tipo} onChange={poner('tipo')} className={CAMPO}>
            {TIPOS.map((x) => <option key={x} value={x}>{t(`arquitectura-infra.tipo.${x}`)}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          {campo('proveedor', t('arquitectura-infra.agregar.proveedor'), { placeholder: 'AWS' })}
          {campo('servicio', t('arquitectura-infra.agregar.servicio'), { placeholder: 'CloudFront' })}
          {campo('region', t('arquitectura-infra.agregar.region'), { placeholder: 'us-east-1' })}
          {campo('costo', t('arquitectura-infra.agregar.costo'), { inputMode: 'decimal', placeholder: '0' })}
        </div>
        <label className="flex flex-col gap-1">
          <Rotulo>{t('arquitectura-infra.agregar.conecta')}</Rotulo>
          <select value={f.conecta} onChange={poner('conecta')} className={CAMPO}>
            <option value="">{t('arquitectura-infra.agregar.ninguna')}</option>
            {m.componentes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </label>
        {campo('nota', t('arquitectura-infra.agregar.nota'))}
        <p className="m-0 text-[12px] text-[var(--i-tx3)]">{t('arquitectura-infra.agregar.costo_nota')}</p>
        <div className="flex gap-2">
          <button type="submit" className={BOTON_FUERTE} disabled={!valido || ocupado || ejemplo}>{ocupado ? t('arquitectura-infra.agregar.guardando') : t('arquitectura-infra.agregar.guardar')}</button>
          <button type="button" className={BOTON} onClick={cerrar}>{t('arquitectura-infra.agregar.cancelar')}</button>
        </div>
      </form>
    </aside>
  )
}
