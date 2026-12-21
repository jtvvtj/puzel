/** En «Conectar»: las cuentas de servicios (Vercel, Supabase…) que usa la IA por el puente de Puzel, y cuál usa cada app. */
import { ArrowUpRight } from '@/components/icons'
import { LogoDe } from '@/components/LogoDe'
import { Cabeza, Caja, Dicho, Lista, Renglon, useMiApp } from '@/components/piezas-ui'
import { btn, Button, Dialog } from '@/components/ui'
import { useEffect, useState } from 'react'
import { pedir, textoDe, useDatos } from '@/lib/taller'

export interface Servicio { id: string; nombre: string; url: string }
interface Cuenta { id: string; servicio: string; apodo: string; falta: boolean }
interface Datos { conectables: string[]; cuentas: Cuenta[] }
interface DeApp { usadas: Record<string, Cuenta | null>; elegidas: Record<string, string> }

const abrirEnlace = (u: string) => (window.puzelEscritorio?.abrirEnlace ? window.puzelEscritorio.abrirEnlace(u) : void window.open(u, '_blank', 'noopener,noreferrer'))

export function ServiciosConectar({ servicios, para }: { servicios: Servicio[]; para: Record<string, string> }) {
  const { datos, error, otraVez } = useDatos<Datos>('/servicios')
  const [entrar, setEntrar] = useState<{ s: Servicio; de?: Cuenta } | null>(null)
  const [apodo, setApodo] = useState('')
  const [espera, setEspera] = useState<{ id: string; nombre: string } | null>(null)
  const [mal, setMal] = useState('')
  const [salir, setSalir] = useState<Cuenta | null>(null)
  // mientras la persona entra en el navegador, se pregunta cómo va
  useEffect(() => {
    if (!espera) return
    const r = setInterval(() => {
      void pedir<{ fin: string; problema: string }>(`/servicios/espera?id=${encodeURIComponent(espera.id)}`).then((x) => {
        if (x.fin === 'esperando') return
        setEspera(null)
        if (x.fin === 'fallo') setMal(x.problema || 'No se conectó. Intenta de nuevo.')
        otraVez()
      }, () => {})
    }, 1500)
    return () => clearInterval(r)
  }, [espera, otraVez])
  const empezar = (s: Servicio, nombre: string, de?: Cuenta) => {
    setMal('')
    void pedir<{ espera: string; url: string }>('/servicios/conectar', { servicio: s.id, apodo: nombre, ...(de ? { de: de.id } : {}) }).then(
      (x) => (setEntrar(null), setEspera({ id: x.espera, nombre: s.nombre }), abrirEnlace(x.url)),
      (e) => setMal(textoDe(e)),
    )
  }
  const conectables = servicios.filter((s) => datos?.conectables.includes(s.id))
  const guias = servicios.filter((s) => datos && !datos.conectables.includes(s.id))
  const deServicio = (id: string) => datos?.cuentas.filter((c) => c.servicio === id) ?? []
  return (
    <>
      <div>
        <h2 className="text-lg font-semibold">Servicios para publicar tu app</h2>
        <p className="text-muted-foreground">Conecta tu cuenta una vez y la IA la puede usar en todas tus apps. Puedes conectar varias cuentas del mismo servicio y elegir cuál usa cada app.</p>
      </div>
      {(error || mal) && <Dicho der={error ? <Button size="md" onClick={otraVez}>Intentar de nuevo</Button> : <Button size="md" onClick={() => setMal('')}>Entendido</Button>}>{error || mal}</Dicho>}
      {espera && <Dicho tono="azul" titulo={`Entrando a ${espera.nombre}…`} der={<Button size="md" onClick={() => setEspera(null)}>Ya no</Button>}>Se abrió el navegador. Entra a tu cuenta allá y vuelve: aquí se actualiza solo.</Dicho>}
      {datos && (
        <Caja>
          <Cabeza nota="La IA los usa a través de Puzel">Se conectan con un botón</Cabeza>
          <Lista>
            {conectables.map((s) => {
              const cs = deServicio(s.id)
              return (
                <Renglon key={s.id} antes={<LogoDe nombre={s.nombre} />} titulo={s.nombre} detalle={cs.length ? cs.map((c) => (c.falta ? `«${c.apodo}»: falta entrar de nuevo` : `Conectado como «${c.apodo}»`)).join(' · ') : para[s.id] ?? ''}>
                  <span className="flex flex-wrap gap-2">
                    {cs.filter((c) => c.falta).map((c) => <Button key={c.id} size="md" variant="primary" onClick={() => empezar(s, c.apodo, c)}>Entrar de nuevo a «{c.apodo}»</Button>)}
                    <Button size="md" variant={cs.length ? 'outline' : 'primary'} disabled={!!espera} onClick={() => (setApodo(cs.length ? '' : 'personal'), setEntrar({ s }))}>{cs.length ? 'Agregar otra cuenta' : 'Conectar'}</Button>
                    {cs.map((c) => <Button key={c.id} size="md" variant="ghost" onClick={() => setSalir(c)} aria-label={`Desconectar la cuenta «${c.apodo}» de ${s.nombre}`}>Desconectar «{c.apodo}»</Button>)}
                  </span>
                </Renglon>
              )
            })}
          </Lista>
        </Caja>
      )}
      {datos && <ParaEstaApp servicios={conectables} cuentas={datos.cuentas} />}
      {datos && guias.length > 0 && (
        <>
          <div>
            <h3 className="font-semibold">Con guía (por ahora)</h3>
            <p className="text-sm text-muted-foreground">Estos todavía no se conectan con un botón: su guía explica cómo poner tu app en internet con ellos.</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {guias.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3.5">
                <LogoDe nombre={s.nombre} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{s.nombre}</span>
                  <span className="block truncate text-sm text-muted-foreground">{para[s.id] ?? ''}</span>
                </span>
                <a href={s.url} target="_blank" rel="noreferrer" className={btn()} aria-label={`Ver la guía de ${s.nombre}`}>Ver la guía <ArrowUpRight /></a>
              </li>
            ))}
          </ul>
        </>
      )}
      <Dialog open={!!entrar} onClose={() => setEntrar(null)} title={`Conectar ${entrar?.s.nombre ?? ''}`} className="max-w-lg">
        <form className="space-y-4 px-6 pb-6" onSubmit={(e) => (e.preventDefault(), entrar && empezar(entrar.s, apodo))}>
          <label className="block space-y-1.5">
            <span className="font-semibold">¿Cómo le dices a esta cuenta?</span>
            <span className="block text-sm text-muted-foreground">Por ejemplo «trabajo» o «personal». Sirve para elegirla después en cada app.</span>
            <input autoFocus value={apodo} maxLength={30} onChange={(e) => setApodo(e.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <p className="text-muted-foreground">Se abre el sitio de {entrar?.s.nombre} en tu navegador para que entres a tu cuenta. Puzel guarda la sesión en este computador; la IA nunca la ve.</p>
          <div className="flex justify-end gap-2">
            <Button size="md" onClick={() => setEntrar(null)}>Cancelar</Button>
            <Button size="md" variant="primary" type="submit" disabled={!apodo.trim()}>Abrir el navegador</Button>
          </div>
        </form>
      </Dialog>
      <Dialog open={!!salir} onClose={() => setSalir(null)} title={`Desconectar «${salir?.apodo ?? ''}»`} className="max-w-lg">
        <div className="space-y-4 px-6 pb-6">
          <p>Puzel borra la sesión de esta cuenta de tu computador y le avisa al servicio. Tu cuenta y tus proyectos allá no cambian. La IA deja de poder usarla en todas tus apps.</p>
          <div className="flex justify-end gap-2">
            <Button size="md" onClick={() => setSalir(null)}>Dejarla</Button>
            <Button size="md" variant="danger" onClick={() => (salir && void pedir('/servicios/desconectar', { cuenta: salir.id }).then(otraVez, (e) => setMal(textoDe(e))), setSalir(null))}>Desconectar</Button>
          </div>
        </div>
      </Dialog>
    </>
  )
}

/** Qué cuenta de cada servicio usa la app que tienes abierta (o ninguna). */
function ParaEstaApp({ servicios, cuentas }: { servicios: Servicio[]; cuentas: Cuenta[] }) {
  const { app } = useMiApp()
  const [d, setD] = useState<DeApp | null>(null)
  const [mal, setMal] = useState('')
  useEffect(() => {
    if (app) void pedir<DeApp>(`/servicios/app?app=${encodeURIComponent(app.id)}`).then(setD, (e) => setMal(textoDe(e)))
  }, [app, cuentas])
  const con = servicios.filter((s) => cuentas.some((c) => c.servicio === s.id))
  if (!app || !con.length) return null
  const sel = 'tgh-select h-10 rounded-lg border border-input bg-background pr-9 pl-3 outline-none focus-visible:ring-2 focus-visible:ring-ring'
  const poner = (servicio: string, v: string) => void pedir<DeApp>('/servicios/app', { app: app.id, servicio, cuenta: v === '' ? null : v }).then(setD, (e) => setMal(textoDe(e)))
  return (
    <Caja>
      <Cabeza nota="Las demás apps no cambian">Para tu app «{app.nombre}»</Cabeza>
      {mal && <div className="px-5 pt-3"><Dicho>{mal}</Dicho></div>}
      <Lista>
        {con.map((s) => {
          const cs = cuentas.filter((c) => c.servicio === s.id)
          const elegida = d?.elegidas[s.id] ?? ''
          const usada = d?.usadas[s.id]
          const id = `cuenta-${s.id}`
          return (
            <Renglon key={s.id} antes={<LogoDe nombre={s.nombre} />} titulo={<label htmlFor={id}>{s.nombre}</label>} detalle={!d ? 'Reviso…' : usada ? `La IA usa la cuenta «${usada.apodo}»` : 'La IA no lo usa en esta app'}>
              <select id={id} className={sel} disabled={!d} value={elegida} onChange={(e) => poner(s.id, e.target.value)}>
                <option value="">Lo de siempre ({cs[0]?.apodo ?? 'la primera'})</option>
                {cs.map((c) => <option key={c.id} value={c.id}>Cuenta «{c.apodo}»</option>)}
                <option value="ninguna">Ninguna: que la IA no lo use aquí</option>
              </select>
            </Renglon>
          )
        })}
      </Lista>
      <p className="border-t px-5 py-3 text-sm text-muted-foreground">Si cambias la cuenta mientras la IA está trabajando, la usa desde su próxima conversación.</p>
    </Caja>
  )
}
