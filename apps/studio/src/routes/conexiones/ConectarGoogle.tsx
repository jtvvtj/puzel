/**
 * Entrar en Google con el permiso de la persona. Google pide que ella cree su propia llave (un «cliente») en
 * Google Cloud: aquí se la guía paso a paso. El archivo va del formulario al motor y no vuelve. Las páginas y los nombres
 * de los botones se revisaron el 23-dic-2026 en support.google.com/cloud/answer/15544987 y en
 * developers.google.com/workspace/guides/configure-mcp-servers.
 */
import { useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight } from '@/components/icons'
import { Dicho, entrada } from '@/components/piezas-ui'
import { Button, Dialog } from '@/components/ui'
import { useT } from '@/lib/idioma'
import { abrirEnlace, Campo, useEntrada } from './ConectarNotion'

export const PERMISOS_GOOGLE = ['correo', 'agenda', 'drive', 'planillas'] as const
export type PermisosGoogle = Partial<Record<(typeof PERMISOS_GOOGLE)[number], 'leer' | 'escribir'>>
interface De { id: string; apodo: string; permisos?: PermisosGoogle }

/** Donde la persona ve y quita lo que tiene acceso a su cuenta. */
export const QUITAR_GOOGLE = 'https://myaccount.google.com/connections'
/** Ya viene con «App de escritorio», la casilla de agente de IA (sin ella Google rechaza la sesión) y los servicios por encender. */
const PERSONAL = 'https://console.cloud.google.com/auth/overview/personal?apis=ws,wsmcp,tasksmcp&clientType=desktop&isAgent=true'
const AYUDA = 'https://support.google.com/cloud/answer/15544987'
/** El otro camino, para quien usa más de una cuenta de Google con la misma llave. */
const OTRO = { inicio: 'https://console.cloud.google.com/auth/overview', publico: 'https://console.cloud.google.com/auth/audience', clientes: 'https://console.cloud.google.com/auth/clients' }
/** De cada servicio, el de siempre y el que usan las herramientas de IA: Google pide los dos. */
const APIS = { correo: ['gmail', 'gmailmcp'], agenda: ['calendar-json', 'calendarmcp'], drive: ['drive', 'drivemcp'], planillas: ['sheets', 'sheetsmcp'] }
export const encender = (p: PermisosGoogle, proyecto: string) => `https://console.cloud.google.com/flows/enableapi?apiid=${PERMISOS_GOOGLE.filter((s) => p[s]).flatMap((s) => APIS[s]).map((x) => `${x}.googleapis.com`).join(',')}${proyecto ? `&project=${proyecto}` : ''}`

/** Una mirada rápida al archivo, para avisar antes de seguir. Lo revisa de verdad el motor. */
export function mirarLlave(t: string): { proyecto: string } | 'web' | null {
  try {
    const x = JSON.parse(t.trim()) as { installed?: { client_id?: unknown; project_id?: unknown }; web?: unknown }
    if (!x.installed) return x.web ? 'web' : null
    return typeof x.installed.client_id === 'string' ? { proyecto: /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(String(x.installed.project_id)) ? String(x.installed.project_id) : '' } : null
  } catch {
    return null
  }
}

const Afuera = ({ a, children, fuerte }: { a: string; children: ReactNode; fuerte?: boolean }) => (
  <Button size="md" type="button" variant={fuerte ? 'primary' : 'outline'} onClick={() => abrirEnlace(a)}>{children} <ArrowUpRight /></Button>
)
const Pasos = ({ claves }: { claves: string[] }) => {
  const t = useT()
  return <ol className="list-decimal space-y-1.5 pl-5">{claves.map((k) => <li key={k}>{t(k)}</li>)}</ol>
}

export function ConectarGoogle({ de, alCerrar, alConectar }: { de?: De; alCerrar: () => void; alConectar: (id: string) => void }) {
  const t = useT()
  const [permisos, setPermisos] = useState<PermisosGoogle>(de?.permisos ?? {})
  const [paso, setPaso] = useState(1)
  const [llave, setLlave] = useState('')
  const archivo = useRef<HTMLInputElement>(null)
  const { espera, mal, empezar, parar } = useEntrada(alConectar)
  const mirada = mirarLlave(llave)
  const lista = !!mirada && mirada !== 'web'
  const hay = Object.keys(permisos).length > 0
  // al volver a entrar se usa la misma llave
  const total = de ? 1 : 3
  const poner = (s: keyof PermisosGoogle, v?: 'leer' | 'escribir') => setPermisos(({ [s]: _, ...resto }) => (v ? { ...resto, [s]: v } : resto))
  const entrar = () => empezar('/servicios/google/conectar', { permisos, ...(de ? { de: de.id } : { cliente: llave }) })
  return (
    <Dialog open onClose={alCerrar} title={de ? t('google.titulo_de', { cuenta: de.apodo }) : t('google.titulo')} className="max-w-xl">
      <div className="space-y-4 px-6 pb-6">
        {total > 1 && <p className="text-sm text-muted-foreground">{t('google.paso', { n: paso, de: total })}</p>}
        {paso === 1 && (
          <>
            <p>{t('google.permiso.explica')}</p>
            <ul className="space-y-1.5">
              {PERMISOS_GOOGLE.map((s) => (
                <li key={s} className="space-y-1 rounded-lg bg-fondo px-4 py-3">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" className="puzel-check mt-0.5 !size-5" checked={!!permisos[s]} onChange={(e) => poner(s, e.target.checked ? 'leer' : undefined)} />
                    <span className="min-w-0">
                      <span className="block font-semibold">{t(`google.servicio.${s}`)}</span>
                      <span className="block text-sm text-muted-foreground">{t(`google.permiso.${s}_leer`)}</span>
                    </span>
                  </label>
                  {s !== 'drive' && permisos[s] && (
                    <label className="flex cursor-pointer items-center gap-3 pl-8">
                      <input type="checkbox" className="puzel-check !size-5" checked={permisos[s] === 'escribir'} onChange={(e) => poner(s, e.target.checked ? 'escribir' : 'leer')} />
                      <span className="text-sm">{t(`google.permiso.${s}_escribir`)}</span>
                    </label>
                  )}
                  {s === 'correo' && permisos[s] && <p className="pl-8 text-sm text-muted-foreground">{t('google.permiso.sin_adjuntos')}</p>}
                  {(s === 'agenda' || s === 'planillas') && permisos[s] === 'escribir' && <p className="pl-8 text-sm text-muted-foreground">{t(`google.permiso.${s}_ancho`)}</p>}
                </li>
              ))}
            </ul>
            <p className="text-sm text-muted-foreground">{t('google.permiso.nota')}</p>
          </>
        )}
        {paso === 2 && (
          <>
            <p>{t('google.llave.que_es')}</p>
            <Pasos claves={[1, 2, 3, 4].map((n) => `google.llave.personal_${n}`)} />
            <div className="flex flex-wrap gap-2">
              <Afuera a={PERSONAL} fuerte>{t('google.llave.abrir')}</Afuera>
              <Afuera a={AYUDA}>{t('correo.nueva.ayuda')}</Afuera>
            </div>
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground">{t('google.otro.titulo')}</summary>
              <div className="mt-3 space-y-3">
                <p>{t('google.otro.cuando')}</p>
                <Pasos claves={[1, 2, 3, 4].map((n) => `google.otro.paso_${n}`)} />
                <div className="flex flex-wrap gap-2">
                  <Afuera a={OTRO.inicio}>{t('google.otro.inicio')}</Afuera>
                  <Afuera a={OTRO.publico}>{t('google.otro.publico')}</Afuera>
                  <Afuera a={OTRO.clientes}>{t('google.otro.clientes')}</Afuera>
                </div>
                <p>{t('google.otro.siete_dias')}</p>
                <p>{t('google.otro.no_verificada')}</p>
              </div>
            </details>
          </>
        )}
        {paso === 3 && (
          <>
            {/* con una llave buena los campos se van: su contenido no queda a la vista */}
            {!lista && (
              <>
                <div className="space-y-1.5">
                  <p className="font-semibold">{t('google.archivo.nombre')}</p>
                  <p className="text-sm text-muted-foreground">{t('google.archivo.ayuda')}</p>
                  <input ref={archivo} type="file" accept=".json,application/json" className="hidden" aria-label={t('google.archivo.nombre')} onChange={(e) => void e.target.files?.[0]?.slice(0, 20_000).text().then(setLlave)} />
                  <Button size="md" type="button" variant="primary" onClick={() => archivo.current?.click()}>{t('google.archivo.elegir')}</Button>
                </div>
                <Campo nombre={t('google.archivo.pegar')}>
                  <input type="password" autoComplete="off" spellCheck={false} value={llave} onChange={(e) => setLlave(e.target.value.slice(0, 20_000))} className={entrada} />
                </Campo>
              </>
            )}
            {llave && !lista && <Dicho>{t(mirada === 'web' ? 'google.error.tipo_web' : 'google.error.json')}</Dicho>}
            {lista && (
              <>
                <p>{t('google.encender.explica')}</p>
                <Afuera a={encender(permisos, mirada.proyecto)}>{t('google.encender.abrir')}</Afuera>
                <p>{t('google.entrar.explica')}</p>
              </>
            )}
          </>
        )}
        {mal && <Dicho>{mal}</Dicho>}
        {espera && <Dicho tono="azul" titulo={t('cuentas.entrar.esperando')}>{t('cuentas.entrar.navegador')}</Dicho>}
        <div className="flex flex-wrap justify-end gap-2">
          {espera ? <Button size="md" onClick={parar}>{t('cuentas.entrar.parar')}</Button> : paso > 1 ? <Button size="md" onClick={() => (setLlave(''), setPaso(paso - 1))}>{t('correo.nueva.volver')}</Button> : null}
          {paso < total ? <Button size="md" variant="primary" disabled={!hay} onClick={() => setPaso(paso + 1)}>{t('google.seguir')}</Button> : <Button size="md" variant="primary" disabled={!hay || espera || (!de && !lista)} onClick={entrar}>{t('google.entrar.boton')}</Button>}
        </div>
      </div>
    </Dialog>
  )
}
