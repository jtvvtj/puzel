/** Publicar en GitHub cuando la carpeta no tiene remotos (el «publicador» que VS Code ofrece en «Publicar Branch»). */
import { useCallback, useEffect, useState } from 'react'
import { Dicho, Espera } from '@/components/piezas-ui'
import { Button, toast } from '@/components/ui'
import { Selector } from '@/components/Selector'
import { useT } from '@/lib/idioma'
import { pedir, textoDe } from '@/lib/taller'
import { escribeComando } from '../comando'
import { Codicon } from './Codicon'
import { useGit } from './estado'
import { avisarScm } from './evento'

interface Cuentas { cuentas: { usuario: string; activa: boolean }[] | null; nombre: string }
export function PublicarGithub({ id, nombreApp, alCerrar }: { id: string; nombreApp: string; alCerrar: () => void }) {
  const t = useT()
  const [c, setC] = useState<Cuentas | null>(null)
  const [usuario, setUsuario] = useState('')
  const [nombre, setNombre] = useState(nombreApp)
  const [haciendo, setHaciendo] = useState(false)
  const [mal, setMal] = useState('')
  const mirar = useCallback(() => void pedir<Cuentas>(`/apps/${id}/copia`).then((x) => (setC(x), setNombre((n) => n || x.nombre), setUsuario((u) => u || x.cuentas?.find((y) => y.activa)?.usuario || x.cuentas?.[0]?.usuario || '')), (x) => setMal(textoDe(x))), [id])
  useEffect(mirar, [mirar])
  const crear = async () => {
    setHaciendo(true)
    setMal('')
    try {
      await pedir(`/apps/${id}/github`, { usuario, nombre })
      await useGit.getState().cargar(id)
      avisarScm({ app: id, estado: true })
      toast(t('pantalla-archivos.cambios.repo_creado'))
      alCerrar()
    } catch (x) {
      setMal(textoDe(x))
    } finally {
      setHaciendo(false)
    }
  }
  return (
    <div className="space-y-2 rounded-lg border bg-card p-2.5">
      <div className="flex items-center"><span className="flex-1 font-semibold">{t('pantalla-archivos.cambios.publicar_github')}</span><button type="button" className="scm-accion" aria-label={t('pantalla-archivos.comun.cerrar')} title={t('pantalla-archivos.comun.cerrar')} onClick={alCerrar}><Codicon n="close" /></button></div>
      {!c ? <Espera /> : c.cuentas === null ? (
        <p className="text-muted-foreground">{t('pantalla-archivos.cambios.falta_programa_github')}</p>
      ) : !c.cuentas.length ? (
        <>
          <p className="text-muted-foreground">{t('pantalla-archivos.cambios.entrar_cuenta_github')}</p>
          <div className="flex gap-1.5"><Button size="xs" onClick={() => void escribeComando('gh auth login --web --git-protocol https')}>{t('pantalla-archivos.cambios.entrar_github')}</Button><Button size="xs" variant="ghost" onClick={mirar}>{t('pantalla-archivos.cambios.ya_entre')}</Button></div>
        </>
      ) : (
        <>
          {c.cuentas.length > 1 && (
            <div>
              <span aria-hidden>{t('pantalla-archivos.comun.cuenta')}</span>
              <Selector tamano="compacto" estilo="campo" etiqueta={t('pantalla-archivos.cambios.cuenta_github')} className="mt-0.5 w-full text-foreground" valor={usuario} onCambio={setUsuario} opciones={c.cuentas.map((x) => ({ valor: x.usuario, texto: x.usuario }))} />
            </div>
          )}
          <label className="block">{t('pantalla-archivos.cambios.nombre_repositorio')}
            <input value={nombre} onChange={(x) => setNombre(x.target.value)} className="mt-0.5 h-7 w-full rounded border border-input bg-background px-2 outline-none focus-visible:border-ring" />
          </label>
          <p className="text-xs text-muted-foreground">{t('pantalla-archivos.cambios.privado')}</p>
          <Button size="xs" variant="primary" disabled={haciendo || !nombre.trim() || !usuario} onClick={() => void crear()}>{haciendo ? t('pantalla-archivos.comun.publicando') : t('pantalla-archivos.cambios.publicar_en', { usuario })}</Button>
        </>
      )}
      {mal && <Dicho>{mal}</Dicho>}
    </div>
  )
}
