/** «Crear»: cuentas de qué se trata en una sola página. Todo corre en este computador (ver taller-plugin.ts). */
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { IconoTipoApp } from '@/components/IconoTipoApp'
import { Check, ChevronLeft } from '@/components/icons'
import { Cabeza, Caja, Dicho, entrada, Espera, Hoja } from '@/components/piezas-ui'
import { OpcionDosIa, useDosIa } from '@/components/DosIa'
import { QuienConstruye, SinAsistente } from '@/components/QuienConstruye'
import { btn, Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { t as tr } from '@/lib/idioma'
import { pedir, textoDe, useDatos, useMia, type Opciones, type Resumen } from '@/lib/taller'
import { textoIdea } from '@/lib/textos-reglas'

export function CrearPage() {
  const { app, tipo, desc, nombre } = useSearch({ from: '/crear' })
  const ir = useNavigate()
  const { elegir } = useMia()
  // las direcciones de antes (/crear?app=…) siguen llevando a la app
  useEffect(() => {
    if (!app) return
    elegir(app)
    void ir({ to: '/mi', replace: true })
  }, [app, elegir, ir])
  const { datos: op, error } = useDatos<Opciones>('/opciones')
  if (app) return <Espera />
  if (!op) return error ? <Hoja titulo={tr('pantalla-crear.crear.titulo')}><Dicho>{error}</Dicho></Hoja> : <Espera />
  const t = op.tipos.find((x) => x.id === tipo)
  return t ? <Formulario key={t.id} op={op} t={t} desc={desc} nombre={nombre} /> : <Elegir op={op} />
}
function Elegir({ op }: { op: Opciones }) {
  const ir = useNavigate()
  const [texto, setTexto] = useState('')
  const [entendi, setEntendi] = useState<{ tipo: string | null; nombre: string } | null>(null)
  const [error, setError] = useState('')
  const t = entendi?.tipo ? op.tipos.find((x) => x.id === entendi.tipo) : null
  const seguir = (tipo: string) => void ir({ to: '/crear', search: { tipo, desc: texto.trim() || undefined, nombre: entendi?.nombre || undefined } })
  return (
    <Hoja titulo={tr('pantalla-crear.que_hacer.titulo')} bajada={tr('pantalla-crear.que_hacer.bajada')}>
      <Caja className="p-5">
        <form className="space-y-3" onSubmit={(e) => (e.preventDefault(), texto.trim() && void pedir<{ tipo: string | null; nombre: string }>('/entender', { texto }).then(setEntendi, (x) => setError(textoDe(x))))}>
          <label htmlFor="quiero" className="block text-base font-semibold">{tr('pantalla-crear.que_hacer.etiqueta')}</label>
          <textarea id="quiero" rows={3} className={cn(entrada, 'resize-y')} value={texto} onChange={(e) => (setTexto(e.target.value), setEntendi(null))} placeholder={tr('pantalla-crear.que_hacer.ejemplo')} />
          <Button type="submit" variant="primary" size="md" disabled={!texto.trim()}>{tr('pantalla-crear.que_hacer.seguir')}</Button>
        </form>
        {error && <div className="mt-3"><Dicho>{error}</Dicho></div>}
        {entendi && (
          <div className="mt-4" role="status">
            {t ? (
              <Dicho tono="azul" titulo={entendi.nombre ? tr('pantalla-crear.entendido.titulo_con_nombre', { titulo: t.titulo, nombre: entendi.nombre }) : tr('pantalla-crear.entendido.titulo', { titulo: t.titulo })} der={<><Button size="md" onClick={() => document.getElementById('tipos')?.scrollIntoView({ behavior: 'smooth' })}>{tr('pantalla-crear.entendido.otra_cosa')}</Button><Button size="md" variant="primary" onClick={() => seguir(t.id)}>{tr('pantalla-crear.entendido.sigamos')}</Button></>}>{tr('pantalla-crear.entendido.ejemplo', { ejemplo: t.ejemplo })}</Dicho>
            ) : (
              <Dicho tono="aviso" titulo={tr('pantalla-crear.entendido.no_claro')}>{tr('pantalla-crear.entendido.elige_abajo')}</Dicho>
            )}
          </div>
        )}
      </Caja>
      <h2 id="tipos" className="text-lg font-semibold">{tr('pantalla-crear.tipos.titulo')}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {op.tipos.map((t) => (
          <li key={t.id}>
            <Link to="/crear" search={{ tipo: t.id, desc: texto.trim() || undefined }} className="flex h-full items-start gap-3.5 rounded-xl bg-card px-5 py-4 transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <IconoTipoApp tipo={t.id} tamano={36} className="mt-0.5" />
              <span className="min-w-0">
                <span className="block text-base font-semibold">{t.titulo}</span>
                <span className="mt-0.5 block text-muted-foreground">{t.ejemplo}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Hoja>
  )
}

/** Una página de muestra con cada estilo: se elige mirando, no por el nombre. */
const ESTILO: Record<string, { fondo: string; texto: string; color: string; caja: string; letra?: string }> = {
  claro: { fondo: '#f6f8f7', texto: '#22302c', color: '#3f6b5c', caja: '#e4ece8' },
  alegre: { fondo: '#fff7ed', texto: '#431407', color: '#c2410c', caja: '#fed7aa' },
  elegante: { fondo: '#15130f', texto: '#f2eadb', color: '#cba660', caja: '#2a2317', letra: 'Georgia, serif' },
}
function Muestra({ estilo, nombre }: { estilo: string; nombre: string }) {
  const e = ESTILO[estilo] ?? ESTILO.claro!
  return (
    <span className="block px-4 pt-4 pb-0" style={{ background: e.fondo, color: e.texto, fontFamily: e.letra }} aria-hidden>
      <span className="block truncate text-[17px] leading-tight font-bold">{nombre || tr('pantalla-crear.muestra.tu_app')}</span>
      <span className="mt-1 block text-xs opacity-80">{tr('pantalla-crear.muestra.portada')}</span>
      <span className="mt-2.5 inline-block rounded-md px-2.5 py-1 text-xs font-semibold" style={{ background: e.color, color: e.fondo }}>
        {tr('pantalla-crear.muestra.empezar')}
      </span>
      <span className="mt-3 flex gap-2">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-9 flex-1 rounded-t-md" style={{ background: e.caja }} />
        ))}
      </span>
    </span>
  )
}

function Formulario({ op, t, desc = '', nombre = '' }: { op: Opciones; t: Opciones['tipos'][number]; desc?: string; nombre?: string }) {
  const ir = useNavigate()
  const { elegir, cargar } = useMia()
  const [d, setD] = useState({ nombre, descripcion: desc, estilo: 'claro', funciones: [] as string[], modelo: op.constructores[0]?.modelo ?? '' })
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const dos = useDosIa(op, d.modelo)
  const crear = async () => {
    const q = op.constructores.find((x) => x.modelo === d.modelo)
    setEnviando(true)
    setError('')
    try {
      const p = await pedir<Resumen>('/apps', { tipo: t.id, nombre: d.nombre, descripcion: d.descripcion, estilo: d.estilo, funciones: d.funciones, agente: q?.agente, modelo: q?.modelo, ...(dos.si && dos.cuerpo ? { equipo: dos.cuerpo } : {}) })
      elegir(p.id)
      await cargar()
      void ir({ to: dos.si ? '/mi/equipo' : '/mi' })
    } catch (e) {
      setError(textoDe(e))
      setEnviando(false)
    }
  }
  return (
    <Hoja
      titulo={t.titulo}
      bajada={tr('pantalla-crear.formulario.bajada')}
      acciones={
        <Link to="/" className={btn({ variant: 'ghost', size: 'md' })}>
          <ChevronLeft /> {tr('pantalla-crear.formulario.elegir_otra')}
        </Link>
      }
    >
      <form
        className="flex flex-wrap items-start gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (d.nombre.trim() && d.modelo && !(dos.si && !dos.cuerpo)) void crear()
        }}
      >
        <div className="flex min-w-0 flex-[3_1_460px] flex-col gap-5">
          <Caja className="space-y-5 p-5">
            <Campo id="nombre" titulo={tr('pantalla-crear.formulario.nombre.titulo')}>
              <input id="nombre" required className={entrada} maxLength={60} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} placeholder={tr('pantalla-crear.formulario.nombre.ejemplo')} />
            </Campo>
            <Campo id="descripcion" titulo={tr('pantalla-crear.formulario.descripcion.titulo')} ayuda={tr('pantalla-crear.formulario.descripcion.ayuda')}>
              <textarea id="descripcion" className={cn(entrada, 'min-h-32 resize-y')} maxLength={2000} value={d.descripcion} onChange={(e) => setD({ ...d, descripcion: e.target.value })} />
            </Campo>
          </Caja>
          <Caja>
            <Cabeza>{tr('pantalla-crear.formulario.aspecto')}</Cabeza>
            <div role="radiogroup" aria-label={tr('pantalla-crear.formulario.aspecto_aria')} className="grid gap-3.5 p-5 sm:grid-cols-3">
              {op.estilos.map((e) => (
                <label key={e.id} className={cn('relative cursor-pointer overflow-hidden rounded-[11px] has-focus-visible:ring-2 has-focus-visible:ring-ring', d.estilo === e.id ? 'outline-2 outline-offset-2 outline-ring' : '')}>
                  <input type="radio" name="estilo" className="sr-only" checked={d.estilo === e.id} onChange={() => setD({ ...d, estilo: e.id })} />
                  <Muestra estilo={e.id} nombre={d.nombre} />
                  <span className="flex items-center gap-2 bg-accent px-3.5 py-2.5 font-medium">
                    {e.titulo}
                    {d.estilo === e.id && <Check className="ml-auto size-4 text-enlace" />}
                  </span>
                </label>
              ))}
            </div>
          </Caja>
          {!!t.funciones.length && (
            <Caja>
              <Cabeza nota={t.grandes.length ? tr('pantalla-crear.formulario.funciones.nota', { nombres: t.grandes.slice(0, 2).join(tr('servicios-gasto.gasto.join_y')) }) : undefined}>{tr('pantalla-crear.formulario.funciones.titulo')}</Cabeza>
              <div className="grid gap-x-6 gap-y-1 px-5 py-3.5 sm:grid-cols-2">
                {t.funciones.map((f) => (
                  <label key={f} className="flex min-h-9 cursor-pointer items-center gap-3">
                    <input type="checkbox" className="puzel-check !size-5" checked={d.funciones.includes(f)} onChange={(e) => setD({ ...d, funciones: e.target.checked ? [...d.funciones, f] : d.funciones.filter((x) => x !== f) })} />
                    {textoIdea(tr, f)}
                  </label>
                ))}
              </div>
            </Caja>
          )}
        </div>
        <Caja className="flex-[2_1_300px] space-y-5 p-5">
          {op.impedimento ? (
            <Dicho>{op.impedimento}</Dicho>
          ) : op.constructores.length ? (
            <>
              <QuienConstruye quienes={op.constructores} valor={d.modelo} alElegir={(modelo) => setD({ ...d, modelo })} leyenda={dos.si ? tr(`pantalla-equipo.elegir.a.${dos.forma}`) : undefined} />
              <OpcionDosIa d={dos} />
              <p className="pt-4 text-sm text-muted-foreground">{tr(d.modelo.startsWith('local/') ? 'ia-local.crear.aviso' : 'pantalla-crear.formulario.aviso')}</p>
              {error && <Dicho>{error}</Dicho>}
              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={enviando || !d.nombre.trim() || (dos.si && !dos.cuerpo)}>
                <span className="truncate">{enviando ? tr('pantalla-crear.formulario.empezando') : tr('pantalla-crear.formulario.crear', { nombre: d.nombre.trim() || tr('pantalla-crear.mi_app') })}</span>
              </Button>
              <p className="text-center text-sm text-muted-foreground">{tr('pantalla-crear.formulario.demora')}</p>
            </>
          ) : (
            <SinAsistente />
          )}
        </Caja>
      </form>
    </Hoja>
  )
}
export function Campo({ id, titulo, ayuda, children }: { id: string; titulo: string; ayuda?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {titulo}
      </label>
      {ayuda && <p className="text-sm text-muted-foreground">{ayuda}</p>}
      <div className="mt-2">{children}</div>
    </div>
  )
}
