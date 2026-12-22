/**
 * Pestaña 2, «Preparar el ataque»: qué se ataca (la copia local o el sitio publicado, con sus límites), los 8 atacantes
 * (clic para marcar el foco), con qué se ataca (modelo, agentes, gasto y tiempo) y la autorización «esta app es mía»
 * antes de lanzar. POST /apps/:id/ciber/atacar; si ya corre un ataque, un aviso en vez del formulario. El sitio publicado
 * solo se mira: pide el dominio, dice cómo demostrar que es de la persona y muestra aquí mismo lo que vio.
 */
import { useState } from 'react'
import { Dicho, entrada } from '@/components/piezas-ui'
import { Button, toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { pedir, textoDe, detalleDe, useDatos, type Resumen } from '@/lib/taller'
import type { PestanaCiber } from './CiberseguridadPage'
import { BOTON_AZUL, CabezaSe, Encabezado, SECCION, SEVERIDAD } from './comunes'
import { Palomita } from './dibujos'
import { enMarcha, pruebaDominio, soloDominio } from './formato'
import { AGENTES_OPCIONES, ATACANTES, GASTOS, MINUTOS_OPCIONES, MODELOS } from './opciones'
import type { DestinoAtaque, Hallazgo, ResumenAtaque } from './tipos'

const SELECT = 'puzel-select h-11 w-full rounded-lg bg-[var(--campo)] px-3 text-[15px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'

/** Algo para poner en otro sitio (el DNS, un archivo), con su botón de copiar. */
function Copiable({ titulo, texto }: { titulo: string; texto: string }) {
  const t = useT()
  const copiar = () => {
    if (window.puzelEscritorio) window.puzelEscritorio.copiar(texto)
    else void navigator.clipboard?.writeText(texto)
    toast(t('pantalla-ciber.comun.copiado'))
  }
  return (
    <div>
      <div className="mb-1 text-sm text-muted-foreground">{titulo}</div>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 rounded-md bg-[var(--campo)] px-2.5 py-1.5 font-mono text-[13px] break-all select-all">{texto}</code>
        <Button aria-label={`${t('pantalla-ciber.comun.copiar')}: ${titulo}`} onClick={copiar}>{t('pantalla-ciber.comun.copiar')}</Button>
      </div>
    </div>
  )
}

interface Mirada { dominio: string; hallazgos: Hallazgo[]; visitas: number }
/** Lo que se vio en el sitio publicado, aquí mismo: no es un ataque, así que no pasa al informe. */
function LoVisto({ m }: { m: Mirada }) {
  const t = useT()
  return (
    <section role="status" className={SECCION}>
      <CabezaSe titulo={t('pantalla-ciber.preparar.mirada.titulo', { dominio: m.dominio })} nota={t('pantalla-ciber.preparar.mirada.visitas', { n: m.visitas })} />
      {!m.hallazgos.length && <p>{t(m.visitas ? 'pantalla-ciber.preparar.mirada.nada' : 'pantalla-ciber.preparar.mirada.sin_abrir')}</p>}
      <ul className="flex flex-col gap-4">
        {m.hallazgos.map((h) => (
          <li key={h.n}>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span className={cn('rounded-md px-2.5 py-0.5 text-sm font-semibold', SEVERIDAD[h.severidad])}>{t(`pantalla-ciber.informe.severidad.${h.severidad}`)}</span>
              <strong>{h.titulo}</strong>
            </div>
            <p className="my-1.5">{h.que}</p>
            <div className="font-mono text-[13px] break-all text-muted-foreground">{h.evidencia}</div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Preparar({ a, alIr }: { a: Resumen; alIr: (p: PestanaCiber) => void }) {
  const t = useT()
  // si ya corre un ataque (corriendo/preparando), el formulario no hace falta: un aviso y a verlo
  const { datos: ya } = useDatos<{ ataque: ResumenAtaque | null }>(`/apps/${a.id}/ciber/ataque`)
  const corriendo = enMarcha(ya?.ataque)

  const [destino, ponerDestino] = useState<DestinoAtaque>('copia')
  const [modelo, ponerModelo] = useState(MODELOS[0]!.id)
  const [agentes, ponerAgentes] = useState(8)
  const [gasto, ponerGasto] = useState(2)
  const [minutos, ponerMinutos] = useState(30)
  const [foco, ponerFoco] = useState<ReadonlySet<string>>(() => new Set(ATACANTES))
  const [dominio, ponerDominio] = useState('')
  const [mirada, ponerMirada] = useState<Mirada | null>(null)
  const [mia, ponerMia] = useState(false)
  const [error, ponerError] = useState('')
  const [detalle, ponerDetalle] = useState('')
  const [lanzando, poniendoLanzar] = useState(false)

  const publicado = destino === 'publicado'
  const dom = soloDominio(dominio)
  const falta = publicado ? (dom ? '' : t('pantalla-ciber.preparar.dominio_falta')) : foco.size ? '' : t('pantalla-ciber.preparar.atacantes.falta')
  const prueba = publicado && error ? pruebaDominio(detalle, dom) : null

  const lanzar = () => {
    // nada parte sin que la persona marque «esta app es mía»
    if (!mia || falta) return
    poniendoLanzar(true)
    ponerError('')
    ponerDetalle('')
    ponerMirada(null)
    const cuerpo = publicado
      ? { destino, dominio: dom, mia }
      : { destino, modelo, agentes, gastoUsd: gasto, minutos, foco: foco.size < ATACANTES.length ? [...foco] : undefined, mia }
    pedir<{ ataque: ResumenAtaque | null; hallazgos?: Hallazgo[]; visitas?: number }>(`/apps/${a.id}/ciber/atacar`, cuerpo)
      .then(
        (r) => (publicado ? ponerMirada({ dominio: dom, hallazgos: r.hallazgos ?? [], visitas: r.visitas ?? 0 }) : alIr('envivo')),
        (e) => (ponerError(textoDe(e)), ponerDetalle(detalleDe(e))),
      )
      .finally(() => poniendoLanzar(false))
  }
  const cambiar = (k: DestinoAtaque) => (ponerDestino(k), ponerError(''), ponerDetalle(''), ponerMirada(null))

  return (
    <>
      <Encabezado titulo={t('pantalla-ciber.preparar.titulo')} bajada={t('pantalla-ciber.preparar.bajada')} />

      {corriendo ? (
        <Dicho tono="azul" titulo={t('pantalla-ciber.preparar.corriendo.titulo')} der={<button type="button" onClick={() => alIr('envivo')} className={BOTON_AZUL}>{t('pantalla-ciber.preparar.corriendo.ver')}</button>}>
          {t('pantalla-ciber.preparar.corriendo.texto')}
        </Dicho>
      ) : (
        <div className="flex flex-wrap items-stretch gap-4">
          {/* columna izquierda: qué se ataca y los 8 atacantes */}
          <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
            <section className={SECCION}>
              <CabezaSe titulo={t('pantalla-ciber.preparar.que.titulo')} />
              <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(230px,1fr))]">
                {(['copia', 'publicado'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={destino === k}
                    onClick={() => cambiar(k)}
                    className={cn(
                      'cursor-pointer rounded-lg p-4 text-left text-[15px] leading-[1.5] outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      destino === k ? 'bg-[var(--boton)] text-white' : 'bg-[var(--campo)] text-foreground hover:bg-[var(--boton-gris-encima)]',
                    )}
                  >
                    <strong className="block text-base">{t(`pantalla-ciber.preparar.destino.${k}`)}</strong>
                    {t(`pantalla-ciber.preparar.destino.${k}_d`)}
                  </button>
                ))}
              </div>
              <ul className="mt-[18px] flex flex-col gap-2.5">
                {[1, 2, 3, 4].map((n) => (
                  <li key={n} className="flex gap-2.5">
                    <Palomita tono="ok" />
                    <span>{t(`pantalla-ciber.preparar.limite.${destino}${n}`)}</span>
                  </li>
                ))}
              </ul>
              {publicado && (
                <div className="mt-[18px]">
                  <label htmlFor="ciber-dominio" className="mb-1.5 block text-sm text-muted-foreground">{t('pantalla-ciber.preparar.dominio')}</label>
                  <input id="ciber-dominio" type="text" inputMode="url" autoComplete="off" spellCheck={false} value={dominio} onChange={(e) => (ponerDominio(e.target.value), ponerError(''), ponerDetalle(''))} placeholder={t('pantalla-ciber.preparar.dominio_ejemplo')} className={entrada} />
                </div>
              )}
            </section>

            {mirada && <LoVisto m={mirada} />}

            {!publicado && <section className={cn(SECCION, 'flex-1')}>
              <CabezaSe titulo={t('pantalla-ciber.preparar.atacantes.titulo')} nota={t('pantalla-ciber.preparar.atacantes.nota')} />
              <ul className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(250px,1fr))]">
                {ATACANTES.map((k) => {
                  const marcado = foco.has(k)
                  return (
                    <li key={k}>
                      <button
                        type="button"
                        aria-pressed={marcado}
                        onClick={() => ponerFoco((f) => { const n = new Set(f); n.has(k) ? n.delete(k) : n.add(k); return n })}
                        className={cn('flex h-full w-full cursor-pointer gap-3 rounded-lg p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring', marcado ? 'bg-[var(--campo)]' : 'bg-[var(--campo)] opacity-60')}
                      >
                        {marcado ? <Palomita tono="ok" /> : <span aria-hidden className="size-[18px] shrink-0" />}
                        <span className="min-w-0">
                          <span className="block font-semibold">{t(`pantalla-ciber.preparar.atacante.${k}`)}</span>
                          <span className="block text-sm text-muted-foreground">{t(`pantalla-ciber.preparar.atacante.${k}_d`)}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>}
          </div>

          {/* columna derecha: con qué se ataca y, antes de partir, la autorización */}
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
            {!publicado && <section className={SECCION}>
              <CabezaSe titulo={t('pantalla-ciber.preparar.conque.titulo')} />
              <div className="flex flex-col gap-4">
                <div>
                  <label htmlFor="ciber-modelo" className="mb-1.5 block text-sm text-muted-foreground">{t('pantalla-ciber.preparar.conque.modelo')}</label>
                  <select id="ciber-modelo" value={modelo} onChange={(e) => ponerModelo(e.target.value)} className={SELECT}>
                    {MODELOS.map((m) => (
                      <option key={m.id} value={m.id}>{t(m.etiqueta)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ciber-agentes" className="mb-1.5 block text-sm text-muted-foreground">{t('pantalla-ciber.preparar.conque.agentes')}</label>
                  <select id="ciber-agentes" value={agentes} onChange={(e) => ponerAgentes(Number(e.target.value))} className={SELECT}>
                    {AGENTES_OPCIONES.map((o) => (
                      <option key={o.n} value={o.n}>{t(o.etiqueta)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ciber-gasto" className="mb-1.5 block text-sm text-muted-foreground">{t('pantalla-ciber.preparar.conque.gasto')}</label>
                  <select id="ciber-gasto" value={gasto} onChange={(e) => ponerGasto(Number(e.target.value))} className={SELECT}>
                    {GASTOS.map((n) => (
                      <option key={n} value={n}>{t('pantalla-ciber.preparar.gasto_usd', { n })}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ciber-tiempo" className="mb-1.5 block text-sm text-muted-foreground">{t('pantalla-ciber.preparar.conque.tiempo')}</label>
                  <select id="ciber-tiempo" value={minutos} onChange={(e) => ponerMinutos(Number(e.target.value))} className={SELECT}>
                    {MINUTOS_OPCIONES.map((o) => (
                      <option key={o.n} value={o.n}>{t(o.etiqueta)}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>}

            <section className={cn(SECCION, 'flex-1')}>
              <CabezaSe titulo={t('pantalla-ciber.preparar.antes.titulo')} />
              <div className="flex flex-col gap-3.5">
                <div className="flex items-start gap-2.5">
                  <input id="ciber-mia" type="checkbox" checked={mia} onChange={(e) => ponerMia(e.target.checked)} className="mt-0.5 size-[22px] shrink-0 accent-[var(--boton)]" />
                  <label htmlFor="ciber-mia">{t('pantalla-ciber.preparar.antes.autorizo')}</label>
                </div>
                {!publicado && <p className="text-muted-foreground">{t('pantalla-ciber.preparar.antes.no_cambian')}</p>}
                {falta && <p className="text-[#9a6200] dark:text-[#e8be74]">{falta}</p>}
                <button type="button" disabled={!mia || !!falta || lanzando} onClick={lanzar} className={BOTON_AZUL}>
                  {publicado ? t(lanzando ? 'pantalla-ciber.preparar.mirando' : 'pantalla-ciber.preparar.mirar') : lanzando ? t('pantalla-ciber.preparar.lanzando') : t('pantalla-ciber.preparar.lanzar', { n: agentes })}
                </button>
                {error && <Dicho titulo={error}>{detalle}</Dicho>}
                {prueba && (
                  <div className="flex flex-col gap-3">
                    <Copiable titulo={t('pantalla-ciber.preparar.prueba.nombre')} texto={prueba.nombre} />
                    <Copiable titulo={t('pantalla-ciber.preparar.prueba.texto')} texto={prueba.texto} />
                    <Copiable titulo={t('pantalla-ciber.preparar.prueba.archivo')} texto={prueba.archivo} />
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </>
  )
}
