/** Las páginas de «Mi app» (mapa, guardar copia) y las partes que juntan «Revisar» y «Terminar» (routes/mi/vistas.tsx). */
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowUpRight, Check, Eye, Lock, Pencil, RefreshCw } from '@/components/icons'
import { LogoDe } from '@/components/LogoDe'
import { Avance, Barra, Cabeza, Caja, Dicho, ElegirApp, entrada, Espera, Hoja, Lista, Numero, Pestanas, Punto, Renglon, SinApp, useMiApp } from '@/components/piezas-ui'
import { btn, Button } from '@/components/ui'
import { Selector } from '@/components/Selector'
import { cn } from '@/lib/cn'
import { t as tr, useT, locale } from '@/lib/idioma'
import { usePedirle } from '@/lib/pedirle'
import { andando, pedir, textoDe, useDatos, useMia, type Detalle, type Resumen } from '@/lib/taller'
import { textoRegla } from '@/lib/textos-reglas'

type Pagina = { titulo: (a: Resumen) => ReactNode; bajada: ReactNode; ancho?: string; acciones?: (a: Resumen) => ReactNode; sinHacer?: boolean }
/** Lo que se repite: cuál app, si ya está hecha, y la carga de sus datos. */
function Marco({ p, ver }: { p: Pagina; ver: (a: Resumen) => ReactNode }) {
  const tr = useT()
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <Hoja titulo={tr('pantalla-mi-3.comun.mi_app')}><Dicho>{error}</Dicho></Hoja> : <SinApp para={tr('pantalla-mi-3.marco.sin_app')} />
  return (
    <Hoja titulo={p.titulo(app)} bajada={p.bajada} ancho={p.ancho} acciones={<><ElegirApp />{p.acciones?.(app)}</>}>
      {app.hecha || p.sinHacer ? (
        <div key={app.id} className="contents">{ver(app)}</div>
      ) : (
        <SinTerminar app={app} />
      )}
    </Hoja>
  )
}
/** Lo que se dice mientras la app no está hecha: si trabaja, si espera una decisión, y cómo llegar ahí. */
export function SinTerminar({ app }: { app: Resumen }) {
  const tr = useT()
  const espera = !andando(app.fase) && (app.pausa === 'copia' || app.pausa === 'gasto')
  const ir = (t: string) => <Link to="/mi" className={btn({ variant: 'primary', size: 'md' })}>{t}</Link>
  if (espera)
    return (
      <Dicho tono="azul" titulo={tr('pantalla-mi-3.sin_terminar.espera_titulo')} der={ir(tr('pantalla-mi-3.sin_terminar.ir_decidir'))}>
        {app.pausa === 'copia' ? tr('pantalla-mi-3.sin_terminar.mira_copia') : tr('pantalla-mi-3.sin_terminar.limite_gasto')}
      </Dicho>
    )
  return (
    <Dicho tono="azul" titulo={andando(app.fase) ? tr('pantalla-mi-3.sin_terminar.haciendo') : tr('pantalla-mi-3.sin_terminar.sin_hacer')} der={ir(andando(app.fase) ? tr('pantalla-mi-3.sin_terminar.ver_como_va') : tr('pantalla-mi-3.sin_terminar.ver_como_quedo'))}>
      {tr('pantalla-mi-3.sin_terminar.cuando_termine')}
    </Dicho>
  )
}
export const Cargada = <T,>({ d, children }: { d: { datos: T | null; error: string; otraVez: () => void }; children: (x: T) => ReactNode }) => {
  const tr = useT()
  return d.datos ? children(d.datos) : d.error ? <Dicho der={<Button size="md" onClick={d.otraVez}>{tr('pantalla-mi-3.comun.reintentar')}</Button>}>{d.error}</Dicho> : <Espera>{tr('pantalla-mi-3.cargada.mirando')}</Espera>
}

// ---------------------------------------------------------------- qué falta
export interface Paso { id: string; titulo: string; porque: string; listo: boolean; hacer?: string; conexion?: string }
export type DatosFalta = { pasos: Paso[]; detalles: Detalle[] }
type Cargable<T> = { datos: T | null; error: string; otraVez: () => void }

// ---------------------------------------------------------------- revisar
export interface Revision { partes: number; colores: { archivo: string; nombre: string; colores: number }[]; huecos: { nombre: string; usadoEn: string[] }[]; problemas: { nombre: string; archivo: string; que: string[] }[]; conServidor: boolean; reglas: Resumen['reglas']; pagina: boolean }
export function Revisar({ a, d: dado }: { a: Resumen; d?: Cargable<Revision> }) {
  const tr = useT()
  const propio = useDatos<Revision>(dado ? null : `/apps/${a.id}/revision`)
  const d = dado ?? propio
  const pedirle = usePedirle()
  return (
    <Cargada d={d}>
      {(r) => {
        const max = Math.max(1, ...r.colores.map((c) => c.colores))
        const suma = r.colores.reduce((s, c) => s + c.colores, 0)
        return (
          <>
            <div className="flex flex-wrap gap-4">
              <Numero titulo={tr('pantalla-mi-3.revisar.partes')} valor={r.partes} />
              <Numero titulo={tr('pantalla-mi-3.revisar.por_mejorar')} valor={r.problemas.length} nota={r.problemas.length === 1 ? tr('pantalla-mi-3.comun.lugar') : tr('pantalla-mi-3.comun.lugares')} />
              <Numero titulo={tr('pantalla-mi-3.revisar.colores_sueltos')} valor={suma} />
              {r.reglas && <Numero titulo={tr('pantalla-mi-3.revisar.pruebas_pasadas')} valor={r.reglas.cumple} nota={tr('pantalla-mi-3.revisar.de_total', { n: r.reglas.total })} />}
            </div>
            <div className="flex flex-wrap items-start gap-5">
              <Caja className="flex-[3_1_440px]">
                <Cabeza nota={r.colores.length ? tr('pantalla-mi-3.revisar.en_lugares', { n: r.colores.length }) : undefined} der={r.colores.length > 0 && <Button variant="primary" onClick={() => pedirle(`Junta los colores sueltos en un solo lugar para poder cambiarlos de una vez, sin que cambie cómo se ve nada. Están en: ${r.colores.slice(0, 12).map((c) => c.archivo).join(', ')}.`)}><Pencil /> {tr('pantalla-mi-3.revisar.pedir_que_los_junte')}</Button>}>
                  {tr('pantalla-mi-3.revisar.colores_sueltos')}
                </Cabeza>
                <p className="px-5 pt-4 pb-1 text-muted-foreground">{r.colores.length ? tr('pantalla-mi-3.revisar.colores_detalle_muchos') : tr('pantalla-mi-3.revisar.colores_detalle_juntos')}</p>
                <div className="mt-3" />
                <Lista>
                  {r.colores.slice(0, 12).map((c) => (
                    <li key={c.archivo} className="flex items-center gap-4 px-5 py-3" title={c.archivo}>
                      <span className="min-w-0 flex-1 truncate font-medium">{c.nombre}</span>
                      <Barra parte={(c.colores / max) * 100} className="max-w-32" />
                      <span className="w-20 text-right text-sm text-muted-foreground tabular-nums">{tr('pantalla-mi-3.revisar.colores_cuenta', { n: c.colores })}</span>
                    </li>
                  ))}
                </Lista>
              </Caja>
              <div className="flex min-w-0 flex-[2_1_280px] flex-col gap-5">
                <Caja>
                  <Cabeza>{tr('pantalla-mi-3.revisar.que_es')}</Cabeza>
                  <Lista>
                    <Renglon titulo={r.pagina ? tr('pantalla-mi-3.revisar.una_pagina') : tr('pantalla-mi-3.revisar.una_app_web')} detalle={tr('pantalla-mi-3.revisar.se_ve_en')} />
                    <Renglon titulo={r.conServidor ? tr('pantalla-mi-3.revisar.guarda_datos') : tr('pantalla-mi-3.revisar.no_guarda_datos')} detalle={r.conServidor ? tr('pantalla-mi-3.revisar.cuentas_y_gente') : tr('pantalla-mi-3.revisar.solo_informacion')} />
                  </Lista>
                </Caja>
                {!!r.problemas.length && (
                  <Caja>
                    <Cabeza nota={r.problemas.length}>{tr('pantalla-mi-3.revisar.conviene_ordenar')}</Cabeza>
                    <Lista>
                      {r.problemas.slice(0, 8).map((p) => (
                        <Renglon key={p.archivo} titulo={p.nombre} detalle={p.que.join('. ')} />
                      ))}
                    </Lista>
                  </Caja>
                )}
              </div>
            </div>
          </>
        )
      }}
    </Cargada>
  )
}

// ---------------------------------------------------------------- qué agregar
export interface Agregar { faltan: { nombre: string; pieza: { id: string; titulo: string; libreria: string } | null }[]; tienes: string[]; grandes: [string, string][]; aMano: unknown[] }

// ---------------------------------------------------------------- pruebas
export interface Prueba { n: number; regla: string; estado: string; detalle: string; ejemplo?: { repo: string; url: string } }
export const GRUPO: Record<string, string> = {
  get api() { return tr('pantalla-mi-3.grupo.api') },
  get aprendizaje() { return tr('pantalla-mi-3.grupo.aprendizaje') },
  get archivos() { return tr('pantalla-mi-3.grupo.archivos') },
  get ataques() { return tr('pantalla-mi-3.grupo.ataques') },
  get celular() { return tr('pantalla-mi-3.grupo.celular') },
  get chat() { return tr('pantalla-mi-3.grupo.chat') },
  get contabilidad() { return tr('pantalla-mi-3.grupo.contabilidad') },
  get contenido() { return tr('pantalla-mi-3.grupo.contenido') },
  get cuentas() { return tr('pantalla-mi-3.grupo.cuentas') },
  get datos() { return tr('pantalla-mi-3.grupo.datos') },
  get delivery() { return tr('pantalla-mi-3.grupo.delivery') },
  get experiencia() { return tr('pantalla-mi-3.grupo.experiencia') },
  get externos() { return tr('pantalla-mi-3.grupo.externos') },
  get ia() { return tr('pantalla-mi-3.grupo.ia') },
  get juego() { return tr('pantalla-mi-3.grupo.juego') },
  get operacion() { return tr('pantalla-mi-3.grupo.operacion') },
  get pagos() { return tr('pantalla-mi-3.grupo.pagos') },
  get permisos() { return tr('pantalla-mi-3.grupo.permisos') },
  get privacidad() { return tr('pantalla-mi-3.grupo.privacidad') },
  get reservas() { return tr('pantalla-mi-3.grupo.reservas') },
  get salud() { return tr('pantalla-mi-3.grupo.salud') },
  get secretos() { return tr('pantalla-mi-3.grupo.secretos') },
  get suscripciones() { return tr('pantalla-mi-3.grupo.suscripciones') },
  get tareas() { return tr('pantalla-mi-3.grupo.tareas') },
  get tienda() { return tr('pantalla-mi-3.grupo.tienda') },
  get velocidad() { return tr('pantalla-mi-3.grupo.velocidad') },
  get video() { return tr('pantalla-mi-3.grupo.video') },
}
type Cual = 'todas' | 'mal' | 'aparte'
export function Repetir({ a }: { a: Resumen }) {
  const tr = useT()
  const ir = useNavigate()
  const [error, setError] = useState('')
  const probar = () => pedir(`/apps/${a.id}/revisar`, {}).then(() => ir({ to: '/mi' }), (e) => setError(textoDe(e)))
  return (
    <>
      <Button variant="primary" size="md" disabled={andando(a.fase)} onClick={() => void probar()}><RefreshCw /> {tr('pantalla-mi-3.pruebas.probar_de_nuevo')}</Button>
      {error && <span role="alert" className="basis-full text-sm text-destructive">{error}</span>}
    </>
  )
}
export type DatosPruebas = { reglas: Resumen['reglas']; grupos: { grupo: string; lista: Prueba[] }[] }
export function Pruebas({ a, d: dado }: { a: Resumen; d?: Cargable<DatosPruebas> }) {
  const tr = useT()
  const propio = useDatos<DatosPruebas>(dado ? null : `/apps/${a.id}/pruebas`)
  const d = dado ?? propio
  const [g, setG] = useState('')
  const [cual, setCual] = useState<Cual>('todas')
  return (
    <Cargada d={d}>
      {({ reglas, grupos }) => {
        if (!reglas || !grupos.length) return <Dicho tono="azul" titulo={a.tipo === 'pagina' ? tr('pantalla-mi-3.pruebas.pagina_no_necesita') : tr('pantalla-mi-3.pruebas.todavia_no_pruebo')}>{a.tipo === 'pagina' ? tr('pantalla-mi-3.pruebas.pagina_solo_informacion') : tr('pantalla-mi-3.pruebas.al_terminar')}</Dicho>
        const actual = grupos.find((x) => x.grupo === g) ?? grupos[0]!
        const mal = (p: Prueba) => p.estado === 'falta'
        const aparte = (p: Prueba) => p.estado !== 'cumple' && !mal(p)
        const ver = actual.lista.filter((p) => (cual === 'mal' ? mal(p) : cual === 'aparte' ? aparte(p) : true))
        return (
          <>
            <section className="flex flex-col gap-3 rounded-xl bg-card px-5 py-4">
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono text-3xl font-semibold tabular-nums">{reglas.cumple}</span>
                <span className="text-muted-foreground">{tr('pantalla-mi-3.pruebas.de_pasadas', { n: reglas.total })}</span>
              </p>
              <Avance hechas={reglas.cumple} total={reglas.total} />
            </section>
            <div className="flex flex-wrap items-start gap-5">
              <Caja className="flex-[1_1_220px] p-2 max-md:hidden">
                <ul>
                  {grupos.map((x) => {
                    const ok = x.lista.every((p) => p.estado === 'cumple')
                    return (
                      <li key={x.grupo}>
                        <button type="button" onClick={() => setG(x.grupo)} aria-pressed={x === actual} className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', x === actual && 'bg-accent')}>
                          <span className="min-w-0 flex-1 truncate">{GRUPO[x.grupo] ?? x.grupo}</span>
                          {ok ? <Check className="size-4 text-enlace" aria-label={tr('pantalla-mi-3.pruebas.todas_pasadas')} /> : <span className="text-sm text-muted-foreground tabular-nums">{tr('pantalla-mi-3.pruebas.cuantas_de', { n: x.lista.filter((p) => p.estado === 'cumple').length, total: x.lista.length })}</span>}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </Caja>
                <Caja className="flex-[3_1_440px]">
                  <Cabeza der={<Pestanas etiqueta={tr('pantalla-mi-3.pruebas.cuales_ver')} valor={cual} alCambiar={setCual} opciones={[['todas', tr('pantalla-mi-3.pruebas.op_todas')], ['mal', tr('pantalla-mi-3.pruebas.op_fallan')], ['aparte', tr('pantalla-mi-3.pruebas.op_sin_probar')]]} />}>{GRUPO[actual.grupo] ?? actual.grupo}</Cabeza>
                  <div className="p-3 md:hidden">
                    <Selector etiqueta={tr('pantalla-mi-3.pruebas.tema')} estilo="campo" tamano="grande" className="w-full" valor={actual.grupo} onCambio={setG} opciones={grupos.map((x) => ({ valor: x.grupo, texto: GRUPO[x.grupo] ?? x.grupo }))} />
                  </div>
                {ver.length ? (
                  <Lista>
                    {ver.map((p) => (
                      <Renglon key={p.n} antes={<Punto estado={p.estado === 'cumple' ? 'listo' : mal(p) ? 'mal' : 'falta'} />} titulo={<span className="font-medium">{textoRegla(tr, p)}</span>} detalle={p.detalle}>
                        {p.ejemplo && <a href={p.ejemplo.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-enlace hover:underline">{tr('pantalla-mi-3.pruebas.asi_lo_hace', { repo: p.ejemplo.repo.split('/')[1] })} <ArrowUpRight className="size-3.5" /></a>}
                      </Renglon>
                    ))}
                  </Lista>
                ) : (
                  <p className="px-5 py-6 text-muted-foreground">{cual === 'mal' ? tr('pantalla-mi-3.pruebas.no_falla_ninguna') : tr('pantalla-mi-3.pruebas.sin_probar_queda')}</p>
                )}
              </Caja>
            </div>
          </>
        )
      }}
    </Cargada>
  )
}

// ---------------------------------------------------------------- guardar copia
interface Copias { copia: { cuenta: string; repo: string; url: string; publica: boolean; cuando: string } | null; cuentas: { usuario: string; activa: boolean }[] | null; nombre: string }
export const CopiaPage = () => {
  const tr = useT()
  return <Marco p={{ titulo: () => tr('pantalla-mi-3.copia.titulo'), bajada: tr('pantalla-mi-3.copia.bajada') }} ver={(a) => <Copia a={a} />} />
}
function Copia({ a }: { a: Resumen }) {
  const tr = useT()
  const d = useDatos<Copias>(`/apps/${a.id}/copia`)
  return (
    <div className="flex flex-wrap items-start gap-5">
      <div className="min-w-0 flex-[3_1_400px]"><Cargada d={d}>{(c) => <Guardar key={c.copia?.cuando ?? ''} a={a} c={c} alGuardar={d.otraVez} />}</Cargada></div>
      <div className="flex min-w-0 flex-[2_1_280px] flex-col gap-5">
        <Caja>
          <Cabeza der={<LogoDe nombre="GitHub" />}>{tr('pantalla-mi-3.copia.que_es_github')}</Cabeza>
          <p className="px-5 py-4 text-muted-foreground">{tr('pantalla-mi-3.copia.github_explica')}</p>
        </Caja>
        <Caja>
          <Cabeza>{tr('pantalla-mi-3.copia.que_se_guarda')}</Cabeza>
          <Lista>
            <Renglon antes={<Punto />} titulo={tr('pantalla-mi-3.copia.app_completa')} detalle={tr('pantalla-mi-3.copia.paginas_textos')} />
            <Renglon antes={<Lock className="size-5 text-aviso" aria-hidden />} titulo={tr('pantalla-mi-3.copia.claves_no')} detalle={tr('pantalla-mi-3.copia.claves_donde')} />
            <Renglon antes={<Lock className="size-5 text-aviso" aria-hidden />} titulo={tr('pantalla-mi-3.copia.datos_gente_no')} detalle={tr('pantalla-mi-3.copia.datos_donde')} />
          </Lista>
        </Caja>
      </div>
    </div>
  )
}
function Guardar({ a, c, alGuardar }: { a: Resumen; c: Copias; alGuardar: () => void }) {
  const tr = useT()
  // sin elegir una cuenta no se guarda: hay gente con más de una, y equivocarse publica en el lugar que no era
  const [usuario, setUsuario] = useState(c.copia?.cuenta ?? (c.cuentas?.length === 1 ? c.cuentas[0]!.usuario : ''))
  const [nombre, setNombre] = useState(c.copia?.repo.split('/')[1] ?? c.nombre)
  const [publica, setPublica] = useState(false)
  const [seguro, setSeguro] = useState(false)
  const [estado, setEstado] = useState<'' | 'guardando' | string>('')
  const { cargar } = useMia()
  if (!c.cuentas) return (
    <Dicho tono="azul" titulo={tr('pantalla-mi-3.guardar.primero_entrar')} der={<a className={btn({ size: 'md' })} href="https://cli.github.com" target="_blank" rel="noreferrer">{tr('pantalla-mi-3.guardar.bajar_programa')} <ArrowUpRight /></a>}>
      {tr('pantalla-mi-3.guardar.instala_antes')}<strong className="select-all">gh auth login</strong>{tr('pantalla-mi-3.guardar.instala_despues')}
    </Dicho>
  )
  const guardar = async () => {
    setEstado('guardando')
    try {
      await pedir(`/apps/${a.id}/copia`, { usuario, nombre, publica: !c.copia && publica, confirmo: true })
      setEstado('')
      alGuardar()
      void cargar()
    } catch (e) {
      setEstado(textoDe(e))
    }
  }
  const guardando = estado === 'guardando'
  return (
    <Caja className="space-y-5 p-5">
      {c.copia && (
        <div className="flex flex-wrap items-center gap-3">
          <Punto />
          <p className="min-w-0 flex-1">
            <span className="font-semibold">{tr('pantalla-mi-3.guardar.guardada_en', { cuenta: c.copia.cuenta })}</span>
            <span className="block text-sm text-muted-foreground">{c.copia.publica ? tr('pantalla-mi-3.guardar.cualquiera_puede') : tr('pantalla-mi-3.guardar.solo_tu_ves')} · {new Intl.DateTimeFormat(locale(), { dateStyle: 'long', timeStyle: 'short' }).format(new Date(c.copia.cuando))}</span>
          </p>
          <a href={c.copia.url} target="_blank" rel="noreferrer" className={btn({ size: 'md' })}>{tr('pantalla-mi-3.guardar.verla')} <ArrowUpRight /></a>
        </div>
      )}
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (seguro) void guardar()
          else setSeguro(true)
        }}
      >
        {!c.copia && (
          <>
            <fieldset>
              <legend className="font-semibold">{tr('pantalla-mi-3.guardar.en_que_cuenta')}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {c.cuentas.map((x) => (
                  <label key={x.usuario} className={cn('relative flex cursor-pointer items-center gap-2.5 rounded-lg px-3.5 py-2.5 font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring', usuario === x.usuario ? 'bg-ring/15 text-foreground' : 'bg-[var(--boton-gris)]')}>
                    <input type="radio" name="cuenta" className="sr-only" checked={usuario === x.usuario} onChange={() => (setUsuario(x.usuario), setSeguro(false))} />
                    <span className="grid size-7 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground" aria-hidden>{x.usuario[0]!.toUpperCase()}</span>
                    {x.usuario}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="repo" className="font-semibold">{tr('pantalla-mi-3.guardar.que_nombre')}</label>
              <input id="repo" required className={cn(entrada, 'mt-2')} maxLength={100} value={nombre} onChange={(e) => (setNombre(e.target.value), setSeguro(false))} />
            </div>
            <fieldset>
              <legend className="font-semibold">{tr('pantalla-mi-3.guardar.quien_puede_ver')}</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {([[false, Lock, tr('pantalla-mi-3.guardar.solo_yo'), tr('pantalla-mi-3.guardar.nadie_mas')], [true, Eye, tr('pantalla-mi-3.guardar.cualquiera'), tr('pantalla-mi-3.guardar.todo_mundo')]] as const).map(([v, I, t, s]) => (
                  <label key={t} className={cn('relative flex cursor-pointer gap-3 rounded-lg px-4 py-3 has-focus-visible:ring-2 has-focus-visible:ring-ring', publica === v ? 'bg-ring/15' : 'bg-[var(--boton-gris)]')}>
                    <input type="radio" name="quien-ve" className="sr-only" checked={publica === v} onChange={() => (setPublica(v), setSeguro(false))} />
                    <I className="mt-0.5 size-5 shrink-0 text-enlace" aria-hidden />
                    <span><span className="block font-semibold">{t}</span><span className="block text-sm text-muted-foreground">{s}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}
        {estado && !guardando && <Dicho>{estado}</Dicho>}
        {seguro && <Dicho tono={publica && !c.copia ? 'aviso' : 'azul'}>{tr('pantalla-mi-3.guardar.voy_a_guardar')}<strong>{usuario}/{nombre}</strong>{tr('pantalla-mi-3.guardar.y')}{(c.copia ? c.copia.publica : publica) ? <strong>{tr('pantalla-mi-3.guardar.podra_ver_cualquiera')}</strong> : tr('pantalla-mi-3.guardar.solo_la_veras_tu')}{tr('pantalla-mi-3.guardar.esta_bien')}</Dicho>}
        <div className="flex gap-3">
          {seguro && <Button size="lg" disabled={guardando} onClick={() => setSeguro(false)}>{tr('pantalla-mi-3.guardar.no_corregir')}</Button>}
          <Button type="submit" variant="primary" size="lg" className="flex-1" disabled={!usuario || !nombre.trim() || guardando}>{guardando ? tr('pantalla-mi-3.guardar.guardando') : seguro ? tr('pantalla-mi-3.guardar.si_guardarla') : c.copia ? tr('pantalla-mi-3.guardar.ultimos_cambios') : tr('pantalla-mi-3.guardar.mi_copia')}</Button>
        </div>
      </form>
    </Caja>
  )
}

