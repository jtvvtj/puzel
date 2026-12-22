/**
 * Historial: quién cambió qué en la app (tú, el chat, una IA en la terminal o un programa de afuera) y cómo volver atrás.
 * «Deshacer solo este cambio» quita ese paso y deja lo de los demás; «Volver a este momento» deja la app entera como estaba.
 */
import { useEffect, useState } from 'react'
import { Dicho, Espera, Etiqueta, Hoja } from '@/components/piezas-ui'
import { Button, toast } from '@/components/ui'
import { pedir, textoDe, useDatos, type AppT, type Version } from '@/lib/taller'
import { t as tr, useT, locale } from '@/lib/idioma'
import type { PuntoMotor } from './scm/linea-tiempo'
import { PuntosCompactos } from './scm/PuntosCompactos'
import { pedirAbrirArchivo } from './scm/evento'
import { dichoVersion } from '@/lib/texto-version'

const hace = (x: string) => {
  const m = Math.round((Date.now() - new Date(x).getTime()) / 60_000)
  return m < 1 ? tr('pantalla-archivos.comun.reciente') : m < 60 ? tr('pantalla-archivos.comun.hace_minutos', { n: m }) : m < 1440 ? tr('pantalla-archivos.comun.hace_horas', { n: Math.round(m / 60) }) : new Date(x).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
const COLOR: [RegExp, string][] = [[/^Tú$/, 'bg-[#62b4d8]/15 text-[#8fd0ee]'], [/^Chat/, 'bg-violet-500/15 text-violet-300'], [/terminal/, 'bg-amber-500/15 text-amber-300'], [/^Afuera$/, 'bg-white/10 text-muted-foreground']]
function Quien({ q }: { q?: string }) {
  if (!q) return null
  const c = COLOR.find(([re]) => re.test(q))?.[1] ?? 'bg-white/10 text-muted-foreground'
  // el motor lo guarda siempre en español: «Tú», «Chat», «OpenCode en la terminal», «Afuera»
  const programa = / en la terminal$/.test(q) ? q.replace(/ en la terminal$/, '') : ''
  const dicho = q === 'Afuera' ? tr('pantalla-archivos.historial.programa_afuera') : q === 'Tú' ? tr('pantalla-linea-tiempo.quien.tu') : programa ? tr('pantalla-linea-tiempo.quien.terminal', { programa }) : q
  return <span className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${c}`}>{dicho}</span>
}

export function Historial({ id }: { id: string }) {
  const t = useT()
  return (
    <Hoja titulo={t('pantalla-archivos.historial.titulo')} bajada={t('pantalla-archivos.historial.bajada')}>
      <Puntos id={id} />
    </Hoja>
  )
}

/** Los puntos con sus renglones (+N −M); si el motor todavía no los da, los de siempre sin cuentas. */
function usePuntos(id: string, versiones: Version[] | undefined, activo: boolean) {
  const [ps, setPs] = useState<PuntoMotor[] | null>(null)
  const sello = versiones?.[0]?.id ?? ''
  useEffect(() => {
    if (!activo) return
    let vivo = true
    void pedir<{ puntos: PuntoMotor[] }>(`/apps/${id}/scm/puntos?cuantos=100`).then(
      (r) => vivo && setPs(r.puntos),
      () => vivo && setPs(null),
    )
    return () => void (vivo = false)
  }, [id, sello, activo])
  if (ps) return ps
  return versiones?.map((v) => ({ id: v.id, cuando: v.cuando, texto: v.texto, ...(v.quien ? { quien: v.quien } : {}), archivos: (v.archivos ?? []).map((ruta) => ({ ruta, mas: 0, menos: 0 })), mas: 0, menos: 0 })) ?? null
}

interface CambioConfigIA { ruta: string; como: 'nuevo' | 'cambiado' | 'borrado' }
/** Tras «Volver a este momento»: lo que cambió en la configuración de las IA (ganchos, servidores MCP) y no se deshizo. */
function AvisoConfigIA({ app, xs, cerrar }: { app: string; xs: CambioConfigIA[]; cerrar: () => void }) {
  const t = useT()
  const abribles = xs.filter((x) => x.como !== 'borrado')
  const lista = xs.map((x) => `${x.ruta} (${t(`pantalla-archivos.historial.config_ia_${x.como}`)})`).join(', ')
  return (
    <Dicho
      tono="aviso"
      titulo={t('pantalla-archivos.historial.config_ia_titulo')}
      der={
        <span className="flex gap-2">
          {!!abribles.length && <Button size="md" title={t('pantalla-archivos.historial.config_ia_revisar_ayuda')} onClick={() => abribles.forEach((x) => pedirAbrirArchivo(app, x.ruta))}>{t('pantalla-archivos.historial.config_ia_revisar')}</Button>}
          <Button size="md" variant="ghost" onClick={cerrar}>{t('pantalla-archivos.historial.config_ia_entendido')}</Button>
        </span>
      }
    >
      {t('pantalla-archivos.historial.config_ia_texto', { archivos: lista })}
    </Dicho>
  )
}

/** La lista de puntos de regreso. `compacto`: dentro del panel Control de código, como una lista de VS Code. */
export function Puntos({ id, compacto = false }: { id: string; compacto?: boolean }) {
  const t = useT()
  const d = useDatos<AppT>(`/apps/${id}`)
  const compactos = usePuntos(id, d.datos?.versiones, compacto)
  const [haciendo, setHaciendo] = useState('')
  const [error, setError] = useState('')
  const [choque, setChoque] = useState<{ v: Version; archivos: string[] } | null>(null)
  const [abierta, setAbierta] = useState<string | null>(null)
  // archivos de configuración de las IA que cambiaron desde el punto al que se volvió (volver no los toca)
  const [configIA, setConfigIA] = useState<CambioConfigIA[]>([])
  const volver = async (v: Version) => {
    setHaciendo(v.id)
    setError('')
    setChoque(null)
    setConfigIA([])
    try {
      const r = await pedir<{ configIA?: CambioConfigIA[] }>(`/apps/${id}/volver`, { version: v.id })
      setConfigIA(Array.isArray(r?.configIA) ? r.configIA : [])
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
  const avisos = (
    <>
      {error && <Dicho>{error}</Dicho>}
      {!!configIA.length && <AvisoConfigIA app={id} xs={configIA} cerrar={() => setConfigIA([])} />}
      {choque && (
        <Dicho tono="aviso" titulo={t('pantalla-archivos.historial.no_pude_deshacer')} der={<Button size="md" onClick={() => void volver(choque.v)}>{t('pantalla-archivos.historial.volver_momento')}</Button>}>
          {t('pantalla-archivos.historial.choque_texto', { archivos: choque.archivos.join(', ') || t('pantalla-archivos.historial.esos_archivos') })}
        </Dicho>
      )}
    </>
  )
  if (compacto) {
    const comoVersion = (p: PuntoMotor) => vs.find((v) => v.id === p.id) ?? { id: p.id, cuando: p.cuando, texto: p.texto, foto: false }
    return (
      <div className="space-y-2">
        {avisos}
        <PuntosCompactos app={id} puntos={compactos ?? []} haciendo={haciendo} volver={(p) => void volver(comoVersion(p))} deshacer={(p) => void deshacer(comoVersion(p))} />
      </div>
    )
  }
  return (
    <div className={compacto ? 'space-y-2 text-[13px] [&_button]:text-[13px]' : 'space-y-4'}>
      {error && <Dicho>{error}</Dicho>}
      {!!configIA.length && <AvisoConfigIA app={id} xs={configIA} cerrar={() => setConfigIA([])} />}
      {choque && (
        <Dicho tono="aviso" titulo={t('pantalla-archivos.historial.no_pude_deshacer')} der={<Button size="md" onClick={() => void volver(choque.v)}>{t('pantalla-archivos.historial.volver_momento')}</Button>}>
          {t('pantalla-archivos.historial.choque_texto', { archivos: choque.archivos.join(', ') || t('pantalla-archivos.historial.esos_archivos') })}
        </Dicho>
      )}
      {!vs.length ? (
        <p className="text-muted-foreground">{t('pantalla-archivos.historial.vacio')}</p>
      ) : (
        <ol className={compacto ? 'space-y-2' : 'space-y-2'}>
          {vs.map((v, i) => (
            <li key={v.id} className={compacto ? 'relative rounded-lg bg-card p-2.5' : 'relative rounded-xl bg-card p-4'}>
              <div className="flex flex-wrap items-center gap-2">
                {!compacto && <span aria-hidden className={`size-2 shrink-0 rounded-full ${i === 0 ? 'bg-ring' : 'bg-[var(--boton-gris)]'}`} />}
                <Quien q={v.quien} />
                <span className={compacto ? 'order-first w-full font-semibold' : 'min-w-0 flex-1 font-semibold'}>{dichoVersion(v.texto)}</span>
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
