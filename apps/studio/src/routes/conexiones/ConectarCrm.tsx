/**
 * Conectar el CRM o el ERP de la persona para que la IA lo consulte. HubSpot y Salesforce piden registrar antes a Puzel en
 * la cuenta (con la dirección de vuelta de aquí) y después se entra en su página; Odoo usa una clave API. Lo que se
 * escribe va solo del formulario al motor: aquí no se recuerda ni vuelve.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUpRight, Check, Copy } from '@/components/icons'
import { Dicho, entrada } from '@/components/piezas-ui'
import { Button, Dialog } from '@/components/ui'
import { useT } from '@/lib/idioma'
import { pedir, textoDe } from '@/lib/taller'
import { abrirEnlace, Campo, useEntrada } from './ConectarNotion'

export type Crm = 'hubspot' | 'salesforce' | 'odoo'
export const CRMS: Record<Crm, { nombre: string; icono: string; pasos: number; ayuda: string; /** falta probarla con una cuenta real: se dice al conectar */ enPrueba?: boolean }> = {
  hubspot: { nombre: 'HubSpot', icono: 'hubspot.png', pasos: 3, enPrueba: true, ayuda: 'https://developers.hubspot.com/docs/apps/developer-platform/build-apps/create-a-custom-mcp-connector' },
  salesforce: { nombre: 'Salesforce', icono: 'salesforce.png', pasos: 4, enPrueba: true, ayuda: 'https://help.salesforce.com/s/articleView?id=platform.headless_toolkit_app_register_third_party_agents.htm&type=5' },
  odoo: { nombre: 'Odoo', icono: 'odoo.png', pasos: 3, ayuda: 'https://www.odoo.com/documentation/19.0/developer/reference/external_api.html' },
}
export const esCrm = (s: string): s is Crm => Object.hasOwn(CRMS, s)

export function ConectarCrm({ servicio, vuelta, de, otras, alCerrar, alConectar }: { servicio: Crm; vuelta: string; de?: { id: string; apodo: string }; otras: number; alCerrar: () => void; alConectar: (id: string) => void }) {
  const t = useT()
  const { nombre, pasos, ayuda, enPrueba } = CRMS[servicio]
  const { espera, mal: malEntrar, empezar, parar } = useEntrada(alConectar)
  const [malOdoo, setMalOdoo] = useState('')
  const [probando, setProbando] = useState(false)
  const [copiada, setCopiada] = useState(false)
  const odoo = servicio === 'odoo'
  const mal = odoo ? malOdoo : malEntrar
  // el formulario es largo: lo que pasó se muestra sin que haya que buscarlo
  const aviso = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (mal || espera) aviso.current?.scrollIntoView({ block: 'end' })
  }, [mal, espera])
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const x = (k: string) => String(f.get(k) ?? '').trim()
    if (!odoo) return empezar('/servicios/conectar', { servicio, apodo: de?.apodo ?? x('apodo'), cliente: { id: x('id'), secreto: x('secreto') }, ...(de ? { de: de.id } : {}) })
    setMalOdoo('')
    setProbando(true)
    void pedir<{ cuenta: string }>('/servicios/odoo/conectar', { url: x('url'), llave: x('llave'), base: x('base'), ...(de ? { de: de.id } : {}) }).then((r) => alConectar(r.cuenta), (y) => (setMalOdoo(textoDe(y)), setProbando(false)))
  }
  const copiar = () => void navigator.clipboard.writeText(vuelta).then(() => (setCopiada(true), setTimeout(() => setCopiada(false), 2000)), () => {})
  const clave = { autoComplete: 'off', autoCapitalize: 'none', spellCheck: false, className: entrada }
  return (
    <Dialog open onClose={() => !probando && alCerrar()} title={nombre} className="max-w-xl">
      <form className="space-y-4 px-6 pb-6" onSubmit={enviar} autoComplete="off">
        <p>{t('cuentas.crm.explica', { nombre })}</p>
        {enPrueba && <Dicho tono="aviso">{t('cuentas.crm.en_prueba', { nombre })}</Dicho>}
        {de && !odoo && <p className="text-muted-foreground">{t('cuentas.crm.de_nuevo')}</p>}
        <ol className="list-decimal space-y-1.5 pl-5">{Array.from({ length: pasos }, (_, i) => <li key={i}>{t(`cuentas.${servicio}.paso_${i + 1}`)}</li>)}</ol>
        {!odoo && (
          <div className="space-y-1.5">
            <p className="font-semibold">{t(`cuentas.${servicio}.vuelta`)}</p>
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-fondo px-3 py-2">
              <code className="min-w-0 flex-1 font-mono text-[13px] break-all">{vuelta}</code>
              <Button size="md" type="button" onClick={copiar}>{copiada ? <Check /> : <Copy />} {t(copiada ? 'cuentas.crm.copiada' : 'cuentas.crm.copiar')}</Button>
            </div>
          </div>
        )}
        <Button size="md" type="button" variant="ghost" onClick={() => abrirEnlace(ayuda)}>{t('cuentas.crm.ayuda', { nombre })} <ArrowUpRight /></Button>
        {odoo ? (
          <>
            {!de && <Campo nombre={t('cuentas.odoo.url')}><input name="url" type="url" required placeholder="https://tuempresa.odoo.com" {...clave} /></Campo>}
            <Campo nombre={t('cuentas.odoo.llave')}><input name="llave" type="password" required {...clave} /></Campo>
            <Campo nombre={t('cuentas.odoo.base')} ayuda={t('cuentas.odoo.base_ayuda')}><input name="base" {...clave} /></Campo>
          </>
        ) : (
          <>
            {!de && <Campo nombre={t('cuentas.notion.apodo')} ayuda={t('cuentas.notion.apodo_ayuda')}><input name="apodo" required maxLength={30} defaultValue={otras ? '' : t('cuentas.crm.apodo')} className={entrada} /></Campo>}
            <Campo nombre={servicio === 'hubspot' ? 'Client ID' : 'Consumer Key'}><input name="id" required={!de} {...clave} /></Campo>
            {servicio === 'hubspot' && <Campo nombre="Client secret"><input name="secreto" type="password" required={!de} {...clave} /></Campo>}
          </>
        )}
        {mal && <Dicho>{mal}</Dicho>}
        {espera && <Dicho tono="azul" titulo={t('cuentas.entrar.esperando')}>{t('cuentas.entrar.navegador')}</Dicho>}
        <div ref={aviso} className="flex flex-wrap justify-end gap-2">
          {espera && <Button size="md" type="button" onClick={parar}>{t('cuentas.entrar.parar')}</Button>}
          <Button size="md" variant="primary" type="submit" disabled={espera || probando}>{odoo ? t(probando ? 'correo.nueva.probando' : 'cuentas.odoo.boton') : t('cuentas.crm.boton', { nombre })}</Button>
        </div>
      </form>
    </Dialog>
  )
}
