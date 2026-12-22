/**
 * Pestaña 1, «Qué debe cumplir tu app»: los KPI, los 7 grupos de reglas generales (con el escudo verde o rojo) y las
 * propias del tipo de software. Los datos vienen de GET /apps/:id/ciber/reglas; si el motor falla, su error.
 */
import { useEffect } from 'react'
import { IconoTipoApp } from '@/components/IconoTipoApp'
import { Espera } from '@/components/piezas-ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { useDatos, type Resumen } from '@/lib/taller'
import type { PestanaCiber } from './CiberseguridadPage'
import { BOTON_AZUL, CabezaSe, Encabezado, Falla, KPI_GRID, SECCION } from './comunes'
import { Escudo, Palomita } from './dibujos'
import type { GrupoReglas, ResumenReglas } from './tipos'

/** Los números de los KPI: en oscuro, los del artefacto; en claro, con contraste AA. */
const TONO_KPI = {
  total: 'text-foreground',
  ok: 'text-[#23794a] dark:text-[#86cf9a]',
  mal: 'text-[#b3261e] dark:text-[#f0857c]',
  mano: 'text-[#9a6200] dark:text-[#e8be74]',
  na: 'text-muted-foreground',
} as const

const TONO_PUNTO: Record<string, string> = {
  ok: 'bg-[#2b8a4b] dark:bg-[#86cf9a]',
  mal: 'bg-[#b3261e] dark:bg-[#f0857c]',
  mano: 'bg-[#9a6200] dark:bg-[#e8be74]',
  na: 'bg-muted-foreground',
}

function Kpi({ n, texto, tono }: { n: number; texto: string; tono: keyof typeof TONO_KPI }) {
  return (
    <div className="rounded-[10px] bg-card px-5 py-4">
      <div className={cn('text-[34px] leading-[1.1] font-bold tabular-nums', TONO_KPI[tono])}>{n}</div>
      <div className="text-muted-foreground">{texto}</div>
    </div>
  )
}

function Grupo({ g, t }: { g: GrupoReglas; t: ReturnType<typeof useT> }) {
  return (
    <li className="flex min-h-[58px] items-center gap-3.5 py-1.5">
      <Escudo tono={g.estado === 'ok' ? 'ok' : 'mal'} />
      <div className="min-w-0 flex-1">
        <div className="font-semibold">
          {g.nombre}
          {g.propuesta && <span className="pl-1.5 text-[13px] font-medium text-enlace">{t('pantalla-ciber.reglas.grupo.propuesta')}</span>}
        </div>
        <div className="text-sm text-muted-foreground">{g.resumen}</div>
      </div>
      <div className="shrink-0 text-right text-sm">
        <div>{t('pantalla-ciber.reglas.nota_reglas', { n: g.reglas })}</div>
        <div className={g.fallan ? TONO_KPI.mal : TONO_KPI.ok}>
          {g.fallan ? t('pantalla-ciber.reglas.grupo.falla', { n: g.fallan }) : t('pantalla-ciber.reglas.grupo.sin_fallas')}
        </div>
      </div>
    </li>
  )
}

export function Reglas({ a, alIr }: { a: Resumen; alIr: (p: PestanaCiber) => void }) {
  const t = useT()
  const d = useDatos<ResumenReglas>(`/apps/${a.id}/ciber/reglas`)

  // mientras corren las sondas (comprobando), se vuelve a preguntar cada 2 s
  const comprobando = !!d.datos?.comprobando
  useEffect(() => {
    if (!comprobando) return
    const reloj = setInterval(() => d.otraVez(), 2000)
    return () => clearInterval(reloj)
  }, [comprobando, d.otraVez])

  if (d.error) return <Falla error={d.error} otraVez={d.otraVez} />
  if (!d.datos) return <Espera>{t('pantalla-ciber.comun.comprobando')}</Espera>
  const datos = d.datos

  return (
    <>
      <Encabezado titulo={t('pantalla-ciber.reglas.titulo')} bajada={t('pantalla-ciber.reglas.bajada')}>
        <button type="button" onClick={() => alIr('preparar')} className={BOTON_AZUL}>{t('pantalla-ciber.pasos.preparar')}</button>
      </Encabezado>

      {comprobando && <p role="status" className="mb-4 text-muted-foreground">{t('pantalla-ciber.reglas.comprobando')}</p>}

      {datos.nombreTipo && (
        <p className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
          {t('pantalla-ciber.reglas.tipo_software')}:
          <span className="inline-flex items-center gap-2">
            <IconoTipoApp tipo={datos.tipo ?? 'otra'} tamano={24} />
            <strong className="font-semibold text-foreground">{datos.nombreTipo}</strong>
          </span>
        </p>
      )}

      <div className={cn(KPI_GRID, 'mb-4')}>
        <Kpi n={datos.total} texto={t('pantalla-ciber.reglas.kpi.total')} tono="total" />
        <Kpi n={datos.ok} texto={t('pantalla-ciber.reglas.kpi.ok')} tono="ok" />
        <Kpi n={datos.mal} texto={t('pantalla-ciber.reglas.kpi.mal')} tono="mal" />
        <Kpi n={datos.mano} texto={t('pantalla-ciber.reglas.kpi.mano')} tono="mano" />
        <Kpi n={datos.na} texto={t('pantalla-ciber.reglas.kpi.na')} tono="na" />
      </div>

      <div className="flex flex-wrap items-stretch gap-4">
        {/* columna izquierda: los grupos generales */}
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-4">
          <section className={cn(SECCION, 'flex-1')}>
            <CabezaSe titulo={t('pantalla-ciber.reglas.generales.titulo')} nota={t('pantalla-ciber.reglas.nota_reglas', { n: datos.grupos.reduce((s, g) => s + g.reglas, 0) })} />
            <ul className="flex flex-col">
              {datos.grupos.map((g) => (
                <Grupo key={g.nombre} g={g} t={t} />
              ))}
            </ul>
          </section>
        </div>

        {/* columna derecha: las propias del tipo y cómo se comprueban */}
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4">
          {datos.nombreTipo && datos.propias.length > 0 && (
            <section className={SECCION}>
              <CabezaSe titulo={t('pantalla-ciber.reglas.propias.titulo', { nombre: datos.nombreTipo })} nota={t('pantalla-ciber.reglas.nota_reglas', { n: datos.propiasTotal })} />
              <ul className="flex flex-col gap-3.5">
                {datos.propias.map((r, i) => (
                  <li key={i} className="flex gap-3">
                    <span aria-hidden className={cn('mt-[7px] size-2.5 shrink-0 rounded-[5px]', TONO_PUNTO[r.tono] ?? TONO_PUNTO.na)} />
                    <div className="min-w-0">
                      <div className="font-medium">{r.regla}</div>
                      <div className="text-sm text-muted-foreground">{t('pantalla-ciber.reglas.propias.prueba', { prueba: r.prueba })}</div>
                    </div>
                  </li>
                ))}
              </ul>
              {datos.propias.length < datos.propiasTotal && (
                <p className="mt-[18px] text-muted-foreground">{t('pantalla-ciber.reglas.propias.ver_n', { vistas: datos.propias.length, n: datos.propiasTotal })}</p>
              )}
            </section>
          )}
          <section className={cn(SECCION, 'flex-1')}>
            <CabezaSe titulo={t('pantalla-ciber.reglas.como.titulo')} />
            <ul className="flex flex-col gap-2.5">
              {(['como1', 'como2', 'como3'] as const).map((k) => (
                <li key={k} className="flex gap-3">
                  <Palomita />
                  <div>
                    <strong>{t(`pantalla-ciber.reglas.como.${k}`)}</strong>
                    <div className="text-sm text-muted-foreground">{t(`pantalla-ciber.reglas.como.${k}_d`)}</div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  )
}
