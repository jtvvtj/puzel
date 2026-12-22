/**
 * La vista «Mis reglas» de Revisar: escribir una regla, ver cómo van y cuidar cada una (editar, apagar, quitar). Para las
 * que Puzel comprueba, la persona lee en palabras simples qué se va a probar y lo aprueba; sin eso no se comprueba nada.
 * Los datos y las acciones están en useMisReglas.ts; qué estado se muestra, en mis-reglas.ts.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Check, Clock, Plus, RefreshCw, Sparkles, User, X } from '@/components/icons'
import { IconoTipoApp } from '@/components/IconoTipoApp'
import { Dicho, entrada, Espera } from '@/components/piezas-ui'
import { btn, Dialog } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { useDatos, type Opciones, type Resumen as App } from '@/lib/taller'
import { cuando } from '../MiAppPage'
import { alcanceDe, cambiosDe, comprobable, cuentas, estadoVisto, pierdePrueba, type AlcancePedido, type Borrador, type EstadoVisto, type ReglaConResultado } from './mis-reglas'
import type { ModoRegla } from './mis-reglas-tipos'
import { NUEVA, TODAS, type UsoMisReglas } from './useMisReglas'

const AZUL = btn({ variant: 'primary', size: 'md' })
const GRIS = btn({ size: 'md' })
const SUAVE = btn({ variant: 'ghost', size: 'sm' })
const VACIO: Borrador = { texto: '', modo: 'ia', alcance: 'app' }

/** Cómo se pinta cada estado: su color (los de RevisarArbol) y su dibujo. Verde, solo «cumple». */
const VISTO: Record<EstadoVisto, { color?: string; icono: typeof Check }> = {
  cumple: { color: 'limpio', icono: Check },
  falla: { color: 'alta', icono: X },
  persona: { color: 'media', icono: User },
  sinPrueba: { color: 'media', icono: User },
  noEnCarpeta: { color: 'media', icono: User },
  porAprobar: { color: 'pruebas', icono: Clock },
  sinComprobar: { icono: Clock },
  vieja: { icono: Clock },
  comprobando: { color: 'pruebas', icono: RefreshCw },
  ia: { color: 'pruebas', icono: Sparkles },
  apagada: { icono: X },
}
const tinta = (c?: string): CSSProperties => ({ ['--c' as string]: c ? `var(--rv-${c})` : 'var(--muted-foreground)' })

function nombreEstado(t: ReturnType<typeof useT>, e: EstadoVisto) {
  switch (e) {
    case 'cumple': return t('pantalla-mis-reglas.estado.cumple')
    case 'falla': return t('pantalla-mis-reglas.estado.falla')
    case 'ia': return t('pantalla-mis-reglas.modo.ia')
    case 'porAprobar': return t('pantalla-mis-reglas.estado.por_aprobar')
    case 'sinComprobar': return t('pantalla-mis-reglas.estado.sin_comprobar')
    case 'vieja': return t('pantalla-mis-reglas.estado.vieja')
    case 'comprobando': return t('pantalla-mis-reglas.estado.comprobando')
    case 'apagada': return t('pantalla-mis-reglas.estado.apagada')
    default: return t('pantalla-mis-reglas.estado.persona')
  }
}

/** Los números de arriba: cada regla cuenta una vez; lo que está en cero no se muestra. */
export function Resumen({ reglas, deCarpeta }: { reglas: ReglaConResultado[]; deCarpeta: boolean }) {
  const t = useT()
  const c = cuentas(reglas, deCarpeta)
  const partes: [number, string, string | undefined][] = [
    [c.cumplen, t('pantalla-mis-reglas.resumen.cumplen', { n: c.cumplen }), 'limpio'],
    [c.fallan, t('pantalla-mis-reglas.resumen.fallan', { n: c.fallan }), 'alta'],
    [c.persona, t('pantalla-mis-reglas.resumen.persona', { n: c.persona }), 'media'],
    [c.ia, t('pantalla-mis-reglas.resumen.ia', { n: c.ia }), 'pruebas'],
    [c.pendientes, t('pantalla-mis-reglas.resumen.pendientes'), undefined],
    [c.apagadas, t('pantalla-mis-reglas.resumen.apagadas', { n: c.apagadas }), undefined],
  ]
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
      <li><b className="block text-[21px] leading-[1.15] font-bold text-foreground tabular-nums">{c.total}</b> {t('pantalla-mis-reglas.resumen.total', { n: c.total })}</li>
      {partes.filter(([n]) => n > 0).map(([n, texto, color]) => (
        <li key={texto}><b style={tinta(color)} className="block text-[21px] leading-[1.15] font-bold text-(--c) tabular-nums">{n}</b> {texto}</li>
      ))}
    </ul>
  )
}

function Segmentos<T extends string>({ titulo, opciones, valor, alCambiar, className }: { titulo: string; opciones: [T, ReactNode][]; valor: T; alCambiar: (v: T) => void; className?: string }) {
  const id = useId()
  return (
    <fieldset className={cn('min-w-0 flex-[1_1_260px]', className)}>
      <legend className="mb-1.5 text-[13px] text-muted-foreground">{titulo}</legend>
      <div className="flex flex-wrap gap-1.5">
        {opciones.map(([v, nombre]) => (
          <label key={v} className={cn('relative inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium select-none has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring', v === valor ? 'bg-[#2f6fd6] text-white' : 'bg-[var(--campo)] text-muted-foreground hover:text-foreground')}>
            <input type="radio" name={id} className="sr-only" checked={v === valor} onChange={() => alCambiar(v)} />
            {nombre}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Los campos de una regla: los mismos para escribir una nueva y para editar. */
function Campos({ a, tipo, b, alCambiar, campo }: { a: App; tipo: string; b: Borrador; alCambiar: (b: Borrador) => void; campo?: React.Ref<HTMLTextAreaElement> }) {
  const t = useT()
  const id = useId()
  return (
    <>
      <label htmlFor={id} className="mb-1.5 block text-[13px] text-muted-foreground">{t('pantalla-mis-reglas.form.texto')}</label>
      <textarea ref={campo} id={id} rows={2} value={b.texto} onChange={(e) => alCambiar({ ...b, texto: e.target.value })} placeholder={t('pantalla-mis-reglas.form.ejemplo')} className={cn(entrada, 'block resize-y text-[15px]')} />
      <div className="mt-3.5 flex flex-wrap gap-4">
        <Segmentos<ModoRegla> titulo={t('pantalla-mis-reglas.form.que_hace')} valor={b.modo} alCambiar={(modo) => alCambiar({ ...b, modo })} opciones={[['ia', t('pantalla-mis-reglas.modo.ia')], ['comprueba', t('pantalla-mis-reglas.modo.comprueba')]]} />
        <Segmentos<AlcancePedido>
          className="flex-[2_1_260px]"
          titulo={t('pantalla-mis-reglas.form.cuando')}
          valor={b.alcance}
          alCambiar={(alcance) => alCambiar({ ...b, alcance })}
          opciones={[['app', t('pantalla-mis-reglas.alcance.app', { app: a.nombre })], ['tipo', <><IconoTipoApp tipo={tipo} tamano={18} />{t('pantalla-mis-reglas.alcance.tipo')}</>], ['siempre', t('pantalla-mis-reglas.alcance.siempre')]]}
        />
      </div>
      <p className="mt-3 max-w-[72ch] text-[13px] text-muted-foreground">{b.modo === 'ia' ? t('pantalla-mis-reglas.form.explica_ia') : t('pantalla-mis-reglas.form.explica_comprueba')}</p>
    </>
  )
}

export function MisReglas({ a, m }: { a: App; m: UsoMisReglas }) {
  const t = useT()
  const deCarpeta = !!a.abierta
  const { datos: op } = useDatos<Opciones>('/opciones')
  const [b, setB] = useState<Borrador>(VACIO)
  const [quitando, setQuitando] = useState<ReglaConResultado | null>(null)
  const [dicho, setDicho] = useState('')
  const campo = useRef<HTMLTextAreaElement>(null)
  const tituloLista = useRef<HTMLHeadingElement>(null)
  const d = m.datos
  const tipo = d?.tipo ?? a.tipo
  const nombreTipo = op?.tipos.find((x) => x.id === tipo)?.titulo
  const guardando = !!m.haciendo[NUEVA]
  const todas = !!d?.comprobando || !!m.haciendo[TODAS]

  const agregar = async (e: FormEvent) => {
    e.preventDefault()
    if (!b.texto.trim() || guardando) return
    const id = await m.crear(b)
    if (id === null) return
    // si mientras tanto siguió escribiendo, eso no se borra
    setB((x) => (x.texto === b.texto ? { ...x, texto: '' } : x))
    setDicho(t('pantalla-mis-reglas.aviso.agregada'))
  }
  const quitar = async () => {
    if (!quitando || !(await m.quitar(quitando.id))) return
    setQuitando(null)
    setDicho(t('pantalla-mis-reglas.aviso.quitada'))
    tituloLista.current?.focus()
  }
  const ejemplos: Borrador[] = [
    { texto: t('pantalla-mis-reglas.vacio.ejemplo_1'), modo: 'comprueba', alcance: 'app' },
    { texto: t('pantalla-mis-reglas.vacio.ejemplo_2'), modo: 'comprueba', alcance: 'siempre' },
    { texto: t('pantalla-mis-reglas.vacio.ejemplo_3'), modo: 'ia', alcance: 'siempre' },
  ]

  return (
    <div className="h-full overflow-y-auto bg-background">
      <div className="mx-auto flex max-w-[1000px] flex-col gap-4 px-4 pt-5 pb-10 text-[15px] sm:px-8">
        <p className="max-w-[72ch] text-muted-foreground">{t('pantalla-mis-reglas.bajada')}</p>
        <p role="status" className="sr-only">{dicho}</p>

        <form onSubmit={(e) => void agregar(e)} className="rounded-xl bg-card px-5 py-[18px]">
          <h2 className="mb-3 text-[17px] font-semibold">{t('pantalla-mis-reglas.form.titulo')}</h2>
          <Campos a={a} tipo={tipo} b={b} alCambiar={setB} campo={campo} />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="submit" className={AZUL} disabled={!b.texto.trim() || guardando}><Plus /> {guardando ? t('pantalla-mis-reglas.accion.guardando') : t('pantalla-mis-reglas.accion.agregar')}</button>
            {m.fallos[NUEVA] && <p role="alert" className="min-w-0 flex-[1_1_260px] text-sm break-words text-destructive">{m.fallos[NUEVA]}</p>}
          </div>
        </form>

        {deCarpeta && <Dicho tono="aviso" titulo={t('pantalla-mis-reglas.carpeta.titulo')}>{t('pantalla-mis-reglas.carpeta.texto')}</Dicho>}
        {m.error && <Dicho titulo={t('pantalla-mis-reglas.error.leer')} der={<button type="button" className={GRIS} onClick={() => void m.recargar()}>{t('pantalla-revisar.comun.reintentar')}</button>}>{m.error}</Dicho>}
        {!d && !m.error && <Espera />}

        {d && (
          <section className="rounded-xl bg-card px-5 py-[18px]">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <h2 ref={tituloLista} tabIndex={-1} className="text-[17px] font-semibold outline-none">{t('pantalla-mis-reglas.lista.titulo')}</h2>
              {!!d.reglas.length && <Resumen reglas={d.reglas} deCarpeta={deCarpeta} />}
            </div>
            {d.reglas.some((r) => comprobable(r, deCarpeta)) && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button type="button" className={btn({ size: 'sm' })} aria-disabled={todas} onClick={() => todas || void m.comprobar()}><RefreshCw className={cn(todas && 'motion-safe:animate-spin')} /> {todas ? t('pantalla-mis-reglas.estado.comprobando') : t('pantalla-mis-reglas.accion.comprobar_todas')}</button>
                {m.fallos[TODAS] && <p role="alert" className="text-sm text-destructive">{m.fallos[TODAS]}</p>}
              </div>
            )}
            {d.reglas.length ? (
              <ul className="mt-3 flex flex-col gap-1">
                {d.reglas.map((r) => <Regla key={r.id} a={a} r={r} m={m} tipo={tipo} nombreTipo={nombreTipo} deCarpeta={deCarpeta} todas={todas} alQuitar={() => setQuitando(r)} decir={setDicho} />)}
              </ul>
            ) : (
              <div className="mt-2">
                <p className="max-w-[64ch] text-muted-foreground">{t('pantalla-mis-reglas.vacio.texto')}</p>
                {/* con algo escrito no se ofrecen: elegir uno lo borraría */}
                {!b.texto.trim() && (
                  <>
                    <p className="mt-4 mb-1.5 text-[13px] text-muted-foreground">{t('pantalla-mis-reglas.vacio.prueba_con')}</p>
                    <ul className="flex flex-col items-start gap-1.5">
                      {ejemplos.map((x) => (
                        <li key={x.texto}><button type="button" onClick={() => (setB(x), campo.current?.focus())} className="min-h-10 cursor-pointer rounded-lg bg-[var(--campo)] px-3.5 py-2 text-left text-sm outline-none hover:bg-[var(--boton-gris)] focus-visible:outline-2 focus-visible:outline-ring">{x.texto}</button></li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </section>
        )}
      </div>

      <Dialog
        open={!!quitando}
        onClose={() => setQuitando(null)}
        title={t('pantalla-mis-reglas.quitar.titulo')}
        initialFocus="[data-no]"
        footer={
          <>
            <button type="button" data-no className={GRIS} onClick={() => setQuitando(null)}>{t('pantalla-mis-reglas.quitar.no')}</button>
            <button type="button" className={btn({ variant: 'danger', size: 'md' })} disabled={!!quitando && !!m.haciendo[quitando.id]} onClick={() => void quitar()}>{t('pantalla-mis-reglas.quitar.si')}</button>
          </>
        }
      >
        {quitando && (
          <div className="flex flex-col gap-2 px-5 pb-5 text-[15px]">
            <p className="font-medium break-words">{quitando.texto}</p>
            <p className="text-muted-foreground">{alcanceDe(quitando) === 'app' ? t('pantalla-mis-reglas.quitar.texto') : t('pantalla-mis-reglas.quitar.texto_todas')}</p>
            {m.fallos[quitando.id] && <p role="alert" className="text-sm text-destructive">{m.fallos[quitando.id]}</p>}
          </div>
        )}
      </Dialog>
    </div>
  )
}

const Ficha = ({ children }: { children: ReactNode }) => <span className="inline-flex min-h-6 items-center gap-1.5 rounded-md bg-[var(--boton-gris)] px-2 py-0.5 text-xs text-muted-foreground">{children}</span>

function Regla({ a, r, m, tipo, nombreTipo, deCarpeta, todas, alQuitar, decir }: { a: App; r: ReglaConResultado; m: UsoMisReglas; tipo: string; nombreTipo?: string; deCarpeta: boolean; todas: boolean; alQuitar: () => void; decir: (x: string) => void }) {
  const t = useT()
  const id = useId()
  const [edita, setEdita] = useState<Borrador | null>(null)
  const campo = useRef<HTMLTextAreaElement>(null)
  const botonEditar = useRef<HTMLButtonElement>(null)
  const abierta = !!edita
  const antes = useRef(abierta)
  // al abrir, a escribir; al cerrar, de vuelta al botón
  useEffect(() => {
    if (antes.current !== abierta) (abierta ? campo.current : botonEditar.current)?.focus()
    antes.current = abierta
  }, [abierta])

  const haciendo = m.haciendo[r.id]
  const estado = estadoVisto(r, deCarpeta, todas || haciendo === 'comprobar')
  const { color, icono: Icono } = VISTO[estado]
  const alcance = alcanceDe(r)
  const puede = comprobable(r, deCarpeta)
  const cambios = edita && edita.texto.trim() ? cambiosDe(r, edita) : null
  const explica = m.explica[r.id]

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    if (!cambios || haciendo === 'guardar') return
    if (!(await m.editar(r.id, cambios))) return
    setEdita(null)
    decir(t('pantalla-mis-reglas.aviso.guardada'))
  }
  const aprobar = async () => {
    if (!r.prueba || haciendo) return
    const d = await m.aprobar(r.id, r.prueba.huella)
    const nueva = d?.reglas.find((x) => x.id === r.id)
    if (!nueva) return
    decir(t('pantalla-mis-reglas.aviso.aprobada'))
    if (comprobable(nueva, deCarpeta)) await m.comprobar(r.id)
  }

  if (edita)
    return (
      <li className="rounded-[10px] bg-background px-4 py-4">
        <form onSubmit={(e) => void guardar(e)} onKeyDown={(e) => e.key === 'Escape' && !e.nativeEvent.isComposing && setEdita(null)} aria-label={t('pantalla-mis-reglas.form.editar')}>
          <Campos a={a} tipo={tipo} b={edita} alCambiar={setEdita} campo={campo} />
          {pierdePrueba(r, edita) && <p role="status" className="mt-3 rounded-lg bg-aviso/10 px-3.5 py-2.5 text-sm">{t('pantalla-mis-reglas.form.pierde_prueba')}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button type="submit" className={AZUL} disabled={!cambios || haciendo === 'guardar'}>{haciendo === 'guardar' ? t('pantalla-mis-reglas.accion.guardando') : t('pantalla-mis-reglas.accion.guardar')}</button>
            <button type="button" className={GRIS} onClick={() => setEdita(null)}>{t('pantalla-mis-reglas.accion.cancelar')}</button>
            {m.fallos[r.id] && <p role="alert" className="min-w-0 flex-[1_1_240px] text-sm text-destructive">{m.fallos[r.id]}</p>}
          </div>
        </form>
      </li>
    )

  return (
    <li aria-labelledby={id} data-estado={estado} className="flex items-start gap-3 rounded-[10px] px-2 py-3 hover:bg-foreground/[0.025]">
      <span aria-hidden style={tinta(color)} className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] bg-[color-mix(in_oklab,var(--c)_16%,transparent)] text-(--c)"><Icono className={cn('size-3', estado === 'comprobando' && 'motion-safe:animate-spin')} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
          <p id={id} className={cn('min-w-0 flex-[1_1_260px] font-medium break-words', !r.activa && 'text-muted-foreground')}>{r.texto}</p>
          <span style={tinta(color)} className="text-[13px] font-medium text-(--c)">{nombreEstado(t, estado)}</span>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <Ficha>{alcance === 'app' ? t('pantalla-mis-reglas.alcance.app', { app: a.nombre }) : alcance === 'siempre' ? t('pantalla-mis-reglas.alcance.siempre') : <><IconoTipoApp tipo={tipo} tamano={16} />{nombreTipo ? t('pantalla-mis-reglas.alcance.tipo_nombre', { tipo: nombreTipo }) : t('pantalla-mis-reglas.alcance.tipo')}</>}</Ficha>
          {r.modo === 'comprueba' && <Ficha>{t('pantalla-mis-reglas.modo.comprueba')}</Ficha>}
        </div>

        {r.activa && r.modo === 'comprueba' && (
          <div className="mt-2 flex flex-col gap-1.5 text-sm">
            {r.prueba?.aprobada && <p className="break-words text-muted-foreground">{t('pantalla-mis-reglas.regla.prueba', { prueba: r.prueba.enPalabras })}</p>}
            {(estado === 'falla' || estado === 'persona' || estado === 'vieja') && r.resultado.detalle && <p className="break-words">{r.resultado.detalle}</p>}
            {estado === 'vieja' && <p className="text-muted-foreground">{t('pantalla-mis-reglas.regla.vieja_explica')}</p>}
            {estado === 'noEnCarpeta' && <p className="text-muted-foreground">{t('pantalla-mis-reglas.regla.no_en_carpeta')}</p>}
            {puede && r.resultado.cuando && estado !== 'comprobando' && <p className="text-[13px] text-muted-foreground">{t('pantalla-mis-reglas.regla.cuando', { cuando: cuando(r.resultado.cuando) })}</p>}
          </div>
        )}

        {r.activa && estado === 'sinPrueba' && (
          <div className="mt-2.5 flex flex-col items-start gap-2 text-sm">
            <p className="max-w-[72ch] text-muted-foreground">{explica ? t('pantalla-mis-reglas.propuesta.no_hay') : t('pantalla-mis-reglas.propuesta.falta')}</p>
            {explica && <p className="max-w-[72ch] break-words">{explica}</p>}
            <button type="button" className={btn({ variant: explica ? 'outline' : 'primary', size: 'sm' })} aria-disabled={!!haciendo} onClick={() => haciendo || void m.proponer(r.id)}><Sparkles /> {haciendo === 'proponer' ? t('pantalla-mis-reglas.propuesta.buscando') : explica ? t('pantalla-mis-reglas.propuesta.otra') : t('pantalla-mis-reglas.propuesta.pedir')}</button>
          </div>
        )}
        {estado === 'porAprobar' && r.prueba && (
          <div className="mt-2.5 rounded-lg bg-background px-4 py-3.5 text-sm">
            <p className="text-[13px] text-muted-foreground">{t('pantalla-mis-reglas.propuesta.titulo')}</p>
            <p className="mt-1 max-w-[72ch] text-[15px] break-words">{r.prueba.enPalabras}</p>
            <p className="mt-1.5 max-w-[72ch] text-[13px] text-muted-foreground">{deCarpeta && r.prueba.que.forma !== 'texto' ? t('pantalla-mis-reglas.regla.no_en_carpeta') : t('pantalla-mis-reglas.propuesta.aclara')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btn({ variant: 'primary', size: 'sm' })} aria-disabled={!!haciendo} onClick={() => void aprobar()}><Check /> {haciendo === 'aprobar' ? t('pantalla-mis-reglas.accion.guardando') : t('pantalla-mis-reglas.propuesta.aprobar')}</button>
              <button type="button" className={btn({ size: 'sm' })} aria-disabled={!!haciendo} onClick={() => haciendo || void m.proponer(r.id)}>{haciendo === 'proponer' ? t('pantalla-mis-reglas.propuesta.buscando') : t('pantalla-mis-reglas.propuesta.otra')}</button>
            </div>
          </div>
        )}

        {explica && estado !== 'sinPrueba' && r.activa && r.modo === 'comprueba' && <p role="status" className="mt-2 max-w-[72ch] text-sm break-words text-muted-foreground">{explica}</p>}
        <div role="group" aria-labelledby={id} className="mt-1.5 -ml-3 flex flex-wrap">
          {puede && <button type="button" className={SUAVE} aria-disabled={estado === 'comprobando' || !!haciendo} onClick={() => estado === 'comprobando' || haciendo || void m.comprobar(r.id)}>{r.resultado.cuando ? t('pantalla-mis-reglas.accion.comprobar_de_nuevo') : t('pantalla-mis-reglas.accion.comprobar')}</button>}
          {r.activa && r.modo === 'comprueba' && r.prueba?.aprobada && <button type="button" className={SUAVE} aria-disabled={estado === 'comprobando' || !!haciendo} onClick={() => estado === 'comprobando' || haciendo || void m.proponer(r.id)}>{haciendo === 'proponer' ? t('pantalla-mis-reglas.propuesta.buscando') : t('pantalla-mis-reglas.propuesta.otra')}</button>}
          <button ref={botonEditar} type="button" className={SUAVE} onClick={() => setEdita({ texto: r.texto, modo: r.modo, alcance })}>{t('pantalla-mis-reglas.accion.editar')}</button>
          <button type="button" className={SUAVE} aria-disabled={!!haciendo} onClick={() => haciendo || void m.editar(r.id, { activa: !r.activa }).then((d) => d && decir(r.activa ? t('pantalla-mis-reglas.aviso.apagada') : t('pantalla-mis-reglas.aviso.encendida')))}>
            {alcance === 'app' ? (r.activa ? t('pantalla-mis-reglas.accion.apagar') : t('pantalla-mis-reglas.accion.encender')) : r.activa ? t('pantalla-mis-reglas.accion.apagar_todas') : t('pantalla-mis-reglas.accion.encender_todas')}
          </button>
          <button type="button" className={SUAVE} onClick={alQuitar}>{t('pantalla-mis-reglas.accion.quitar')}</button>
        </div>
        {m.fallos[r.id] && <p role="alert" className="mt-1 text-sm break-words text-destructive">{m.fallos[r.id]}</p>}
      </div>
    </li>
  )
}
