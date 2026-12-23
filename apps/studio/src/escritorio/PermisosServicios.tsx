/**
 * Cuando la IA quiere hacer algo con un servicio conectado que borra, cuesta plata o publica, el puente de Puzel la
 * hace esperar y aquí se pregunta. Vale aunque la IA esté en «no preguntes nada». Con sus cuentas personales se pregunta
 * antes de leer (una vez por conversación), antes de cada envío o cambio con todo a la vista, y antes de salir a un sitio nuevo
 * después de leer (en toda la app).
 */
import { useEffect, useState, type ReactNode } from 'react'
import { Button, Dialog } from '@/components/ui'
import { Dicho, useMiApp } from '@/components/piezas-ui'
import { pedir } from '@/lib/taller'
import { locale, useT } from '@/lib/idioma'

interface Mensaje { de: string; para: string[]; cc: string[]; cco: string[]; asunto: string; texto: string; responde?: { asunto: string; de?: string[] } }
interface Evento { que: 'evento'; titulo: string; inicio: string; fin: string; zona: string; lugar: string; descripcion: string; invitados: string[] }
interface Planilla { que: 'planilla'; id: string; nombre: string; hoja: string; rango: string; filas: (string | number | boolean)[][]; antes: string[][] }
interface Pendiente {
  id: string
  app: string
  servicio: string
  apodo: string
  herramienta: string
  motivo: string
  detalle: string
  tipo?: 'leer' | 'enviar' | 'escribir' | 'google' | 'salida'
  tema?: 'correo' | 'agenda' | 'drive' | 'planillas' | 'notion'
  accion?: Evento | Planilla
  google?: { dice: string; pregunta: string }
  mensaje?: Mensaje
  borrador?: boolean
  sitio?: string
  ojo?: { es: string; parece: string }[]
  leyo?: boolean
  gratis?: 'si' | 'quizas' | 'no'
}

export function PermisosServicios() {
  const t = useT()
  const { apps } = useMiApp()
  const [lista, setLista] = useState<Pendiente[]>([])
  const [enviando, setEnviando] = useState(false)
  /** la pregunta que ya lleva un momento a la vista: un clic que iba para la anterior no contesta la nueva */
  const [vista, setVista] = useState('')
  useEffect(() => {
    let vivo = true
    const mirar = () => void pedir<{ pendientes: Pendiente[] }>('/servicios/pendientes').then((x) => vivo && setLista(x.pendientes), () => {})
    mirar()
    const r = setInterval(mirar, 2000)
    return () => ((vivo = false), clearInterval(r))
  }, [])
  // se muestra con el nombre que le puso la persona, no con el de su carpeta
  const p = lista[0] && { ...lista[0], app: apps?.find((a) => a.id === lista[0]!.app)?.nombre ?? lista[0].app }
  const id = p?.id ?? ''
  useEffect(() => {
    if (!id) return
    const r = setTimeout(() => setVista(id), 700)
    return () => clearTimeout(r)
  }, [id])
  if (!p) return null
  const quieta = enviando || vista !== p.id
  const responder = (si: boolean) => {
    if (quieta) return
    setEnviando(true)
    void pedir('/servicios/permiso', { id: p.id, si }).finally(() => (setLista((l) => l.filter((x) => x.id !== p.id)), setEnviando(false)))
  }
  const escribe = p.tipo === 'escribir' ? p.accion : undefined
  const titulo = p.google ? t('google.aprobar.titulo') : p.tipo === 'leer' ? t(`cuentas.leer.${p.tema ?? 'correo'}`) : escribe ? t(escribe.que === 'evento' ? 'google.evento.titulo' : 'google.planilla.titulo') : p.tipo === 'enviar' ? t(p.borrador ? 'correo.permiso.borrador_titulo' : 'correo.permiso.enviar_titulo') : p.tipo === 'salida' ? t('correo.permiso.salida_titulo', { sitio: p.sitio ?? '' }) : t('pantalla-chat.permisos.titulo', { servicio: p.servicio })
  return (
    <Dialog open onClose={() => responder(false)} title={titulo} className={p.tipo === 'enviar' || escribe || p.google ? 'max-w-2xl' : 'max-w-lg'}>
      <div key={p.id} className="space-y-4 px-6 pb-6">
        {p.google ? <DeGoogle p={p} g={p.google} /> : p.tipo === 'leer' ? <Leer p={p} /> : p.tipo === 'enviar' && p.mensaje ? <Enviar app={p.app} m={p.mensaje} borrador={p.borrador} ojo={p.ojo ?? []} /> : escribe?.que === 'evento' ? <Evento app={p.app} cuenta={p.apodo} e={escribe} ojo={p.ojo ?? []} /> : escribe ? <Planilla app={p.app} cuenta={p.apodo} x={escribe} /> : p.tipo === 'salida' ? <Salida p={p} /> : (
          <>
            <p>
              {t('pantalla-chat.permisos.en_tu_app')} <strong>{p.app}</strong>{t('pantalla-chat.permisos.con_la_cuenta')} <strong>{t('pantalla-chat.permisos.apodo', { apodo: p.apodo })}</strong>{t('pantalla-chat.permisos.quiere_hacer')} <strong>{p.herramienta}</strong>{t('pantalla-chat.permisos.esto', { motivo: p.motivo })}
            </p>
            {p.leyo && <Dicho tono="aviso">{t('correo.permiso.leyo')}</Dicho>}
            {p.detalle && p.detalle !== '{}' && (
              <details open={p.leyo} className="text-sm text-muted-foreground">
                <summary className="cursor-pointer">{t('pantalla-chat.permisos.detalle')}</summary>
                <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-muted p-3 whitespace-pre-wrap break-all">{p.detalle}</pre>
              </details>
            )}
          </>
        )}
        <p className="text-sm text-muted-foreground">{t('pantalla-chat.permisos.espera')}</p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="md" disabled={quieta} onClick={() => responder(false)}>{t(p.google ? 'pantalla-chat.comun.no' : p.borrador ? 'correo.permiso.borrador_no' : p.tipo === 'enviar' ? 'correo.permiso.enviar_no' : 'pantalla-chat.comun.no')}</Button>
          <Button size="md" variant="primary" disabled={quieta} onClick={() => responder(true)}>{t(p.google ? 'google.aprobar.si' : p.tipo === 'leer' ? 'correo.permiso.leer_si' : p.borrador ? 'correo.permiso.borrador_si' : p.tipo === 'enviar' ? 'correo.permiso.enviar_si' : escribe ? (escribe.que === 'evento' ? (escribe.invitados.length ? 'google.evento.si_invita' : 'google.evento.si') : 'google.planilla.si') : p.tipo === 'salida' ? 'correo.permiso.salida_si' : 'pantalla-chat.permisos.permitir_esta_vez')}</Button>
        </div>
      </div>
    </Dialog>
  )
}

function Leer({ p }: { p: Pendiente }) {
  const t = useT()
  return (
    <>
      <p>{t('correo.permiso.leer', { app: p.app, cuenta: p.apodo })}</p>
      {(p.gratis === 'si' || p.gratis === 'quizas') && <Dicho tono="aviso">{t(`correo.permiso.gratis_${p.gratis}`)}</Dicho>}
      <ul className="list-disc space-y-1.5 pl-5">
        <li>{t(p.servicio === 'google' && p.tema === 'correo' ? 'google.puede_correo' : `cuentas.puede.${p.tema ?? 'correo'}`)}</li>
        <li>{t(p.servicio === 'correo' ? 'correo.permiso.leer_no_puede' : p.servicio === 'google' ? 'google.no_puede' : 'cuentas.no_borra')}</li>
        <li>{t('correo.permiso.leer_despues')}</li>
        <li>{t('correo.permiso.leer_ia')}</li>
      </ul>
    </>
  )
}

function Dato({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap gap-x-3">
      <dt className="w-24 shrink-0 text-muted-foreground">{nombre}</dt>
      <dd className="min-w-0 flex-[1_1_200px] break-words">{children}</dd>
    </div>
  )
}
/** El mensaje tal como se va a enviar, como texto simple: nada de lo que trae se interpreta. */
function Enviar({ app, m, ojo, borrador }: { app: string; m: Mensaje; borrador?: boolean; ojo: { es: string; parece: string }[] }) {
  const t = useT()
  // al contestar, quien no estaba en ese correo se nombra: es el truco más común para desviar una respuesta
  const nuevos = m.responde?.de?.length ? [...m.para, ...m.cc, ...m.cco].filter((d) => !m.responde!.de!.includes(d.toLowerCase()) && !ojo.some((o) => o.es === d)) : []
  return (
    <>
      <p className="text-muted-foreground">{t(borrador ? 'correo.permiso.borrador' : 'correo.permiso.enviar', { app })}</p>
      {(ojo.length > 0 || nuevos.length > 0) && (
        <Dicho tono="aviso">
          {ojo.map((o) => <span key={o.es} className="block break-words">{t('correo.permiso.ojo_parecida', { es: o.es, parece: o.parece })}</span>)}
          {nuevos.map((d) => <span key={d} className="block break-words">{t('correo.permiso.ojo_nueva', { es: d })}</span>)}
        </Dicho>
      )}
      <dl className="space-y-1.5">
        <Dato nombre={t('correo.permiso.de')}>{m.de}</Dato>
        {([['para', m.para], ['cc', m.cc], ['cco', m.cco]] as const).filter(([, l]) => l.length).map(([k, l]) => <Dato key={k} nombre={t(`correo.permiso.${k}`)}>{l.map((d) => <span key={d} className="block font-semibold">{d}</span>)}</Dato>)}
        {m.responde && <Dato nombre={t('correo.permiso.responde')}>{m.responde.asunto || t('correo.permiso.sin_asunto')}</Dato>}
        <Dato nombre={t('correo.permiso.asunto')}>{m.asunto || t('correo.permiso.sin_asunto')}</Dato>
      </dl>
      <div className="space-y-1.5">
        <p className="text-sm text-muted-foreground">{t('correo.permiso.texto', { n: m.texto.length })}</p>
        <div tabIndex={0} role="group" aria-label={t('correo.permiso.texto', { n: m.texto.length })} className="max-h-[40vh] overflow-auto rounded-lg bg-fondo p-4 whitespace-pre-wrap break-words outline-none focus-visible:ring-2 focus-visible:ring-ring">{m.texto}</div>
      </div>
    </>
  )
}

/** Un texto largo tal como va, sin interpretarlo. */
function Entero({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm text-muted-foreground">{nombre}</p>
      <div tabIndex={0} role="group" aria-label={nombre} className="max-h-[40vh] overflow-auto rounded-lg bg-fondo p-4 whitespace-pre-wrap break-words outline-none focus-visible:ring-2 focus-visible:ring-ring">{children}</div>
    </div>
  )
}
function Evento({ app, cuenta, e, ojo }: { app: string; cuenta: string; e: Evento; ojo: { es: string; parece: string }[] }) {
  const t = useT()
  const cuando = (x: string) => {
    const d = new Date(`${x}${e.zona ? ':00' : 'T00:00:00'}Z`)
    return d.toLocaleString(locale(), { timeZone: 'UTC', dateStyle: 'full', ...(e.zona ? { timeStyle: 'short' as const } : {}) })
  }
  return (
    <>
      <p className="text-muted-foreground">{t('google.evento.explica', { app })}</p>
      {e.invitados.length > 0 && (
        <Dicho tono="aviso">
          <span className="block">{t('google.evento.invita')}</span>
          {ojo.map((o) => <span key={o.es} className="block break-words">{t('correo.permiso.ojo_parecida', { es: o.es, parece: o.parece })}</span>)}
        </Dicho>
      )}
      <dl className="space-y-1.5">
        <Dato nombre={t('google.evento.agenda')}>{cuenta}</Dato>
        <Dato nombre={t('google.evento.que')}><span className="font-semibold">{e.titulo}</span></Dato>
        <Dato nombre={t('google.evento.empieza')}>{cuando(e.inicio)}</Dato>
        <Dato nombre={t('google.evento.termina')}>{cuando(e.fin)}</Dato>
        {e.zona && <Dato nombre={t('google.evento.zona')}>{e.zona}</Dato>}
        {e.lugar && <Dato nombre={t('google.evento.lugar')}>{e.lugar}</Dato>}
        {e.invitados.length > 0 && <Dato nombre={t('google.evento.invitados')}>{e.invitados.map((d) => <span key={d} className="block font-semibold">{d}</span>)}</Dato>}
      </dl>
      {e.descripcion && <Entero nombre={t('google.evento.descripcion', { n: e.descripcion.length })}>{e.descripcion}</Entero>}
    </>
  )
}
/**
 * Lo que pregunta Google antes de hacerlo, con sus palabras y como texto simple. Lo que la persona ya permitió en Puzel va
 * plegado; un borrador no siempre se pregunta, así que va abierto.
 */
function DeGoogle({ p, g }: { p: Pendiente; g: { dice: string; pregunta: string } }) {
  const t = useT()
  return (
    <>
      <p>{t('google.aprobar.explica', { cuenta: p.apodo })}</p>
      <Entero nombre={t('google.aprobar.dice')}>{[g.dice, g.pregunta].filter(Boolean).join('\n\n')}</Entero>
      {(p.mensaje || p.accion) && (
        <details open={p.borrador}>
          <summary className="cursor-pointer text-sm text-muted-foreground">{t('google.aprobar.entero')}</summary>
          <div className="mt-3 space-y-4">
            {p.mensaje ? <Enviar app={p.app} m={p.mensaje} borrador={p.borrador} ojo={p.ojo ?? []} /> : p.accion?.que === 'evento' ? <Evento app={p.app} cuenta={p.apodo} e={p.accion} ojo={p.ojo ?? []} /> : p.accion ? <Planilla app={p.app} cuenta={p.apodo} x={p.accion} /> : null}
          </div>
        </details>
      )}
    </>
  )
}
function Tabla({ filas }: { filas: (string | number | boolean)[][] }) {
  const t = useT()
  return (
    <table className="text-sm">
      <tbody>
        {filas.map((f, i) => (
          <tr key={i} className="align-top">
            <th scope="row" className="pr-3 text-right font-normal text-muted-foreground">{i + 1}</th>
            {f.map((c, k) => <td key={k} className="max-w-80 min-w-16 px-2 py-0.5">{c === '' ? <span className="text-muted-foreground">{t('google.planilla.vacia')}</span> : String(c)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
function Planilla({ app, cuenta, x }: { app: string; cuenta: string; x: Planilla }) {
  const t = useT()
  const tapa = x.antes.some((f) => f.some(Boolean))
  return (
    <>
      <p className="text-muted-foreground">{t('google.planilla.explica', { app })}</p>
      <dl className="space-y-1.5">
        <Dato nombre={t('google.planilla.cuenta')}>{cuenta}</Dato>
        <Dato nombre={t('google.planilla.planilla')}><span className="font-semibold">{x.nombre}</span></Dato>
        <Dato nombre={t('google.planilla.enlace')}><span className="break-all">docs.google.com/spreadsheets/d/{x.id}</span></Dato>
        <Dato nombre={t('google.planilla.hoja')}>{x.hoja}</Dato>
        <Dato nombre={t('google.planilla.donde')}>{x.rango || t('google.planilla.al_final')}</Dato>
      </dl>
      <Dicho tono="aviso">
        {tapa && <span className="block">{t('google.planilla.tapa')}</span>}
        <span className="block">{t('google.planilla.quien_ve')}</span>
      </Dicho>
      {tapa && <Entero nombre={t('google.planilla.antes')}><Tabla filas={x.antes} /></Entero>}
      <Entero nombre={t('google.planilla.nuevo', { n: x.filas.length })}><Tabla filas={x.filas} /></Entero>
    </>
  )
}

function Salida({ p }: { p: Pendiente }) {
  const t = useT()
  return (
    <>
      <p>{t('correo.permiso.salida', { app: p.app })}</p>
      <p className="rounded-lg bg-fondo px-4 py-3 font-semibold break-all">{p.sitio}</p>
      <Dicho tono="aviso">{t('correo.permiso.salida_ojo')}</Dicho>
    </>
  )
}
