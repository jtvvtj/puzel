/**
 * Pestaña 4, el informe del ataque: los hallazgos con su severidad, su estado y su evidencia (y los botones para
 * arreglarlos, descartarlos o repetir las pruebas sin IA), al lado qué resistió cada agente y lo que no se probó.
 * Los datos vienen de GET /apps/:id/ciber/informe.
 */
import { useCallback, useEffect, useState } from 'react'
import { Dicho, Espera, Etiqueta } from '@/components/piezas-ui'
import { btn } from '@/components/ui'
import { cn } from '@/lib/cn'
import { locale, useT } from '@/lib/idioma'
import { pedir, textoDe, type Resumen } from '@/lib/taller'
import type { PestanaCiber } from './CiberseguridadPage'
import { BOTON_AZUL, BOTON_GRIS, CabezaSe, Encabezado, Falla, SECCION, SEVERIDAD, Vacio } from './comunes'
import { Escudo, Palomita } from './dibujos'
import { enMarcha, numero, repartir } from './formato'
import type { Hallazgo, Informe as InformeT, ResumenAtaque } from './tipos'
import { nombreAtacante } from './opciones'

const VERDE = 'text-[#23794a] dark:text-[#86cf9a]'
const ROJO = 'text-[#b3261e] dark:text-[#f0857c]'

function TarjetaHallazgo({ h, t, alArreglar, alDescartar, ocupado }: { h: Hallazgo; t: ReturnType<typeof useT>; alArreglar: (h: Hallazgo) => void; alDescartar: (h: Hallazgo) => void; ocupado: boolean }) {
  const cerrado = h.estado === 'arreglado' || h.estado === 'verificado'
  return (
    <li data-hallazgo={h.n} data-estado={h.estado} className={cn('flex flex-wrap items-center gap-x-6 gap-y-3.5 rounded-[10px] bg-card px-5 py-[18px]', h.estado === 'descartado' && 'opacity-60')}>
      <div className="min-w-0 flex-[1_1_380px]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <span className={cn('rounded-md px-2.5 py-0.5 text-sm font-semibold', SEVERIDAD[h.severidad])}>{t(`pantalla-ciber.informe.severidad.${h.severidad}`)}</span>
          <strong className="min-w-0 text-base break-words">{h.titulo}</strong>
          <Etiqueta>{cerrado ? <span className={VERDE}>{t(`pantalla-ciber.informe.estado.${h.estado}`)}</span> : t(`pantalla-ciber.informe.estado.${h.estado}`)}</Etiqueta>
        </div>
        <p className="my-2">{h.que}</p>
        <div className="font-mono text-[13px] break-all text-muted-foreground">{h.evidencia}</div>
        {h.repetible === false && h.estado === 'nuevo' && <p className="mt-2 text-[#9a6200] dark:text-[#e8be74]">{t('pantalla-ciber.informe.persona')}</p>}
        {h.arreglo && h.estado === 'nuevo' && (
          <p className="mt-2 text-muted-foreground">
            <span className={VERDE}>{t('pantalla-ciber.informe.arreglo')}</span> {h.arreglo}
          </p>
        )}
      </div>
      {h.estado === 'nuevo' && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={ocupado} onClick={() => alDescartar(h)} className={btn({ variant: 'ghost', size: 'md' })}>
            {t('pantalla-ciber.informe.boton.descartar')}
          </button>
          <button type="button" disabled={ocupado} onClick={() => alArreglar(h)} className={BOTON_AZUL}>
            {t('pantalla-ciber.informe.boton.arreglar')}
          </button>
        </div>
      )}
    </li>
  )
}

export function Informe({ a, alIr }: { a: Resumen; alIr: (p: PestanaCiber) => void }) {
  const t = useT()
  // undefined: todavía no se sabe; informe null: no hay
  const [d, ponerDatos] = useState<{ ataque: ResumenAtaque | null; informe: InformeT | null } | undefined>(undefined)
  const [error, ponerError] = useState('')
  const [ocupado, poniendoOcupado] = useState<'' | 'repetir' | 'otro'>('')
  const [dicho, ponerDicho] = useState<{ mal?: boolean; titulo?: string; lineas: string[] } | null>(null)
  // primero el ataque: sin ninguno, el motor contesta un informe vacío que `pedir` tomaría por una falla
  const ver = useCallback(async () => {
    try {
      const { ataque } = await pedir<{ ataque: ResumenAtaque | null }>(`/apps/${a.id}/ciber/ataque`)
      const informe = ataque && (await pedir<InformeT>(`/apps/${a.id}/ciber/informe`))
      ponerDatos({ ataque, informe })
      ponerError('')
    } catch (e) {
      ponerError(textoDe(e))
    }
  }, [a.id])
  useEffect(() => void ver(), [ver])

  if (error) return <Falla error={error} otraVez={() => void ver()} />
  if (!d) return <Espera>{t('pantalla-ciber.comun.comprobando')}</Espera>
  const x = d.informe
  if (!x) return <Vacio titulo={t('pantalla-ciber.informe.vacio')} texto={t('pantalla-ciber.informe.vacio_d')} alPreparar={() => alIr('preparar')} />

  const corriendo = enMarcha(d.ataque)
  const intentos = x.resistio.reduce((s, r) => s + r.intentos, 0)
  const { cuentan, pendientes, descartados } = repartir(x.hallazgos)
  const n = cuentan.length
  const nada = !corriendo && !intentos && !x.hallazgos.length
  if (nada && !x.cortes?.length)
    return <Vacio titulo={t('pantalla-ciber.informe.sin_intentos')} texto={t('pantalla-ciber.informe.sin_intentos_d')} alPreparar={() => alIr('preparar')} />
  const avisadas = cuentan.filter((h) => h.regla != null).length
  const [titulo, bajada] = nada
    ? [t('pantalla-ciber.informe.sin_intentos'), t('pantalla-ciber.informe.solo_cortes_d')]
    : pendientes.length
    ? [t('pantalla-ciber.informe.titulo', { n, intentos: numero(intentos, locale()) }), t('pantalla-ciber.informe.bajada', { avisadas, nuevas: n - avisadas, n })]
    : n
      ? [t('pantalla-ciber.informe.titulo_cerradas', { n }), t('pantalla-ciber.informe.cerradas_d')]
      : descartados.length
        ? [t('pantalla-ciber.informe.descartadas'), t('pantalla-ciber.informe.descartadas_d')]
        : corriendo
          ? [t('pantalla-ciber.informe.en_marcha'), t('pantalla-ciber.informe.en_marcha_d')]
          : [t('pantalla-ciber.informe.cero', { intentos: numero(intentos, locale()) }), t('pantalla-ciber.informe.cero_d')]

  /** Pide algo al motor y muestra aquí mismo lo que contestó. */
  const hacer = <T,>(que: 'repetir' | 'otro', ruta: string, cuerpo: object, alTerminar: (r: T) => typeof dicho) => {
    poniendoOcupado(que)
    ponerDicho(null)
    pedir<T>(`/apps/${a.id}/ciber/${ruta}`, cuerpo)
      .then((r) => (ponerDicho(alTerminar(r)), ver()), (e) => ponerDicho({ mal: true, lineas: [textoDe(e)] }))
      .finally(() => poniendoOcupado(''))
  }
  const arreglar = (hs: Hallazgo[]) => {
    if (!window.confirm(hs.length === 1 ? t('pantalla-ciber.informe.arreglar_confirmar', { cual: hs[0]!.titulo }) : t('pantalla-ciber.informe.arreglar_n_confirmar', { n: hs.length }))) return
    hacer<{ mensaje: string }>('otro', 'arreglar', { hallazgos: hs.map((h) => h.n) }, (r) => ({ titulo: t('pantalla-ciber.informe.pedido'), lineas: [r.mensaje] }))
  }
  const descartar = (h: Hallazgo) => {
    if (window.confirm(t('pantalla-ciber.informe.descartar_confirmar', { cual: h.titulo }))) hacer('otro', 'descartar', { hallazgo: h.n }, () => null)
  }
  const repetir = () => hacer<{ lineas: string[] }>('repetir', 'repetir', {}, (r) => ({ titulo: t('pantalla-ciber.informe.repetido'), lineas: r.lineas }))

  return (
    <>
      <Encabezado titulo={titulo} bajada={bajada}>
        {n > 0 && (
          <button type="button" disabled={!!ocupado || corriendo} onClick={repetir} className={BOTON_GRIS}>
            {ocupado === 'repetir' ? t('pantalla-ciber.informe.repitiendo') : t('pantalla-ciber.informe.boton.repetir')}
          </button>
        )}
        {pendientes.length > 1 && (
          <button type="button" disabled={!!ocupado || corriendo} onClick={() => arreglar(pendientes)} className={BOTON_AZUL}>
            {t('pantalla-ciber.informe.arreglar_n', { n: pendientes.length })}
          </button>
        )}
      </Encabezado>

      <div className="mb-4 flex flex-col gap-4 empty:hidden">
        {x.anterior && !corriendo && <Dicho tono="azul">{t('pantalla-ciber.informe.anterior', { cuando: new Date(x.anterior).toLocaleString(locale(), { dateStyle: 'long', timeStyle: 'short' }) })}</Dicho>}
        {corriendo && x.hallazgos.length > 0 && <Dicho tono="azul" titulo={t('pantalla-ciber.informe.en_marcha')}>{t('pantalla-ciber.informe.en_marcha_d')}</Dicho>}
        {dicho && (
          <Dicho tono={dicho.mal ? 'mal' : 'azul'} titulo={dicho.titulo}>
            {dicho.lineas.map((l, i) => (
              <p key={i} className="whitespace-pre-wrap">{l}</p>
            ))}
          </Dicho>
        )}
      </div>

      <div className="flex flex-wrap items-stretch gap-4">
        {/* columna izquierda: los hallazgos (los descartados al final) y lo que no se probó */}
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          {x.hallazgos.length > 0 && (
            <ul className="flex flex-col gap-4">
              {[...cuentan, ...descartados].map((h) => (
                <TarjetaHallazgo key={h.n} h={h} t={t} alArreglar={(y) => arreglar([y])} alDescartar={descartar} ocupado={!!ocupado || corriendo} />
              ))}
            </ul>
          )}
          <section className={cn(SECCION, 'flex-1')}>
            <CabezaSe titulo={t('pantalla-ciber.informe.no_probado.titulo')} />
            <p className="text-muted-foreground">{t('pantalla-ciber.informe.no_probado.texto')}</p>
          </section>
        </div>

        {/* columna derecha: qué resistió y qué pasa después */}
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <section className={SECCION}>
            <CabezaSe titulo={t('pantalla-ciber.informe.resistio.titulo')} nota={t('pantalla-ciber.informe.resistio.nota', { n: numero(intentos, locale()) })} />
            <ul>
              {/* con 16 agentes hay dos de cada nombre: la clave es su lugar */}
              {x.resistio.map((r, i) => (
                <li key={i} className="flex min-h-9 items-center gap-3">
                  {r.intentos ? <Escudo tono={r.entraron ? 'mal' : 'ok'} size={18} /> : <span aria-hidden className="size-[18px] shrink-0" />}
                  <span className="min-w-0 flex-1">{nombreAtacante(t, r.nombre)}</span>
                  <span className={cn('text-sm', !r.intentos ? 'text-muted-foreground' : r.entraron ? ROJO : VERDE)}>
                    {!r.intentos ? t('pantalla-ciber.informe.resistio.sin_probar') : r.entraron ? t('pantalla-ciber.informe.resistio.entraron', { n: r.entraron }) : t('pantalla-ciber.informe.resistio.resistio')}
                  </span>
                  <span className="w-8 text-right text-sm text-muted-foreground tabular-nums">{numero(r.intentos, locale())}</span>
                </li>
              ))}
            </ul>
          </section>
          {!!x.cortes?.length && (
            <section className={SECCION}>
              <CabezaSe titulo={t('pantalla-ciber.informe.cortes.titulo')} />
              <p className="mb-3 text-sm text-muted-foreground">{t('pantalla-ciber.informe.cortes.texto')}</p>
              <ul className="flex flex-col gap-2">
                {x.cortes.map((c, i) => (
                  <li key={i} className="flex items-baseline gap-3 text-sm">
                    <span className="min-w-0 flex-1">
                      {c.servidor === '?' || c.servidor === '…' ? t(c.servidor === '?' ? 'pantalla-ciber.informe.cortes.sin_nombre' : 'pantalla-ciber.informe.cortes.otros') : <span className="font-mono text-[13px] break-all">{c.servidor}</span>}
                      <span className="block text-muted-foreground">{nombreAtacante(t, c.agente)}</span>
                    </span>
                    <span className="text-right text-muted-foreground tabular-nums">{numero(c.veces, locale())}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className={cn(SECCION, 'flex-1')}>
            <CabezaSe titulo={t('pantalla-ciber.informe.despues.titulo')} />
            <ul className="flex flex-col gap-3.5">
              {(['despues1', 'despues2', 'despues3'] as const).map((k) => (
                <li key={k} className="flex gap-3">
                  <Palomita />
                  <div>
                    <strong>{t(`pantalla-ciber.informe.despues.${k}`)}</strong>
                    <div className="text-sm text-muted-foreground">{t(`pantalla-ciber.informe.despues.${k}_d`)}</div>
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
