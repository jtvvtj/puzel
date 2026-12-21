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
const cuando = (iso: string) => new Date(iso).toLocaleString('es', { dateStyle: 'long', timeStyle: 'short' })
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
  const datos = local ?? dados ?? d.datos
  const mandar = (cuerpo: object) => {
    setOcupado(true)
    setError('')
    pedir<DatosPerfil>(`/apps/${a.id}/perfil`, cuerpo).then((x) => (setLocal(x), setEditar(false), alCambiar?.()), (e) => setError(textoDe(e))).finally(() => setOcupado(false))
  }
  if (!datos) return d.error ? <Dicho der={<Button size="md" onClick={d.otraVez}>Intentar de nuevo</Button>}>{d.error}</Dicho> : <Espera>Estoy mirando tu app…</Espera>
  const r = datos.resultado
  return (
    <>
      <Caja>
        <Cabeza nota="Gratis: no usa IA. Tu carpeta no se cambia: lo que hay que correr, corre en una copia encerrada y sin internet.">Reglas para cualquier programa</Cabeza>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <Button variant="primary" size="md" disabled={ocupado} onClick={() => mandar({})}>
            <RefreshCw className={cn(ocupado && 'animate-spin')} /> {ocupado ? 'Revisando… (puede tardar unos minutos)' : r ? 'Revisar de nuevo' : 'Revisar ahora'}
          </Button>
          <Button size="md" disabled={ocupado} onClick={() => setEditar((x) => !x)}>{editar ? 'Cerrar la ficha' : 'Cómo se instala y se prueba'}</Button>
          {error && <span role="alert" className="basis-full text-sm text-destructive">{error}</span>}
        </div>
        {editar && <Ficha f={datos.arranque} ocupado={ocupado} guardar={(f) => mandar({ arranque: f })} />}
      </Caja>
      {!r ? (
        <Dicho tono="azul" titulo="Todavía no la reviso">La primera vez bajo unas herramientas gratis que buscan claves olvidadas y fallas conocidas en los paquetes (tarda un par de minutos). Si es de Go o Rust, también bajo su compilador.</Dicho>
      ) : (
        <>
          {r.avisos.map((t) => <Dicho key={t} tono="aviso">{t}</Dicho>)}
          <p className="text-sm text-muted-foreground">
            La revisé el {cuando(r.cuando)}{r.perfil.lenguajes.length ? `. Está hecha en ${r.perfil.lenguajes.slice(0, 3).map((l) => LENGUAJE[l] ?? l).join(', ')}` : ''}. {r.perfil.terminal ? `Es un programa de terminal: ${r.perfil.motivo}.` : r.perfil.web ? 'Parece una app web.' : ''}
          </p>
          {r.secciones.map((s) => <Seccion key={s.id} s={s} />)}
        </>
      )}
    </>
  )
}

function Ficha({ f, ocupado, guardar }: { f: FichaArranque; ocupado: boolean; guardar: (f: FichaArranque) => void }) {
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
        {f.confirmada ? 'Ya la confirmaste.' : f.desde.length ? `La deduje de ${f.desde.join(', ')}. Revísala y confírmala.` : 'No encontré cómo se instala ni cómo se prueba. Escríbelo aquí.'} Un comando por renglón.
        {f.notas.length > 0 && ` ${f.notas.join(' ')}`}
      </p>
      {campo('Instalar (con internet)', 'Baja lo que la app necesita.', instalar, setInstalar)}
      {campo('Compilar (sin internet)', 'Arma el programa.', compilar, setCompilar)}
      {campo('Probar (sin internet)', 'Corre las pruebas de la app.', probar, setProbar)}
      {campo('Programa de terminal', 'Cómo se llama al programa ya armado (déjalo vacío si no es de terminal).', programa, setPrograma, 1)}
      {esAgente && campo('Darle una tarea al agente', 'El comando que le da una tarea. Escribe {tarea} donde va el pedido; también le llega escrito por la entrada.', tarea, setTarea, 1)}
      <div>
        <Button variant="primary" size="md" disabled={ocupado} onClick={() => guardar({ ...f, instalar: deTexto(instalar, true), compilar: deTexto(compilar, false), probar: deTexto(probar, false), programa: deTexto(programa, false)[0]?.cmd ?? null, ...(esAgente ? { agente: deTexto(tarea, false)[0] ? { modo: 'comando' as const, cmd: deTexto(tarea, false)[0]!.cmd } : null } : {}), confirmada: true })}>
          <Check /> Está bien así
        </Button>
      </div>
    </div>
  )
}

type Cual = 'todas' | 'mal'
function Seccion({ s }: { s: SeccionPerfil }) {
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
          <span className="text-muted-foreground">de {s.puntaje.total} reglas cumplidas</span>
        </p>
        <div className="min-w-0 flex-[1_1_320px]"><Muro hechas={s.puntaje.cumple} total={Math.max(s.puntaje.total, 1)} /></div>
        {s.reglas.length - s.puntaje.total > 0 && <p className="basis-full text-sm text-muted-foreground">{s.reglas.length - s.puntaje.total} no las pude medir esta vez (no cuentan en el puntaje).</p>}
      </section>
      {!s.reglas.length ? (
        <Dicho tono="azul" titulo="No lo pude encender">Para revisar el programa necesito saber cómo se arma y cómo se llama. Escríbelo en «Cómo se instala y se prueba».</Dicho>
      ) : (
        <div className="flex flex-wrap items-start gap-5">
          <Caja className="flex-[1_1_260px] p-2">
            <div className="p-2"><Pestanas etiqueta={`Cuáles ver de ${s.titulo}`} valor={cual} alCambiar={setCual} opciones={[['mal', 'Por mejorar'], ['todas', 'Todas']]} /></div>
            {reglas.length ? (
              <ul>
                {reglas.map((x) => (
                  <li key={x.id}>
                    <button type="button" onClick={() => setElegida(x.id)} aria-pressed={x === actual} className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', x === actual && 'bg-accent')}>
                      <span className="min-w-0 flex-1 truncate">{x.regla}</span>
                      {x.estado === 'cumple' ? <Check className="size-4 text-enlace" aria-label="Cumplida" /> : x.estado === 'sin-medir' ? <span className="text-sm text-muted-foreground">Sin medir</span> : <span className="text-sm text-destructive">Falta</span>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-4 text-muted-foreground">Cumple todas las reglas que pude medir.</p>
            )}
          </Caja>
          {actual && (
            <Caja className="flex-[3_1_440px]">
              <Cabeza der={<a href={actual.enlace} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-enlace hover:underline">Para saber más <ArrowUpRight className="size-3.5" /></a>}>{actual.regla}</Cabeza>
              <div className="grid gap-2 px-5 py-4">
                <p>{actual.detalle}</p>
                <p className="text-sm text-muted-foreground">Por qué importa: {actual.porque}</p>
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
