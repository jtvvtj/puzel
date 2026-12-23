/** «Conectar» y «Mi computador». */
import { ArrowUpRight, RefreshCw } from '@/components/icons'
import { CopyButton } from '@/components/CodeView'
import { LogoDe } from '@/components/LogoDe'
import { Cabeza, Caja, Dicho, Espera, Etiqueta, Hoja, Lista, Punto, Renglon } from '@/components/piezas-ui'
import { btn, Button, Dialog } from '@/components/ui'
import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { pedir, textoDe, useDatos } from '@/lib/taller'
import { t as tr, useT } from '@/lib/idioma'
import { IaLocalConectar } from './IaLocalConectar'
import { TusCuentas } from '@/routes/conexiones/TusCuentas'
import { CelularConectar } from './CelularConectar'
import { ServiciosConectar } from './ServiciosConectar'
import { SIMPLE } from '@/lib/computador'

interface Servicios { asistentes: { id: string; nombre: string; instalado: boolean; sesion: boolean | null; enPuzel: boolean }[]; servicios: { id: string; nombre: string; url: string }[] }
const PARA: Record<string, string> = {
  get vercel() { return tr('pantalla-conectar-hechas.para.paginas_apps') },
  get supabase() { return tr('pantalla-conectar-hechas.para.datos_cuentas') },
  get render() { return tr('pantalla-conectar-hechas.para.apps_completas') },
  get cloudflare() { return tr('pantalla-conectar-hechas.para.paginas_datos') },
  get neon() { return tr('pantalla-conectar-hechas.para.datos') },
  get stripe() { return tr('pantalla-conectar-hechas.para.pagos') },
  get netlify() { return tr('pantalla-conectar-hechas.para.paginas') },
  get heroku() { return tr('pantalla-conectar-hechas.para.apps_completas') },
  get fly() { return tr('pantalla-conectar-hechas.para.apps_completas') },
  get aws() { return tr('pantalla-conectar-hechas.para.de_todo') },
  get railway() { return tr('pantalla-conectar-hechas.para.apps_completas') },
  get mongodb() { return tr('pantalla-conectar-hechas.para.datos') },
  get sentry() { return tr('pantalla-conectar-hechas.para.avisos_errores') },
  get firebase() { return tr('pantalla-conectar-hechas.para.datos_cuentas') },
  get 'google-cloud'() { return tr('tienda.conectar.google_cloud') },
  get azure() { return tr('tienda.conectar.azure') },
  get n8n() { return tr('tienda.conectar.n8n') },
}
const BAJAR: Record<string, string> = { opencode: 'https://opencode.ai', claude: 'https://claude.com/product/claude-code', codex: 'https://developers.openai.com/codex' }
const DICE: Record<string, string> = {
  get opencode() { return tr('pantalla-conectar-hechas.dice.opencode') },
  get claude() { return tr('pantalla-conectar-hechas.dice.claude') },
  get codex() { return tr('pantalla-conectar-hechas.dice.codex') },
}

const SALIR: Record<string, string> = { claude: 'claude auth logout', opencode: 'opencode auth logout', codex: 'codex logout' }
const ENTRAR: Record<string, string> = { claude: 'claude auth login', opencode: 'opencode auth login', codex: 'codex login' }
export function ConectarPage() {
  const tr = useT()
  const { datos, error, otraVez } = useDatos<Servicios>('/conectar')
  const [salir, setSalir] = useState<Servicios['asistentes'][number] | null>(null)
  const [entrar, setEntrar] = useState<Servicios['asistentes'][number] | null>(null)
  const [mal, setMal] = useState('')
  // la respuesta de si entraste llega un poco después: se vuelve a mirar mientras falte
  const falta = !!datos?.asistentes.some((a) => a.instalado && a.sesion === null)
  useEffect(() => {
    if (!falta) return
    const t = setTimeout(otraVez, 2500)
    return () => clearTimeout(t)
  }, [falta, datos, otraVez])
  // entrar a la cuenta pasa en la terminal y en el navegador: se mira al volver a la ventana y, desde que se aprieta
  // «Iniciar sesión», cada tanto (la terminal de Puzel puede estar en esta misma ventana, y ahí no hay ningún «volver»)
  const [entrando, setEntrando] = useState('')
  const sinEntrar = !!entrando && !!datos?.asistentes.some((a) => a.id === entrando && a.instalado && a.sesion === false)
  useEffect(() => {
    addEventListener('focus', otraVez)
    const reloj = sinEntrar ? setInterval(() => document.hidden || otraVez(), 5000) : undefined
    return () => (clearInterval(reloj), removeEventListener('focus', otraVez))
  }, [sinEntrar, otraVez])
  const cambia = (x: object) => void pedir('/ajustes', x).then(otraVez, (e) => setMal(textoDe(e)))
  return (
    <Hoja titulo={tr('pantalla-conectar-hechas.comun.conectar')} bajada={tr('pantalla-conectar-hechas.conectar.bajada')}>
      {(error || mal) && <Dicho der={<Button size="md" onClick={otraVez}>{tr('pantalla-conectar-hechas.comun.reintentar')}</Button>}>{error || mal}</Dicho>}
      {!datos && !error && <Espera>{tr('pantalla-conectar-hechas.conectar.revisando_ia')}</Espera>}
      {datos && (
        <>
          <Caja>
            <Cabeza>{tr('pantalla-conectar-hechas.conectar.ia_escribe')}</Cabeza>
            <Lista>
              {datos.asistentes.map((a) => {
                const estado = !a.instalado ? tr('pantalla-conectar-hechas.conectar.no_instalada') : a.sesion === false ? tr('pantalla-conectar-hechas.conectar.falta_entrar_cuenta') : !a.enPuzel ? tr('pantalla-conectar-hechas.conectar.apagada_puzel') : a.sesion === null ? tr('pantalla-conectar-hechas.conectar.reviso_entraste') : tr('pantalla-conectar-hechas.conectar.conectada')
                return (
                  <Renglon key={a.id} antes={<LogoDe nombre={a.nombre} />} titulo={a.nombre} detalle={tr('pantalla-conectar-hechas.conectar.estado_consejo', { estado, consejo: DICE[a.id] })}>
                    {!a.instalado ? (
                      <a href={BAJAR[a.id]} target="_blank" rel="noreferrer" className={btn({ size: 'md' })}>{tr('pantalla-conectar-hechas.conectar.instalar')} <ArrowUpRight /></a>
                    ) : (
                      <span className="flex flex-wrap gap-2">
                        {/* OpenCode sirve sin cuenta, con los modelos gratis: ahí no es lo primero */}
                        {a.sesion === false && <Button size="md" variant={a.id === 'opencode' ? 'outline' : 'primary'} onClick={() => (setEntrar(a), setEntrando(a.id))}>{tr('pantalla-conectar-hechas.conectar.iniciar_sesion')}</Button>}
                        {a.enPuzel ? <Button size="md" onClick={() => cambia({ apagar: a.id })}>{tr('pantalla-conectar-hechas.conectar.no_usar_puzel')}</Button> : <Button size="md" variant={a.sesion === false ? undefined : 'primary'} onClick={() => cambia({ prender: a.id })}>{tr('pantalla-conectar-hechas.conectar.usar_puzel')}</Button>}
                        {a.sesion && <Button size="md" variant="ghost" onClick={() => setSalir(a)}>{tr('pantalla-conectar-hechas.comun.cerrar_sesion')}</Button>}
                      </span>
                    )}
                  </Renglon>
                )
              })}
            </Lista>
          </Caja>
          <IaLocalConectar />
          <TusCuentas />
          <CelularConectar />
          <ServiciosConectar servicios={datos.servicios} para={PARA} />
          <p className="text-muted-foreground">{tr('tienda.conectar.ir_tienda')} <Link to="/conexiones" className="text-enlace underline-offset-2 hover:underline">{tr('tienda.menu')}</Link></p>
          <p className="text-sm text-muted-foreground">{tr('pantalla-conectar-hechas.conectar.nota_marcas')}</p>
          <p className="text-xs text-muted-foreground">{tr('pantalla-conectar-hechas.conectar.aviso_legal')}</p>
        </>
      )}
      <Dialog open={!!entrar} onClose={() => setEntrar(null)} title={tr('pantalla-conectar-hechas.conectar.iniciar_sesion_titulo', { nombre: entrar?.nombre ?? '' })} className="max-w-lg">
        <div className="space-y-4 px-6 pb-6">
          <p>{window.puzelEscritorio ? tr('pantalla-conectar-hechas.conectar.comando_escrito') : tr('pantalla-conectar-hechas.conectar.escribe_terminal')}</p>
          {entrar && <p className="flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2"><code className="select-all">{ENTRAR[entrar.id]}</code>{!window.puzelEscritorio && <CopyButton text={ENTRAR[entrar.id]!} className="h-7" />}</p>}
          <p className="text-muted-foreground">{tr('pantalla-conectar-hechas.conectar.entrar_sigue')}</p>
          <div className="flex justify-end gap-2">
            <Button size="md" onClick={() => setEntrar(null)}>{tr('pantalla-resto-2.ui.cerrar')}</Button>
            {window.puzelEscritorio && <Button size="md" variant="primary" onClick={() => (entrar && void import('@/escritorio/comando').then((m) => m.escribeComando(ENTRAR[entrar.id]!)), setEntrar(null))}>{tr('pantalla-conectar-hechas.conectar.escribirlo_terminal')}</Button>}
          </div>
        </div>
      </Dialog>
      <Dialog open={!!salir} onClose={() => setSalir(null)} title={tr('pantalla-conectar-hechas.conectar.cerrar_sesion_titulo', { nombre: salir?.nombre ?? '' })} className="max-w-lg">
        <div className="space-y-4 px-6 pb-6">
          <p>{tr('pantalla-conectar-hechas.conectar.salir_inicio')}<strong>{tr('pantalla-conectar-hechas.conectar.salir_fuerte')}</strong>{tr('pantalla-conectar-hechas.conectar.salir_fin')}</p>
          <p className="text-muted-foreground">{window.puzelEscritorio ? tr('pantalla-conectar-hechas.conectar.comando_escrito') : <>{tr('pantalla-conectar-hechas.conectar.escribe_terminal')}<code className="select-all">{salir && SALIR[salir.id]}</code></>}</p>
          <div className="flex justify-end gap-2">
            <Button size="md" onClick={() => setSalir(null)}>{tr('pantalla-conectar-hechas.comun.dejarla')}</Button>
            {window.puzelEscritorio && <Button size="md" variant="danger" onClick={() => (salir && void import('@/escritorio/comando').then((m) => m.escribeComando(SALIR[salir.id]!)), setSalir(null))}>{tr('pantalla-conectar-hechas.conectar.escribirlo_terminal')}</Button>}
          </div>
        </div>
      </Dialog>
    </Hoja>
  )
}

interface Revision { que: string; bien: boolean | null; detalle: string }
export { SIMPLE } from '@/lib/computador'
const Mayus = (x: string) => x && x[0]!.toUpperCase() + x.slice(1)
export function ComputadorPage() {
  const tr = useT()
  const { datos, error, otraVez } = useDatos<{ partes: Revision[] }>('/computador')
  const mal = datos?.partes.filter((p) => p.bien === false).length ?? 0
  return (
    <Hoja
      ancho="max-w-[920px]"
      titulo={!datos ? tr('pantalla-conectar-hechas.computador.mi') : mal ? (mal === 1 ? tr('pantalla-conectar-hechas.computador.falta_una') : tr('pantalla-conectar-hechas.computador.faltan_n', { n: mal })) : tr('pantalla-conectar-hechas.computador.listo')}
      bajada={tr('pantalla-conectar-hechas.computador.bajada')}
      acciones={<Button size="md" onClick={otraVez}><RefreshCw /> {tr('pantalla-conectar-hechas.comun.revisar_de_nuevo')}</Button>}
    >
      {error && <Dicho>{error}</Dicho>}
      {!datos && !error && <Espera>{tr('pantalla-conectar-hechas.computador.revisando')}</Espera>}
      {datos && (
        <Caja>
          <Cabeza nota={tr('pantalla-conectar-hechas.computador.de_n', { n: datos.partes.filter((p) => p.bien).length, m: datos.partes.length })}>{tr('pantalla-conectar-hechas.computador.tu_computador')}</Cabeza>
          <Lista>
            {datos.partes.map((p) => (
              <Renglon key={p.que} antes={<Punto estado={p.bien ? 'listo' : p.bien === null ? 'falta' : 'mal'} />} titulo={SIMPLE[p.que] ?? p.que} detalle={Mayus(p.detalle)} />
            ))}
          </Lista>
        </Caja>
      )}
    </Hoja>
  )
}
