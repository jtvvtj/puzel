/** «De dónde salen las reglas»: las normas, programas y guías en que se apoya cada regla (data/reglas/fuentes.json). */
import { useEffect, useState } from 'react'
import { ArrowUpRight, Search } from '@/components/icons'
import { Cabeza, Caja, Dicho, entrada, Espera, Lista, Renglon } from '@/components/piezas-ui'
import { Button } from '@/components/ui'
import { useT, locale } from '@/lib/idioma'

export interface Fuente { nombre: string; url: string; para: string[]; perfiles: string[]; citas: number }
export interface FuentesT { generado: string; enlaces: number; grupos: { id: string; titulo: string; explica: string; fuentes: Fuente[] }[] }
// data/reglas/fuentes.json (lo arma scripts/fuentes-reglas.py): se baja solo al abrir esta pestaña
export const URL_FUENTES = Object.values(import.meta.glob<string>('../../../../../../data/reglas/fuentes.json', { query: '?url', import: 'default', eager: true }))[0]
let cargadas: Promise<FuentesT> | null = null
/** Se baja una sola vez (la lista y el nombre de la fuente de cada regla, en el detalle). */
export function cargarFuentes(): Promise<FuentesT> {
  if (!URL_FUENTES) return Promise.reject(new Error('sin fuentes'))
  cargadas ??= fetch(URL_FUENTES).then((r) => (r.ok ? (r.json() as Promise<FuentesT>) : Promise.reject(new Error(String(r.status))))).catch((e: unknown) => ((cargadas = null), Promise.reject(e)))
  return cargadas
}
/** El nombre conocido de un enlace (exacto), si está en la lista. */
export function nombreDeFuente(f: FuentesT | null, url: string): string | undefined {
  for (const g of f?.grupos ?? []) for (const x of g.fuentes) if (x.url === url) return x.nombre
  return undefined
}
export function Fuentes() {
  const t = useT()
  const [f, setF] = useState<FuentesT | null | 'mal'>(null)
  const [q, setQ] = useState('')
  const [todas, setTodas] = useState<Set<string>>(new Set())
  useEffect(() => {
    cargarFuentes().then(setF, () => setF('mal'))
  }, [])
  if (f === 'mal') return <Dicho>{t('pantalla-revisar.fuentes.no_pude_abrir')}</Dicho>
  if (!f) return <Espera>{t('pantalla-revisar.fuentes.abriendo')}</Espera>
  const n = q.trim().toLowerCase()
  const pasa = (x: Fuente) => !n || x.nombre.toLowerCase().includes(n) || x.para.some((p) => p.toLowerCase().includes(n)) || x.perfiles.some((p) => p.toLowerCase().includes(n))
  return (
    <>
      <p className="max-w-[80ch] text-muted-foreground">{t('pantalla-revisar.fuentes.explicacion')}</p>
      <label className="flex max-w-xl items-center gap-2">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="sr-only">{t('pantalla-revisar.fuentes.buscar')}</span>
        <input type="search" className={entrada} placeholder={t('pantalla-revisar.fuentes.buscar')} value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {f.grupos.map((g) => {
        const lista = g.fuentes.filter(pasa)
        const ver = todas.has(g.id) || n ? lista : lista.slice(0, 12)
        return (
          <Caja key={g.id}>
            <Cabeza nota={t('pantalla-revisar.fuentes.fuentes', { n: lista.length })}>{g.titulo}</Cabeza>
            <p className="px-5 pt-3 text-sm text-muted-foreground">{g.explica}</p>
            {lista.length ? (
              <Lista>
                {ver.map((x) => (
                  <Renglon key={x.url} titulo={<a href={x.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-enlace hover:underline">{x.nombre} <ArrowUpRight className="size-3.5" aria-hidden /></a>} detalle={<>{x.perfiles.join(', ')} · {t('pantalla-revisar.fuentes.sirvio_para', { para: x.para.slice(0, 3).join('; ') })}{x.para.length > 3 && t('pantalla-revisar.fuentes.y_n_mas', { n: x.para.length - 3 })}</>} />
                ))}
              </Lista>
            ) : <p className="px-5 py-4 text-muted-foreground">{t('pantalla-revisar.fuentes.ninguna_coincide')}</p>}
            {!n && lista.length > 12 && (
              <div className="px-5 py-3"><Button variant="ghost" onClick={() => setTodas((s) => { const nuevo = new Set(s); if (nuevo.has(g.id)) nuevo.delete(g.id); else nuevo.add(g.id); return nuevo })}>{todas.has(g.id) ? t('pantalla-revisar.fuentes.ver_menos') : t('pantalla-revisar.fuentes.ver_las', { n: lista.length })}</Button></div>
            )}
          </Caja>
        )
      })}
      <p className="text-sm text-muted-foreground">{t('pantalla-revisar.fuentes.enlaces_juntados', { n: f.enlaces, fecha: new Intl.DateTimeFormat(locale(), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(f.generado)) })}</p>
    </>
  )
}

