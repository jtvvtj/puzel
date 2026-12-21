/**
 * Historial: quién cambió qué en la app (tú, el chat, una IA en la terminal o un programa de afuera) y cómo volver atrás.
 * «Deshacer solo este cambio» quita ese paso y deja lo de los demás; «Volver a este momento» deja la app entera como estaba.
 */
import { useState } from 'react'
import { Dicho, Espera, Etiqueta, Hoja } from '@/components/piezas-ui'
import { Button, toast } from '@/components/ui'
import { pedir, textoDe, useDatos, type AppT, type Version } from '@/lib/taller'

const hace = (x: string) => {
  const m = Math.round((Date.now() - new Date(x).getTime()) / 60_000)
  return m < 1 ? 'recién' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : new Date(x).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
const COLOR: [RegExp, string][] = [[/^Tú$/, 'bg-[#62b4d8]/15 text-[#8fd0ee]'], [/^Chat/, 'bg-violet-500/15 text-violet-300'], [/terminal/, 'bg-amber-500/15 text-amber-300'], [/^Afuera$/, 'bg-white/10 text-muted-foreground']]
function Quien({ q }: { q?: string }) {
  if (!q) return null
  const c = COLOR.find(([re]) => re.test(q))?.[1] ?? 'bg-white/10 text-muted-foreground'
  return <span className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${c}`}>{q === 'Afuera' ? 'Un programa de afuera' : q}</span>
}

export function Historial({ id }: { id: string }) {
  return (
    <Hoja titulo="Historial" bajada="Quién cambió qué en tu app: tú, el chat, una IA en la terminal o un programa de afuera. Puedes deshacer un solo cambio o volver a cualquier momento. Volver atrás no borra pedidos ni cuentas.">
      <Puntos id={id} />
    </Hoja>
  )
}

/** La lista de puntos de regreso. `compacto`: dentro del panel Cambios, más angosta. */
export function Puntos({ id, compacto = false }: { id: string; compacto?: boolean }) {
  const d = useDatos<AppT>(`/apps/${id}`)
  const [haciendo, setHaciendo] = useState('')
  const [error, setError] = useState('')
  const [choque, setChoque] = useState<{ v: Version; archivos: string[] } | null>(null)
  const [abierta, setAbierta] = useState<string | null>(null)
  const volver = async (v: Version) => {
    setHaciendo(v.id)
    setError('')
    setChoque(null)
    try {
      await pedir(`/apps/${id}/volver`, { version: v.id })
      toast('Listo: la app quedó como en ese momento. Lo de antes quedó guardado arriba, por si quieres volver.')
      d.otraVez()
    } catch (e) {
      setError(textoDe(e))
    } finally {
      setHaciendo('')
    }
  }
  const deshacer = async (v: Version) => {
    setHaciendo(v.id)
    setError('')
    setChoque(null)
    try {
      const r = await pedir<{ ok: boolean; choques?: string[] }>(`/apps/${id}/deshacer`, { version: v.id })
      if (r.ok) toast('Deshice ese cambio. Lo que hicieron los demás después sigue ahí.')
      else setChoque({ v, archivos: r.choques ?? [] })
      d.otraVez()
    } catch (e) {
      setError(textoDe(e))
    } finally {
      setHaciendo('')
    }
  }
  if (!d.datos) return d.error ? <Dicho>{d.error}</Dicho> : <Espera />
  const vs = d.datos.versiones
  return (
    <div className={compacto ? 'space-y-2 text-[13px] [&_button]:text-[13px]' : 'space-y-4'}>
      {error && <Dicho>{error}</Dicho>}
      {choque && (
        <Dicho tono="aviso" titulo="No pude deshacer solo ese cambio" der={<Button size="md" onClick={() => void volver(choque.v)}>Volver a ese momento</Button>}>
          Después alguien cambió los mismos renglones en {choque.archivos.join(', ') || 'esos archivos'}, así que no toqué nada. Puedes volver la app entera a ese momento (lo de ahora queda guardado), o cambiarlo a mano en Archivos.
        </Dicho>
      )}
      {!vs.length ? (
        <p className="text-muted-foreground">Todavía no hay nada guardado. Cada vez que alguien cambie la app, aparece aquí.</p>
      ) : (
        <ol className={compacto ? 'space-y-2' : 'relative space-y-3 border-l border-input pl-5'}>
          {vs.map((v, i) => (
            <li key={v.id} className={compacto ? 'relative rounded-lg border bg-card p-2.5' : 'relative rounded-xl border bg-card p-4'}>
              {!compacto && <span aria-hidden className={`absolute top-6 -left-[27px] size-3 rounded-full border-2 border-background ${i === 0 ? 'bg-[#62b4d8]' : 'bg-input'}`} />}
              <div className="flex flex-wrap items-center gap-2">
                <Quien q={v.quien} />
                <span className={compacto ? 'order-first w-full font-semibold' : 'min-w-0 flex-1 font-semibold'}>{v.texto}</span>
                {i === 0 && <Etiqueta azul>Así está ahora</Etiqueta>}
                <span className="text-sm text-muted-foreground">{hace(v.cuando)}</span>
              </div>
              {!!v.archivos?.length && (
                <button type="button" className="mt-1.5 text-sm text-muted-foreground hover:text-foreground" onClick={() => setAbierta(abierta === v.id ? null : v.id)} aria-expanded={abierta === v.id}>
                  {v.archivos.length === 1 ? `Cambió ${v.archivos[0]}` : `Cambió ${v.archivos.length} archivos`}{v.archivos.length > 1 && (abierta === v.id ? ' ▴' : ' ▾')}
                </button>
              )}
              {abierta === v.id && v.archivos && v.archivos.length > 1 && <ul className="mt-1 ml-4 list-disc font-mono text-sm text-muted-foreground">{v.archivos.slice(0, 40).map((f) => <li key={f}>{f}</li>)}</ul>}
              {i > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {i < vs.length - 1 && !!v.archivos?.length && <Button size={compacto ? 'xs' : 'md'} disabled={!!haciendo} onClick={() => void deshacer(v)}>{haciendo === v.id ? 'Deshaciendo…' : 'Deshacer solo este cambio'}</Button>}
                  <Button size={compacto ? 'xs' : 'md'} variant="ghost" disabled={!!haciendo} onClick={() => void volver(v)}>Volver a este momento</Button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
