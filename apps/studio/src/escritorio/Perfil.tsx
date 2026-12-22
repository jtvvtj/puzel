/**
 * «Reglas para todo software» y «Programa de terminal»: las reglas de Puzel que sirven para cualquier app, en cualquier
 * lenguaje (packages/puzel/src/perfiles). Pide GET /apps/:id/perfil (el último resultado y la ficha de arranque) y
 * POST /apps/:id/perfil para revisar de nuevo ({ arranque } para guardar la ficha que la persona confirmó). Los tipos
 * repiten los de packages/puzel/src/perfiles/tipos.ts.
 */
import { useState } from 'react'
import { ArrowUpRight, Check, RefreshCw } from '@/components/icons'
import { Cabeza, Caja, Dicho, Espera, Lista, Pestanas, Punto, Renglon } from '@/components/piezas-ui'
import { Muro } from '@/components/Puzle'
import { Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useT, locale } from '@/lib/idioma'
import { pedir, textoDe, useDatos, type Resumen } from '@/lib/taller'

export interface ReglaPerfil { id: string; regla: string; porque: string; estado: 'cumple' | 'falta' | 'sin-medir'; detalle: string; donde?: string[]; enlace: string }
export interface SeccionPerfil { id: 'universal' | 'terminal' | 'agentes' | 'bibliotecas' | 'empresa' | 'electronica' | 'juegos' | 'inversa'; titulo: string; reglas: ReglaPerfil[]; puntaje: { cumple: number; total: number } }
export interface Paso { cmd: string[]; red?: boolean }
export type TareaAgente = { modo: 'comando'; cmd: string[] } | { modo: 'http'; encender: string[]; puerto: number; ruta: string; campo: string }
export interface FichaArranque { lenguaje: string; instalar: Paso[]; compilar: Paso[]; probar: Paso[]; encender: Paso[]; programa: string[] | null; puerto: number | null; desde: string[]; confirmada: boolean; notas: string[]; agente?: TareaAgente | null }
export interface ResultadoPerfil {
  cuando: string
  perfil: { lenguajes: string[]; manifiestos: string[]; terminal: boolean; motivo: string; web: boolean; tipos?: string[] }
  arranque: FichaArranque
  secciones: SeccionPerfil[]
  avisos: string[]
  tiempos: Record<string, number>
}
export interface DatosPerfil { resultado: ResultadoPerfil | null; arranque: FichaArranque }

const LENGUAJE: Record<string, string> = { javascript: 'JavaScript', typescript: 'TypeScript', python: 'Python', php: 'PHP', go: 'Go', rust: 'Rust', ruby: 'Ruby', java: 'Java', c: 'C', 'c++': 'C++', csharp: 'C#', shell: 'Shell' }
const cuando = (iso: string) => new Date(iso).toLocaleString(locale(), { dateStyle: 'long', timeStyle: 'short' })
const comoTexto = (ps: Paso[]) => ps.map((p) => p.cmd.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ')).join('\n')
/** Un comando por renglón; las palabras se separan por espacios (entre comillas, una sola). */
const deTexto = (t: string, red: boolean): Paso[] =>
  t.split('\n').map((l) => (l.match(/"[^"]*"|\S+/g) ?? []).map((a) => a.replace(/^"|"$/g, ''))).filter((c) => c.length).map((cmd) => (red ? { cmd, red } : { cmd }))

/** Las dos secciones, debajo de las pruebas (apps de Puzel) o solas (carpetas abiertas). */
export function Perfil({ a, datos: dados, alCambiar }: { a: Pick<Resumen, 'id'>; datos?: DatosPerfil; alCambiar?: () => void }) {
  const d = useDatos<DatosPerfil>(dados ? null : `/apps/${a.id}/perfil`)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [local, setLocal] = useState<DatosPerfil | null>(null)
  const [editar, setEditar] = useState(false)
  const t = useT()
  const datos = local ?? dados ?? d.datos
  const mandar = (cuerpo: object) => {
    setOcupado(true)
    setError('')
    pedir<DatosPerfil>(`/apps/${a.id}/perfil`, cuerpo).then((x) => (setLocal(x), setEditar(false), alCambiar?.()), (e) => setError(textoDe(e))).finally(() => setOcupado(false))
  }
  if (!datos) return d.error ? <Dicho der={<Button size="md" onClick={d.otraVez}>{t('pantalla-revisar.comun.reintentar')}</Button>}>{d.error}</Dicho> : <Espera>{t('pantalla-revisar.comun.mirando_app')}</Espera>
  const r = datos.resultado
  return (
    <>
      <Caja>
        <Cabeza nota={t('pantalla-revisar.perfil.gratis_nota')}>{t('pantalla-revisar.comun.reglas_cualquier_programa')}</Cabeza>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <Button variant="primary" size="md" disabled={ocupado} onClick={() => mandar({})}>
            <RefreshCw className={cn(ocupado && 'animate-spin')} /> {ocupado ? t('pantalla-revisar.perfil.revisando_minutos') : r ? t('pantalla-revisar.comun.revisar_de_nuevo') : t('pantalla-revisar.perfil.revisar_ahora')}
          </Button>
          <Button size="md" disabled={ocupado} onClick={() => setEditar((x) => !x)}>{editar ? t('pantalla-revisar.perfil.cerrar_ficha') : t('pantalla-revisar.perfil.como_instala_prueba')}</Button>
          {error && <span role="alert" className="basis-full text-sm text-destructive">{error}</span>}
        </div>
        {editar && <Ficha f={datos.arranque} ocupado={ocupado} guardar={(f) => mandar({ arranque: f })} />}
      </Caja>
      {!r ? (
        <Dicho tono="azul" titulo={t('pantalla-revisar.perfil.todavia_no_la_reviso')}>{t('pantalla-revisar.perfil.primera_vez')}</Dicho>
      ) : (
        <>
          {r.avisos.map((aviso) => <Dicho key={aviso} tono="aviso">{aviso}</Dicho>)}
          <p className="text-sm text-muted-foreground">
            {t('pantalla-revisar.perfil.revisada_el', { fecha: cuando(r.cuando) })}{r.perfil.lenguajes.length ? `. ${t('pantalla-revisar.perfil.esta_hecha_en', { lenguajes: r.perfil.lenguajes.slice(0, 3).map((l) => LENGUAJE[l] ?? l).join(', ') })}` : ''}. {r.perfil.terminal ? t('pantalla-revisar.perfil.es_programa_terminal', { motivo: r.perfil.motivo }) : r.perfil.web ? t('pantalla-revisar.perfil.parece_app_web') : ''}
          </p>
          {r.secciones.map((s) => <Seccion key={s.id} s={s} />)}
        </>
      )}
    </>
  )
}

function Ficha({ f, ocupado, guardar }: { f: FichaArranque; ocupado: boolean; guardar: (f: FichaArranque) => void }) {
  const t = useT()
  const [instalar, setInstalar] = useState(comoTexto(f.instalar))
  const [compilar, setCompilar] = useState(comoTexto(f.compilar))
  const [probar, setProbar] = useState(comoTexto(f.probar))
  const [programa, setPrograma] = useState((f.programa ?? []).join(' '))
  const [tarea, setTarea] = useState(f.agente?.modo === 'comando' ? comoTexto([{ cmd: f.agente.cmd }]) : '')
  const esAgente = f.agente !== undefined
  const campo = (titulo: string, ayuda: string, valor: string, cambiar: (v: string) => void, filas = 2) => (
    <label className="grid gap-1.5">
      <span className="font-medium">{titulo}</span>
      <span className="text-sm text-muted-foreground">{ayuda}</span>
      <textarea rows={filas} value={valor} onChange={(e) => cambiar(e.target.value)} spellCheck={false} className="rounded-lg border bg-fondo px-3 py-2 font-mono text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" />
    </label>
  )
  return (
    <div className="grid gap-4 border-t p-5">
      <p className="text-sm text-muted-foreground">
        {f.confirmada ? t('pantalla-revisar.ficha.ya_confirmaste') : f.desde.length ? t('pantalla-revisar.ficha.deduje_de', { desde: f.desde.join(', ') }) : t('pantalla-revisar.ficha.no_encontre')} {t('pantalla-revisar.ficha.un_comando_por_renglon')}
        {f.notas.length > 0 && ` ${f.notas.join(' ')}`}
      </p>
      {campo(t('pantalla-revisar.ficha.instalar'), t('pantalla-revisar.ficha.instalar_ayuda'), instalar, setInstalar)}
      {campo(t('pantalla-revisar.ficha.compilar'), t('pantalla-revisar.ficha.compilar_ayuda'), compilar, setCompilar)}
      {campo(t('pantalla-revisar.ficha.probar'), t('pantalla-revisar.ficha.probar_ayuda'), probar, setProbar)}
      {campo(t('pantalla-revisar.ficha.programa_terminal'), t('pantalla-revisar.ficha.programa_terminal_ayuda'), programa, setPrograma, 1)}
      {esAgente && campo(t('pantalla-revisar.ficha.tarea_agente'), t('pantalla-revisar.ficha.tarea_agente_ayuda', { tarea: '{tarea}' }), tarea, setTarea, 1)}
      <div>
        <Button variant="primary" size="md" disabled={ocupado} onClick={() => guardar({ ...f, instalar: deTexto(instalar, true), compilar: deTexto(compilar, false), probar: deTexto(probar, false), programa: deTexto(programa, false)[0]?.cmd ?? null, ...(esAgente ? { agente: deTexto(tarea, false)[0] ? { modo: 'comando' as const, cmd: deTexto(tarea, false)[0]!.cmd } : null } : {}), confirmada: true })}>
          <Check /> {t('pantalla-revisar.ficha.esta_bien_asi')}
        </Button>
      </div>
    </div>
  )
}

type Cual = 'todas' | 'mal'
function Seccion({ s }: { s: SeccionPerfil }) {
  const t = useT()
  const [cual, setCual] = useState<Cual>('mal')
  const [elegida, setElegida] = useState('')
  const reglas = s.reglas.filter((x) => (cual === 'mal' ? x.estado !== 'cumple' : true))
  const actual = s.reglas.find((x) => x.id === elegida) ?? reglas.find((x) => x.estado === 'falta') ?? reglas[0]
  return (
    <section aria-label={s.titulo} className="contents">
      <section className="flex flex-wrap items-center gap-x-10 gap-y-5 rounded-xl border bg-fondo p-6">
        <p>
          <span className="block text-sm font-semibold text-muted-foreground">{s.titulo}</span>
          <span className="block text-5xl font-semibold tabular-nums">{s.puntaje.cumple}</span>
          <span className="text-muted-foreground">{t('pantalla-revisar.comun.reglas_cumplidas', { total: s.puntaje.total })}</span>
        </p>
        <div className="min-w-0 flex-[1_1_320px]"><Muro hechas={s.puntaje.cumple} total={Math.max(s.puntaje.total, 1)} /></div>
        {s.reglas.length - s.puntaje.total > 0 && <p className="basis-full text-sm text-muted-foreground">{t('pantalla-revisar.perfil.no_pude_medir', { n: s.reglas.length - s.puntaje.total })}</p>}
      </section>
      {!s.reglas.length ? (
        <Dicho tono="azul" titulo={t('pantalla-revisar.perfil.no_la_pude_encender')}>{t('pantalla-revisar.perfil.no_la_pude_encender_texto')}</Dicho>
      ) : (
        <div className="flex flex-wrap items-start gap-5">
          <Caja className="flex-[1_1_260px] p-2">
            <div className="p-2"><Pestanas etiqueta={t('pantalla-revisar.perfil.cuales_ver_de', { titulo: s.titulo })} valor={cual} alCambiar={setCual} opciones={[['mal', t('pantalla-revisar.comun.por_mejorar')], ['todas', t('pantalla-revisar.comun.todas')]]} /></div>
            {reglas.length ? (
              <ul>
                {reglas.map((x) => (
                  <li key={x.id}>
                    <button type="button" onClick={() => setElegida(x.id)} aria-pressed={x === actual} className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', x === actual && 'bg-accent')}>
                      <span className="min-w-0 flex-1 truncate">{x.regla}</span>
                      {x.estado === 'cumple' ? <Check className="size-4 text-enlace" aria-label={t('pantalla-revisar.comun.cumplida')} /> : x.estado === 'sin-medir' ? <span className="text-sm text-muted-foreground">{t('pantalla-revisar.comun.sin_medir')}</span> : <span className="text-sm text-destructive">{t('pantalla-revisar.comun.falta')}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-4 text-muted-foreground">{t('pantalla-revisar.comun.cumple_todas')}</p>
            )}
          </Caja>
          {actual && (
            <Caja className="flex-[3_1_440px]">
              <Cabeza der={<a href={actual.enlace} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-enlace hover:underline">{t('pantalla-revisar.comun.para_saber_mas')} <ArrowUpRight className="size-3.5" /></a>}>{actual.regla}</Cabeza>
              <div className="grid gap-2 px-5 py-4">
                <p>{actual.detalle}</p>
                <p className="text-sm text-muted-foreground">{t('pantalla-revisar.perfil.por_que_importa', { porque: actual.porque })}</p>
              </div>
              {!!actual.donde?.length && (
                <Lista>
                  {actual.donde.map((x) => <Renglon key={x} antes={<Punto estado={actual.estado === 'falta' ? 'mal' : 'listo'} />} titulo={<span className="font-mono text-sm break-all">{x}</span>} />)}
                </Lista>
              )}
            </Caja>
          )}
        </div>
      )}
    </section>
  )
}
