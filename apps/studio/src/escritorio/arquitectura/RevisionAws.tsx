/**
 * «Revisar con las reglas de AWS» dentro de Arquitectura: el diálogo (qué revisar, con qué IA, hasta cuánto), el avance y el
 * resultado ordenado por qué hacer primero. Es otra cosa que las «Notas de un ingeniero senior», que son de Puzel y sin IA:
 * la pantalla lo dice.
 */
import { useState, type ReactNode } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Dialog } from '@/components/ui'
import { dejarBorrador } from '@/lib/borrador-chat'
import { cn } from '@/lib/cn'
import { useIdioma, useT } from '@/lib/idioma'
import { MODELOS } from '@/routes/mi/ciber/opciones'
import { conAlgo, corriendo, dolares, esDeAws, GASTOS, MINUTOS, ORDEN_CUANDO, ORDEN_ESTADO, pedidoDe, TOPES, type DatosRevision, type Forma, type Gravedad, type Pedido, type Practica, type Punto, type Revision } from './revision-aws'
import { abrirEvidencia, BOTON, BOTON_FUERTE, EnlaceEvidencia, Rotulo } from './SistemaComun'

const CAMPO = 'h-[30px] w-full rounded-[4px] bg-[var(--s-chip)] px-2 text-[12.5px] text-[var(--s-tx)] outline-none'
const COLOR: Record<Gravedad, string> = { critica: 'var(--s-riesgo)', alta: 'var(--s-riesgo)', media: 'var(--s-ambar)', baja: 'var(--s-tenue)' }

export function DialogoRevision({ d, abierto, cerrar, empezar }: { d: DatosRevision; abierto: boolean; cerrar: () => void; empezar: (p: Pedido) => Promise<string> }) {
  const t = useT()
  const idioma = useIdioma((s) => s.idioma)
  const [forma, setForma] = useState<Forma>('rapida')
  const [tema, setTema] = useState(d.temas[0] ?? 'security')
  const [modelo, setModelo] = useState(MODELOS[0]!.id)
  const [topes, setTopes] = useState(TOPES.rapida)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const costo = d.costos[modelo]?.[forma === 'tema' ? tema : forma]
  const gratis = costo?.usd === 0
  const queda = !!costo && (costo.minutos > topes.minutos || (costo.usd ?? 0) > topes.gastoUsd)
  const partir = async () => {
    setEnviando(true)
    setError('')
    const mal = await empezar({ forma, ...(forma === 'tema' ? { tema } : {}), modelo, ...topes })
    setEnviando(false)
    if (mal) setError(mal)
    else cerrar()
  }
  return (
    <Dialog open={abierto} onClose={cerrar} title={t('revision-aws.dialogo.titulo')} className="mt-[6vh] max-w-[560px] rounded-[8px] bg-[var(--s-panel)] text-[var(--s-tx)] shadow-none">
      <div className="flex max-h-[76vh] flex-col gap-4 overflow-y-auto px-5 pb-5 text-[13px]" data-testid="aws-dialogo">
        <p className="leading-[19px]">{t('revision-aws.dialogo.explica')}</p>
        <fieldset>
          <legend className="mb-1.5 text-[12px] text-[var(--s-tenue)]">{t('revision-aws.dialogo.que')}</legend>
          <div className="flex flex-col gap-1">
            {(['rapida', 'tema', 'completa'] as const).map((f) => (
              <label key={f} className={cn('flex cursor-pointer gap-2.5 rounded-[6px] px-3 py-2', forma === f ? 'bg-[var(--s-chip-h)]' : 'bg-[var(--s-lienzo)] hover:bg-[var(--s-chip)]')}>
                <input type="radio" name="aws-forma" className="mt-[3px] accent-[var(--s-acento)]" checked={forma === f} onChange={() => (setForma(f), setTopes(TOPES[f]))} />
                <span className="min-w-0">
                  <b className="block font-medium text-[var(--s-tit)]">{t(`revision-aws.forma.${f}`)}</b>
                  <span className="block text-[12px] leading-[17px]">{t(`revision-aws.forma.${f}_d`)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
          {forma === 'tema' && (
            <label className="block">
              <span className="mb-1 block text-[12px] text-[var(--s-tenue)]">{t('revision-aws.dialogo.tema')}</span>
              <select className={CAMPO} value={tema} onChange={(e) => setTema(e.target.value)}>
                {d.temas.map((x) => <option key={x} value={x}>{t(`revision-aws.tema.${x}`)}</option>)}
              </select>
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-[12px] text-[var(--s-tenue)]">{t('revision-aws.dialogo.modelo')}</span>
            <select className={CAMPO} value={modelo} onChange={(e) => setModelo(e.target.value)}>
              {MODELOS.map((m) => <option key={m.id} value={m.id}>{t(m.etiqueta)}</option>)}
            </select>
          </label>
          {!gratis && (
            <label className="block">
              <span className="mb-1 block text-[12px] text-[var(--s-tenue)]">{t('revision-aws.dialogo.gasto')}</span>
              <select className={CAMPO} value={topes.gastoUsd} onChange={(e) => setTopes({ ...topes, gastoUsd: Number(e.target.value) })}>
                {GASTOS.map((n) => <option key={n} value={n}>{t('revision-aws.dialogo.usd', { n: dolares(n, idioma) })}</option>)}
              </select>
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-[12px] text-[var(--s-tenue)]">{t('revision-aws.dialogo.tiempo')}</span>
            <select className={CAMPO} value={topes.minutos} onChange={(e) => setTopes({ ...topes, minutos: Number(e.target.value) })}>
              {MINUTOS.map((n) => <option key={n} value={n}>{t('revision-aws.dialogo.minutos', { n })}</option>)}
            </select>
          </label>
        </div>
        <div className="space-y-1.5 text-[12px] leading-[18px]">
          {costo && (
            <p className="text-[13px] font-medium text-[var(--s-tit)]" data-testid="aws-costo">
              {costo.usd === null ? t('revision-aws.dialogo.costo_no', { minutos: costo.minutos }) : gratis ? t('revision-aws.dialogo.costo_gratis', { minutos: costo.minutos }) : t('revision-aws.dialogo.costo', { usd: dolares(costo.usd, idioma), minutos: costo.minutos })}
              {modelo.startsWith('opencode-go/') && <span className="font-normal"> {t('revision-aws.dialogo.plan')}</span>}
            </p>
          )}
          {queda && <p role="status" className="text-[var(--s-ambar)]">{t('revision-aws.dialogo.corto')}</p>}
          <p>{t('revision-aws.dialogo.tope')}</p>
          <p>{t('revision-aws.dialogo.sale')}</p>
        </div>
        {error && <p role="alert" className="text-[var(--s-riesgo)]">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={BOTON} onClick={cerrar}>{t('revision-aws.dialogo.cancelar')}</button>
          <button type="button" className={BOTON_FUERTE} disabled={enviando} onClick={() => void partir()}>{t(enviando ? 'revision-aws.dialogo.empezando' : 'revision-aws.dialogo.empezar')}</button>
        </div>
      </div>
    </Dialog>
  )
}

export function RevisionVista({ app, d, parar, pedirOtra, verNotas }: { app: string; d: DatosRevision; parar: () => Promise<string>; pedirOtra: () => void; verNotas: () => void }) {
  const t = useT()
  const r = d.revision
  const visible = conAlgo(r) ? r : d.anterior
  // arriba de los puntos, para que se lea antes que ellos: quién la hizo y cuál es la de Puzel
  const deQuien = (
    <div className="space-y-2 rounded-[6px] bg-[var(--s-panel)] p-4 text-[12px] leading-[18px]" data-testid="aws-de-quien">
      <p>{t('revision-aws.de_quien')}</p>
      <p>{t('revision-aws.la_nuestra')} <button type="button" onClick={verNotas} className="cursor-pointer text-[var(--s-acento)] hover:underline">{t('revision-aws.la_nuestra_ver')}</button></p>
    </div>
  )
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--s-lienzo)]" data-testid="revision-aws">
      <div className="mx-auto flex max-w-[980px] flex-col gap-4 p-5 max-[480px]:p-3">
        {corriendo(r) && <Avance r={r!} parar={parar} />}
        {r?.estado === 'fallo' && (
          <div role="alert" className="flex flex-wrap items-start gap-3 rounded-[6px] bg-[color-mix(in_srgb,var(--s-riesgo)_12%,var(--s-panel))] p-4">
            <div className="min-w-[200px] flex-1">
              <p className="font-medium text-[var(--s-tit)]">{t('revision-aws.fallo')}</p>
              <p className="mt-1">{t(`revision-aws.motivo.${r.motivo ?? 'ia'}`)}</p>
              {r.detalle && <p className="mt-1 text-[12px] break-words">{r.detalle}</p>}
            </div>
            <button type="button" className={BOTON} onClick={pedirOtra}>{t('revision-aws.otra_vez')}</button>
          </div>
        )}
        {visible ? <Resultado app={app} r={visible} viejo={visible !== r} sigue={corriendo(r)} cambio={d.cambio} pedirOtra={corriendo(r) ? undefined : pedirOtra}>{deQuien}</Resultado> : <>{!r && <p>{t('revision-aws.vacio')}</p>}{deQuien}</>}
      </div>
    </div>
  )
}

function Avance({ r, parar }: { r: Revision; parar: () => Promise<string> }) {
  const t = useT()
  const idioma = useIdioma((s) => s.idioma)
  const [deteniendo, setDeteniendo] = useState(false)
  const total = r.alcance.total
  const gasto = { n: dolares(r.gastoUsd, idioma), max: dolares(r.plan.gastoUsd, idioma) }
  return (
    <div role="status" className="rounded-[6px] bg-[var(--s-panel)] p-4" data-testid="aws-avance">
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-[180px] flex-1 font-medium text-[var(--s-tit)]">{t(r.estado === 'preparando' ? 'revision-aws.avance.preparando' : 'revision-aws.avance.titulo')}</p>
        <button type="button" className={BOTON} disabled={deteniendo} onClick={() => (setDeteniendo(true), void parar().finally(() => setDeteniendo(false)))}>{t(deteniendo ? 'revision-aws.avance.deteniendo' : 'revision-aws.avance.detener')}</button>
      </div>
      {total > 0 && (
        <div className="mt-3 h-[4px] overflow-hidden rounded-[2px] bg-[var(--s-chip)]" aria-hidden>
          <div className="h-full bg-[var(--s-acento)]" style={{ width: `${Math.round((r.practicas.length / total) * 100)}%` }} />
        </div>
      )}
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
        {total > 0 && <span>{t('revision-aws.avance.van', { n: r.practicas.length, total })}</span>}
        <span>{t('revision-aws.avance.minutos', { n: Math.floor(r.minutos), max: r.plan.minutos })}</span>
        <span>{r.plan.modelo.endsWith('-free') ? t('revision-aws.avance.gratis') : t(r.gastoReal ? 'revision-aws.avance.gasto' : 'revision-aws.avance.gasto_aprox', gasto)}</span>
      </p>
      <p className="mt-1 text-[12px] text-[var(--s-tenue)]">{t('revision-aws.avance.sigue')}</p>
    </div>
  )
}

function Resultado({ app, r, viejo, sigue, cambio, pedirOtra, children }: { app: string; r: Revision; viejo: boolean; sigue: boolean; cambio: boolean; pedirOtra?: () => void; children: ReactNode }) {
  const t = useT()
  const idioma = useIdioma((s) => s.idioma)
  const etiqueta = MODELOS.find((m) => m.id === r.plan.modelo)?.etiqueta
  const forma = `${t(`revision-aws.forma.${r.plan.forma}`)}${r.plan.tema ? `: ${t(`revision-aws.tema.${r.plan.tema}`)}` : ''}`
  const fecha = new Date(r.plan.creado).toLocaleString(idioma, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <>
      <header className="flex flex-wrap items-start gap-3">
        <div className="min-w-[200px] flex-1">
          <h2 className="text-[15px] font-semibold text-[var(--s-tit)]">{corriendo(r) ? t('revision-aws.avance.hasta') : t('revision-aws.resumen.puntos', { n: r.puntos.length })}</h2>
          <p className="mt-0.5 text-[12px] text-[var(--s-tenue)]">{t('revision-aws.resumen.fecha', { forma, fecha, modelo: etiqueta ? t(etiqueta) : r.plan.modelo, minutos: Math.max(1, Math.round(r.minutos)) })}</p>
        </div>
        {pedirOtra && <button type="button" className={BOTON} onClick={pedirOtra}>{t('revision-aws.otra_vez')}</button>}
      </header>
      {children}
      {viejo && <Aviso>{t(sigue ? 'revision-aws.anterior_corre' : 'revision-aws.anterior')}</Aviso>}
      {cambio && <Aviso>{t('revision-aws.cambio')}</Aviso>}
      {r.estado === 'parcial' && <Aviso><b className="font-medium">{t('revision-aws.parcial', { n: r.practicas.length, total: r.alcance.total })}</b> {t(`revision-aws.motivo.${r.motivo ?? 'incompleta'}`)}{r.detalle ? ` ${r.detalle}` : ''}</Aviso>}
      {!r.puntos.length && !corriendo(r) && <p>{t('revision-aws.nada')}</p>}
      {ORDEN_CUANDO.map((c) => {
        const ps = r.puntos.filter((p) => p.cuando === c)
        return ps.length ? (
          <section key={c} aria-label={t(`revision-aws.cuando.${c}`)}>
            <Rotulo>{t(`revision-aws.cuando.${c}`)} · {ps.length}</Rotulo>
            <ol className="flex flex-col gap-1.5">{ps.map((p) => <PuntoFila key={p.id} p={p} app={app} abierto={c === 'primero' && p === ps[0]} />)}</ol>
          </section>
        ) : null
      })}
      <Practicas r={r} />
      {(r.descartados > 0 || r.app.cortado) && (
        <div className="space-y-1 text-[12px] text-[var(--s-tenue)]">
          {r.descartados > 0 && <p>{t('revision-aws.resumen.descartados', { n: r.descartados })}</p>}
          {r.app.cortado && <p>{t('revision-aws.resumen.cortado')}</p>}
        </div>
      )}
    </>
  )
}
const Aviso = ({ children }: { children: ReactNode }) => <p role="note" className="rounded-[6px] bg-[color-mix(in_srgb,var(--s-ambar)_14%,var(--s-panel))] px-4 py-2.5 text-[12.5px] leading-[18px]">{children}</p>

function PuntoFila({ p, app, abierto }: { p: Punto; app: string; abierto: boolean }) {
  const t = useT()
  const ir = useNavigate()
  const pedirlo = () => {
    dejarBorrador(app, pedidoDe(p, t))
    void ir({ to: '/archivos' })
  }
  return (
    <li>
      <details open={abierto} className="group rounded-[6px] bg-[var(--s-panel)]">
        <summary className="flex cursor-pointer list-none items-start gap-2.5 px-4 py-2.5 select-none">
          <span aria-hidden className="mt-px text-[var(--s-tenue)] transition-transform group-open:rotate-90">›</span>
          <span className="min-w-0 flex-1 font-medium text-[var(--s-tit)]">{p.titulo}</span>
          <span className="flex shrink-0 items-center gap-1.5 text-[12px]"><span aria-hidden className="inline-block size-2 rounded-full" style={{ background: COLOR[p.gravedad] }} />{t(`revision-aws.gravedad.${p.gravedad}`)}</span>
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4 pl-[34px] leading-[19px] max-[480px]:pl-4">
          {p.ordenes && <p className="text-[12.5px] text-[var(--s-ambar)]">{t('revision-aws.punto.ordenes')}</p>}
          <p>{p.que}</p>
          {p.porque && <div><Rotulo>{t('revision-aws.punto.porque')}</Rotulo><p>{p.porque}</p></div>}
          {p.arreglo && <div><Rotulo>{t('revision-aws.punto.arreglo')}</Rotulo><p>{p.arreglo}</p></div>}
          <div>
            <Rotulo>{t('revision-aws.punto.donde')}</Rotulo>
            <div className="-mx-1.5">{p.lugares.map((l) => <EnlaceEvidencia key={`${l.archivo}:${l.linea}`} e={l} abrir={(e) => abrirEvidencia(app, e, (x) => void ir({ to: x }))} />)}</div>
          </div>
          {p.practicas.length > 0 && (
            <div>
              <Rotulo>{t('revision-aws.punto.guia')}</Rotulo>
              <ul className="space-y-0.5">{p.practicas.map((x) => <li key={x.id}><EnlaceAws x={x} /></li>)}</ul>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <button type="button" className={BOTON} onClick={pedirlo}>{t('revision-aws.punto.pedir')}</button>
            <span className="text-[12px] text-[var(--s-tenue)]">{t('revision-aws.punto.pedir_ayuda')}</span>
          </div>
        </div>
      </details>
    </li>
  )
}

function EnlaceAws({ x }: { x: { id: string; titulo: string; url: string } }) {
  const t = useT()
  const texto = <><span className="pz-mono text-[12px]">{x.id}</span> {x.titulo}</>
  return esDeAws(x.url) ? <a href={x.url} target="_blank" rel="noreferrer" title={t('revision-aws.punto.guia_abre', { titulo: x.titulo })} className="text-[var(--s-acento)] hover:underline">{texto}</a> : <span>{texto}</span>
}

/** Cada punto de la guía con lo que se vio, también lo que está bien y lo que no se puede saber. */
function Practicas({ r }: { r: Revision }) {
  const t = useT()
  if (!r.practicas.length) return null
  const pilares = [...new Set(r.practicas.map((p) => p.pilar))]
  const cuantas = (e: Practica['estado']) => r.practicas.filter((p) => p.estado === e).length
  const sin = r.alcance.total - r.practicas.length
  return (
    <details className="group rounded-[6px] bg-[var(--s-panel)]" data-testid="aws-practicas">
      <summary className="cursor-pointer list-none px-4 py-2.5 select-none">
        <span className="font-medium text-[var(--s-tit)]"><span aria-hidden className="mr-2.5 inline-block text-[var(--s-tenue)] transition-transform group-open:rotate-90">›</span>{t('revision-aws.practicas.titulo', { n: r.practicas.length })}</span>
        <span className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 pl-[18px] text-[12px]">
          {ORDEN_ESTADO.filter(cuantas).map((e) => <span key={e}>{t(`revision-aws.estado.${e}`)}: {cuantas(e)}</span>)}
          {sin > 0 && !corriendo(r) && <span>{t('revision-aws.estado.sin_mirar', { n: sin })}</span>}
        </span>
      </summary>
      <div className="flex flex-col gap-4 px-4 pb-4">
        <p className="text-[12px] text-[var(--s-tenue)]">{t('revision-aws.practicas.nota')}</p>
        {pilares.map((pilar) => (
          <section key={pilar}>
            <Rotulo>{pilar}</Rotulo>
            <ul className="flex flex-col gap-2">
              {r.practicas.filter((p) => p.pilar === pilar).map((p) => (
                <li key={p.id} className="grid gap-x-3 [grid-template-columns:120px_minmax(0,1fr)] max-[480px]:[grid-template-columns:minmax(0,1fr)]">
                  <span className={cn('text-[12px]', p.estado === 'falta' ? 'text-[var(--s-riesgo)]' : p.estado === 'a_medias' ? 'text-[var(--s-ambar)]' : p.estado === 'cumple' ? 'text-[var(--s-ok)]' : 'text-[var(--s-tenue)]')}>{t(`revision-aws.estado.${p.estado}`)}</span>
                  <span className="min-w-0"><EnlaceAws x={p} />{p.nota && <span className="block text-[12px]">{p.nota}</span>}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </details>
  )
}
