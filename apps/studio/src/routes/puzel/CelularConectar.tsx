/** En «Conectar»: escribirle a Puzel desde el celular, con el bot de Telegram de la persona. */
import { useEffect, useState, type FormEvent } from 'react'
import { Cabeza, Caja, Dicho, entrada, Lista, Renglon } from '@/components/piezas-ui'
import { LogoDe } from '@/components/LogoDe'
import { Button, Dialog } from '@/components/ui'
import { locale, useT } from '@/lib/idioma'
import { pedir, textoDe, useDatos } from '@/lib/taller'
import type { Celular } from '@/lib/celular'

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const PROBLEMAS: Celular['estado'][] = ['red', 'clave', 'otro', 'otra_copia', 'disco']

export function CelularConectar() {
  const t = useT()
  const T = (k: string, v?: Record<string, string | number>) => t(`celular.pantalla.${k}`, v)
  const { datos: d, error, otraVez } = useDatos<Celular>('/celular')
  const [dialogo, setDialogo] = useState<'' | 'conectar' | 'quitar'>('')
  const [clave, setClave] = useState('')
  const [mal, setMal] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const conBot = !!d?.bot
  const conCodigo = !!d?.codigo
  useEffect(() => {
    if (!conBot) return
    const r = setInterval(() => document.hidden || otraVez(), conCodigo ? 1500 : 4000)
    return () => clearInterval(r)
  }, [conBot, conCodigo, otraVez])
  /** Hace algo y vuelve a mirar. Devuelve si resultó. */
  const hacer = async (que: string, x: object = {}) => {
    setMal('')
    setOcupado(true)
    try {
      await pedir(`/celular/${que}`, x)
      return true
    } catch (e) {
      setMal(textoDe(e))
      return false
    } finally {
      setOcupado(false)
      otraVez()
    }
  }
  const cerrar = () => (setDialogo(''), setClave(''), setMal(''))
  const conectar = async (e: FormEvent) => {
    e.preventDefault()
    if (!(await hacer('conectar', { clave }))) return
    cerrar()
    // con un celular ya emparejado (el mismo bot con otra clave) no hace falta un código
    if (!d?.persona) void hacer('emparejar')
  }
  const fecha = (x: string) => new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(x))
  const quien = d?.persona ? [d.persona.nombre, d.persona.usuario && `(@${d.persona.usuario})`].filter(Boolean).join(' ') : ''
  const abrir = () => (setMal(''), setDialogo('conectar'))
  return (
    <Caja>
      <Cabeza>{T('titulo')}</Cabeza>
      {(error || (mal && !dialogo)) && <div className="px-5 pb-2"><Dicho>{error || mal}</Dicho></div>}
      {d && (
        <Lista>
          <Renglon
            antes={<LogoDe nombre="Telegram" />}
            titulo={d.bot ? <>Telegram <span className="font-normal text-muted-foreground">@{d.bot.usuario}</span></> : 'Telegram'}
            detalle={!d.bot ? T('detalle') : PROBLEMAS.includes(d.estado) ? <span role="alert" className="text-destructive">{T(`estado.${d.estado}`)}</span> : T(`estado.${d.persona ? d.estado : d.encendido ? 'sin_persona' : 'apagado'}`)}
          >
            <span className="flex flex-wrap gap-2">
              {!d.bot && <Button size="md" variant="primary" onClick={abrir}>{T('conectar')}</Button>}
              {d.bot && d.estado === 'clave' && <Button size="md" variant="primary" onClick={abrir}>{T('reconectar')}</Button>}
              {d.persona && d.estado !== 'clave' && <Button size="md" variant={d.encendido ? 'outline' : 'primary'} disabled={ocupado} onClick={() => void hacer('encender', { si: !d.encendido })}>{T(d.encendido ? 'apagar' : 'encender')}</Button>}
              {d.bot && <Button size="md" variant="ghost" onClick={() => (setMal(''), setDialogo('quitar'))}>{T('quitar')}</Button>}
            </span>
          </Renglon>
          {d.persona && (
            <Renglon titulo={T('emparejado', { quien, cuando: fecha(d.persona.desde) })} detalle={<>{d.ultimo && <span className="block">{T('ultimo', { cuando: fecha(d.ultimo) })}</span>}<span className="block max-w-[70ch]">{T('robo')}</span></>}>
              {/* sin confirmar: si el teléfono se perdió, cada segundo cuenta; volver a emparejar toma un minuto */}
              <Button size="md" variant="danger" disabled={ocupado} onClick={() => void hacer('desemparejar')}>{T('desemparejar')}</Button>
            </Renglon>
          )}
          {d.bot && !d.persona && d.estado !== 'clave' && (
            d.codigo ? (
              <li className="space-y-4 px-5 py-4">
                <div>
                  <p>{T('emparejar_abre')}</p>
                  <p className="mt-1 font-semibold break-all select-all">t.me/{d.bot.usuario}</p>
                </div>
                <div>
                  <p>{T('emparejar_envia')}</p>
                  <p className="mt-1 font-mono text-3xl font-semibold tracking-wider select-all">{d.codigo.texto}</p>
                  <p className="mt-1 text-sm text-muted-foreground tabular-nums">{T('vence', { tiempo: reloj(d.codigo.vence) })}</p>
                </div>
                {d.codigo.fallos > 0 && <Dicho tono="aviso">{T('fallos', { n: d.codigo.fallos })}</Dicho>}
                <Button size="md" disabled={ocupado} onClick={() => void hacer('emparejar')}>{T('otro_codigo')}</Button>
              </li>
            ) : (
              <Renglon titulo={T('falta_celular')} detalle={T('sin_codigo')}>
                <Button size="md" variant="primary" disabled={ocupado} onClick={() => void hacer('emparejar')}>{T('nuevo_codigo')}</Button>
              </Renglon>
            )
          )}
        </Lista>
      )}
      {d?.bot && <p className="px-5 pt-1 pb-4 text-sm text-muted-foreground">{T('privacidad')}</p>}
      <Dialog open={dialogo === 'conectar'} onClose={cerrar} title={T('dialogo')} className="max-w-xl">
        <form className="space-y-4 px-6 pb-6" onSubmit={(e) => void conectar(e)}>
          <ol className="list-decimal space-y-2 pl-5 marker:text-muted-foreground">
            <li>{T('paso1')}</li>
            <li>{T('paso2')}</li>
            <li>{T('paso3')}</li>
          </ol>
          <label className="block space-y-1.5">
            <span className="font-semibold">{T('clave')}</span>
            <input type="password" required autoComplete="off" spellCheck={false} maxLength={100} value={clave} onChange={(e) => setClave(e.target.value)} className={entrada} />
            <span className="block text-sm text-muted-foreground">{T('clave_cuida')}</span>
          </label>
          <Dicho tono="aviso" titulo={T('privacidad_titulo')}>{T('privacidad')}</Dicho>
          {mal && <Dicho>{mal}</Dicho>}
          <div className="flex justify-end gap-2">
            <Button size="md" onClick={cerrar}>{T('cancelar')}</Button>
            <Button size="md" variant="primary" type="submit" disabled={ocupado || !clave.trim()}>{T(ocupado ? 'revisando' : 'conectar')}</Button>
          </div>
        </form>
      </Dialog>
      <Dialog open={dialogo === 'quitar'} onClose={cerrar} title={T('quitar')} className="max-w-lg">
        <div className="space-y-4 px-6 pb-6">
          <p>{T('quitar_explica')}</p>
          <div className="flex justify-end gap-2">
            <Button size="md" onClick={cerrar}>{T('cancelar')}</Button>
            <Button size="md" variant="danger" onClick={() => (cerrar(), void hacer('quitar'))}>{T('quitar')}</Button>
          </div>
        </div>
      </Dialog>
    </Caja>
  )
}
