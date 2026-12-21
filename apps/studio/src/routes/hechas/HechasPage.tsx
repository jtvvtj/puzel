/** «Apps ya hechas»: se miran con foto, se abre una, y se usa como base conservándola entera. */
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ArrowUpRight, ChevronLeft, Download, FolderOpen, Plus, Search } from '@/components/icons'
import { Barra, Caja, Dicho, entrada, Espera, Foto, Hoja, Lista, Pestanas } from '@/components/piezas-ui'
import { QuienConstruye, SinAsistente } from '@/components/QuienConstruye'
import { btn, Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { pedir, textoDe, useDatos, useMia, type Opciones, type Resumen } from '@/lib/taller'

type Camino = 'conecta' | 'abre'
interface Hecha { repo: string; nombre: string; autor: string; que: string; tipos: string[]; confianza: string; puntos: number; licencia: string; sitio: string | null; estrellas: number; camino: Camino; lenguaje: string | null; avisos: string[]; notas?: string[]; permiso: 'libre' | 'compartir' | 'revisar' }
/** Los dos caminos, dichos en simple en cada base. */
export const CAMINO: Record<Camino, { titulo: string; detalle: string }> = {
  conecta: { titulo: 'Puzel la conecta por ti', detalle: 'La paso a la forma de Puzel: piezas, pruebas, servicios conectados y publicarla.' },
  abre: { titulo: 'La abres y la IA te acompaña', detalle: 'Se baja tal como viene, en su propio lenguaje, y la abres como una carpeta tuya: archivos, terminal, chat con la IA, historial y el mapa de tu app.' },
}
const PERMISO: Record<Hecha['permiso'], (l: string) => string> = {
  libre: (l) => `Sí, gratis, también para vender (${l}). Hay que nombrar a quien la hizo.`,
  compartir: (l) => `Sí, gratis (${l}). Si la compartes cambiada, esa licencia pide que también compartas tu código con la misma licencia.`,
  revisar: (l) => `Su licencia (${l}) no es de las conocidas. Léela antes de venderla o compartirla.`,
}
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
  const { q = '', tipo = '', camino = '' } = useSearch({ from: '/hechas' })
  const ir = useNavigate()
  const [texto, setTexto] = useState(q)
  const [mas, setMas] = useState<{ de: string; apps: Hecha[] }>({ de: '', apps: [] })
  const [error, setError] = useState('')
  const ruta = `/hechas?q=${encodeURIComponent(q)}&tipo=${encodeURIComponent(tipo)}&camino=${encodeURIComponent(camino)}`
  const buscarCon = (x: { q?: string; tipo?: string; camino?: string }) => void ir({ to: '/hechas', search: { q: (x.q ?? q) || undefined, tipo: (x.tipo ?? tipo) || undefined, camino: (x.camino ?? camino) || undefined } })
  const d = useDatos<Pagina>(ruta)
  if (d.datos) TIPOS = d.datos.tipos
  const apps = [...(d.datos?.apps ?? []), ...(mas.de === ruta ? mas.apps : [])]
  const verMas = () => pedir<Pagina>(`${ruta}&desde=${apps.length}`).then((x) => setMas({ de: ruta, apps: [...(mas.de === ruta ? mas.apps : []), ...x.apps] }), (e) => setError(textoDe(e)))
  return (
    <Hoja titulo="Apps ya hechas" bajada="Otras personas las hicieron y las regalan: apps, apps con IA, agentes, modelos de IA para tu computador, programas para electrónica, juegos y más. Mira cómo son y elige la que te sirva." acciones={<Link to="/apps" className={btn({ variant: 'ghost', size: 'md' })}>Ver el catálogo completo</Link>}>
      <Caja className="p-4">
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            buscarCon({ q: texto.trim() })
          }}
        >
          <label htmlFor="buscar-app" className="sr-only">Qué app buscas</label>
          <input id="buscar-app" type="search" className={cn(entrada, 'flex-[1_1_240px]')} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Una tienda, un blog, reservas…" />
          <label className="sr-only" htmlFor="tipo-app">De qué tipo</label>
          <select id="tipo-app" className="tgh-select h-[46px] min-w-0 flex-[0_1_220px] rounded-[9px] border border-input bg-fondo pr-9 pl-3 outline-none focus-visible:ring-2 focus-visible:ring-ring" value={tipo} onChange={(e) => buscarCon({ tipo: e.target.value })}>
            <option value="">De cualquier tipo</option>
            {(tipo && !TIPOS.includes(tipo) ? [tipo, ...TIPOS] : TIPOS).map((t) => <option key={t}>{t}</option>)}
          </select>
          <Button type="submit" size="md" className="h-[46px]"><Search /> Buscar</Button>
        </form>
        <div className="mt-3">
          <Pestanas etiqueta="Cómo se usa" valor={(camino || 'todas') as 'todas' | Camino} alCambiar={(v) => buscarCon({ camino: v === 'todas' ? '' : v })} opciones={[['todas', 'Todas'], ['conecta', CAMINO.conecta.titulo], ['abre', CAMINO.abre.titulo]]} />
        </div>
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
                <p className="text-sm text-muted-foreground">{a.tipos.slice(0, 2).join(' · ') || (a.camino === 'conecta' ? 'App web' : 'Programa')}{a.lenguaje ? ` · ${a.lenguaje}` : ''}</p>
              </div>
              <p className={cn('flex items-center gap-1.5 text-sm font-medium', a.camino === 'conecta' ? 'text-enlace' : 'text-foreground/80')}>{a.camino === 'conecta' ? <Plus className="size-4" aria-hidden /> : <FolderOpen className="size-4" aria-hidden />}{CAMINO[a.camino].titulo}</p>
              <div className="mt-auto">
                <p className="flex justify-between text-sm"><span className="text-muted-foreground">Confianza</span><span className="font-semibold">{a.confianza}</span></p>
                <Barra parte={a.puntos} className="mt-1.5" />
              </div>
              <Link to="/hechas" search={{ q: q || undefined, tipo: tipo || undefined, camino: camino || undefined, app: a.repo }} className={btn({ size: 'md', className: 'self-start' })} aria-label={`Verla en grande: ${a.nombre}`}>Verla en grande</Link>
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
          <Link to="/hechas" search={{ q: s.q, tipo: s.tipo, camino: s.camino }} className={btn({ variant: 'ghost', size: 'md' })}><ChevronLeft /> Ver otras</Link>
          {a.sitio && <a href={a.sitio} target="_blank" rel="noreferrer" className={btn({ size: 'md' })}>Probarla en internet <ArrowUpRight /></a>}
        </>
      }
    >
      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[3_1_460px] space-y-3">
          <Foto ruta={a.sitio ? `/hechas/foto?repo=${encodeURIComponent(a.repo)}` : null} alt={`Portada de ${a.nombre}`} sin="No hay foto de esta app" className="aspect-[16/10] rounded-xl border border-input" />
          <p className="text-sm text-muted-foreground">{a.camino === 'conecta' ? 'Es una foto de su sitio web: la app puede verse distinta. Si sus imágenes no vienen incluidas, verás dibujos hasta que pongas las tuyas.' : 'Es una foto de su sitio web, si tiene uno.'}</p>
        </div>
        <div className="min-w-0 flex-[2_1_300px] space-y-4">
          <Dicho tono="azul" titulo={CAMINO[a.camino].titulo}>{CAMINO[a.camino].detalle}</Dicho>
          {a.avisos.map((x) => <Dicho key={x} tono="aviso" titulo="Antes de usarla">{x}</Dicho>)}
          {a.notas?.map((x) => <p key={x} className="text-sm text-muted-foreground">{x}</p>)}
          {a.camino === 'abre' ? (
            <>
              <Caja>
                <Lista>
                  {[
                    ['¿Qué es?', a.tipos.length ? `${a.tipos.slice(0, 3).join(', ')}.` : 'Un programa.', a.que],
                    ['¿En qué está hecha?', a.lenguaje ? `En ${a.lenguaje}. Puzel no la cambia de lenguaje: la abre tal como viene.` : 'Puzel no la cambia: la abre tal como viene.'],
                    ['¿La puedo usar?', PERMISO[a.permiso](a.licencia)],
                    [`¿Es de confiar? ${a.confianza}`, `${CONFIANZA[a.confianza]} Se baja sin ejecutar nada de ella.`],
                  ].map(([t, x, original]) => (
                    <li key={t} className="px-5 py-3.5">
                      <p className="font-semibold">{t}</p>
                      <p className="text-muted-foreground">{x}</p>
                      {original && <p className="mt-1 text-sm text-muted-foreground" lang="en">«{original}»</p>}
                    </li>
                  ))}
                </Lista>
              </Caja>
              <BajarYAbrir a={a} />
            </>
          ) : usar && op ? (
            <Partir a={a} op={op} alCancelar={() => setUsar(false)} />
          ) : (
            <>
              <Caja>
                <Lista>
                  {[
                    ['¿Qué es?', a.tipos.length ? `${a.tipos.slice(0, 3).join(', ')}.` : 'Una app web.', a.que],
                    ['¿La puedo usar?', `${PERMISO[a.permiso](a.licencia)} Eso de nombrarla lo hago yo.`],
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
/** Baja la base tal como viene a ~/Puzel-abiertas/<nombre> y la abre como una carpeta tuya. */
function BajarYAbrir({ a }: { a: Hecha }) {
  const ir = useNavigate()
  const { elegir, cargar } = useMia()
  const [bajando, setBajando] = useState(false)
  const [error, setError] = useState('')
  const bajar = async () => {
    setBajando(true)
    setError('')
    try {
      const p = await pedir<Resumen>('/hechas/bajar', { repo: a.repo })
      await cargar()
      elegir(p.id)
      void ir({ to: '/archivos' })
    } catch (e) {
      setError(textoDe(e))
      setBajando(false)
    }
  }
  return (
    <div className="space-y-3">
      {error && <Dicho>{error}</Dicho>}
      <Button variant="primary" size="lg" className="w-full" onClick={() => void bajar()} disabled={bajando}><FolderOpen /> {bajando ? 'Bajándola… (puede tardar un par de minutos)' : 'Bajarla y abrirla'}</Button>
      <p className="text-sm text-muted-foreground">Queda en la carpeta Puzel-abiertas, dentro de tu carpeta personal. Si la quitas de la lista, la carpeta no se borra.</p>
    </div>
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
