/**
 * Pestaña 3, «Ataque en vivo»: los KPI del ataque (intentos, frenados, entraron, tiempo, gasto) y la rejilla de 24
 * celdas por agente. Mientras corre se pregunta cada 2 s por GET /apps/:id/ciber/ataque; al terminar se deja de
 * preguntar y se dice cómo terminó. Sin ataque, un aviso simple; si el motor falla, su error.
 */
import { useCallback, useEffect, useState } from 'react'
import { Dicho, Espera } from '@/components/piezas-ui'
import { cn } from '@/lib/cn'
import { locale, useT } from '@/lib/idioma'
import { pedir, textoDe, type Resumen } from '@/lib/taller'
import type { PestanaCiber } from './CiberseguridadPage'
import { BOTON_AZUL, BOTON_GRIS, BOTON_ROJO, Encabezado, Falla, KPI_GRID, Vacio } from './comunes'
import { celdas24, dinero, enMarcha, mmsS, numero, type Celda } from './formato'
import type { ResumenAtaque } from './tipos'
import { nombreAtacante } from './opciones'

const TONO_KPI = {
  total: 'text-foreground',
  ok: 'text-[#23794a] dark:text-[#86cf9a]',
  mal: 'text-[#b3261e] dark:text-[#f0857c]',
} as const

const COLOR_CELDA: Record<Celda, string> = {
  frenado: 'bg-[#3f7a52]',
  entro: 'bg-[#f0857c]',
  pendiente: 'bg-[var(--boton-gris)]',
}

function Kpi({ n, texto, tono }: { n: string; texto: string; tono: keyof typeof TONO_KPI }) {
  return (
    <div className="rounded-[10px] bg-card p-4">
      <div className={cn('text-2xl leading-tight font-bold whitespace-nowrap tabular-nums', TONO_KPI[tono])}>{n}</div>
      <div className="text-muted-foreground">{texto}</div>
    </div>
  )
}

function Agente({ a, t }: { a: ResumenAtaque['agentes'][number]; t: ReturnType<typeof useT> }) {
  return (
    <li className="flex min-w-0 flex-col gap-2.5 rounded-[10px] bg-card p-4">
      <div className="flex justify-between gap-2">
        <strong>{nombreAtacante(t, a.nombre)}</strong>
        <span className={cn('text-sm', a.estado === 'atacando' ? 'text-enlace' : 'text-muted-foreground')}>{t(`pantalla-ciber.envivo.estado.${a.estado}`)}</span>
      </div>
      <div aria-hidden className="grid gap-[3px] [grid-template-columns:repeat(24,minmax(0,1fr))]">
        {celdas24(a.celdas).map((c, i) => (
          <span key={i} className={cn('h-3 rounded-[2px]', COLOR_CELDA[c])} />
        ))}
      </div>
      <div className="flex-1 text-sm break-words text-muted-foreground">{a.ahora}</div>
      <div className="text-sm">
        <span className={TONO_KPI.ok}>{t('pantalla-ciber.envivo.frenados', { n: a.frenados })}</span>
        {a.entraron > 0 && (
          <>
            {' · '}
            <strong className={TONO_KPI.mal}>{t('pantalla-ciber.envivo.entraron', { n: a.entraron })}</strong>
          </>
        )}
      </div>
    </li>
  )
}

export function EnVivo({ a, alIr }: { a: Resumen; alIr: (p: PestanaCiber) => void }) {
  const t = useT()
  // undefined: todavía no se sabe; null: no hay ningún ataque
  const [x, ponerAtaque] = useState<ResumenAtaque | null | undefined>(undefined)
  const [error, ponerError] = useState('')
  const [parando, poniendoParar] = useState(false)
  const ver = useCallback(
    () => pedir<{ ataque: ResumenAtaque | null }>(`/apps/${a.id}/ciber/ataque`).then((r) => (ponerAtaque(r.ataque), ponerError('')), (e) => ponerError(textoDe(e))),
    [a.id],
  )
  useEffect(() => void ver(), [ver])
  // solo mientras corre se vuelve a preguntar
  const corriendo = enMarcha(x)
  useEffect(() => {
    if (!corriendo) return
    const reloj = setInterval(() => void ver(), 2000)
    return () => clearInterval(reloj)
  }, [ver, corriendo])

  if (x === undefined) return error ? <Falla error={error} otraVez={() => void ver()} /> : <Espera>{t('pantalla-ciber.comun.comprobando')}</Espera>
  if (x === null) return <Vacio titulo={t('pantalla-ciber.envivo.sin_ataque')} texto={t('pantalla-ciber.envivo.sin_ataque_d')} alPreparar={() => alIr('preparar')} />

  const parar = () => {
    if (!window.confirm(t('pantalla-ciber.envivo.detener_confirmar'))) return
    poniendoParar(true)
    pedir<{ ataque: ResumenAtaque }>(`/apps/${a.id}/ciber/parar`, {})
      .catch((e) => window.alert(textoDe(e)))
      .finally(() => (poniendoParar(false), void ver()))
  }
  const [titulo, bajada] =
    x.estado === 'corriendo'
      ? [t(`pantalla-ciber.envivo.titulo.${x.plan.destino}`, { n: x.plan.agentes }), t('pantalla-ciber.envivo.bajada')]
      : x.estado === 'preparando'
        ? [t('pantalla-ciber.envivo.preparando'), t('pantalla-ciber.envivo.preparando_d')]
        : [t(`pantalla-ciber.envivo.fin.${x.estado}`), t(`pantalla-ciber.envivo.fin.${x.estado}_d`)]
  const tope = { tope: dinero(x.limite.gastoUsd, locale()) }

  return (
    <>
      <Encabezado titulo={titulo} bajada={bajada}>
        {corriendo && (
          <button type="button" disabled={parando} onClick={parar} className={BOTON_ROJO}>
            {t('pantalla-ciber.envivo.detener')}
          </button>
        )}
        {x.estado === 'sin_ia' ? (
          <button type="button" onClick={() => alIr('preparar')} className={BOTON_AZUL}>{t('pantalla-ciber.pasos.preparar')}</button>
        ) : (
          <button type="button" onClick={() => alIr('informe')} className={corriendo ? BOTON_GRIS : BOTON_AZUL}>{t('pantalla-ciber.envivo.ver_informe')}</button>
        )}
      </Encabezado>

      {error && (
        <div className="mb-4">
          <Dicho tono="aviso" titulo={t('pantalla-ciber.envivo.sin_respuesta')} der={<button type="button" onClick={() => void ver()} className={BOTON_GRIS}>{t('pantalla-mi-3.comun.reintentar')}</button>}>
            {error}
          </Dicho>
        </div>
      )}

      {/* si no se pudo preparar no hubo intentos: no hay cifras que mostrar */}
      {x.estado !== 'sin_ia' && (
        <>
          <div className={cn(KPI_GRID, 'mb-4')}>
            <Kpi n={numero(x.intentos, locale())} texto={t('pantalla-ciber.envivo.kpi.intentos')} tono="total" />
            <Kpi n={numero(x.frenados, locale())} texto={t('pantalla-ciber.envivo.kpi.frenados')} tono="ok" />
            <Kpi n={numero(x.entraron, locale())} texto={t('pantalla-ciber.envivo.kpi.entraron')} tono={x.entraron ? 'mal' : 'total'} />
            <Kpi n={mmsS(x.transcurridoMin)} texto={t('pantalla-ciber.envivo.kpi.tiempo_nota', { n: x.limite.minutos })} tono="total" />
            <Kpi n={dinero(x.gastoUsdAprox, locale())} texto={t(x.gastoReal === true ? 'pantalla-ciber.envivo.kpi.gasto_nota' : 'pantalla-ciber.envivo.kpi.gasto_nota_aprox', tope)} tono="total" />
          </div>
          <ul className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
            {/* con 16 agentes hay dos de cada nombre: la clave es su lugar */}
            {x.agentes.map((ag, i) => (
              <Agente key={i} a={ag} t={t} />
            ))}
          </ul>
        </>
      )}
    </>
  )
}
