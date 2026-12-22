/** «Apps ya hechas»: se miran con foto, se abre una, y se usa como base conservándola entera. */
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { AlertTriangle, ArrowUpRight, ChevronLeft, Download, FolderOpen, Plus, Search, Terminal } from '@/components/icons'
import { Barra, Caja, Dicho, entrada, Espera, Hoja, Lista, Pestanas } from '@/components/piezas-ui'
import { QuienConstruye, SinAsistente } from '@/components/QuienConstruye'
import { btn, Button } from '@/components/ui'
import { Selector } from '@/components/Selector'
import { cn } from '@/lib/cn'
import { pedir, textoDe, useDatos, useMia, type Opciones, type Resumen } from '@/lib/taller'
import { enumerar, t as tr, useT } from '@/lib/idioma'
import { useVista, VistaApp, type Fuente } from './VistaApp'

type Camino = 'conecta' | 'abre'
interface Hecha { repo: string; nombre: string; autor: string; que: string; tipos: string[]; confianza: string; puntos: number; licencia: string; sitio: string | null; estrellas: number; camino: Camino; lenguaje: string | null; avisos: string[]; notas?: string[]; permiso: 'libre' | 'compartir' | 'revisar'; terminal?: boolean; queEs?: boolean; imagen?: boolean; ejemplo?: string | null; cat?: string | null; marcas?: string[] }
/** Los dos caminos, dichos en simple en cada base. */
export const CAMINO: Record<Camino, { titulo: string; detalle: string }> = {
  conecta: {
    get titulo() { return tr('pantalla-conectar-hechas.camino.conecta_titulo') },
    get detalle() { return tr('pantalla-conectar-hechas.camino.conecta_detalle') },
  },
  abre: {
    get titulo() { return tr('pantalla-conectar-hechas.camino.abre_titulo') },
    get detalle() { return tr('pantalla-conectar-hechas.camino.abre_detalle') },
  },
}
const PERMISO: Record<Hecha['permiso'], (l: string) => string> = {
  libre: (l) => tr('pantalla-conectar-hechas.permiso.libre', { l }),
  compartir: (l) => tr('pantalla-conectar-hechas.permiso.compartir', { l }),
  revisar: (l) => tr('pantalla-conectar-hechas.permiso.revisar', { l }),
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
      <VistaApp a={a} pedir={seVe} className="size-full" />
    </div>
  )
}
function Todas() {
  const tr = useT()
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
    <Hoja titulo={tr('pantalla-conectar-hechas.comun.apps_ya_hechas')} bajada={tr('pantalla-conectar-hechas.hechas.bajada')} acciones={<Link to="/apps" className={btn({ variant: 'ghost', size: 'md' })}>{tr('pantalla-conectar-hechas.hechas.ver_catalogo')}</Link>}>
      <Caja className="p-4">
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            buscarCon({ q: texto.trim() })
          }}
        >
          <label htmlFor="buscar-app" className="sr-only">{tr('pantalla-conectar-hechas.hechas.buscar_aria')}</label>
          <input id="buscar-app" type="search" className={cn(entrada, 'flex-[1_1_240px]')} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={tr('pantalla-conectar-hechas.hechas.buscar_placeholder')} />
          <Selector
            id="tipo-app"
            etiqueta={tr('pantalla-conectar-hechas.hechas.de_que_tipo')}
            estilo="campo"
            tamano="grande"
            className="h-[46px] min-w-0 flex-[0_1_260px] rounded-[9px]"
            anchoMenu={320}
            buscador
            valor={tipo}
            onCambio={(v) => buscarCon({ tipo: v })}
            opciones={[{ valor: '', texto: tr('pantalla-conectar-hechas.hechas.cualquier_tipo') }, ...(tipo && !TIPOS.includes(tipo) ? [tipo, ...TIPOS] : TIPOS).map((t) => ({ valor: t, texto: t }))]}
          />
          <Button type="submit" size="md" className="h-[46px]"><Search /> {tr('pantalla-conectar-hechas.hechas.buscar')}</Button>
        </form>
        <div className="mt-3">
          <Pestanas etiqueta={tr('pantalla-conectar-hechas.hechas.como_se_usa')} valor={(camino || 'todas') as 'todas' | Camino} alCambiar={(v) => buscarCon({ camino: v === 'todas' ? '' : v })} opciones={[['todas', tr('pantalla-conectar-hechas.hechas.todas')], ['conecta', CAMINO.conecta.titulo], ['abre', CAMINO.abre.titulo]]} />
        </div>
      </Caja>
      {(d.error || error) && <Dicho der={<Button size="md" onClick={d.otraVez}>{tr('pantalla-conectar-hechas.comun.reintentar')}</Button>}>{d.error || error}</Dicho>}
      {!d.datos && !d.error && (
        <div role="status">
          <p className="text-muted-foreground">{q ? tr('pantalla-conectar-hechas.hechas.buscando_q', { q }) : tr('pantalla-conectar-hechas.hechas.buscando_apps')}{tipo ? tr('pantalla-conectar-hechas.hechas.buscando_tipo', { tipo }) : ''}…</p>
          <div aria-hidden className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-[360px] rounded-xl bg-card motion-safe:animate-pulse" />)}</div>
        </div>
      )}
      {d.datos && !apps.length && <p className="text-muted-foreground">{tr('pantalla-conectar-hechas.hechas.sin_resultados')}</p>}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {apps.map((a) => (
          <li key={a.repo} className="flex flex-col overflow-hidden rounded-xl bg-card">
            <FotoAlVerla a={a} className="aspect-[16/10] overflow-hidden bg-fondo" />
            <div className="flex flex-1 flex-col gap-3 p-4">
              <div>
                <h2 className="font-semibold break-words">{a.nombre}</h2>
                <p className="text-sm text-muted-foreground">{a.tipos.filter((t) => !a.terminal || t !== tr('servicios-gasto.hechas.categoria.terminal')).slice(0, 2).join(' · ') || (a.camino === 'conecta' ? tr('pantalla-conectar-hechas.hechas.app_web') : tr('pantalla-conectar-hechas.hechas.programa'))}{a.lenguaje ? ` · ${a.lenguaje}` : ''}</p>
              </div>
              {a.terminal && <p className="flex items-center gap-1.5 self-start rounded-md bg-[var(--boton-gris)] px-2 py-0.5 text-sm font-medium"><Terminal className="size-4" aria-hidden /> {tr('pantalla-conectar-hechas.hechas.programa_terminal')}</p>}
              {a.marcas?.map((x) => <p key={x} className="flex gap-1.5 rounded-md bg-amber-500/10 px-2 py-1 text-sm text-amber-900 dark:text-amber-100"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {x}</p>)}
              {a.queEs && <p className="line-clamp-3 text-sm">{a.que}</p>}
              <p className={cn('flex items-center gap-1.5 text-sm font-medium', a.camino === 'conecta' ? 'text-enlace' : 'text-foreground/80')}>{a.camino === 'conecta' ? <Plus className="size-4" aria-hidden /> : <FolderOpen className="size-4" aria-hidden />}{CAMINO[a.camino].titulo}</p>
              <div className="mt-auto">
                <p className="flex justify-between text-sm"><span className="text-muted-foreground">{tr('pantalla-conectar-hechas.hechas.confianza')}</span><span className="font-semibold">{nivel(a.confianza)}</span></p>
                <Barra parte={a.puntos} className="mt-1.5" />
              </div>
              <Link to="/hechas" search={{ q: q || undefined, tipo: tipo || undefined, camino: camino || undefined, app: a.repo }} className={btn({ size: 'md', className: 'self-start' })} aria-label={tr('pantalla-conectar-hechas.hechas.verla_aria', { nombre: a.nombre })}>{tr('pantalla-conectar-hechas.hechas.verla')}</Link>
            </div>
          </li>
        ))}
      </ul>
      {d.datos && apps.length < d.datos.total && <Button size="md" className="self-center" onClick={() => void verMas()}>{tr('pantalla-conectar-hechas.hechas.ver_mas')}</Button>}
      <p className="text-center text-muted-foreground">
        {tr('pantalla-conectar-hechas.hechas.ninguna_convence')} <Link to="/" className="font-medium text-enlace hover:underline"><Plus className="-mt-0.5 inline size-4" /> {tr('pantalla-conectar-hechas.hechas.crear_desde_cero')}</Link>
      </p>
    </Hoja>
  )
}

/** La palabra del nivel, en el idioma de la pantalla (el valor que manda el motor sigue siendo Alta/Media/Baja). */
const nivel = (x: string) => (x === 'Alta' || x === 'Media' || x === 'Baja' ? tr(`pantalla-conectar-hechas.nivel.${x.toLowerCase()}`) : x)
const CONFIANZA: Record<string, string> = {
  get Alta() { return tr('pantalla-conectar-hechas.confianza.alta') },
  get Media() { return tr('pantalla-conectar-hechas.confianza.media') },
  get Baja() { return tr('pantalla-conectar-hechas.confianza.baja') },
}
function Una({ repo }: { repo: string }) {
  const tr = useT()
  const s = useSearch({ from: '/hechas' })
  const d = useDatos<Hecha>(`/hecha?repo=${encodeURIComponent(repo)}`)
  const { datos: op } = useDatos<Opciones>('/opciones')
  const [usar, setUsar] = useState(false)
  const a = d.datos
  if (!a) return d.error ? <Hoja titulo={tr('pantalla-conectar-hechas.comun.apps_ya_hechas')}><Dicho der={<Link to="/hechas" search={{}} className={btn({ size: 'md' })}>{tr('pantalla-conectar-hechas.comun.ver_otras')}</Link>}>{d.error}</Dicho></Hoja> : <Espera />
  return (
    <Hoja
      ancho="max-w-[1180px]"
      titulo={a.nombre}
      bajada={tr('pantalla-conectar-hechas.hecha.bajada', { autor: a.autor })}
      acciones={
        <>
          <Link to="/hechas" search={{ q: s.q, tipo: s.tipo, camino: s.camino }} className={btn({ variant: 'ghost', size: 'md' })}><ChevronLeft /> {tr('pantalla-conectar-hechas.comun.ver_otras')}</Link>
          {a.sitio && <a href={a.sitio} target="_blank" rel="noreferrer" className={btn({ size: 'md' })}>{tr('pantalla-conectar-hechas.hecha.probar_internet')} <ArrowUpRight /></a>}
        </>
      }
    >
      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[3_1_460px] space-y-3">
          <VistaApp a={a} grande className="aspect-[16/10] overflow-hidden rounded-xl bg-fondo" />
          <QueSeVe a={a} />
        </div>
        <div className="min-w-0 flex-[2_1_300px] space-y-4">
          <Dicho tono="azul" titulo={CAMINO[a.camino].titulo}>{CAMINO[a.camino].detalle}</Dicho>
          {[...(a.marcas ?? []), ...a.avisos].map((x) => <Dicho key={x} tono="aviso" titulo={tr('pantalla-conectar-hechas.hecha.antes_usar')}>{x}</Dicho>)}
          {a.notas?.map((x) => <p key={x} className="text-sm text-muted-foreground">{x}</p>)}
          {a.camino === 'abre' ? (
            <>
              <Caja>
                <Lista>
                  {[
                    [tr('pantalla-conectar-hechas.hecha.que_es'), `${a.terminal ? tr('pantalla-conectar-hechas.hecha.programa_terminal_intro') : ''}${a.tipos.length ? `${enumerar(a.tipos.filter((t) => !a.terminal || t !== tr('servicios-gasto.hechas.categoria.terminal')).slice(0, 3))}${tr('pantalla-mi-3.publicar.punto')}` : tr('pantalla-conectar-hechas.hecha.un_programa')}`, a.que, a.queEs],
                    [tr('pantalla-conectar-hechas.hecha.en_que_esta_hecha'), a.lenguaje ? tr('pantalla-conectar-hechas.hecha.en_lenguaje', { lenguaje: a.lenguaje }) : tr('pantalla-conectar-hechas.hecha.no_cambia')],
                    [tr('pantalla-conectar-hechas.hecha.la_puedo_usar'), PERMISO[a.permiso](a.licencia)],
                    [tr('pantalla-conectar-hechas.hecha.es_confiar', { confianza: nivel(a.confianza) }), tr('pantalla-conectar-hechas.hecha.baja_sin_ejecutar', { detalle: CONFIANZA[a.confianza] })],
                  ].map(([t, x, original, es]) => (
                    <li key={String(t)} className="px-5 py-3.5">
                      <p className="font-semibold">{t}</p>
                      <p className="text-muted-foreground">{x}</p>
                      {original && (es ? <p className="mt-1">{original}</p> : <p className="mt-1 text-sm text-muted-foreground" lang="en">«{original}»</p>)}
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
                    [tr('pantalla-conectar-hechas.hecha.que_es'), a.tipos.length ? `${enumerar(a.tipos.slice(0, 3))}${tr('pantalla-mi-3.publicar.punto')}` : tr('pantalla-conectar-hechas.hecha.una_app_web'), a.que],
                    [tr('pantalla-conectar-hechas.hecha.la_puedo_usar'), tr('pantalla-conectar-hechas.hecha.permiso_nombrar', { permiso: PERMISO[a.permiso](a.licencia) })],
                    [tr('pantalla-conectar-hechas.hecha.es_confiar', { confianza: nivel(a.confianza) }), tr('pantalla-conectar-hechas.hecha.confianza_arreglo', { detalle: CONFIANZA[a.confianza] })],
                    [tr('pantalla-conectar-hechas.hecha.y_despues'), tr('pantalla-conectar-hechas.hecha.se_conserva')],
                  ].map(([t, x, original]) => (
                    <li key={t} className="px-5 py-3.5">
                      <p className="font-semibold">{t}</p>
                      <p className="text-muted-foreground">{x}</p>
                      {original && <p className="mt-1 text-sm text-muted-foreground" lang="en">«{original}»</p>}
                    </li>
                  ))}
                </Lista>
              </Caja>
              <Button variant="primary" size="lg" className="w-full" onClick={() => setUsar(true)} disabled={!op}><Download /> {tr('pantalla-conectar-hechas.hecha.usar_base')}</Button>
            </>
          )}
        </div>
      </div>
    </Hoja>
  )
}
/** Bajo la vista en grande: qué es lo que se está mirando. */
function QueSeVe({ a }: { a: Hecha }) {
  const tr = useT()
  const { fuente } = useVista(a)
  const dice: Record<Fuente, string> = {
    cargando: '',
    sitio: a.camino === 'conecta' ? tr('pantalla-conectar-hechas.hecha.foto_web_distinta') : tr('pantalla-conectar-hechas.hecha.foto_web_simple'),
    readme: tr('pantalla-conectar-hechas.hecha.foto_readme'),
    ejemplo: tr('pantalla-conectar-hechas.hecha.foto_ejemplo'),
    tarjeta: tr('pantalla-conectar-hechas.hecha.foto_tarjeta'),
  }
  return dice[fuente] ? <p className="text-sm text-muted-foreground">{dice[fuente]}</p> : null
}
/** Baja la base tal como viene a ~/Puzel-abiertas/<nombre> y la abre como una carpeta tuya. */
function BajarYAbrir({ a }: { a: Hecha }) {
  const tr = useT()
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
      <Button variant="primary" size="lg" className="w-full" onClick={() => void bajar()} disabled={bajando}><FolderOpen /> {bajando ? tr('pantalla-conectar-hechas.bajar.bajando') : tr('pantalla-conectar-hechas.bajar.bajarla_abrirla')}</Button>
      <p className="text-sm text-muted-foreground">{tr('pantalla-conectar-hechas.bajar.nota_carpeta')}</p>
    </div>
  )
}
function Partir({ a, op, alCancelar }: { a: Hecha; op: Opciones; alCancelar: () => void }) {
  const tr = useT()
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
            <label htmlFor="nombre-app" className="text-base font-semibold">{tr('pantalla-conectar-hechas.partir.nombre_pregunta')}</label>
            <input id="nombre-app" autoFocus required maxLength={60} className={cn(entrada, 'mt-2')} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder={tr('pantalla-conectar-hechas.partir.nombre_placeholder')} />
          </div>
          <div>
            <p className="mb-2 text-base font-semibold">{tr('pantalla-conectar-hechas.partir.idioma_pregunta')}</p>
            <Pestanas etiqueta={tr('pantalla-conectar-hechas.partir.idioma')} valor={idioma} alCambiar={setIdioma} opciones={[['suyo', tr('pantalla-conectar-hechas.partir.en_el_que_viene')], ['es', tr('pantalla-conectar-hechas.partir.pasar_espanol')]]} />
            <p className="mt-2 text-sm text-muted-foreground">{idioma === 'suyo' ? tr('pantalla-conectar-hechas.partir.no_gasto_traducir') : tr('pantalla-conectar-hechas.partir.ia_traduce')}</p>
          </div>
          <QuienConstruye quienes={op.constructores} valor={modelo} alElegir={setModelo} />
          <p className="text-sm text-muted-foreground">{tr('pantalla-conectar-hechas.partir.antes_ia')}</p>
          {error && <Dicho>{error}</Dicho>}
          <div className="flex gap-3">
            <Button size="lg" onClick={alCancelar}>{tr('pantalla-conectar-hechas.partir.volver')}</Button>
            <Button type="submit" variant="primary" size="lg" className="flex-1" disabled={enviando || !nombre.trim()}>{enviando ? tr('pantalla-conectar-hechas.partir.empezando') : tr('pantalla-conectar-hechas.partir.empezar')}</Button>
          </div>
        </form>
      )}
    </Caja>
  )
}
