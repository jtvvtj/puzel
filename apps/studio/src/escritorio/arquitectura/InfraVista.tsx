/**
 * «Arquitectura · Infraestructura»: dónde corre cada parte de la app y cuánto cuesta, en dos formas («Tabla | Mapa
 * global»). Se arma con el modelo del motor (GET /apps/:id/arquitectura, docs/arquitectura/contrato.md): lo que declara
 * el repo se muestra tal cual con su evidencia; si no declara nada, el plan recomendado por Puzel, dicho así. Lo leído
 * en la cuenta de la persona y lo que agregó a mano se marca con su origen, y si hay señales de nube sin detalle se avisa
 * que puede haber cosas configuradas a mano en la consola.
 *
 * La monta el contenedor de «Arquitectura»: `<InfraVista app={{ id, nombre }} />` o, si ya pidió el
 * modelo, `<InfraVista app={…} modelo={m} alCambiar={setM} />`.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useT } from '@/lib/idioma'
import { pedir, textoDe, useDatos } from '@/lib/taller'
import { avisosCuenta, cifras, fechaCorta, notasConsola } from './infra-modelo'
import { EJEMPLOS } from './infra-ejemplos'
import { InfraAgregar } from './InfraAgregar'
import { InfraDetalle } from './InfraDetalle'
import { InfraMapa } from './InfraMapa'
import { BOTON, BOTON_FUERTE, CSS_INFRA } from './InfraPiezas'
import { Cifras, InfraTabla } from './InfraTabla'
import type { Arquitectura, ElementoPersona, ProveedorCuenta } from './infra-tipos'

export type FormaInfra = 'tabla' | 'mapa'
const CLAVE_FORMA = 'puzel-infra-forma'
const CLAVE_PAIS = 'puzel-infra-pais'
const leer = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch {} }
/** El país por la región del idioma del sistema (es-CL → CL), como en la Tienda. */
const paisDelSistema = () => {
  for (const l of typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language])) {
    const r = /^[a-z]{2,3}[-_]([A-Za-z]{2})\b/.exec(l)?.[1]
    if (r) return r.toUpperCase()
  }
  return ''
}

export function InfraVista({ app, modelo, alCambiar, forma: formaInicial }: { app: { id: string; nombre?: string }; modelo?: Arquitectura | null; alCambiar?: (m: Arquitectura) => void; forma?: FormaInfra }) {
  const t = useT()
  const propio = useDatos<Arquitectura>(modelo === undefined ? `/apps/${app.id}/arquitectura` : null)
  const [local, setLocal] = useState<Arquitectura | null>(null)
  const [ejemplo, setEjemplo] = useState<string | null>(null)
  useEffect(() => setLocal(null), [modelo, propio.datos])
  const m = ejemplo ? EJEMPLOS[ejemplo]! : (local ?? modelo ?? propio.datos)
  if (!m) {
    if (propio.error) {
      return (
        <div className="pz-infra flex flex-col items-start gap-3 bg-[var(--i-fondo)] p-6">
          <style>{CSS_INFRA}</style>
          <p className="m-0 text-[var(--i-tx)]">{propio.error}</p>
          <div className="flex gap-2">
            <button type="button" className={BOTON_FUERTE} onClick={propio.otraVez}>{t('arquitectura-infra.intentar')}</button>
            {import.meta.env.DEV && <button type="button" className={BOTON} onClick={() => setEjemplo('tienda')}>{t('arquitectura-infra.ejemplo.ver')}</button>}
          </div>
        </div>
      )
    }
    return <p role="status" className="p-6 text-[var(--i-tx2)]"><style>{CSS_INFRA}</style>{t('arquitectura-infra.leyendo')}</p>
  }
  const cambiar = (n: Arquitectura) => (setLocal(n), alCambiar?.(n))
  return <Vista m={m} cambiar={cambiar} ejemplo={ejemplo} setEjemplo={setEjemplo} formaInicial={formaInicial} />
}

function Vista({ m, cambiar, ejemplo, setEjemplo, formaInicial }: { m: Arquitectura; cambiar: (m: Arquitectura) => void; ejemplo: string | null; setEjemplo: (x: string | null) => void; formaInicial?: FormaInfra }) {
  const t = useT()
  const [forma, setFormaE] = useState<FormaInfra>(() => formaInicial ?? (leer(CLAVE_FORMA) === 'mapa' ? 'mapa' : 'tabla'))
  const setForma = (f: FormaInfra) => (setFormaE(f), guardar(CLAVE_FORMA, f))
  const [pais, setPaisE] = useState(() => leer(CLAVE_PAIS) || paisDelSistema() || 'CL')
  const setPais = (p: string) => (setPaisE(p), guardar(CLAVE_PAIS, p))
  const [elegida, setElegida] = useState<string | null>(null)
  const [agregando, setAgregando] = useState(false)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [error, setError] = useState('')
  const accion = useCallback(async (clave: string, cuerpo: object): Promise<boolean> => {
    if (ejemplo) return false
    setOcupado(clave)
    setError('')
    try {
      cambiar(await pedir<Arquitectura>(`/apps/${m.app.id}/arquitectura`, cuerpo))
      return true
    } catch (e) {
      setError(textoDe(e))
      return false
    } finally {
      setOcupado(null)
    }
  }, [cambiar, ejemplo, m.app.id])
  const leerCuenta = (p: ProveedorCuenta) => void accion(`leer:${p}`, { accion: 'descubrir', proveedor: p, permiso: true })
  const agregar = async (el: ElementoPersona) => { if (await accion('agregar', { accion: 'agregar', elemento: el })) setAgregando(false) } // si falla, no se pierde lo escrito
  const quitar = (id: string) => void accion('quitar', { accion: 'quitar', id }).then(() => setElegida(null))

  const total = cifras(m).find((c) => c.id === 'publicar')
  const avisos = avisosCuenta(m)
  const consola = notasConsola(m)
  const sinFuente = consola.filter((n) => !avisos.some((a) => n.componentes.some((id) => m.componentes.find((c) => c.id === id)?.proveedor?.id === a.f.proveedor)))
  const decl = m.despliegue.declarado

  return (
    <div className="pz-infra flex h-full min-h-0 flex-col bg-[var(--i-fondo)]" data-forma={forma}>
      <style>{CSS_INFRA}</style>
      {/* subtítulo y «Tabla | Mapa global» */}
      <div className="flex min-h-12 flex-none flex-wrap items-center gap-x-3.5 gap-y-2 px-5 py-2">
        <span className="text-[var(--i-tx2)]">{t('arquitectura-infra.subtitulo')}</span>
        {forma === 'mapa' && total && <span className="pz-mono text-[12px] text-[var(--i-tx2)]">{t('arquitectura-infra.mapa.total', { cifra: total.cifra })}</span>}
        <div role="tablist" aria-label={t('arquitectura-infra.forma.como_verla')} className="ml-auto flex gap-[2px] rounded-[5px] bg-[var(--i-seg)] p-[2px]">
          {(['tabla', 'mapa'] as const).map((f) => (
            <button key={f} type="button" role="tab" aria-selected={forma === f} onClick={() => setForma(f)} className={forma === f ? 'h-[26px] cursor-pointer rounded px-3 text-[12px] bg-[var(--i-seg-on)] text-[var(--i-tx-f)]' : 'h-[26px] cursor-pointer rounded px-3 text-[12px] text-[var(--i-tx2)] hover:text-[var(--i-tx-f)]'}>
              {t(`arquitectura-infra.forma.${f}`)}
            </button>
          ))}
        </div>
      </div>

      {ejemplo && (
        <div className="flex flex-none flex-wrap items-center gap-3 bg-[var(--i-ambar-bg)] px-5 py-2 text-[var(--i-tx)]" role="note">
          <span>{t('arquitectura-infra.ejemplo.aviso')}</span>
          {Object.keys(EJEMPLOS).map((k) => <button key={k} type="button" aria-pressed={ejemplo === k} className={BOTON} onClick={() => setEjemplo(k)}>{EJEMPLOS[k]!.app.nombre}</button>)}
          <button type="button" className={BOTON} onClick={() => setEjemplo(null)}>{t('arquitectura-infra.ejemplo.salir')}</button>
        </div>
      )}

      {/* cómo se publica: lo que declara el repo, o el plan recomendado */}
      <div className="flex flex-none flex-wrap items-center gap-x-3 gap-y-1 bg-[var(--i-banda)] px-5 py-2" data-prueba="plan">
        {m.despliegue.origen === 'config' && decl.length ? (
          <>
            <span className="text-[var(--i-tx)]">{t('arquitectura-infra.plan.declarado')}</span>
            {decl.map((d) => <span key={d.archivo} className="pz-mono rounded bg-[var(--i-chip)] px-1.5 text-[12px] text-[var(--i-tx)]" title={`${d.resumen}${d.evidencia[0] ? ` · ${d.evidencia[0].archivo}:${d.evidencia[0].linea}` : ''}`}>{d.archivo}</span>)}
            <span className="text-[12px] text-[var(--i-tx3)]">{decl.map((d) => d.resumen).join(' · ')}</span>
          </>
        ) : (
          <>
            <span className="text-[var(--i-tx)]">{t('arquitectura-infra.plan.recomendado')}</span>
            {m.despliegue.receta && <span className="text-[12px] text-[var(--i-tx3)]">{m.despliegue.receta.nombre}</span>}
          </>
        )}
        {!avisos.some((a) => a.tipo !== 'leida') && !sinFuente.length && (
          <button type="button" className="ml-auto cursor-pointer text-[12px] text-[var(--i-acento)] hover:underline" onClick={() => setAgregando(true)}>{t('arquitectura-infra.cuenta.agregar')}</button>
        )}
      </div>

      {/* cuentas leídas y posibles servicios configurados a mano */}
      {avisos.map(({ f, tipo }) => (
        <div key={f.proveedor} className="flex flex-none flex-wrap items-center gap-x-3 gap-y-1.5 px-5 py-2" style={{ background: tipo === 'leida' ? 'var(--i-banda)' : 'var(--i-ambar-bg)' }} data-aviso={`${f.proveedor}:${tipo}`}>
          <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: tipo === 'leida' ? 'var(--i-verde)' : 'var(--i-ambar)' }} />
          <span className="text-[var(--i-tx)]">
            {tipo === 'leida' ? t('arquitectura-infra.cuenta.leida', { proveedor: f.nombre, fecha: f.fecha ? fechaCorta(f.fecha) : '—', n: f.recursos ?? 0 })
              : tipo === 'error' ? t('arquitectura-infra.cuenta.error', { proveedor: f.nombre, error: f.error ?? '' })
              : tipo === 'sin-adaptador' ? t('arquitectura-infra.cuenta.sin_adaptador', { proveedor: f.nombre })
              : t('arquitectura-infra.cuenta.a_mano', { proveedor: f.nombre })}
          </span>
          {tipo !== 'leida' && f.señales.length > 0 && <span className="pz-mono truncate text-[12px] text-[var(--i-tx3)]" title={f.señales.map((s) => `${s.archivo}:${s.linea} ${s.extracto}`).join('\n')}>{f.señales.slice(0, 2).map((s) => `${s.archivo}:${s.linea}`).join(' · ')}</span>}
          <span className="ml-auto flex flex-wrap gap-2">
            {tipo === 'leida' || tipo === 'leer' || tipo === 'error' ? (
              <button type="button" className={tipo === 'leida' ? BOTON : BOTON_FUERTE} disabled={!!ocupado || !!ejemplo} onClick={() => leerCuenta(f.proveedor)}>
                {ocupado === `leer:${f.proveedor}` ? t('arquitectura-infra.cuenta.leyendo') : tipo === 'leida' ? t('arquitectura-infra.cuenta.volver_a_leer') : t('arquitectura-infra.cuenta.leer')}
              </button>
            ) : tipo === 'conectar' ? (
              <Link to="/conectar" className={BOTON_FUERTE}>{t('arquitectura-infra.cuenta.conectar')}</Link>
            ) : null}
            {tipo !== 'leida' && <button type="button" className={BOTON} onClick={() => setAgregando(true)}>{t('arquitectura-infra.cuenta.agregar')}</button>}
          </span>
        </div>
      ))}
      {sinFuente.map((n) => (
        <div key={n.id} className="flex flex-none flex-wrap items-center gap-x-3 gap-y-1.5 bg-[var(--i-ambar-bg)] px-5 py-2" data-aviso={`nota:${n.id}`}>
          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--i-ambar)]" />
          <span className="text-[var(--i-tx)]"><b className="font-medium">{n.titulo}.</b> {n.detalle}</span>
          <span className="ml-auto flex gap-2">
            <Link to="/conectar" className={BOTON_FUERTE}>{t('arquitectura-infra.cuenta.conectar')}</Link>
            <button type="button" className={BOTON} onClick={() => setAgregando(true)}>{t('arquitectura-infra.cuenta.agregar')}</button>
          </span>
        </div>
      ))}
      {error && <p role="alert" className="m-0 flex-none bg-[var(--i-ambar-bg)] px-5 py-2 text-[var(--i-tx)]">{error}</p>}

      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          {forma === 'tabla' ? (
            <>
              <div className="flex-none pt-2"><Cifras m={m} /></div>
              <div className="min-h-0 flex-1 overflow-auto"><InfraTabla m={m} elegida={elegida} elegir={setElegida} /></div>
            </>
          ) : (
            <InfraMapa m={m} elegida={elegida} elegir={setElegida} pais={pais} setPais={setPais} />
          )}
        </div>
        {agregando ? (
          <InfraAgregar m={m} cerrar={() => setAgregando(false)} guardar={agregar} ocupado={ocupado === 'agregar'} ejemplo={!!ejemplo} />
        ) : elegida ? (
          <InfraDetalle m={m} id={elegida} cerrar={() => setElegida(null)} quitar={ejemplo ? undefined : quitar} ejemplo={!!ejemplo} />
        ) : null}
      </div>
    </div>
  )
}
