/** Tu app: el avance mientras se construye, la conversación para cambiarla, el antes y después, y sus versiones. */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Check, History, Monitor, Puzzle, Send, Smartphone, Square, Undo2 } from '@/components/icons'
import { Muro, Tablero, type PiezaT } from '@/components/Puzle'
import { Cabeza, Caja, Dicho, ElegirApp, entrada, Espera, Etiqueta, Foto, Hoja, Lista, Numero, Pestanas, Punto, Renglon, SinApp, useMiApp } from '@/components/piezas-ui'
import { BorrarApp } from '@/components/BorrarApp'
import { btn, Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { andando, pedir, textoDe, useBorrador, useDatos, useMia, type AppT, type Opciones } from '@/lib/taller'

export function MiAppPage() {
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <Hoja titulo="Mi app"><Dicho>{error}</Dicho></Hoja> : <SinApp para="Aquí verás cómo avanza, y podrás pedirle cambios conversando." />
  return <Una key={app.id} id={app.id} />
}

function Una({ id }: { id: string }) {
  const [a, setA] = useState<AppT | null>(null)
  const [error, setError] = useState('')
  const [haciendo, setHaciendo] = useState('')
  const { datos: op } = useDatos<Opciones>('/opciones')
  const [quien, setQuien] = useState('')
  const { cargar } = useMia()
  const ver = useCallback(() => pedir<AppT>(`/apps/${id}`).then(setA, (e) => setError(textoDe(e))), [id])
  const ocupada = andando(a?.fase)
  const viva = ocupada || !!a?.vista
  useEffect(() => void ver(), [ver])
  useEffect(() => {
    if (!viva) return
    const t = setInterval(() => void ver(), 2000)
    return () => clearInterval(t)
  }, [viva, ver])
  // al terminar, la lista de apps de las otras páginas también se pone al día
  useEffect(() => {
    if (a && !ocupada) void cargar()
  }, [a?.fase, ocupada, cargar]) // eslint-disable-line react-hooks/exhaustive-deps
  const hacer = async (accion: string, cuerpo: object = {}) => {
    setHaciendo(accion)
    setError('')
    try {
      await pedir(`/apps/${id}/${accion}`, cuerpo)
      await ver()
      return true
    } catch (e) {
      setError(textoDe(e))
      return false
    } finally {
      setHaciendo('')
    }
  }
  const [dejada, setDejada] = useState('')
  if (!a) return error ? <Hoja titulo="Mi app"><Dicho>{error}</Dicho></Hoja> : <Espera />
  const elegido = op?.constructores.find((q) => q.modelo === (quien || a.modelo))
  const con = elegido && { agente: elegido.agente, modelo: elegido.modelo }
  const primera = ocupada && !a.hecha
  const bajada = ocupada
    ? 'Puedes cerrar esta página. Sigo trabajando mientras tu computador y el Studio estén encendidos.'
    : a.pausa === 'gasto'
      ? 'Está detenida, esperando tu respuesta.'
      : a.aMedias
        ? 'Tu app sigue funcionando, pero el último cambio quedó a medias.'
        : a.fase === 'lista'
          ? a.conserva
            ? `Está todo lo que tenía la original. ¿Quieres sacar o cambiar algo? Pídemelo conversando.`
            : 'Ábrela y úsala como la usaría tu gente. Los pagos y los correos son de prueba.'
          : a.fase === 'con_pendientes'
            ? 'Ya se puede abrir, pero le falta un poco.'
            : a.fase === 'fallo'
              ? 'Esta vez no resultó. Puedes intentarlo otra vez.'
              : 'Quedó a medias. Puedes seguir cuando quieras.'
  return (
    <Hoja
      ancho="max-w-[1180px]"
      titulo={a.nombre}
      bajada={bajada}
      acciones={
        <>
          <ElegirApp />
          {ocupada && a.fase === 'trabajando' && (
            <Button size="md" disabled={!!haciendo} onClick={() => void hacer('detener')}>
              <Square className="!size-3" /> Detener
            </Button>
          )}
          {!ocupada && a.hecha && !a.vista && (
            <Button variant="primary" size="md" disabled={!!haciendo} onClick={() => void hacer('abrir')}>
              <ArrowUpRight /> {haciendo === 'abrir' ? 'Abriendo…' : 'Abrir mi app'}
            </Button>
          )}
        </>
      }
    >
      {error && <Dicho>{error}</Dicho>}
      {a.error && !ocupada && a.pausa !== 'copia' && <Dicho titulo="Me detuve">{a.error}</Dicho>}
      {a.lento && <Dicho tono="aviso">Está tardando más de lo normal. Si sigue sin responder, lo detendré y te avisaré.</Dicho>}
      {a.pausa === 'gasto' && !ocupada ? (
        <Dicho
          tono="aviso"
          titulo="¿Sigo gastando?"
          der={
            <>
              <Button size="md" disabled={!!haciendo} onClick={() => void hacer('aceptar')}>
                Dejarla así
              </Button>
              <Button size="md" variant="primary" disabled={!!haciendo} onClick={() => void hacer('continuar', con)}>
                Seguir
              </Button>
            </>
          }
        >
          {a.avisoGasto}
        </Dicho>
      ) : (
        ocupada && a.avisoGasto && <Dicho tono="aviso">{a.avisoGasto}</Dicho>
      )}
      {ocupada && a.alEmpezar && !a.avisoGasto && !a.hecha && <p className="text-muted-foreground">{a.alEmpezar}</p>}

      {ocupada && <Avance a={a} />}
      {a.porAceptar && !ocupada && <AntesDespues a={a} ocupado={!!haciendo} alAceptar={() => void hacer('aceptar')} alVolver={() => void hacer('volver', {})} />}
      {!ocupada && a.distinta && dejada !== a.distinta.copia && localStorage.getItem(`puzel-distinta-${a.id}`) !== a.distinta.copia && (
        <Dicho
          tono="aviso"
          titulo="Tu app quedó distinta de la que elegiste"
          der={
            <>
              <Button size="md" onClick={() => (localStorage.setItem(`puzel-distinta-${a.id}`, a.distinta!.copia), setDejada(a.distinta!.copia))}>Dejarla así</Button>
              <Button size="md" variant="primary" disabled={!!haciendo} onClick={() => void hacer('volver', { version: a.distinta!.copia })}>Volver a la copia</Button>
            </>
          }
        >
          Comparé su foto con la de la copia que aprobaste y se parecen un {a.distinta.parecido}%. Puede ser que la IA haya cambiado el diseño. Mira las dos en Historial; si vuelves a la copia, lo de ahora queda guardado.
        </Dicho>
      )}
      {!ocupada && a.pausa === 'copia' && (
        <Caja className="overflow-hidden">
          <div className="flex flex-wrap items-start gap-5 p-5">
            <Foto ruta={a.versiones[0]?.foto ? `/apps/${a.id}/foto/${a.versiones[0].id}/computador` : null} alt="Así quedó la copia" sin="La copia todavía no se puede mostrar" className="aspect-[16/10] max-w-[560px] flex-[3_1_320px] rounded-lg border border-input" />
            <div className="min-w-0 flex-[2_1_260px] space-y-3">
              <h2 className="text-xl font-semibold">¿Es esta la que querías?</h2>
              <p className="text-muted-foreground">Así quedó la copia de {a.origen?.repo ?? 'la original'}, sin gastar en IA. {a.enSimple ? '' : a.error || 'Las partes que usan datos todavía no funcionan: eso es lo que conecta la IA.'}</p>
              {a.enSimple && (
                <div className="space-y-1">
                  <h3 className="font-medium">Cómo quedó</h3>
                  <ul className="list-disc space-y-0.5 pl-5 text-sm">
                    {a.enSimple.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
              {a.presupuestos && (
                <div className="space-y-1.5 rounded-lg border border-input p-3 text-sm">
                  <h3 className="font-medium">Cuánto costaría arreglarla</h3>
                  {(op?.constructores.length ?? 0) > 1 && (
                    <label className="flex flex-wrap items-center gap-2">
                      <span className="text-muted-foreground">Con</span>
                      <select value={elegido?.modelo ?? a.modelo} onChange={(e) => setQuien(e.target.value)} className="tgh-select h-9 min-w-0 rounded-lg border border-input bg-background pr-8 pl-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        {op!.constructores.map((q) => (
                          <option key={q.modelo} value={q.modelo}>
                            {q.titulo}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <p>{a.presupuestos[elegido?.modelo ?? a.modelo]?.dice ?? 'No tengo con qué calcularlo para esta IA.'}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" size="md" disabled={!!haciendo} onClick={() => void hacer('continuar', con)}>{a.presupuestos ? 'Arreglarla' : 'Sí, conéctala'}</Button>
                <Link to="/hechas" search={{}} className={btn({ size: 'md' })}>Elegir otra</Link>
                <BorrarApp a={a} />
              </div>
            </div>
          </div>
        </Caja>
      )}
      {!ocupada && a.fase === 'fallo' && a.origen && !a.base && (
        <Dicho
          tono="azul"
          titulo="No pude copiar esa app"
          der={
            <>
              <BorrarApp a={a} />
              <Button size="md" disabled={!!haciendo} onClick={() => void hacer('continuar', con)}>Intentar con la misma</Button>
              <Link to="/hechas" search={{}} className={btn({ variant: 'primary', size: 'md' })}>Elegir otra app</Link>
            </>
          }
        >
          Elegiste {a.origen.repo}. No se gastó en IA.
        </Dicho>
      )}
      {!ocupada && a.fase !== 'lista' && a.pausa !== 'gasto' && a.pausa !== 'copia' && !(a.fase === 'fallo' && a.origen && !a.base) && (
        <Dicho
          tono="azul"
          titulo={a.aMedias ? 'Quedó un cambio a medias' : a.fase === 'con_pendientes' ? faltaTexto(a) : 'Puedo seguir desde donde quedó'}
          der={
            <Button variant="primary" size="md" disabled={!!haciendo} onClick={() => void hacer('continuar', con)}>
              {a.aMedias ? 'Terminar el cambio' : a.fase === 'con_pendientes' ? 'Arreglarlo' : a.fase === 'fallo' ? 'Intentar otra vez' : 'Seguir'}
            </Button>
          }
        >
          {a.aMedias || (a.detalles[0] && `${a.detalles[0].donde}: ${a.detalles[0].que}`)}
        </Dicho>
      )}
      {a.vista?.url && <Abierta a={a} alCerrar={() => void hacer('cerrar')} />}

      {!primera && (a.hecha || a.charla.length > 0) && (
        <div className="flex flex-wrap items-start gap-5">
          <Charla a={a} ocupada={ocupada} enviando={haciendo === 'cambiar'} alDecir={(texto) => hacer('cambiar', { texto, ...con })} quienes={op?.constructores ?? []} modelo={elegido?.modelo ?? a.modelo} alElegir={setQuien} />
          <div className="flex min-w-0 flex-[2_1_300px] flex-col gap-5">
            {a.reglas && (
              <Caja>
                <Cabeza nota={`${a.reglas.cumple} de ${a.reglas.total}`} der={<Link to="/mi/pruebas" className={btn({ variant: 'ghost' })}>Ver las pruebas</Link>}>
                  Pruebas pasadas
                </Cabeza>
                <div className="p-5">
                  <Muro hechas={a.reglas.cumple} total={a.reglas.total} />
                </div>
              </Caja>
            )}
            <Versiones a={a} ocupado={ocupada || !!haciendo} alVolver={(version) => void hacer('volver', { version })} />
            {a.conserva && (
              <Caja>
                <Cabeza>Parte de una app abierta</Cabeza>
                <div className="space-y-2 px-5 py-4">
                  <p>
                    <a className="font-medium text-enlace underline underline-offset-2" href={`https://github.com/${a.conserva.repo}`} target="_blank" rel="noreferrer">
                      {a.conserva.repo}
                    </a>
                    {a.conserva.autor && `, de ${a.conserva.autor}`}
                  </p>
                  <p className="text-sm text-muted-foreground">Conserva sus {a.conserva.paginas.length} páginas. Ya anoté a quien la hizo en los créditos.</p>
                  {!!a.conserva.quitado.length && <p className="text-sm text-muted-foreground">Lo que sacaste: {[...new Set(a.conserva.quitado.map((q) => `«${q.pidio}»`))].join(', ')}</p>}
                </div>
              </Caja>
            )}
          </div>
        </div>
      )}
      {!ocupada && a.avisoGasto && a.pausa !== 'gasto' && <p className="text-sm text-muted-foreground">{a.avisoGasto}</p>}
    </Hoja>
  )
}
const faltaTexto = (a: AppT) => {
  const r = a.reglas ? a.reglas.total - a.reglas.cumple : 0
  return [r ? `${r === 1 ? 'Falta 1 prueba' : `Faltan ${r} pruebas`}` : '', a.detalles.length ? `${a.detalles.length === 1 ? 'hay 1 detalle que se ve mal' : `hay ${a.detalles.length} detalles que se ven mal`}` : ''].filter(Boolean).join(' y ').replace(/^h/, 'H') || 'Le falta un poco'
}

// ---------------------------------------------------------------- avance
const PARTES: Record<string, string[]> = { tienda: ['Cuentas', 'Permisos', 'Correos', 'Respaldos', 'Catálogo', 'Carrito', 'Pagos', 'Pedidos', 'Stock', 'Portada', 'Productos', 'Comprar', 'Administrar', 'Todo calza', 'Pagos a prueba', 'Mucha gente', 'Claves', 'Celular'] }
const COMUN = ['Cuentas', 'Permisos', 'Correos', 'Respaldos', 'Datos', 'Seguridad', 'Reglas', 'Avisos', 'Portada', 'Páginas', 'Textos', 'Celular', 'Administrar', 'Todo calza', 'Claves', 'Mucha gente', 'Errores', 'Pruebas']
const BASE = ['Páginas', 'Botones', 'Colores', 'Letras', 'Menús', 'Formularios', 'Textos', 'Idioma', 'Cuentas', 'Datos', 'Permisos', 'Correos', 'Pedidos', 'Todo calza', 'Nada perdido', 'Celular', 'Claves', 'Mucha gente']
/** Hasta qué pieza llega cada paso (de 18). */
const HASTA_NUEVA = [4, 9, 13, 14, 18]
const HASTA_BASE = [6, 8, 13, 15, 18]
function Avance({ a }: { a: AppT }) {
  const nombres = a.base ? BASE : (PARTES[a.tipo] ?? COMUN)
  const hasta = a.base ? HASTA_BASE : HASTA_NUEVA
  const desde = a.paso ? hasta[a.paso - 1]! : 0
  const dentro = a.paso === 4 && a.reglas ? Math.floor(((hasta[4]! - desde) * a.reglas.cumple) / a.reglas.total) : 0
  const puestas = Math.min(17, desde + dentro)
  const tono = (i: number) => (Math.min(4, hasta.findIndex((h) => i < h) + 1) || 1) as 1
  const piezas: PiezaT[] = nombres.map((nombre, i) => ({ nombre, tono: i < puestas ? tono(i) : i === puestas ? 'falta' : 'espera' }))
  const pasos = a.pasos.map((p, i) => [p, i] as const).filter(([, i]) => a.tipo !== 'pagina' || i !== 1)
  return (
    <>
      <div className="flex flex-wrap gap-4">
        <Numero titulo="Va en el paso" valor={Math.max(1, pasos.findIndex(([, i]) => i === a.paso) + 1)} nota={`de ${pasos.length}`} />
        {a.tipo !== 'pagina' && <Numero titulo="Pruebas pasadas" valor={a.reglas?.cumple ?? 0} nota={a.reglas ? `de ${a.reglas.total}` : 'se hacen al final'} />}
        <Numero titulo="Uso de IA" valor={a.costo > 0 ? `US$${a.costo.toFixed(2)}` : 'Nada'} nota={a.modelo.endsWith('-free') ? 'es gratis' : a.modelo.startsWith('opencode-go/') ? 'de tu plan' : undefined} />
      </div>
      <div className="flex flex-wrap items-stretch gap-5">
        <section className="min-w-0 flex-[3_1_460px] rounded-xl border bg-fondo">
          <Cabeza nota={a.ahora ? `${a.ahora.replace(/[.…]+$/, '')}…` : undefined}>{puestas} de 18 piezas</Cabeza>
          <div className="p-5 sm:p-7">
            <Tablero piezas={piezas} cols={6} colsChico={3} alto={0.66} altoChico={0.46} semilla={11} etiqueta="Partes de tu app" />
          </div>
        </section>
        <Caja className="flex-[2_1_290px]">
          <ol className="divide-y px-5">
            {pasos.map(([p, i]) => (
              <li key={p} aria-current={i === a.paso ? 'step' : undefined} className={cn('flex items-center gap-3.5 py-3.5', i > a.paso && 'text-muted-foreground')}>
                <Punto estado={i < a.paso ? 'listo' : i === a.paso ? 'ahora' : 'falta'} />
                <span className={cn('min-w-0', i === a.paso && 'font-semibold')}>{p}</span>
              </li>
            ))}
          </ol>
        </Caja>
      </div>
    </>
  )
}

// ---------------------------------------------------------------- antes y después
function AntesDespues({ a, ocupado, alAceptar, alVolver }: { a: AppT; ocupado: boolean; alAceptar: () => void; alVolver: () => void }) {
  const [en, setEn] = useState<'computador' | 'celular'>('computador')
  const p = a.porAceptar!
  const marco = (titulo: string, v: string, nueva: boolean) => (
    <figure className={cn('min-w-0', en === 'celular' ? 'w-[230px]' : 'flex-[1_1_320px]')}>
      <figcaption className={cn('mb-2 text-sm font-medium', nueva ? 'text-enlace' : 'text-muted-foreground')}>{titulo}</figcaption>
      <Foto ruta={`/apps/${a.id}/foto/${v}/${en}`} alt={titulo} sin="Esta versión no tiene foto" className={cn('rounded-[3px] shadow-xl outline', en === 'celular' ? 'aspect-[375/780]' : 'aspect-[16/10]', nueva ? 'outline-2 outline-ring' : 'outline-input')} />
    </figure>
  )
  return (
    <Caja className="overflow-hidden">
      <Cabeza der={<Pestanas etiqueta="Tamaño" valor={en} alCambiar={setEn} opciones={[['computador', <><Monitor /> Computador</>], ['celular', <><Smartphone /> Celular</>]]} />}>Así quedó el cambio</Cabeza>
      <div className="tgh-dots flex flex-wrap justify-center gap-8 bg-fondo px-5 py-7 sm:px-8">
        {marco('Antes', p.antes, false)}
        {marco('Después', p.ahora, true)}
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t px-5 py-4">
        <p className="flex-[1_1_240px] text-muted-foreground">Es la portada. Si el cambio está en otra página, abre tu app para mirarlo. Tus pedidos y cuentas no se tocan.</p>
        <Button size="md" disabled={ocupado} onClick={alVolver}>
          <Undo2 /> Dejarla como estaba
        </Button>
        <Button size="md" variant="primary" disabled={ocupado} onClick={alAceptar}>
          <Check /> Me gusta
        </Button>
      </div>
    </Caja>
  )
}

// ---------------------------------------------------------------- conversación
function Charla({ a, ocupada, enviando, alDecir, quienes, modelo, alElegir }: { a: AppT; ocupada: boolean; enviando: boolean; alDecir: (t: string) => Promise<boolean>; quienes: Opciones['constructores']; modelo: string; alElegir: (m: string) => void }) {
  const { texto: borrador, escribir } = useBorrador()
  const [texto, setTexto] = useState(borrador)
  const caja = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (!borrador) return
    caja.current?.focus()
    caja.current?.scrollIntoView({ block: 'center' })
    escribir('')
  }, [borrador, escribir])
  const fin = useRef<HTMLDivElement>(null)
  useEffect(() => void fin.current?.scrollIntoView({ block: 'nearest' }), [a.charla.length])
  const enviar = () => {
    if (texto.trim() && !ocupada && !enviando) void alDecir(texto).then((ok) => ok && setTexto(''))
  }
  return (
    <Caja className="flex min-w-0 flex-[3_1_420px] flex-col">
      <Cabeza>Conversemos</Cabeza>
      {a.charla.length > 0 ? (
        <ol className="max-h-[440px] space-y-3 overflow-y-auto px-5 py-5" aria-label="Conversación" aria-live="polite">
          {a.charla.map((m, i) => (
            <li key={i} className={cn('flex', m.de === 'tu' && 'justify-end')}>
              <div className={cn('max-w-[85%] rounded-xl px-4 py-2.5 text-base break-words whitespace-pre-wrap', m.de === 'tu' ? 'bg-primary text-primary-foreground' : 'border bg-background')}>
                <span className="sr-only">{m.de === 'tu' ? 'Tú: ' : 'Puzel: '}</span>
                {m.texto}
              </div>
            </li>
          ))}
          {ocupada && (
            <li className="flex items-center gap-2.5 text-muted-foreground">
              <Puzzle className="size-4 text-enlace motion-safe:animate-pulse" aria-hidden /> {(a.ahora || 'Trabajando').replace(/[.…]+$/, '')}…
            </li>
          )}
          <div ref={fin} />
        </ol>
      ) : (
        <div className="space-y-3 px-5 pt-5">
          <p className="text-muted-foreground">Pregunta algo o pide un cambio, como se lo dirías a una persona.</p>
          <div className="flex flex-wrap gap-2">
            {['Pon la foto más grande', 'Agrega mi teléfono al final', '¿Cómo cambio un precio?'].map((x) => (
              <button key={x} type="button" onClick={() => setTexto(x)} className="rounded-full border border-input px-3.5 py-1.5 text-sm hover:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                {x}
              </button>
            ))}
          </div>
        </div>
      )}
      <form
        className="mt-auto space-y-3 p-5"
        onSubmit={(e) => {
          e.preventDefault()
          enviar()
        }}
      >
        <label htmlFor="decir" className="sr-only">
          Escribe qué quieres
        </label>
        <textarea
          id="decir"
          ref={caja}
          rows={3}
          maxLength={2000}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) enviar()
          }}
          placeholder={ocupada ? 'Espera a que termine para pedirme otra cosa' : 'Escribe qué quieres cambiar, o pregúntame algo'}
          className={cn(entrada, 'resize-y')}
        />
        <div className="flex flex-wrap items-center gap-3">
          {quienes.length > 1 && (
            <label className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
              Lo hace
              <select value={modelo} onChange={(e) => alElegir(e.target.value)} className="tgh-select h-9 min-w-0 rounded-lg border border-input bg-background pr-8 pl-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {quienes.map((q) => (
                  <option key={q.modelo} value={q.modelo}>
                    {q.titulo}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Button type="submit" variant="primary" size="md" className="ml-auto" disabled={!texto.trim() || ocupada || enviando}>
            <Send /> {enviando ? 'Enviando…' : 'Enviar'}
          </Button>
        </div>
      </form>
    </Caja>
  )
}

// ---------------------------------------------------------------- versiones y vista
export const cuando = (x: string) => {
  const d = new Date(x)
  const hoy = new Date().toDateString() === d.toDateString()
  return `${hoy ? 'Hoy' : new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long' }).format(d)}, ${new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit', hour12: false }).format(d)}`
}
export function Versiones({ a, ocupado, alVolver, todas }: { a: Pick<AppT, 'id' | 'versiones'>; ocupado: boolean; alVolver: (v: string) => void; todas?: boolean }) {
  // las copias que se guardan justo antes de un cambio son iguales a la anterior: no aportan
  const vs = a.versiones.filter((v, i) => i === 0 || !/^Antes de/.test(v.texto))
  if (!vs.length) return null
  return (
    <Caja>
      <Cabeza nota={vs.length}>
        <History className="mr-2 -mt-0.5 inline size-4" aria-hidden />
        Versiones
      </Cabeza>
      <Lista>
        {vs.slice(0, todas ? 30 : 4).map((v, i) => (
          <Renglon key={v.id} antes={<Foto ruta={v.foto ? `/apps/${a.id}/foto/${v.id}/computador` : null} alt={`Así se veía: ${v.texto}`} sin="Sin foto" className={cn('h-14 !w-[90px] shrink-0 rounded-md border text-[11px] [&_svg]:size-4', i === 0 ? 'border-ring' : 'border-input')} />} titulo={<span className="line-clamp-2 font-medium">{v.texto}</span>} detalle={cuando(v.cuando)}>
            {i === 0 ? (
              <Etiqueta azul>La de ahora</Etiqueta>
            ) : (
              <Button disabled={ocupado} onClick={() => alVolver(v.id)}>
                <Undo2 /> Volver a esta
              </Button>
            )}
          </Renglon>
        ))}
      </Lista>
    </Caja>
  )
}
function Abierta({ a, alCerrar }: { a: AppT; alCerrar: () => void }) {
  const v = a.vista!
  return (
    <Caja>
      <Cabeza
        der={
          <>
            <Button variant="ghost" onClick={alCerrar}>
              Cerrarla
            </Button>
            <a className={btn({ variant: 'primary' })} href={v.url} target="_blank" rel="noreferrer">
              Verla <ArrowUpRight />
            </a>
          </>
        }
      >
        Está abierta
      </Cabeza>
      <div className="flex flex-wrap gap-x-10 gap-y-5 px-5 py-4">
        {v.admin && (
          <div className="flex-[1_1_260px]">
            <p className="font-semibold">Para administrarla</p>
            <p className="mt-1 break-words text-muted-foreground">
              Entra con <strong className="text-foreground select-all">{v.admin.email}</strong> y la clave <strong className="text-foreground select-all">{v.admin.clave}</strong>. Los pagos y los correos son de mentira: prueba sin miedo.
            </p>
          </div>
        )}
        {v.admin && (
          <div className="min-w-0 flex-[2_1_320px]">
            <p className="font-semibold">Correos que mandó</p>
            {!v.correos.length && <p className="mt-1 text-muted-foreground">Cuando crees una cuenta, el correo para confirmarla aparece aquí.</p>}
            <ul className="mt-2 max-h-64 space-y-3 overflow-y-auto">
              {v.correos.map((c, i) => (
                <li key={i}>
                  <span className="font-medium">{c.asunto}</span> <span className="text-muted-foreground">para {c.para}</span>
                  <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">
                    <ConEnlaces texto={c.texto} url={v.url} />
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Caja>
  )
}
/** Solo se vuelven enlaces las direcciones de la propia app. */
function ConEnlaces({ texto, url }: { texto: string; url: string }): ReactNode {
  return texto.split(/(https?:\/\/\S+)/).map((x, i) =>
    x.startsWith(`${url}/`) ? (
      <a key={i} href={x} target="_blank" rel="noreferrer" className="text-enlace underline">
        {x}
      </a>
    ) : (
      x
    ),
  )
}
