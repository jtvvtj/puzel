/**
 * Historial: quién cambió qué en la app (tú, el chat, una IA en la terminal o un programa de afuera) y cómo volver atrás.
 * «Deshacer solo este cambio» quita ese paso y deja lo de los demás; «Volver a este momento» deja la app entera como estaba.
 */
import { useState } from 'react'
import { Dicho, Espera, Etiqueta, Hoja } from '@/components/piezas-ui'
import { Button, toast } from '@/components/ui'
import { pedir, textoDe, useDatos, type AppT, type Version } from '@/lib/taller'
import { t as tr, useT, locale } from '@/lib/idioma'

const hace = (x: string) => {
  const m = Math.round((Date.now() - new Date(x).getTime()) / 60_000)
  return m < 1 ? tr('pantalla-archivos.comun.reciente') : m < 60 ? tr('pantalla-archivos.comun.hace_minutos', { n: m }) : m < 1440 ? tr('pantalla-archivos.comun.hace_horas', { n: Math.round(m / 60) }) : new Date(x).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
const COLOR: [RegExp, string][] = [[/^Tú$/, 'bg-[#62b4d8]/15 text-[#8fd0ee]'], [/^Chat/, 'bg-violet-500/15 text-violet-300'], [/terminal/, 'bg-amber-500/15 text-amber-300'], [/^Afuera$/, 'bg-white/10 text-muted-foreground']]
function Quien({ q }: { q?: string }) {
  if (!q) return null
  const c = COLOR.find(([re]) => re.test(q))?.[1] ?? 'bg-white/10 text-muted-foreground'
  return <span className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${c}`}>{q === 'Afuera' ? tr('pantalla-archivos.historial.programa_afuera') : q}</span>
}

export function Historial({ id }: { id: string }) {
  const t = useT()
  return (
    <Hoja titulo={t('pantalla-archivos.historial.titulo')} bajada={t('pantalla-archivos.historial.bajada')}>
      <Puntos id={id} />
    </Hoja>
  )
}

/** La lista de puntos de regreso. `compacto`: dentro del panel Cambios, más angosta. */
export function Puntos({ id, compacto = false }: { id: string; compacto?: boolean }) {
  const t = useT()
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
      toast(t('pantalla-archivos.historial.volver_listo'))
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
      if (r.ok) toast(t('pantalla-archivos.historial.deshice'))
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
        <Dicho tono="aviso" titulo={t('pantalla-archivos.historial.no_pude_deshacer')} der={<Button size="md" onClick={() => void volver(choque.v)}>{t('pantalla-archivos.historial.volver_momento')}</Button>}>
          {t('pantalla-archivos.historial.choque_texto', { archivos: choque.archivos.join(', ') || t('pantalla-archivos.historial.esos_archivos') })}
        </Dicho>
      )}
      {!vs.length ? (
        <p className="text-muted-foreground">{t('pantalla-archivos.historial.vacio')}</p>
      ) : (
        <ol className={compacto ? 'space-y-2' : 'relative space-y-3 border-l border-input pl-5'}>
          {vs.map((v, i) => (
            <li key={v.id} className={compacto ? 'relative rounded-lg border bg-card p-2.5' : 'relative rounded-xl border bg-card p-4'}>
              {!compacto && <span aria-hidden className={`absolute top-6 -left-[27px] size-3 rounded-full border-2 border-background ${i === 0 ? 'bg-[#62b4d8]' : 'bg-input'}`} />}
              <div className="flex flex-wrap items-center gap-2">
                <Quien q={v.quien} />
                <span className={compacto ? 'order-first w-full font-semibold' : 'min-w-0 flex-1 font-semibold'}>{v.texto}</span>
                {i === 0 && <Etiqueta azul>{t('pantalla-archivos.historial.asi_esta_ahora')}</Etiqueta>}
                <span className="text-sm text-muted-foreground">{hace(v.cuando)}</span>
              </div>
              {!!v.archivos?.length && (
                <button type="button" className="mt-1.5 text-sm text-muted-foreground hover:text-foreground" onClick={() => setAbierta(abierta === v.id ? null : v.id)} aria-expanded={abierta === v.id}>
                  {v.archivos.length === 1 ? t('pantalla-archivos.historial.cambio_un_archivo', { archivo: v.archivos[0] }) : t('pantalla-archivos.historial.cambio_varios', { n: v.archivos.length })}{v.archivos.length > 1 && (abierta === v.id ? ' ▴' : ' ▾')}
                </button>
              )}
              {abierta === v.id && v.archivos && v.archivos.length > 1 && <ul className="mt-1 ml-4 list-disc font-mono text-sm text-muted-foreground">{v.archivos.slice(0, 40).map((f) => <li key={f}>{f}</li>)}</ul>}
              {i > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {i < vs.length - 1 && !!v.archivos?.length && <Button size={compacto ? 'xs' : 'md'} disabled={!!haciendo} onClick={() => void deshacer(v)}>{haciendo === v.id ? t('pantalla-archivos.comun.deshaciendo') : t('pantalla-archivos.historial.deshacer_este')}</Button>}
                  <Button size={compacto ? 'xs' : 'md'} variant="ghost" disabled={!!haciendo} onClick={() => void volver(v)}>{t('pantalla-archivos.historial.volver_este')}</Button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
