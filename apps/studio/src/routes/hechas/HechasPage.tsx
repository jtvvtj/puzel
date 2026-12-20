/** «Apps ya hechas»: se miran con foto, se abre una, y se usa como base conservándola entera. */
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ArrowUpRight, ChevronLeft, Download, Plus, Search } from '@/components/icons'
import { Barra, Caja, Dicho, entrada, Espera, Foto, Hoja, Lista, Pestanas } from '@/components/piezas-ui'
import { QuienConstruye, SinAsistente } from '@/components/QuienConstruye'
import { btn, Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { pedir, textoDe, useDatos, useMia, type Opciones, type Resumen } from '@/lib/taller'

interface Hecha { repo: string; nombre: string; autor: string; que: string; tipos: string[]; confianza: string; puntos: number; licencia: string; sitio: string | null; estrellas: number }
interface Pagina { total: number; apps: Hecha[]; tipos: string[] }
/** Se guardan al llegar la primera vez: al buscar otra cosa, la lista no se vacía. */
let TIPOS: string[] = []

export function HechasPage() {
  const { app } = useSearch({ from: '/hechas' })
  return app ? <Una key={app} repo={app} /> : <Todas />
}
/** Pide la foto recién cuando la tarjeta se ve: cada una abre el sitio en un navegador de este computador. */
function FotoAlVerla({ a, className }: { a: Hecha; className: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [seVe, setSeVe] = useState(false)
  useEffect(() => {
    const o = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setSeVe(true), { rootMargin: '120px' })
    if (ref.current) o.observe(ref.current)
    return () => o.disconnect()
  }, [])
  return (
    <div ref={ref} className={className}>
      {(seVe || !a.sitio) && <Foto ruta={a.sitio ? `/hechas/foto?repo=${encodeURIComponent(a.repo)}` : null} alt={`Así se ve ${a.nombre}`} sin="No hay foto de esta app" className="size-full" />}
    </div>
  )
}
function Todas() {
  const { q = '', tipo = '' } = useSearch({ from: '/hechas' })
  const ir = useNavigate()
  const [texto, setTexto] = useState(q)
  const [mas, setMas] = useState<{ de: string; apps: Hecha[] }>({ de: '', apps: [] })
  const [error, setError] = useState('')
  const ruta = `/hechas?q=${encodeURIComponent(q)}&tipo=${encodeURIComponent(tipo)}`
  const d = useDatos<Pagina>(ruta)
  if (d.datos) TIPOS = d.datos.tipos
  const apps = [...(d.datos?.apps ?? []), ...(mas.de === ruta ? mas.apps : [])]
  const verMas = () => pedir<Pagina>(`${ruta}&desde=${apps.length}`).then((x) => setMas({ de: ruta, apps: [...(mas.de === ruta ? mas.apps : []), ...x.apps] }), (e) => setError(textoDe(e)))
  return (
    <Hoja titulo="Apps ya hechas" bajada="Otras personas las hicieron y las regalan. Mira cómo son, y cambia a tu gusto la que te sirva." acciones={<Link to="/apps" className={btn({ variant: 'ghost', size: 'md' })}>Ver el catálogo completo</Link>}>
      <Caja className="p-4">
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            void ir({ to: '/hechas', search: { q: texto.trim() || undefined, tipo: tipo || undefined } })
          }}
        >
          <label htmlFor="buscar-app" className="sr-only">Qué app buscas</label>
          <input id="buscar-app" type="search" className={cn(entrada, 'flex-[1_1_240px]')} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Una tienda, un blog, reservas…" />
          <label className="sr-only" htmlFor="tipo-app">De qué tipo</label>
          <select id="tipo-app" className="tgh-select h-[46px] min-w-0 flex-[0_1_220px] rounded-[9px] border border-input bg-fondo pr-9 pl-3 outline-none focus-visible:ring-2 focus-visible:ring-ring" value={tipo} onChange={(e) => void ir({ to: '/hechas', search: { q: q || undefined, tipo: e.target.value || undefined } })}>
            <option value="">De cualquier tipo</option>
            {(tipo && !TIPOS.includes(tipo) ? [tipo, ...TIPOS] : TIPOS).map((t) => <option key={t}>{t}</option>)}
          </select>
          <Button type="submit" size="md" className="h-[46px]"><Search /> Buscar</Button>
        </form>
      </Caja>
      {(d.error || error) && <Dicho der={<Button size="md" onClick={d.otraVez}>Intentar de nuevo</Button>}>{d.error || error}</Dicho>}
      {!d.datos && !d.error && (
        <div role="status">
          <p className="text-muted-foreground">Buscando {q ? `«${q}»` : 'apps'}{tipo ? ` de ${tipo}` : ''}…</p>
          <div aria-hidden className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-[360px] rounded-xl border bg-card motion-safe:animate-pulse" />)}</div>
        </div>
      )}
      {d.datos && !apps.length && <p className="text-muted-foreground">No encontré ninguna así. Prueba con otras palabras.</p>}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {apps.map((a) => (
          <li key={a.repo} className="flex flex-col overflow-hidden rounded-xl border bg-card">
            <FotoAlVerla a={a} className="aspect-[16/10] border-b bg-fondo" />
            <div className="flex flex-1 flex-col gap-3 p-4">
              <div>
                <h2 className="font-semibold break-words">{a.nombre}</h2>
                <p className="text-sm text-muted-foreground">{a.tipos.slice(0, 2).join(' · ') || 'App web'}</p>
              </div>
              <div className="mt-auto">
                <p className="flex justify-between text-sm"><span className="text-muted-foreground">Confianza</span><span className="font-semibold">{a.confianza}</span></p>
                <Barra parte={a.puntos} className="mt-1.5" />
              </div>
              <Link to="/hechas" search={{ q: q || undefined, tipo: tipo || undefined, app: a.repo }} className={btn({ size: 'md', className: 'self-start' })} aria-label={`Verla en grande: ${a.nombre}`}>Verla en grande</Link>
            </div>
          </li>
        ))}
      </ul>
      {d.datos && apps.length < d.datos.total && <Button size="md" className="self-center" onClick={() => void verMas()}>Ver más</Button>}
      <p className="text-center text-muted-foreground">
        ¿Ninguna te convence? <Link to="/" className="font-medium text-enlace hover:underline"><Plus className="-mt-0.5 inline size-4" /> Créala desde cero</Link>
      </p>
    </Hoja>
  )
}

const CONFIANZA: Record<string, string> = { Alta: 'Muchas señales buenas: se mantiene al día y la usa harta gente.', Media: 'Se ve bien hecha, pero la usa menos gente.', Baja: 'La conoce poca gente o no se ha tocado en un tiempo.' }
function Una({ repo }: { repo: string }) {
  const s = useSearch({ from: '/hechas' })
  const d = useDatos<Hecha>(`/hecha?repo=${encodeURIComponent(repo)}`)
  const { datos: op } = useDatos<Opciones>('/opciones')
  const [usar, setUsar] = useState(false)
  const a = d.datos
  if (!a) return d.error ? <Hoja titulo="Apps ya hechas"><Dicho der={<Link to="/hechas" search={{}} className={btn({ size: 'md' })}>Ver otras</Link>}>{d.error}</Dicho></Hoja> : <Espera />
  return (
    <Hoja
      ancho="max-w-[1180px]"
      titulo={a.nombre}
      bajada={`La hizo ${a.autor} y la regala.`}
      acciones={
        <>
          <Link to="/hechas" search={{ q: s.q, tipo: s.tipo }} className={btn({ variant: 'ghost', size: 'md' })}><ChevronLeft /> Ver otras</Link>
          {a.sitio && <a href={a.sitio} target="_blank" rel="noreferrer" className={btn({ size: 'md' })}>Probarla en internet <ArrowUpRight /></a>}
        </>
      }
    >
      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[3_1_460px] space-y-3">
          <Foto ruta={a.sitio ? `/hechas/foto?repo=${encodeURIComponent(a.repo)}` : null} alt={`Portada de ${a.nombre}`} sin="No hay foto de esta app" className="aspect-[16/10] rounded-xl border border-input" />
          <p className="text-sm text-muted-foreground">Es una foto de su sitio web: la app puede verse distinta. Si sus imágenes no vienen incluidas, verás dibujos hasta que pongas las tuyas.</p>
        </div>
        <div className="min-w-0 flex-[2_1_300px] space-y-4">
          {usar && op ? (
            <Partir a={a} op={op} alCancelar={() => setUsar(false)} />
          ) : (
            <>
              <Caja>
                <Lista>
                  {[
                    ['¿Qué es?', a.tipos.length ? `${a.tipos.slice(0, 3).join(', ')}.` : 'Una app web.', a.que],
                    ['¿La puedo usar?', `Sí, gratis, también para vender (${a.licencia}). Hay que nombrar a quien la hizo, y eso lo hago yo.`],
                    [`¿Es de confiar? ${a.confianza}`, `${CONFIANZA[a.confianza]} Si la usas, la pruebo y arreglo lo que falle.`],
                    ['¿Y después?', 'Se conserva entera. Cuando esté lista, me pides los cambios conversando.'],
                  ].map(([t, x, original]) => (
                    <li key={t} className="px-5 py-3.5">
                      <p className="font-semibold">{t}</p>
                      <p className="text-muted-foreground">{x}</p>
                      {original && <p className="mt-1 text-sm text-muted-foreground" lang="en">«{original}»</p>}
                    </li>
                  ))}
                </Lista>
              </Caja>
              <Button variant="primary" size="lg" className="w-full" onClick={() => setUsar(true)} disabled={!op}><Download /> Usar esta como base</Button>
            </>
          )}
        </div>
      </div>
    </Hoja>
  )
}
function Partir({ a, op, alCancelar }: { a: Hecha; op: Opciones; alCancelar: () => void }) {
  const ir = useNavigate()
  const { elegir, cargar } = useMia()
  const [nombre, setNombre] = useState('')
  const [modelo, setModelo] = useState(op.constructores[0]?.modelo ?? '')
  const [idioma, setIdioma] = useState<'suyo' | 'es'>('suyo')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const empezar = async () => {
    setEnviando(true)
    setError('')
    const q = op.constructores.find((x) => x.modelo === modelo)
    try {
      const p = await pedir<Resumen>('/apps', { base: a.repo, nombre, idioma, agente: q?.agente, modelo: q?.modelo })
      elegir(p.id)
      await cargar()
      void ir({ to: '/mi' })
    } catch (e) {
      setError(textoDe(e))
      setEnviando(false)
    }
  }
  return (
    <Caja className="p-5">
      {op.impedimento ? <Dicho>{op.impedimento}</Dicho> : !op.constructores.length ? <SinAsistente /> : (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (nombre.trim()) void empezar()
          }}
        >
          <div>
            <label htmlFor="nombre-app" className="text-base font-semibold">¿Cómo se llamará la tuya?</label>
            <input id="nombre-app" autoFocus required maxLength={60} className={cn(entrada, 'mt-2')} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="El nombre de tu negocio" />
          </div>
          <div>
            <p className="mb-2 text-base font-semibold">¿En qué idioma la quieres?</p>
            <Pestanas etiqueta="Idioma" valor={idioma} alCambiar={setIdioma} opciones={[['suyo', 'En el que viene'], ['es', 'Pasarla al español']]} />
            <p className="mt-2 text-sm text-muted-foreground">{idioma === 'suyo' ? 'No gasto en traducir. Después puedes pedírmelo conversando. Las páginas de entrar y crear cuenta que agrega Puzel van en español.' : 'La IA traduce sus textos, y eso gasta un poco más.'}</p>
          </div>
          <QuienConstruye quienes={op.constructores} valor={modelo} alElegir={setModelo} />
          <p className="text-sm text-muted-foreground">Antes de usar la IA copio la app entera y te digo si es más grande que una normal. Con las grandes se gasta más.</p>
          {error && <Dicho>{error}</Dicho>}
          <div className="flex gap-3">
            <Button size="lg" onClick={alCancelar}>Volver</Button>
            <Button type="submit" variant="primary" size="lg" className="flex-1" disabled={enviando || !nombre.trim()}>{enviando ? 'Empezando…' : 'Empezar'}</Button>
          </div>
        </form>
      )}
    </Caja>
  )
}
