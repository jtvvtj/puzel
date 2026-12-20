/** «Conectar» y «Mi computador». */
import { ArrowUpRight, RefreshCw } from '@/components/icons'
import { LogoDe } from '@/components/LogoDe'
import { Cabeza, Caja, Dicho, Espera, Etiqueta, Hoja, Lista, Punto, Renglon } from '@/components/piezas-ui'
import { btn, Button, Dialog } from '@/components/ui'
import { useEffect, useState } from 'react'
import { pedir, textoDe, useDatos } from '@/lib/taller'

interface Servicios { asistentes: { id: string; nombre: string; instalado: boolean; sesion: boolean | null; enPuzel: boolean }[]; servicios: { id: string; nombre: string; url: string }[] }
const PARA: Record<string, string> = { vercel: 'Páginas y apps', supabase: 'Datos y cuentas', render: 'Apps completas', cloudflare: 'Páginas y datos', neon: 'Datos', stripe: 'Pagos', netlify: 'Páginas', heroku: 'Apps completas', fly: 'Apps completas', aws: 'De todo', railway: 'Apps completas', mongodb: 'Datos', sentry: 'Avisos de errores', firebase: 'Datos y cuentas' }
const BAJAR: Record<string, string> = { opencode: 'https://opencode.ai', claude: 'https://claude.com/product/claude-code', codex: 'https://developers.openai.com/codex' }
const DICE: Record<string, string> = { opencode: 'Tiene opciones gratis', claude: 'Usa tu cuenta de Claude', codex: 'Usa tu cuenta de ChatGPT' }

const SALIR: Record<string, string> = { claude: 'claude auth logout', opencode: 'opencode auth logout', codex: 'codex logout' }
export function ConectarPage() {
  const { datos, error, otraVez } = useDatos<Servicios>('/conectar')
  const [salir, setSalir] = useState<Servicios['asistentes'][number] | null>(null)
  const [mal, setMal] = useState('')
  // la respuesta de si entraste llega un poco después: se vuelve a mirar mientras falte
  const falta = !!datos?.asistentes.some((a) => a.instalado && a.sesion === null)
  useEffect(() => {
    if (!falta) return
    const t = setTimeout(otraVez, 2500)
    return () => clearTimeout(t)
  }, [falta, datos, otraVez])
  const cambia = (x: object) => void pedir('/ajustes', x).then(otraVez, (e) => setMal(textoDe(e)))
  return (
    <Hoja titulo="Conectar" bajada="La IA que escribe por ti, y guías para cuando quieras poner tu app en internet.">
      {(error || mal) && <Dicho der={<Button size="md" onClick={otraVez}>Intentar de nuevo</Button>}>{error || mal}</Dicho>}
      {!datos && !error && <Espera>Reviso qué IA tienes…</Espera>}
      {datos && (
        <>
          <Caja>
            <Cabeza>La IA que escribe por ti</Cabeza>
            <Lista>
              {datos.asistentes.map((a) => {
                const estado = !a.instalado ? 'No instalada' : a.sesion === false ? 'Falta entrar a tu cuenta' : !a.enPuzel ? 'Apagada en Puzel' : a.sesion === null ? 'Reviso si entraste a tu cuenta…' : 'Conectada'
                return (
                  <Renglon key={a.id} antes={<LogoDe nombre={a.nombre} />} titulo={a.nombre} detalle={`${estado}. ${DICE[a.id]}`}>
                    {!a.instalado ? (
                      <a href={BAJAR[a.id]} target="_blank" rel="noreferrer" className={btn({ size: 'md' })}>Instalar <ArrowUpRight /></a>
                    ) : (
                      <span className="flex flex-wrap gap-2">
                        {a.enPuzel ? <Button size="md" onClick={() => cambia({ apagar: a.id })}>No usar en Puzel</Button> : <Button size="md" variant="primary" onClick={() => cambia({ prender: a.id })}>Usar en Puzel</Button>}
                        {a.sesion && <Button size="md" variant="ghost" onClick={() => setSalir(a)}>Cerrar sesión</Button>}
                      </span>
                    )}
                  </Renglon>
                )
              })}
            </Lista>
          </Caja>
          <div>
            <h2 className="text-lg font-semibold">Guías para publicar</h2>
            <p className="text-muted-foreground">No conectan nada: explican cómo poner tu app en internet con cada servicio. Para probarla no los necesitas.</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {datos.servicios.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3.5">
                <LogoDe nombre={s.nombre} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{s.nombre}</span>
                  <span className="block truncate text-sm text-muted-foreground">{PARA[s.id] ?? ''}</span>
                </span>
                <a href={s.url} target="_blank" rel="noreferrer" className={btn()} aria-label={`Ver la guía de ${s.nombre}`}>Ver la guía</a>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">Entras a tu cuenta en el sitio de cada servicio: Puzel no guarda tus claves. Las marcas son de sus dueños; Puzel no está asociado con ellos.</p>
        </>
      )}
      <Dialog open={!!salir} onClose={() => setSalir(null)} title={`Cerrar sesión de ${salir?.nombre ?? ''}`} className="max-w-lg">
        <div className="space-y-4 px-6 pb-6">
          <p>Sales de tu cuenta en <strong>todo tu computador</strong>, no solo en Puzel. Para volver a usarla tendrás que entrar de nuevo.</p>
          <p className="text-muted-foreground">{window.puzelEscritorio ? 'Dejo el comando escrito en una terminal. Tú aprietas Enter.' : <>Escribe esto en tu terminal: <code className="select-all">{salir && SALIR[salir.id]}</code></>}</p>
          <div className="flex justify-end gap-2">
            <Button size="md" onClick={() => setSalir(null)}>Dejarla</Button>
            {window.puzelEscritorio && <Button size="md" variant="danger" onClick={() => (salir && void import('@/escritorio/comando').then((m) => m.escribeComando(SALIR[salir.id]!)), setSalir(null))}>Escribirlo en la terminal</Button>}
          </div>
        </div>
      </Dialog>
    </Hoja>
  )
}

interface Revision { que: string; bien: boolean | null; detalle: string }
export const SIMPLE: Record<string, string> = { Node: 'El motor de las apps (Node)', pnpm: 'Instalador de partes (pnpm)', git: 'Historial de versiones (git)', Biblioteca: 'Las piezas', Asistente: 'La IA que escribe', Aislamiento: 'Tus otros archivos, protegidos', 'Navegador de pruebas': 'Navegador para probar' }
const Mayus = (x: string) => x && x[0]!.toUpperCase() + x.slice(1)
export function ComputadorPage() {
  const { datos, error, otraVez } = useDatos<{ partes: Revision[] }>('/computador')
  const mal = datos?.partes.filter((p) => p.bien === false).length ?? 0
  return (
    <Hoja
      ancho="max-w-[920px]"
      titulo={!datos ? 'Mi computador' : mal ? `Falta ${mal === 1 ? 'una cosa' : `${mal} cosas`}` : 'Tu computador está listo'}
      bajada="Reviso que esté todo lo que hace falta para crear y probar apps."
      acciones={<Button size="md" onClick={otraVez}><RefreshCw /> Revisar de nuevo</Button>}
    >
      {error && <Dicho>{error}</Dicho>}
      {!datos && !error && <Espera>Estoy revisando…</Espera>}
      {datos && (
        <Caja>
          <Cabeza nota={`${datos.partes.filter((p) => p.bien).length} de ${datos.partes.length}`}>Tu computador</Cabeza>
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
