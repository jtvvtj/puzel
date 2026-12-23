/** En «Conectar»: la IA que la persona ya tiene en su computador (packages/puzel/src/ia-local). */
import { ArrowUpRight, RefreshCw } from '@/components/icons'
import { Cabeza, Caja, Dicho, Etiqueta, Lista, Punto, Renglon } from '@/components/piezas-ui'
import { btn, Button, Dialog } from '@/components/ui'
import { useEffect, useState } from 'react'
import { pedir, textoDe, useDatos } from '@/lib/taller'
import { useT } from '@/lib/idioma'

interface ModeloLocal { id: string; nombre: string; contexto: number | null; herramientas: boolean | null; aviso?: string; subir?: string; prueba: { r: 'sabe' | 'conversa' | 'lenta' | 'falla'; segundos: number; dice?: string } | null }
interface ServidorLocal { id: string; tipo: string; nombre: string; direccion: string; propio: boolean; estado: 'listo' | 'clave' | 'apagado'; deNube: number; sinVerificar: boolean; modelos: ModeloLocal[] }
export interface EstadoIaLocal { activa: boolean; paquetes: boolean; buscando: boolean; propia: { direccion: string; conClave: boolean } | null; probando: string | null; opencode: boolean; servidores: ServidorLocal[] }

const SITIOS = [['Ollama', 'https://ollama.com/download'], ['LM Studio', 'https://lmstudio.ai/download']] as const
const GUIA = 'https://github.com/jtvvtj/puzel/blob/main/docs/ia-local.md'
const CUENTANOS = 'https://github.com/jtvvtj/puzel/issues/new/choose'
const enlace = 'text-enlace underline-offset-2 hover:underline'
const campo = 'h-10 w-full rounded-lg bg-[var(--campo)] px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function IaLocalConectar() {
  const t = useT()
  const { datos, error, otraVez } = useDatos<EstadoIaLocal>('/ia-local')
  const [mal, setMal] = useState('')
  const [haciendo, setHaciendo] = useState(false)
  const [otra, setOtra] = useState<{ direccion: string; clave: string } | null>(null)
  // mientras busca o prueba se mira seguido; si no, cada tanto: la persona puede estar abriendo el programa de su IA
  const rapido = !!datos?.buscando || !!datos?.probando
  const mirar = !!datos?.activa
  useEffect(() => {
    if (!mirar) return
    const r = setInterval(() => document.hidden || otraVez(), rapido ? 2000 : 15_000)
    return () => clearInterval(r)
  }, [mirar, rapido, otraVez])
  const hacer = async (que: string, x: object = {}) => {
    setMal('')
    setHaciendo(true)
    try {
      await pedir(`/ia-local/${que}`, x)
      return true
    } catch (e) {
      setMal(textoDe(e))
      return false
    } finally {
      setHaciendo(false)
      otraVez()
    }
  }
  if (!datos) return error ? <Dicho der={<Button size="md" onClick={otraVez}>{t('pantalla-conectar-hechas.comun.reintentar')}</Button>}>{error}</Dicho> : null
  const { activa, servidores, propia } = datos
  const escribir = (direccion = propia?.direccion ?? '') => (setMal(''), setOtra({ direccion, clave: '' }))
  return (
    <Caja>
      <Cabeza nota={t('ia-local.tarjeta.nota')} der={activa && <Button size="md" variant="ghost" disabled={haciendo || datos.buscando} onClick={() => void hacer('buscar')}><RefreshCw /> {t(haciendo || datos.buscando ? 'ia-local.tarjeta.buscando' : 'ia-local.tarjeta.buscar')}</Button>}>
        {t('ia-local.tarjeta.titulo')}
      </Cabeza>
      <Lista>
        <Renglon titulo={t(activa ? 'ia-local.tarjeta.activada' : 'ia-local.tarjeta.desactivada')} detalle={t('ia-local.tarjeta.explica')}>
          <Button size="md" variant={activa ? 'outline' : 'primary'} disabled={haciendo} onClick={() => void hacer('activar', { activa: !activa })}>{t(activa ? 'ia-local.tarjeta.desactivar' : 'ia-local.tarjeta.activar')}</Button>
        </Renglon>
      </Lista>
      {mal && !otra && <div className="px-5 pb-3.5"><Dicho>{mal}</Dicho></div>}
      {activa && (
        <>
          {!datos.opencode && <div className="px-5 pb-3.5"><Dicho tono="aviso">{t('ia-local.tarjeta.falta_opencode')}</Dicho></div>}
          {!servidores.length && !datos.buscando && (
            <div className="px-5 pb-3.5">
              <Dicho tono="azul" titulo={t('ia-local.tarjeta.ninguna')} der={SITIOS.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noreferrer" className={btn({ size: 'md' })}>{n} <ArrowUpRight /></a>)}>{t('ia-local.tarjeta.ninguna_ayuda')}</Dicho>
            </div>
          )}
          <Lista>
            {servidores.map((s) => (
              <li key={s.id}>
                <ul>
                  <Renglon antes={<Punto estado={s.estado === 'listo' ? 'listo' : 'falta'} />} titulo={s.nombre} detalle={t(`ia-local.tarjeta.${{ listo: 'encendida', apagado: 'apagada', clave: 'pide_clave' }[s.estado]}`, { direccion: s.direccion })}>
                    {s.estado === 'clave' && <Button size="md" variant="primary" onClick={() => escribir(s.direccion)}>{t('ia-local.tarjeta.poner_clave')}</Button>}
                  </Renglon>
                </ul>
                <div className="space-y-1 pr-5 pl-5 text-sm text-muted-foreground sm:pl-15">
                  {s.estado === 'listo' && !s.modelos.length && <p>{t('ia-local.tarjeta.sin_modelos')}</p>}
                  {s.deNube > 0 && <p>{t('ia-local.tarjeta.de_nube', { n: s.deNube })}</p>}
                  {s.tipo === 'lmstudio' && s.estado === 'listo' && <p>{t('ia-local.tarjeta.lm_link')}</p>}
                  {s.sinVerificar && <p>{t('ia-local.tarjeta.sin_verificar')}</p>}
                </div>
                {s.estado !== 'clave' && s.modelos.length > 0 && (
                  <ul className="pb-2 sm:pl-10">
                    {s.modelos.map((m) => <Modelo key={m.id} m={m} encendida={s.estado === 'listo' && datos.opencode} probando={datos.probando} ocupado={haciendo} hacer={hacer} />)}
                  </ul>
                )}
              </li>
            ))}
            <Renglon titulo={t('ia-local.tarjeta.paquetes')} detalle={t('ia-local.tarjeta.paquetes_detalle')}>
              <label className="inline-flex cursor-pointer items-center">
                <input type="checkbox" className="puzel-check !size-5" checked={datos.paquetes} disabled={haciendo} onChange={(e) => void hacer('paquetes', { si: e.target.checked })} />
                <span className="sr-only">{t('ia-local.tarjeta.paquetes')}</span>
              </label>
            </Renglon>
            <Renglon titulo={t('ia-local.tarjeta.otra')} detalle={propia ? t(propia.conClave ? 'ia-local.tarjeta.otra_con_clave' : 'ia-local.tarjeta.otra_puesta', { direccion: propia.direccion }) : t('ia-local.tarjeta.otra_detalle')}>
              <span className="flex flex-wrap gap-2">
                <Button size="md" disabled={haciendo} onClick={() => escribir()}>{t(propia ? 'ia-local.tarjeta.cambiar' : 'ia-local.tarjeta.agregar')}</Button>
                {propia && <Button size="md" variant="ghost" disabled={haciendo} onClick={() => void hacer('quitar')}>{t('ia-local.tarjeta.quitar')}</Button>}
              </span>
            </Renglon>
          </Lista>
          <p className="px-5 pt-1 pb-5 text-sm text-muted-foreground">
            {t('ia-local.tarjeta.honesto')} <a href={GUIA} target="_blank" rel="noreferrer" className={enlace}>{t('ia-local.tarjeta.guia')}</a> · <a href={CUENTANOS} target="_blank" rel="noreferrer" className={enlace}>{t('ia-local.tarjeta.cuentanos')}</a>
          </p>
        </>
      )}
      <Dialog open={!!otra} onClose={() => setOtra(null)} title={t('ia-local.tarjeta.otra')} className="max-w-lg">
        <form className="space-y-4 px-6 pb-6" onSubmit={(e) => (e.preventDefault(), otra && void hacer('direccion', otra).then((bien) => bien && setOtra(null)))}>
          <label className="block space-y-1.5">
            <span className="font-semibold">{t('ia-local.tarjeta.campo_direccion')}</span>
            <span className="block text-sm text-muted-foreground">{t('ia-local.tarjeta.campo_direccion_ayuda')}</span>
            <input autoFocus value={otra?.direccion ?? ''} maxLength={80} spellCheck={false} placeholder="127.0.0.1:1234" onChange={(e) => setOtra((o) => o && { ...o, direccion: e.target.value })} className={campo} />
          </label>
          <label className="block space-y-1.5">
            <span className="font-semibold">{t('ia-local.tarjeta.campo_clave')}</span>
            <span className="block text-sm text-muted-foreground">{t('ia-local.tarjeta.campo_clave_ayuda')}</span>
            <input type="password" autoComplete="off" value={otra?.clave ?? ''} maxLength={500} onChange={(e) => setOtra((o) => o && { ...o, clave: e.target.value })} className={campo} />
          </label>
          {mal && <Dicho>{mal}</Dicho>}
          <div className="flex justify-end gap-2">
            <Button size="md" type="button" onClick={() => setOtra(null)}>{t('ia-local.tarjeta.cancelar')}</Button>
            <Button size="md" variant="primary" type="submit" disabled={haciendo || !otra?.direccion.trim()}>{t(haciendo ? 'ia-local.tarjeta.buscando' : 'ia-local.tarjeta.guardar')}</Button>
          </div>
        </form>
      </Dialog>
    </Caja>
  )
}

function Modelo({ m, encendida, probando, ocupado, hacer }: { m: ModeloLocal; encendida: boolean; probando: string | null; ocupado: boolean; hacer: (que: string, x?: object) => Promise<boolean> }) {
  const t = useT()
  const esta = probando === m.id
  const p = m.prueba
  const detalle = (
    <>
      {esta ? <span className="block">{t('ia-local.tarjeta.probando')}</span> : p && <span className="block">{p.r === 'falla' ? p.dice : t(`ia-local.tarjeta.r.${p.r}_detalle`, { n: p.segundos })}</span>}
      {m.aviso ? <span className="block text-foreground/85">{m.aviso} {m.subir}</span> : <span className="block">{m.contexto ? t('ia-local.tarjeta.lee', { n: Math.round(m.contexto % 1024 ? m.contexto / 1000 : m.contexto / 1024) }) : t('ia-local.tarjeta.lee_no_se')}</span>}
    </>
  )
  return (
    <Renglon titulo={m.nombre} detalle={detalle}>
      {!esta && p && <Etiqueta azul={p.r === 'sabe'}>{t(`ia-local.tarjeta.r.${p.r}`)}</Etiqueta>}
      {esta ? (
        <Button size="md" onClick={() => void hacer('parar')}>{t('ia-local.tarjeta.parar')}</Button>
      ) : (
        <Button size="md" aria-label={t('ia-local.tarjeta.probar_aria', { nombre: m.nombre })} disabled={!encendida || !!probando || ocupado || m.herramientas === false} onClick={() => void hacer('probar', { modelo: m.id })}>{t('ia-local.tarjeta.probar')}</Button>
      )}
    </Renglon>
  )
}
