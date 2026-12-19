/**
 * «Crear»: una app completa sin saber programar. Pregunta de a una cosa, muestra el avance en palabras simples, deja
 * probar la app y pedir cambios, y explica cómo publicarla. Todo corre en esta máquina (ver taller-plugin.ts).
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ArrowUpRight, Check, Loader2 } from '@/components/icons'
import { btn, Button } from '@/components/ui'
import { cn } from '@/lib/cn'

interface Opciones {
  tipos: { id: string; titulo: string; ejemplo: string; funciones: string[]; grandes: string[] }[]
  estilos: { id: string; titulo: string }[]
  constructores: { agente: string; programa: string; modelo: string; titulo: string }[]
  pasos: string[]
  carpeta: string
  impedimento: string
}
type Fase = 'trabajando' | 'probando' | 'lista' | 'con_pendientes' | 'detenida' | 'fallo'
interface Resumen {
  id: string
  nombre: string
  tipo: string
  fase: Fase
  paso: number
  ahora: string
  reglas: { cumple: number; total: number } | null
  costo: number
  error: string
  cambios: string[]
  agente: string
  modelo: string
  hecha: boolean
  aMedias: string
  lento: boolean
}
interface Detalle extends Resumen {
  carpeta: string
  pendientes: { n: number; regla: string; falta: boolean }[]
  vista?: { url: string; admin: { email: string; clave: string } | null; correos: { para: string; asunto: string; texto: string }[] }
}
interface Publicar {
  lista: boolean
  avisos: string[]
  opciones: { nombre: string; desde: number; vps: number; como: string[] }[]
  pasos: { titulo: string; detalle: string }[]
}

async function pedir<T>(ruta: string, cuerpo?: object): Promise<T> {
  const r = await fetch(`/__tgh/taller${ruta}`, { method: cuerpo ? 'POST' : 'GET', headers: { 'x-tgh-action': 'taller', 'content-type': 'application/json' }, body: cuerpo && JSON.stringify(cuerpo) }).catch(() => null)
  const j = await r?.json().catch(() => null)
  if (!r?.ok || !j) throw new Error(j?.error ?? 'El Studio no responde. Revisa que siga abierto en tu computador.')
  return j as T
}
const textoDe = (e: unknown) => (e instanceof Error ? e.message : 'Algo falló. Intenta de nuevo.')
const ESTADO: Record<Fase, string> = { trabajando: 'Trabajando', probando: 'Probándola', lista: 'Lista', con_pendientes: 'Le falta un poco', detenida: 'Detenida', fallo: 'No resultó' }
const grande = 'h-12 px-6 text-base'
const campo = 'w-full rounded-xl border bg-background px-4 py-3 text-lg outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function CrearPage() {
  const { app } = useSearch({ from: '/crear' })
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-5 py-10 text-lg leading-relaxed sm:py-14">{app ? <MiApp key={app} id={app} /> : <Inicio />}</div>
    </div>
  )
}

function Aviso({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-5 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-base">
      {children}
    </p>
  )
}

function Inicio() {
  const ir = useNavigate()
  const [op, setOp] = useState<Opciones | null>(null)
  const [apps, setApps] = useState<Resumen[]>([])
  const [error, setError] = useState('')
  const [paso, setPaso] = useState(0)
  const [d, setD] = useState({ tipo: '', nombre: '', descripcion: '', estilo: 'claro', funciones: [] as string[], constructor: 0 })
  const [enviando, setEnviando] = useState(false)
  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    pedir<Opciones>('/opciones').then(setOp, (e) => setError(textoDe(e)))
    pedir<Resumen[]>('/apps').then(setApps, () => {})
  }, [])
  const mover = (n: number) => {
    setPaso(n)
    setError('')
    requestAnimationFrame(() => titulo.current?.focus())
  }
  if (!op) return error ? <Aviso>{error}</Aviso> : <p className="text-muted-foreground">Un momento…</p>
  const tipo = op.tipos.find((t) => t.id === d.tipo)
  const quien = op.constructores[d.constructor]
  const crear = async () => {
    setEnviando(true)
    setError('')
    try {
      const p = await pedir<Resumen>('/apps', { tipo: d.tipo, nombre: d.nombre, descripcion: d.descripcion, estilo: d.estilo, funciones: d.funciones, agente: quien?.agente, modelo: quien?.modelo })
      void ir({ to: '/crear', search: { app: p.id } })
    } catch (e) {
      setError(textoDe(e))
      setEnviando(false)
    }
  }
  const h1 = (t: string) => (
    <h1 ref={titulo} tabIndex={-1} className="font-serif text-4xl leading-tight font-semibold tracking-tight text-balance outline-none">
      {t}
    </h1>
  )
  const botones = (puede: boolean, sigue = () => mover(paso + 1), texto = 'Seguir') => (
    <div className="mt-8 flex flex-wrap gap-3">
      <Button variant="primary" className={grande} disabled={!puede || enviando} onClick={sigue}>
        {texto}
      </Button>
      <Button variant="ghost" className={grande} disabled={enviando} onClick={() => mover(paso - 1)}>
        Volver
      </Button>
    </div>
  )

  if (paso === 0)
    return (
      <>
        {h1('¿Qué quieres hacer?')}
        <p className="mt-3 text-muted-foreground">Elige lo que más se parezca. Después lo ajustas a tu gusto.</p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {op.tipos.map((t) => (
            <li key={t.id}>
              <button
                className="h-full w-full rounded-xl border px-5 py-4 text-left transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                onClick={() => {
                  setD({ ...d, tipo: t.id, funciones: [] })
                  mover(1)
                }}
              >
                <span className="block font-semibold">{t.titulo}</span>
                <span className="mt-0.5 block text-base text-muted-foreground">{t.ejemplo}</span>
              </button>
            </li>
          ))}
        </ul>
        {apps.length > 0 && (
          <section className="mt-14">
            <h2 className="text-2xl font-semibold">Tus apps</h2>
            <ul className="mt-4 divide-y border-y">
              {apps.map((a) => (
                <li key={a.id}>
                  <Link to="/crear" search={{ app: a.id }} className="flex items-baseline justify-between gap-4 py-4 hover:underline">
                    <span className="min-w-0 truncate font-medium">{a.nombre}</span>
                    <span className="shrink-0 text-base text-muted-foreground">{ESTADO[a.fase]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </>
    )
  if (paso === 1)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (d.nombre.trim()) mover(2)
        }}
      >
        {h1('Cuéntame de ella')}
        <label className="mt-8 block font-medium" htmlFor="nombre">
          ¿Cómo se llama?
        </label>
        <input id="nombre" className={cn(campo, 'mt-2')} maxLength={60} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} placeholder="Café Andino" />
        <label className="mt-7 block font-medium" htmlFor="descripcion">
          Explícamela como a un amigo
        </label>
        <p className="text-base text-muted-foreground">Qué ofreces, quién la va a usar y lo que no puede faltar.</p>
        <textarea id="descripcion" className={cn(campo, 'mt-2 min-h-40')} maxLength={2000} value={d.descripcion} onChange={(e) => setD({ ...d, descripcion: e.target.value })} />
        {botones(!!d.nombre.trim(), () => mover(2))}
      </form>
    )
  if (paso === 2)
    return (
      <>
        {h1('¿Cómo la quieres?')}
        <fieldset className="mt-8">
          <legend className="font-medium">Aspecto</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {op.estilos.map((e) => (
              <label key={e.id} className="cursor-pointer rounded-xl border px-4 py-3 has-checked:border-foreground has-checked:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring">
                <input type="radio" name="estilo" className="sr-only" checked={d.estilo === e.id} onChange={() => setD({ ...d, estilo: e.id })} />
                {e.titulo}
              </label>
            ))}
          </div>
        </fieldset>
        {!!tipo?.funciones.length && (
          <fieldset className="mt-9">
            <legend className="font-medium">¿Quieres algo de esto?</legend>
            <p className="text-base text-muted-foreground">Lo tienen {tipo.grandes.slice(0, 2).join(' y ')}. Mientras más marques, más demora.</p>
            <div className="mt-3 grid gap-x-6 sm:grid-cols-2">
              {tipo.funciones.map((f) => (
                <label key={f} className="flex cursor-pointer items-center gap-3 py-2">
                  <input type="checkbox" className="size-5 shrink-0 accent-foreground" checked={d.funciones.includes(f)} onChange={(e) => setD({ ...d, funciones: e.target.checked ? [...d.funciones, f] : d.funciones.filter((x) => x !== f) })} />
                  {f}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {botones(true)}
      </>
    )
  return (
    <>
      {h1('¿Quién la construye?')}
      {op.impedimento ? (
        <Aviso>{op.impedimento}</Aviso>
      ) : op.constructores.length ? (
        <>
          <p className="mt-3 text-muted-foreground">Un asistente de inteligencia artificial escribe la app en tu computador. Demora entre 5 y 20 minutos.</p>
          <div className="mt-7 grid gap-3" role="radiogroup" aria-label="Quién la construye">
            {op.constructores.map((c, i) => (
              <label key={c.modelo} className="flex cursor-pointer flex-wrap items-baseline justify-between gap-x-4 rounded-xl border px-5 py-4 has-checked:border-foreground has-checked:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring">
                <input type="radio" name="quien" className="sr-only" checked={d.constructor === i} onChange={() => setD({ ...d, constructor: i })} />
                <span className="font-medium">{c.titulo}</span>
                <span className="text-base text-muted-foreground">{c.programa}</span>
              </label>
            ))}
          </div>
          <p className="mt-5 text-base text-muted-foreground">
            Lo que escribiste se envía a ese servicio. El asistente guarda la app en <span className="font-mono text-[0.95em] break-all">{op.carpeta}</span> y trabaja aislado: puede usar internet, pero no ve tus otros archivos. No se publica nada.
          </p>
          {botones(!!quien, crear, enviando ? 'Empezando…' : `Crear ${d.nombre.trim()}`)}
        </>
      ) : (
        <>
          <p className="mt-3">Falta instalar un asistente. El más simple es OpenCode, que tiene opciones gratis.</p>
          <a className={btn({ variant: 'primary', className: cn(grande, 'mt-6') })} href="https://opencode.ai" target="_blank" rel="noreferrer">
            Ir a OpenCode <ArrowUpRight className="size-4" />
          </a>
        </>
      )}
      {error && <Aviso>{error}</Aviso>}
    </>
  )
}

function MiApp({ id }: { id: string }) {
  const [a, setA] = useState<Detalle | null>(null)
  const [pasos, setPasos] = useState<string[]>([])
  const [quienes, setQuienes] = useState<Opciones['constructores']>([])
  const [quien, setQuien] = useState('')
  const [error, setError] = useState('')
  const [haciendo, setHaciendo] = useState('')
  const [texto, setTexto] = useState('')
  const [pub, setPub] = useState<Publicar | null>(null)
  const ver = useCallback(() => pedir<Detalle>(`/apps/${id}`).then(setA, (e) => setError(textoDe(e))), [id])
  const ocupada = a?.fase === 'trabajando' || a?.fase === 'probando'
  const viva = ocupada || !!a?.vista
  useEffect(() => {
    void ver()
    pedir<Opciones>('/opciones').then((o) => (setPasos(o.pasos), setQuienes(o.constructores)), () => {})
  }, [ver])
  useEffect(() => {
    if (!viva) return
    const t = setInterval(() => void ver(), 2000)
    return () => clearInterval(t)
  }, [viva, ver])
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
  const comparar = async () => {
    // la ventana se abre con el clic; si se abre después de esperar, el navegador la bloquea
    const w = window.open('', '_blank')
    try {
      const { html } = await pedir<{ html: string }>(`/apps/${id}/comparar`)
      const u = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
      if (w) w.location.href = u
    } catch (e) {
      w?.close()
      setError(textoDe(e))
    }
  }
  if (!a) return error ? <Aviso>{error}</Aviso> : <p className="text-muted-foreground">Un momento…</p>
  const usable = a.fase === 'lista' || a.fase === 'con_pendientes' || (!ocupada && a.hecha)
  const pendiente = !ocupada && a.hecha && a.aMedias
  const elegido = quienes.find((q) => q.modelo === (quien || a.modelo))
  const con = elegido && { agente: elegido.agente, modelo: elegido.modelo }
  const elegirQuien = (
    <div className="mt-7">
      <label htmlFor="quien" className="block font-semibold">
        ¿Quién lo hace?
      </label>
      <select id="quien" className={cn(campo, 'mt-2 sm:max-w-md')} value={elegido?.modelo ?? ''} onChange={(e) => setQuien(e.target.value)}>
        {quienes.map((q) => (
          <option key={q.modelo} value={q.modelo}>
            {q.titulo}
          </option>
        ))}
      </select>
    </div>
  )
  const fallan = a.pendientes.filter((p) => p.falta)
  return (
    <>
      <Link to="/crear" search={{}} className="text-base text-muted-foreground hover:underline">
        Todas mis apps
      </Link>
      <h1 className="mt-2 font-serif text-4xl leading-tight font-semibold tracking-tight text-balance">{a.nombre}</h1>
      <p className="mt-2 text-xl" role="status">
        {pendiente && (a.fase === 'detenida' ? 'Tu app sigue aquí, pero el último cambio quedó a medias.' : 'Tu app funciona, pero el último cambio no se terminó.')}
        {!pendiente && a.fase === 'lista' && 'Tu app está lista. Ábrela y pruébala.'}
        {!pendiente && a.fase === 'con_pendientes' && 'Ya se puede abrir, pero le falta un poco.'}
        {!pendiente && a.fase === 'detenida' && 'Quedó a medias. Puedes seguir cuando quieras.'}
        {!pendiente && a.fase === 'fallo' && 'Esta vez no resultó. Puedes intentarlo otra vez.'}
        {ocupada && `${a.ahora || 'Trabajando'}…`}
      </p>
      {pendiente && <p className="mt-3 border-l-4 pl-4 break-words whitespace-pre-wrap text-muted-foreground">{a.aMedias}</p>}

      {ocupada && (
        <>
          {a.lento && <Aviso>Está tardando más de lo normal. Si sigue sin responder, lo detendré y te avisaré.</Aviso>}
          <ol className="mt-8 space-y-4">
            {pasos.filter((_, i) => a.tipo !== 'pagina' || i !== 1).map((p) => {
              const i = pasos.indexOf(p)
              const hecho = i < a.paso
              return (
                <li key={p} className={cn('flex items-center gap-3', i > a.paso && 'text-muted-foreground')} aria-current={i === a.paso ? 'step' : undefined}>
                  <span className={cn('grid size-7 shrink-0 place-items-center rounded-full border', hecho && 'border-transparent bg-foreground text-background')}>{hecho ? <Check className="size-4" /> : i === a.paso ? <Loader2 className="size-4 motion-safe:animate-spin" /> : null}</span>
                  <span className={cn(i === a.paso && 'font-semibold')}>{p}</span>
                  {i === 4 && a.reglas && <span className="text-base text-muted-foreground tabular-nums">{a.reglas.cumple} de {a.reglas.total} pruebas pasadas</span>}
                </li>
              )
            })}
          </ol>
          <p className="mt-7 text-base text-muted-foreground">Puedes cerrar esta página: sigue sola mientras tu computador y el Studio estén encendidos.</p>
          {a.fase === 'trabajando' && (
            <Button className={cn(grande, 'mt-5')} disabled={!!haciendo} onClick={() => void hacer('detener')}>
              Detener
            </Button>
          )}
        </>
      )}

      {a.error && <Aviso>{a.error}</Aviso>}
      {error && <Aviso>{error}</Aviso>}

      {!ocupada && (a.fase !== 'lista' || pendiente) && quienes.length > 1 && elegirQuien}
      {!ocupada && (
        <div className="mt-7 flex flex-wrap gap-3">
          {usable && !a.vista && (
            <Button variant="primary" className={grande} disabled={!!haciendo} onClick={() => void hacer('abrir')}>
              {haciendo === 'abrir' ? 'Abriendo…' : 'Abrir mi app'}
            </Button>
          )}
          {(a.fase !== 'lista' || pendiente) && (
            <Button variant={usable ? 'outline' : 'primary'} className={grande} disabled={!!haciendo} onClick={() => void hacer('continuar', con)}>
              {pendiente ? 'Terminar el cambio' : a.fase === 'fallo' ? 'Intentar otra vez' : a.fase === 'detenida' ? 'Seguir' : 'Arreglar lo que falta'}
            </Button>
          )}
          {usable && a.tipo !== 'pagina' && (
            <Button className={grande} onClick={() => void comparar()}>
              Comparar con las grandes
            </Button>
          )}
        </div>
      )}

      {a.vista?.url && (
        <section className="mt-8 rounded-2xl border p-6">
          <h2 className="text-2xl font-semibold">Está abierta</h2>
          {a.vista.admin && <p className="mt-1">Los pagos y los correos son de mentira: prueba sin miedo.</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <a className={btn({ variant: 'primary', className: grande })} href={a.vista.url} target="_blank" rel="noreferrer">
              Verla <ArrowUpRight className="size-4" />
            </a>
            <Button variant="ghost" className={grande} disabled={!!haciendo} onClick={() => void hacer('cerrar')}>
              Cerrarla
            </Button>
          </div>
          {a.vista.admin && (
            <p className="mt-5 text-base">
              Para administrarla, entra con <strong className="select-all">{a.vista.admin.email}</strong> y la clave <strong className="select-all">{a.vista.admin.clave}</strong>
            </p>
          )}
          {a.vista.admin && (
            <div className="mt-5 border-t pt-4">
              <h3 className="font-semibold">Correos que mandó</h3>
              {a.vista.correos.length === 0 && <p className="text-base text-muted-foreground">Cuando crees una cuenta, el correo para confirmarla aparece aquí.</p>}
              <ul className="mt-2 space-y-3 text-base">
                {a.vista.correos.map((c, i) => (
                  <li key={i}>
                    <span className="font-medium">{c.asunto}</span> <span className="text-muted-foreground">para {c.para}</span>
                    <p className="break-words whitespace-pre-wrap text-muted-foreground">
                      <ConEnlaces texto={c.texto} url={a.vista!.url} />
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {usable && (
        <>
          {a.reglas && (
            <section className="mt-12">
              <h2 className="text-2xl font-semibold">Qué tan firme es</h2>
              <p className="mt-2">
                Pasa {a.reglas.cumple} de {a.reglas.total} pruebas tomadas de apps grandes, como que no se cobre dos veces o que nadie vea datos ajenos.
              </p>
              {fallan.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-6 text-base">
                  {fallan.slice(0, 8).map((p) => (
                    <li key={p.n}>{p.regla}</li>
                  ))}
                </ul>
              )}
            </section>
          )}
          <form
            className="mt-12"
            onSubmit={(e) => {
              e.preventDefault()
              if (texto.trim()) void hacer('cambiar', { texto, ...con }).then((ok) => ok && setTexto(''))
            }}
          >
            <label htmlFor="cambio" className="text-2xl font-semibold">
              {pendiente ? 'O pide otro cambio' : '¿Qué le cambiarías?'}
            </label>
            <textarea id="cambio" className={cn(campo, 'mt-3 min-h-28')} maxLength={2000} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Pon la foto más grande y agrega mi teléfono al final" />
            {a.fase === 'lista' && !pendiente && quienes.length > 1 && elegirQuien}
            <Button type="submit" className={cn(grande, 'mt-5')} disabled={!texto.trim() || !!haciendo}>
              Hacer el cambio
            </Button>
          </form>
          <section className="mt-12">
            <h2 className="text-2xl font-semibold">Publicarla</h2>
            {!pub ? (
              <>
                <p className="mt-2">Te explico dónde puede vivir, cuánto cuesta y qué hacer. Nada se publica sin ti.</p>
                <Button className={cn(grande, 'mt-4')} onClick={() => pedir<Publicar>(`/apps/${id}/publicar`).then(setPub, (e) => setError(textoDe(e)))}>
                  Ver cómo publicarla
                </Button>
              </>
            ) : (
              <>
                {pub.avisos.map((x) => (
                  <Aviso key={x}>{x}</Aviso>
                ))}
                <ul className="mt-5 divide-y border-y">
                  {pub.opciones.map((o) => (
                    <li key={o.nombre} className="py-4">
                      <span className="font-medium">{o.nombre}</span>
                      <span className="block text-base text-muted-foreground">{o.desde ? `Desde unos US$${o.desde} al mes` : 'Gratis para empezar; sube si te visita mucha gente'}</span>
                    </li>
                  ))}
                </ul>
                <ol className="mt-7 list-decimal space-y-5 pl-6">
                  {pub.pasos.map((p) => (
                    <li key={p.titulo}>
                      <span className="font-semibold">{p.titulo}</span>
                      <span className="block text-base break-words text-muted-foreground">{p.detalle}</span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>
        </>
      )}
      <p className="mt-12 text-base break-all text-muted-foreground">
        Guardada en {a.carpeta}
        {a.costo > 0 && `. Costo hasta ahora: US$${a.costo.toFixed(2)}`}
      </p>
    </>
  )
}

/** Solo se vuelven enlaces las direcciones de la propia app. */
function ConEnlaces({ texto, url }: { texto: string; url: string }) {
  return texto.split(/(https?:\/\/\S+)/).map((x, i) =>
    x.startsWith(`${url}/`) ? (
      <a key={i} href={x} target="_blank" rel="noreferrer" className="text-foreground underline">
        {x}
      </a>
    ) : (
      x
    ),
  )
}
