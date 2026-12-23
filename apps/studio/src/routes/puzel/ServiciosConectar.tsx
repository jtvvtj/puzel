/** En «Conectar»: las cuentas de servicios (Vercel, Supabase…) que usa la IA por el puente de Puzel, y cuál usa cada app. */
import { ArrowUpRight } from '@/components/icons'
import { Cabeza, Caja, Dicho, Lista, Renglon, useMiApp } from '@/components/piezas-ui'
import { btn, Button, Dialog } from '@/components/ui'
import { Selector } from '@/components/Selector'
import { useEffect, useState } from 'react'
import { pedir, textoDe, useDatos } from '@/lib/taller'
import { useT } from '@/lib/idioma'
import { IconoConexion, iconoServicio } from '@/routes/conexiones/IconoConexion'

export interface Servicio { id: string; nombre: string; url: string }
interface Cuenta { id: string; servicio: string; apodo: string; falta: boolean }
interface Datos { conectables: string[]; cuentas: Cuenta[] }
interface DeApp { usadas: Record<string, Cuenta | null>; elegidas: Record<string, string> }

const abrirEnlace = (u: string) => (window.puzelEscritorio?.abrirEnlace ? window.puzelEscritorio.abrirEnlace(u) : void window.open(u, '_blank', 'noopener,noreferrer'))

export function ServiciosConectar({ servicios, para }: { servicios: Servicio[]; para: Record<string, string> }) {
  const t = useT()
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
        if (x.fin === 'fallo') setMal(x.problema || t('pantalla-conectar-hechas.servicios.fallo_conexion'))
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
        <h2 className="text-lg font-semibold">{t('pantalla-conectar-hechas.servicios.titulo')}</h2>
        <p className="text-muted-foreground">{t('pantalla-conectar-hechas.servicios.bajada')}</p>
      </div>
      {(error || mal) && <Dicho der={error ? <Button size="md" onClick={otraVez}>{t('pantalla-conectar-hechas.comun.reintentar')}</Button> : <Button size="md" onClick={() => setMal('')}>{t('pantalla-conectar-hechas.comun.entendido')}</Button>}>{error || mal}</Dicho>}
      {espera && <Dicho tono="azul" titulo={t('pantalla-conectar-hechas.servicios.entrando', { nombre: espera.nombre })} der={<Button size="md" onClick={() => setEspera(null)}>{t('pantalla-conectar-hechas.servicios.ya_no')}</Button>}>{t('pantalla-conectar-hechas.servicios.navegador_abierto')}</Dicho>}
      {datos && (
        <Caja>
          <Cabeza nota={t('pantalla-conectar-hechas.servicios.nota_ia')}>{t('pantalla-conectar-hechas.servicios.se_conectan_boton')}</Cabeza>
          <Lista>
            {conectables.map((s) => {
              const cs = deServicio(s.id)
              return (
                <Renglon key={s.id} antes={<IconoConexion c={iconoServicio(s)} tam="sm" />} titulo={s.nombre} detalle={cs.length ? cs.map((c) => (c.falta ? t('pantalla-conectar-hechas.servicios.falta_entrar', { apodo: c.apodo }) : t('pantalla-conectar-hechas.servicios.conectado_como', { apodo: c.apodo }))).join(' · ') : para[s.id] ?? ''}>
                  <span className="flex flex-wrap gap-2">
                    {cs.filter((c) => c.falta).map((c) => <Button key={c.id} size="md" variant="primary" onClick={() => empezar(s, c.apodo, c)}>{t('pantalla-conectar-hechas.servicios.entrar_de_nuevo', { apodo: c.apodo })}</Button>)}
                    <Button size="md" variant={cs.length ? 'outline' : 'primary'} disabled={!!espera} onClick={() => (setApodo(cs.length ? '' : 'personal'), setEntrar({ s }))}>{cs.length ? t('pantalla-conectar-hechas.servicios.agregar_otra') : t('pantalla-conectar-hechas.comun.conectar')}</Button>
                    {cs.map((c) => <Button key={c.id} size="md" variant="ghost" onClick={() => setSalir(c)} aria-label={t('pantalla-conectar-hechas.servicios.desconectar_aria', { apodo: c.apodo, nombre: s.nombre })}>{t('pantalla-conectar-hechas.servicios.desconectar_cuenta', { apodo: c.apodo })}</Button>)}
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
            <h3 className="font-semibold">{t('pantalla-conectar-hechas.servicios.con_guias')}</h3>
            <p className="text-sm text-muted-foreground">{t('pantalla-conectar-hechas.servicios.guias_explica')}</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {guias.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-xl bg-card px-4 py-3.5">
                <IconoConexion c={iconoServicio(s)} tam="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-tight">{s.nombre}</span>
                  <span className="block text-sm leading-snug text-muted-foreground">{para[s.id] ?? ''}</span>
                </span>
                <a href={s.url} target="_blank" rel="noreferrer" className={btn()} aria-label={t('pantalla-conectar-hechas.servicios.ver_guia_aria', { nombre: s.nombre })}>{t('pantalla-conectar-hechas.servicios.ver_guia')} <ArrowUpRight /></a>
              </li>
            ))}
          </ul>
        </>
      )}
      <Dialog open={!!entrar} onClose={() => setEntrar(null)} title={t('pantalla-conectar-hechas.servicios.conectar_dialog_titulo', { nombre: entrar?.s.nombre ?? '' })} className="max-w-lg">
        <form className="space-y-4 px-6 pb-6" onSubmit={(e) => (e.preventDefault(), entrar && empezar(entrar.s, apodo))}>
          <label className="block space-y-1.5">
            <span className="font-semibold">{t('pantalla-conectar-hechas.servicios.apodo_pregunta')}</span>
            <span className="block text-sm text-muted-foreground">{t('pantalla-conectar-hechas.servicios.apodo_ayuda')}</span>
            <input autoFocus value={apodo} maxLength={30} onChange={(e) => setApodo(e.target.value)} className="h-10 w-full rounded-lg bg-[var(--campo)] px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <p className="text-muted-foreground">{t('pantalla-conectar-hechas.servicios.abrir_sitio', { nombre: entrar?.s.nombre ?? '' })}</p>
          <div className="flex justify-end gap-2">
            <Button size="md" onClick={() => setEntrar(null)}>{t('pantalla-conectar-hechas.servicios.cancelar')}</Button>
            <Button size="md" variant="primary" type="submit" disabled={!apodo.trim()}>{t('pantalla-conectar-hechas.servicios.abrir_navegador')}</Button>
          </div>
        </form>
      </Dialog>
      <Dialog open={!!salir} onClose={() => setSalir(null)} title={t('pantalla-conectar-hechas.servicios.desconectar_cuenta', { apodo: salir?.apodo ?? '' })} className="max-w-lg">
        <div className="space-y-4 px-6 pb-6">
          <p>{t('pantalla-conectar-hechas.servicios.desconectar_explica')}</p>
          <div className="flex justify-end gap-2">
            <Button size="md" onClick={() => setSalir(null)}>{t('pantalla-conectar-hechas.comun.dejarla')}</Button>
            <Button size="md" variant="danger" onClick={() => (salir && void pedir<{ confirmado: boolean }>('/servicios/desconectar', { cuenta: salir.id }).then((r) => (otraVez(), r.confirmado || setMal(t('cuentas.salir.sin_confirmar', { nombre: servicios.find((s) => s.id === salir.servicio)?.nombre ?? salir.servicio }))), (e) => setMal(textoDe(e))), setSalir(null))}>{t('pantalla-conectar-hechas.comun.desconectar')}</Button>
          </div>
        </div>
      </Dialog>
    </>
  )
}

/** Qué cuenta de cada servicio usa la app que tienes abierta (o ninguna). */
function ParaEstaApp({ servicios, cuentas }: { servicios: Servicio[]; cuentas: Cuenta[] }) {
  const t = useT()
  const { app } = useMiApp()
  const [d, setD] = useState<DeApp | null>(null)
  const [mal, setMal] = useState('')
  useEffect(() => {
    if (app) void pedir<DeApp>(`/servicios/app?app=${encodeURIComponent(app.id)}`).then(setD, (e) => setMal(textoDe(e)))
  }, [app, cuentas])
  const con = servicios.filter((s) => cuentas.some((c) => c.servicio === s.id))
  if (!app || !con.length) return null
  const poner = (servicio: string, v: string) => void pedir<DeApp>('/servicios/app', { app: app.id, servicio, cuenta: v === '' ? null : v }).then(setD, (e) => setMal(textoDe(e)))
  return (
    <Caja>
      <Cabeza nota={t('pantalla-conectar-hechas.paraesta.nota')}>{t('pantalla-conectar-hechas.paraesta.titulo', { nombre: app.nombre })}</Cabeza>
      {mal && <div className="px-5 pt-3"><Dicho>{mal}</Dicho></div>}
      <Lista>
        {con.map((s) => {
          const cs = cuentas.filter((c) => c.servicio === s.id)
          const elegida = d?.elegidas[s.id] ?? ''
          const usada = d?.usadas[s.id]
          const id = `cuenta-${s.id}`
          return (
            <Renglon key={s.id} antes={<IconoConexion c={iconoServicio(s)} tam="sm" />} titulo={<label htmlFor={id}>{s.nombre}</label>} detalle={!d ? t('pantalla-conectar-hechas.paraesta.reviso') : usada ? t('pantalla-conectar-hechas.paraesta.usa_cuenta', { apodo: usada.apodo }) : t('pantalla-conectar-hechas.paraesta.no_la_usa')}>
              <Selector
                id={id}
                etiqueta={t('pantalla-conectar-hechas.paraesta.cuenta_de', { nombre: s.nombre })}
                estilo="campo"
                tamano="grande"
                className="h-10 max-w-72 min-w-56"
                disabled={!d}
                valor={elegida}
                onCambio={(v) => poner(s.id, v)}
                opciones={[
                  { valor: '', texto: t('pantalla-conectar-hechas.paraesta.lo_de_siempre', { apodo: cs[0]?.apodo ?? t('pantalla-conectar-hechas.paraesta.la_primera') }) },
                  ...cs.map((c) => ({ valor: c.id, texto: t('pantalla-conectar-hechas.paraesta.cuenta_apodo', { apodo: c.apodo }) })),
                  { valor: 'ninguna', texto: t('pantalla-conectar-hechas.paraesta.ninguna') },
                ]}
              />
            </Renglon>
          )
        })}
      </Lista>
      <p className="px-5 py-3 text-sm text-muted-foreground">{t('pantalla-conectar-hechas.paraesta.aviso_cambio')}</p>
    </Caja>
  )
}
