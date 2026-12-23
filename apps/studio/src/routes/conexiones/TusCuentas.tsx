/**
 * «Tus cuentas», arriba en la Tienda y también en «Conectar»: el correo de la persona, su Google y su Notion, para que la
 * IA del chat los use cuando ella se lo pida. No es el «Gmail» de la Tienda, que es para que la app mande correos.
 * La contraseña solo va del formulario al motor, que la prueba antes de guardarla: aquí no se recuerda ni vuelve.
 */
import { useState, type FormEvent } from 'react'
import { ArrowUpRight } from '@/components/icons'
import { Cabeza, Caja, Dicho, entrada, Lista, Renglon, useMiApp } from '@/components/piezas-ui'
import { Button, Dialog } from '@/components/ui'
import { enumerar, locale, useT } from '@/lib/idioma'
import { pedir, textoDe, useDatos } from '@/lib/taller'
import { ConectarGoogle, PERMISOS_GOOGLE, QUITAR_GOOGLE, type PermisosGoogle } from './ConectarGoogle'
import { abrirEnlace, Campo, ConectarNotion } from './ConectarNotion'
import { IconoConexion, type ConIcono } from './IconoConexion'

interface Cuenta { id: string; servicio: 'correo' | 'google' | 'notion'; apodo: string; falta: boolean; apps: string[]; permisos?: PermisosGoogle }
/** Conversaciones que leyeron de un Google que ya se desconectó. */
interface PorBorrar { cuenta: string; apodo: string; apps: string[]; chats: number }
interface Datos { cuentas: Cuenta[]; leidas: { app: string; cuando: string }[]; porBorrar: PorBorrar[] }
type Proveedor = 'gmail' | 'icloud' | 'yahoo' | 'propio' | 'outlook'

/** Las páginas oficiales: dónde se crea (y se borra) la contraseña de aplicación, y su ayuda. */
const OFICIAL: Partial<Record<Proveedor, { crear: string; ayuda: string }>> = {
  gmail: { crear: 'https://myaccount.google.com/apppasswords', ayuda: 'https://support.google.com/accounts/answer/185833' },
  icloud: { crear: 'https://account.apple.com', ayuda: 'https://support.apple.com/102654' },
  yahoo: { crear: 'https://login.yahoo.com/account/security', ayuda: 'https://help.yahoo.com/kb/SLN15241.html' },
}
const NOMBRE = { gmail: 'Gmail', icloud: 'iCloud', yahoo: 'Yahoo', outlook: 'Outlook, Hotmail' }
const deDireccion = (d: string): Proveedor => (/@(gmail|googlemail)\.com$/i.test(d) ? 'gmail' : /@(icloud|me|mac)\.com$/i.test(d) ? 'icloud' : /@(yahoo|ymail|rocketmail|myyahoo)\./i.test(d) ? 'yahoo' : 'propio')
const icono = (p: Proveedor, nombre: string): ConIcono => ({ nombre, categoria: 'mensajes', icono: p === 'gmail' ? 'gmail.png' : null })
const iconoDe = (c: Cuenta): ConIcono => (c.servicio === 'google' ? { nombre: 'Google', categoria: 'nube', icono: null } : c.servicio === 'notion' ? { nombre: 'Notion', categoria: 'datos', icono: 'notion.png' } : icono(deDireccion(c.apodo), c.apodo))

export function TusCuentas() {
  const t = useT()
  const { apps } = useMiApp()
  const { datos, error, otraVez } = useDatos<Datos>('/servicios/correo')
  const [nueva, setNueva] = useState<{ direccion: string } | null>(null)
  /** entrar en Google o en Notion; con `de`, otra vez en la misma cuenta */
  const [entrar, setEntrar] = useState<{ en: 'google' | 'notion'; de?: Cuenta } | null>(null)
  const [eligiendo, setEligiendo] = useState('')
  const [salir, setSalir] = useState<Cuenta | null>(null)
  const [probando, setProbando] = useState('')
  /** la app a la que se le va a quitar el cuidado */
  const [soltar, setSoltar] = useState('')
  /** se pregunta al desconectar, y después cuando ella quiera: nada se borra solo */
  const [olvidar, setOlvidar] = useState<PorBorrar | null>(null)
  const [dicho, setDicho] = useState<{ bien: boolean; texto: string } | null>(null)
  const nombreApp = (id: string) => apps?.find((a) => a.id === id)?.nombre ?? id
  const probar = (c: Cuenta) => {
    setDicho(null)
    setProbando(c.id)
    void pedir('/servicios/correo/probar', { cuenta: c.id })
      .then(() => setDicho({ bien: true, texto: t(c.servicio === 'correo' ? 'correo.cuentas.funciona' : 'cuentas.funciona', { cuenta: nombreDe(c) }) }), (e) => setDicho({ bien: false, texto: textoDe(e) }))
      .finally(() => (setProbando(''), otraVez()))
  }
  const desconectar = (c: Cuenta) => {
    setSalir(null)
    void pedir<{ confirmado: boolean; porBorrar: PorBorrar[] }>('/servicios/desconectar', { cuenta: c.id }).then((r) => {
      otraVez()
      abrirOlvidar(r.porBorrar.find((x) => x.cuenta === c.id) ?? null)
      // se borró de aquí, pero el servicio no contestó: la persona lo puede quitar allá
      if (!r.confirmado) setDicho({ bien: false, texto: t(c.servicio === 'google' ? 'google.salir.sin_confirmar' : 'cuentas.salir.sin_confirmar_notion') })
    }, (e) => setDicho({ bien: false, texto: textoDe(e) }))
  }
  const [borrando, setBorrando] = useState<{ yendo: boolean; mal: string }>({ yendo: false, mal: '' })
  const abrirOlvidar = (x: PorBorrar | null) => (setBorrando({ yendo: false, mal: '' }), setOlvidar(x))
  const borrarLeido = (x: PorBorrar) => {
    setBorrando({ yendo: true, mal: '' })
    void pedir('/servicios/google/borrar-leido', { cuenta: x.cuenta }).then(
      () => (abrirOlvidar(null), setDicho({ bien: true, texto: t('google.olvidar.listo') }), otraVez()),
      // sigue abierta: la persona cierra lo que falta y lo intenta otra vez
      (e) => setBorrando({ yendo: false, mal: textoDe(e) }),
    )
  }
  const cuentas = datos?.cuentas ?? []
  const oficialSalir = salir?.servicio === 'google' ? QUITAR_GOOGLE : salir?.servicio === 'correo' ? OFICIAL[deDireccion(salir.apodo)]?.crear : undefined
  const nombreDe = (c: Cuenta) => (c.servicio === 'notion' ? `Notion · ${c.apodo}` : c.apodo)
  const deNuevo = (c: Cuenta) => (c.servicio === 'correo' ? setNueva({ direccion: c.apodo }) : setEntrar({ en: c.servicio, de: c }))
  const detalle = (c: Cuenta) => {
    const usan = c.apps.length ? t('correo.cuentas.lo_usan', { apps: enumerar(c.apps.map(nombreApp)) }) : t('correo.cuentas.sin_apps')
    if (c.falta) return t(c.servicio === 'correo' ? 'correo.cuentas.falta' : 'cuentas.falta')
    const puede = PERMISOS_GOOGLE.filter((s) => c.permisos?.[s]).map((s) => t(`google.servicio.${s}`) + (c.permisos![s] === 'escribir' ? ` (${t('google.permiso.escribir_corto')})` : ''))
    return puede.length ? `${enumerar(puede)}. ${usan}` : usan
  }
  const conectada = (id: string) => (setNueva(null), setEntrar(null), otraVez(), setEligiendo(id))
  return (
    <>
      <div>
        <h2 className="text-lg font-semibold">{t('correo.cuentas.titulo')}</h2>
        <p className="text-muted-foreground">{t('correo.cuentas.bajada')}</p>
      </div>
      {error && <Dicho der={<Button size="md" onClick={otraVez}>{t('tienda.reintentar')}</Button>}>{error}</Dicho>}
      {dicho && <Dicho tono={dicho.bien ? 'azul' : 'mal'} der={<Button size="md" onClick={() => setDicho(null)}>{t('pantalla-conectar-hechas.comun.entendido')}</Button>}>{dicho.texto}</Dicho>}
      {datos && (
        <Caja>
          <Cabeza der={cuentas.length > 0 && <Button size="md" onClick={() => setNueva({ direccion: '' })}>{t('correo.cuentas.agregar')}</Button>}>{t('correo.cuentas.caja')}</Cabeza>
          <Lista>
            {!cuentas.length && (
              <Renglon titulo={t('correo.cuentas.vacio')} detalle={t('correo.cuentas.vacio_detalle')}>
                <Button size="md" variant="primary" onClick={() => setNueva({ direccion: '' })}>{t('correo.cuentas.conectar')}</Button>
              </Renglon>
            )}
            {cuentas.map((c) => (
              <Renglon key={c.id} antes={<IconoConexion c={iconoDe(c)} tam="sm" />} titulo={nombreDe(c)} detalle={detalle(c)}>
                <span className="flex flex-wrap gap-2">
                  {c.falta ? <Button size="md" variant="primary" onClick={() => deNuevo(c)}>{t(c.servicio === 'correo' ? 'correo.cuentas.poner_de_nuevo' : 'cuentas.entrar_de_nuevo')}</Button> : <Button size="md" variant={c.apps.length ? 'outline' : 'primary'} aria-label={t('correo.cuentas.elegir_apps_aria', { cuenta: c.apodo })} onClick={() => setEligiendo(c.id)}>{t('correo.cuentas.elegir_apps')}</Button>}
                  {c.servicio === 'google' && !c.falta && <Button size="md" aria-label={t('google.cuentas.permisos_aria', { cuenta: c.apodo })} onClick={() => deNuevo(c)}>{t('google.cuentas.permisos')}</Button>}
                  <Button size="md" disabled={!!probando} aria-label={t('correo.cuentas.probar_aria', { cuenta: c.apodo })} onClick={() => probar(c)}>{t(probando === c.id ? 'correo.cuentas.probando' : 'correo.cuentas.probar')}</Button>
                  <Button size="md" variant="ghost" aria-label={t('correo.cuentas.desconectar_aria', { cuenta: c.apodo })} onClick={() => setSalir(c)}>{t('correo.cuentas.desconectar')}</Button>
                </span>
              </Renglon>
            ))}
          </Lista>
          <p className="px-5 pt-1 pb-4 text-sm text-muted-foreground">{t('correo.cuentas.distinta')}</p>
        </Caja>
      )}
      {!!datos?.leidas.length && (
        <Caja>
          <Cabeza>{t('correo.leidas.titulo')}</Cabeza>
          <p className="px-5 pb-1 text-muted-foreground">{t('correo.leidas.explica')}</p>
          <Lista>
            {datos.leidas.map((l) => (
              <Renglon key={l.app} titulo={nombreApp(l.app)} detalle={Number.isNaN(Date.parse(l.cuando)) ? t('correo.leidas.sin_fecha') : t('correo.leidas.desde', { fecha: new Date(l.cuando).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }) })}>
                <Button size="md" aria-label={t('correo.leidas.quitar_aria', { app: nombreApp(l.app) })} onClick={() => setSoltar(l.app)}>{t('correo.leidas.quitar')}</Button>
              </Renglon>
            ))}
          </Lista>
        </Caja>
      )}
      {!!datos?.porBorrar.length && (
        <Caja>
          <Cabeza>{t('google.olvidar.caja')}</Cabeza>
          <Lista>
            {datos.porBorrar.map((x) => (
              <Renglon key={x.cuenta} titulo={x.apodo} detalle={t('google.olvidar.en', { apps: enumerar(x.apps.map(nombreApp)) })}>
                <Button size="md" aria-label={t('google.olvidar.aria', { cuenta: x.apodo })} onClick={() => abrirOlvidar(x)}>{t('google.olvidar.mirar')}</Button>
              </Renglon>
            ))}
          </Lista>
        </Caja>
      )}
      <Dialog open={!!olvidar} onClose={() => !borrando.yendo && abrirOlvidar(null)} title={t('google.olvidar.titulo')} className="max-w-lg">
        <div className="space-y-4 px-6 pb-6">
          <p>{t('google.olvidar.por_que', { cuenta: olvidar?.apodo ?? '' })}</p>
          <p>{t('google.olvidar.que', { apps: enumerar((olvidar?.apps ?? []).map(nombreApp)), n: olvidar?.chats ?? 0 })}</p>
          <p className="text-muted-foreground">{t('google.olvidar.no_toca')}</p>
          {borrando.mal && <Dicho>{borrando.mal}</Dicho>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button size="md" variant="primary" disabled={borrando.yendo} onClick={() => abrirOlvidar(null)}>{t('google.olvidar.dejar')}</Button>
            <Button size="md" variant="danger" disabled={borrando.yendo} onClick={() => olvidar && borrarLeido(olvidar)}>{t('google.olvidar.borrar')}</Button>
          </div>
        </div>
      </Dialog>
      <Dialog open={!!soltar} onClose={() => setSoltar('')} title={t('correo.leidas.confirma_titulo', { app: nombreApp(soltar) })} className="max-w-lg">
        <div className="space-y-4 px-6 pb-6">
          <p>{t('correo.leidas.confirma')}</p>
          <Dicho tono="aviso">{t('correo.leidas.riesgo')}</Dicho>
          <p className="text-muted-foreground">{t('correo.leidas.consejo')}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button size="md" variant="primary" onClick={() => setSoltar('')}>{t('pantalla-conectar-hechas.comun.dejarla')}</Button>
            <Button size="md" variant="danger" onClick={() => (void pedir('/servicios/correo/quitar-marca', { app: soltar }).then(() => (setDicho({ bien: true, texto: t('correo.leidas.quitada', { app: nombreApp(soltar) }) }), otraVez()), (e) => setDicho({ bien: false, texto: textoDe(e) })), setSoltar(''))}>{t('correo.leidas.quitar')}</Button>
          </div>
        </div>
      </Dialog>
      {nueva && <Nueva direccion={nueva.direccion} alCerrar={() => setNueva(null)} alElegir={(en) => (setNueva(null), setEntrar({ en }))} alConectar={conectada} />}
      {entrar?.en === 'google' && <ConectarGoogle de={entrar.de} alCerrar={() => (setEntrar(null), otraVez())} alConectar={conectada} />}
      {entrar?.en === 'notion' && <ConectarNotion de={entrar.de} otras={cuentas.filter((c) => c.servicio === 'notion').length} alCerrar={() => (setEntrar(null), otraVez())} alConectar={conectada} />}
      <ElegirApps cuentas={cuentas} id={eligiendo} alCambiar={otraVez} alCerrar={() => setEligiendo('')} />
      <Dialog open={!!salir} onClose={() => setSalir(null)} title={t('correo.salir.titulo', { cuenta: salir ? nombreDe(salir) : '' })} className="max-w-lg">
        <div className="space-y-4 px-6 pb-6">
          <p>{t(salir?.servicio === 'correo' ? 'correo.salir.explica' : 'cuentas.salir.explica')}</p>
          <p className="text-muted-foreground">{t(salir?.servicio === 'correo' ? 'correo.salir.ademas' : salir?.servicio === 'google' ? 'google.salir.ademas' : 'cuentas.salir.notion')}</p>
          <div className="flex flex-wrap justify-end gap-2">
            {oficialSalir && <Button size="md" variant="ghost" onClick={() => abrirEnlace(oficialSalir)}>{t('correo.nueva.abrir')} <ArrowUpRight /></Button>}
            <Button size="md" onClick={() => setSalir(null)}>{t('pantalla-conectar-hechas.comun.dejarla')}</Button>
            <Button size="md" variant="danger" onClick={() => salir && desconectar(salir)}>{t('correo.cuentas.desconectar')}</Button>
          </div>
        </div>
      </Dialog>
    </>
  )
}

/** Qué apps pueden usar una cuenta. Cada app usa una sola; marcarla aquí la cambia. */
function ElegirApps({ cuentas, id, alCambiar, alCerrar }: { cuentas: Cuenta[]; id: string; alCambiar: () => void; alCerrar: () => void }) {
  const t = useT()
  const { apps } = useMiApp()
  const [mal, setMal] = useState('')
  const [yendo, setYendo] = useState('')
  const c = cuentas.find((x) => x.id === id)
  const poner = (app: string, si: boolean) => {
    setMal('')
    setYendo(app)
    void pedir('/servicios/app', { app, servicio: c!.servicio, cuenta: si ? id : null }).then(alCambiar, (e) => setMal(textoDe(e))).finally(() => setYendo(''))
  }
  return (
    <Dialog open={!!c} onClose={alCerrar} title={t('correo.apps.titulo', { cuenta: c?.apodo ?? '' })} className="max-w-lg">
      <div className="space-y-4 px-6 pb-6">
        <p className="text-muted-foreground">{t('correo.apps.explica')}</p>
        {mal && <Dicho>{mal}</Dicho>}
        {apps?.length === 0 && <p>{t('correo.apps.ninguna')}</p>}
        <ul className="max-h-[45vh] space-y-1 overflow-y-auto">
          {apps?.map((a) => {
            const otra = cuentas.find((x) => x.id !== id && x.servicio === c?.servicio && x.apps.includes(a.id))
            return (
              <li key={a.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-accent">
                  <input type="checkbox" className="puzel-check !size-5" checked={!!c?.apps.includes(a.id)} disabled={!!yendo} onChange={(e) => poner(a.id, e.target.checked)} />
                  <span className="min-w-0">
                    <span className="block font-medium break-words">{a.nombre}</span>
                    {otra && <span className="block text-sm break-words text-muted-foreground">{t('correo.apps.otra', { cuenta: otra.apodo })}</span>}
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
        <div className="flex justify-end"><Button size="md" variant="primary" onClick={alCerrar}>{t('correo.apps.listo')}</Button></div>
      </div>
    </Dialog>
  )
}

/** Primero cuál correo es; después, los pasos de ese y el formulario. */
function Nueva({ direccion, alCerrar, alElegir, alConectar }: { direccion: string; alCerrar: () => void; alElegir: (en: 'google' | 'notion') => void; alConectar: (id: string) => void }) {
  const t = useT()
  const [p, setP] = useState<Proveedor | null>(direccion ? deDireccion(direccion) : null)
  const [mal, setMal] = useState('')
  const [yendo, setYendo] = useState(false)
  const oficial = p && OFICIAL[p]
  const pasos = p === 'gmail' || p === 'icloud' || p === 'yahoo' ? [1, 2, 3].map((n) => t(`correo.guia.${p}_${n}`)) : [1, 2].map((n) => t(`correo.guia.propio_${n}`))
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const x = (k: string) => String(f.get(k) ?? '')
    setMal('')
    setYendo(true)
    const correo = x('direccion').trim()
    void pedir<Datos>('/servicios/correo/conectar', { proveedor: p, direccion: correo, secreto: x('secreto'), ...(p === 'propio' ? { usuario: x('usuario'), imap: { host: x('imap'), port: x('imapPuerto') }, smtp: { host: x('smtp'), port: x('smtpPuerto') } } : {}) }).then(
      (r) => alConectar(r.cuentas.find((c) => c.apodo.toLowerCase() === correo.toLowerCase())?.id ?? ''),
      (y) => (setMal(textoDe(y)), setYendo(false)),
    )
  }
  const servidor = (id: 'imap' | 'smtp', ejemplo: string, puerto: string) => (
    <div className="flex gap-3">
      <div className="flex-1"><Campo nombre={t(`correo.nueva.${id}`)}><input name={id} required autoCapitalize="none" spellCheck={false} placeholder={ejemplo} className={entrada} /></Campo></div>
      <div className="w-24"><Campo nombre={t('correo.nueva.puerto')}><input name={`${id}Puerto`} required inputMode="numeric" defaultValue={puerto} className={entrada} /></Campo></div>
    </div>
  )
  return (
    <Dialog open onClose={() => !yendo && alCerrar()} title={p && p !== 'propio' ? NOMBRE[p] : t('correo.nueva.titulo')} className="max-w-xl">
      {!p ? (
        <div className="space-y-3 px-6 pb-6">
          <p className="text-muted-foreground">{t('correo.nueva.cual')}</p>
          <ul className="space-y-1.5">
            {(['google', 'notion', 'gmail', 'icloud', 'yahoo', 'propio', 'outlook'] as const).map((k) => {
              const nombre = k === 'propio' ? t('correo.nueva.propio') : k === 'google' ? t('google.opcion') : k === 'notion' ? 'Notion' : k === 'gmail' ? t('google.opcion_gmail') : NOMBRE[k]
              return (
                <li key={k}>
                  <button type="button" onClick={() => (k === 'google' || k === 'notion' ? alElegir(k) : setP(k))} className="flex w-full items-center gap-3 rounded-lg bg-fondo px-4 py-3 text-left transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                    <IconoConexion c={k === 'google' || k === 'notion' ? { nombre: k === 'google' ? 'Google' : 'Notion', categoria: k === 'google' ? 'nube' : 'datos', icono: k === 'notion' ? 'notion.png' : null } : icono(k, nombre)} tam="sm" />
                    <span className="min-w-0">
                      <span className="block font-semibold">{nombre}</span>
                      <span className="block text-sm text-muted-foreground">{t(k === 'google' ? 'google.opcion_detalle' : k === 'notion' ? 'cuentas.notion.opcion' : k === 'propio' ? 'correo.nueva.propio_detalle' : k === 'outlook' ? 'correo.nueva.outlook_detalle' : 'correo.nueva.con_clave')}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ) : p === 'outlook' ? (
        <div className="space-y-4 px-6 pb-6">
          <p>{t('correo.guia.outlook')}</p>
          <div className="flex justify-end"><Button size="md" onClick={() => setP(null)}>{t('correo.nueva.volver')}</Button></div>
        </div>
      ) : (
        <form className="space-y-4 px-6 pb-6" onSubmit={enviar} autoComplete="off">
          <p className="text-muted-foreground">{t('correo.nueva.que_es')}</p>
          <ol className="list-decimal space-y-1.5 pl-5">{pasos.map((x) => <li key={x}>{x}</li>)}</ol>
          {oficial && (
            <div className="flex flex-wrap gap-2">
              <Button size="md" type="button" onClick={() => abrirEnlace(oficial.crear)}>{t('correo.nueva.abrir')} <ArrowUpRight /></Button>
              <Button size="md" type="button" variant="ghost" onClick={() => abrirEnlace(oficial.ayuda)}>{t('correo.nueva.ayuda')} <ArrowUpRight /></Button>
            </div>
          )}
          {(p === 'gmail' || p === 'propio') && <p className="text-sm text-muted-foreground">{t(`correo.guia.${p}_nota`)}</p>}
          <Campo nombre={t('correo.nueva.direccion')}><input name="direccion" type="email" required defaultValue={direccion} autoCapitalize="none" spellCheck={false} className={entrada} /></Campo>
          {p === 'propio' && (
            <>
              {servidor('imap', 'imap.tudominio.com', '993')}
              {servidor('smtp', 'smtp.tudominio.com', '465')}
              <Campo nombre={t('correo.nueva.usuario')}><input name="usuario" autoCapitalize="none" spellCheck={false} className={entrada} /></Campo>
            </>
          )}
          <Campo nombre={t('correo.nueva.clave')} ayuda={t('correo.nueva.clave_ayuda')}><input name="secreto" type="password" required autoComplete="off" spellCheck={false} className={entrada} /></Campo>
          {mal && <Dicho>{mal}</Dicho>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button size="md" type="button" disabled={yendo} onClick={() => (setMal(''), setP(null))}>{t('correo.nueva.volver')}</Button>
            <Button size="md" variant="primary" type="submit" disabled={yendo}>{t(yendo ? 'correo.nueva.probando' : 'correo.nueva.probar')}</Button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
