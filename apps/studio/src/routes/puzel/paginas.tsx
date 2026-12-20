/** «Conectar» y «Mi computador». */
import { ArrowUpRight, RefreshCw } from '@/components/icons'
import { LogoDe } from '@/components/LogoDe'
import { Cabeza, Caja, Dicho, Espera, Etiqueta, Hoja, Lista, Punto, Renglon } from '@/components/piezas-ui'
import { btn, Button } from '@/components/ui'
import { useDatos } from '@/lib/taller'

interface Servicios { asistentes: { id: string; nombre: string; instalado: boolean }[]; servicios: { id: string; nombre: string; url: string }[] }
const PARA: Record<string, string> = { vercel: 'Páginas y apps', supabase: 'Datos y cuentas', render: 'Apps completas', cloudflare: 'Páginas y datos', neon: 'Datos', stripe: 'Pagos', netlify: 'Páginas', heroku: 'Apps completas', fly: 'Apps completas', aws: 'De todo', railway: 'Apps completas', mongodb: 'Datos', sentry: 'Avisos de errores', firebase: 'Datos y cuentas' }
const BAJAR: Record<string, string> = { opencode: 'https://opencode.ai', claude: 'https://claude.com/product/claude-code', codex: 'https://developers.openai.com/codex' }
const DICE: Record<string, string> = { opencode: 'Tiene opciones gratis', claude: 'Usa tu cuenta de Claude', codex: 'Usa tu cuenta de ChatGPT' }

export function ConectarPage() {
  const { datos, error, otraVez } = useDatos<Servicios>('/conectar')
  return (
    <Hoja titulo="Conectar" bajada="La IA que escribe por ti, y los servicios donde puede vivir tu app.">
      {error && <Dicho der={<Button size="md" onClick={otraVez}>Intentar de nuevo</Button>}>{error}</Dicho>}
      {!datos && !error && <Espera />}
      {datos && (
        <>
          <Caja>
            <Cabeza>La IA que escribe por ti</Cabeza>
            <Lista>
              {datos.asistentes.map((a) => (
                <Renglon key={a.id} antes={<LogoDe nombre={a.nombre} />} titulo={a.nombre} detalle={a.instalado ? `Instalado. ${DICE[a.id]}` : DICE[a.id]}>
                  {a.instalado ? <Etiqueta azul>Listo</Etiqueta> : <a href={BAJAR[a.id]} target="_blank" rel="noreferrer" className={btn({ size: 'md' })}>Instalar <ArrowUpRight /></a>}
                </Renglon>
              ))}
            </Lista>
          </Caja>
          <div>
            <h2 className="text-lg font-semibold">Servicios</h2>
            <p className="text-muted-foreground">No los necesitas para probar tu app. Sirven cuando quieras ponerla en internet.</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {datos.servicios.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3.5">
                <LogoDe nombre={s.nombre} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{s.nombre}</span>
                  <span className="block truncate text-sm text-muted-foreground">{PARA[s.id] ?? ''}</span>
                </span>
                <a href={s.url} target="_blank" rel="noreferrer" className={btn()} aria-label={`Cómo se hace: ${s.nombre}`}>Cómo se hace</a>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">Entras a tu cuenta en el sitio de cada servicio: Puzel no guarda tus claves. Las marcas son de sus dueños; Puzel no está asociado con ellos.</p>
        </>
      )}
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
