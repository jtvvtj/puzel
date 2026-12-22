/**
 * «Notas»: el bloc de notas de cada app. Una página con todas, el botón «Anotar» que se pone donde se ve la cosa
 * (el mapa de piezas, la arquitectura, Archivos y tu app funcionando) y el puntito con las pendientes.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ArrowUpRight, Check, Circle, Pencil, Plus, Sparkles, StickyNote, Trash2 } from '@/components/icons'
import { Dicho, ElegirApp, Espera, Hoja, Pestanas, SinApp, useMiApp } from '@/components/piezas-ui'
import { Button, Dialog, toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { t as tr, useT, locale } from '@/lib/idioma'
import { dondeEnPalabras, irA, ligadaEnPalabras, pedirALaIa, useNotas, type Ligada, type NotaT } from '@/lib/notas'
import { textoDe } from '@/lib/taller'
import { TableroNotas } from './notas/TableroNotas'

/** Las notas de una app, leídas una vez al entrar y cuando se vuelve a la ventana. */
export function useNotasDe(app: string | null | undefined) {
  const { notas, cargar } = useNotas()
  const deEsta = useNotas((s) => s.app === app)
  useEffect(() => {
    if (!app) return
    void cargar(app)
    const f = () => void cargar(app)
    window.addEventListener('focus', f)
    return () => window.removeEventListener('focus', f)
  }, [app, cargar])
  return deEsta ? notas : null
}

/** El puntito con el número de notas pendientes. */
export const Puntito = ({ n, className }: { n: number; className?: string }) =>
  n > 0 ? <span title={tr('pantalla-archivos.notas.notas_pendientes', { n })} aria-label={tr('pantalla-archivos.notas.notas_pendientes', { n })} className={cn('inline-grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#f5b544] px-1 text-[11px] leading-none font-bold text-[#17191d] tabular-nums', className)}>{n}</span> : null

/** «Anotar»: abre el tablero de notas (escritorio/notas/TableroNotas.tsx), con la nota nueva ya ligada a lo que se está mirando. */
export function Anotar({ app, ligada, className, etiqueta = tr('pantalla-archivos.comun.anotar'), conPagina, children }: { app: string; ligada: Ligada | (() => Ligada); className?: string; etiqueta?: string; conPagina?: boolean; children?: React.ReactNode }) {
  const [abierto, setAbierto] = useState<Ligada | null>(null)
  return (
    <>
      <button type="button" className={className} onClick={() => setAbierto(typeof ligada === 'function' ? ligada() : ligada)} title={tr('pantalla-archivos.notas.dejar_nota')}>
        {children ?? <><StickyNote className="size-4" aria-hidden /> {etiqueta}</>}
      </button>
      {abierto && <TableroNotas app={app} ligada={abierto} conPagina={conPagina} alCerrar={() => setAbierto(null)} />}
    </>
  )
}

function CuadroNota({ app, ligada, nota, conPagina, alCerrar }: { app: string; ligada: Ligada; nota?: NotaT; conPagina?: boolean; alCerrar: () => void }) {
  const t = useT()
  const { crear, cambiar } = useNotas()
  const ir = useNavigate()
  const [texto, setTexto] = useState(nota?.texto ?? '')
  const [pagina, setPagina] = useState(ligada.tipo === 'pagina' ? ligada.ruta : '/')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const l: Ligada = conPagina ? { tipo: 'pagina', ruta: pagina.trim().startsWith('/') ? pagina.trim() : `/${pagina.trim()}` } : ligada
  const listo = async () => {
    setGuardando(true)
    setError('')
    try {
      if (nota) await cambiar(app, nota.id, { texto })
      else await crear(app, texto, l)
      alCerrar()
      if (!nota) toast(t('pantalla-archivos.notas.nota_guardada'), { label: t('pantalla-archivos.notas.ver_notas'), onClick: () => void ir({ to: '/notas' }) })
    } catch (e) {
      setError(textoDe(e))
    } finally {
      setGuardando(false)
    }
  }
  return (
    <Dialog open onClose={alCerrar} title={nota ? t('pantalla-archivos.notas.cambiar_nota') : t('pantalla-archivos.notas.nueva_nota')} className="max-w-lg" initialFocus="textarea">
      <form className="space-y-4 px-6 pb-6" onSubmit={(e) => (e.preventDefault(), void listo())}>
        {conPagina ? (
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{t('pantalla-archivos.notas.en_que_pagina')}</span>
            <input value={pagina} onChange={(e) => setPagina(e.target.value)} maxLength={300} placeholder="/carrito" className="h-10 w-full rounded-md bg-[var(--campo)] px-3 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
        ) : (
          <p className="text-sm text-muted-foreground">{t('pantalla-archivos.notas.va_ligada')} <span className="font-medium text-foreground">{ligadaEnPalabras(l)}</span></p>
        )}
        <label className="block">
          <span className="sr-only">{t('pantalla-archivos.notas.que_anotar')}</span>
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={2000} rows={5} placeholder={t('pantalla-archivos.notas.ejemplo_nota')} onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && void listo()} className="w-full rounded-md bg-[var(--campo)] px-3 py-2 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" size="md" variant="ghost" onClick={alCerrar}>{t('pantalla-archivos.comun.cancelar')}</Button>
          <Button type="submit" size="md" variant="primary" disabled={!texto.trim() || guardando}>{guardando ? t('pantalla-archivos.comun.guardando') : t('pantalla-archivos.notas.guardar_nota')}</Button>
        </div>
      </form>
    </Dialog>
  )
}

// ---------------------------------------------------------------- la página
type Cual = 'pendientes' | 'hechas' | 'todas'
type Donde = 'todo' | Ligada['tipo']
const DONDE = (): [Donde, string][] => [
  ['todo', tr('pantalla-archivos.notas.en_todo')],
  ['pieza', tr('pantalla-archivos.comun.mapa_piezas')],
  ['infra', tr('pantalla-archivos.comun.arquitectura')],
  ['archivo', tr('pantalla-archivos.comun.archivos')],
  ['pagina', tr('pantalla-archivos.notas.paginas')],
  ['app', tr('pantalla-archivos.notas.sin_ligar')],
]

export function NotasPage() {
  const t = useT()
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <Hoja titulo={t('pantalla-archivos.notas.titulo')}><Dicho>{error}</Dicho></Hoja> : <SinApp para={t('pantalla-archivos.notas.sin_app')} />
  return <Notas key={app.id} app={app.id} nombre={app.nombre} abierta={!!app.abierta} />
}
function Notas({ app, nombre, abierta }: { app: string; nombre: string; abierta: boolean }) {
  const t = useT()
  const notas = useNotasDe(app)
  const { error, cambiar, borrar, cargar } = useNotas()
  const ir = useNavigate()
  const [cual, setCual] = useState<Cual>('pendientes')
  const [donde, setDonde] = useState<Donde>('todo')
  const [editando, setEditando] = useState<NotaT | null>(null)
  const [nueva, setNueva] = useState(false)
  const ver = useMemo(() => (notas ?? []).filter((n) => (cual === 'todas' || (cual === 'hechas') === (n.estado === 'hecha')) && (donde === 'todo' || n.ligada.tipo === donde)), [notas, cual, donde])
  const cuenta = (c: Cual) => (notas ?? []).filter((n) => c === 'todas' || (c === 'hechas') === (n.estado === 'hecha')).length
  const hacer = (p: Promise<unknown>) => void p.catch((e) => toast(textoDe(e)))
  const opcionesDonde = DONDE().filter(([d]) => !(abierta && d === 'pieza'))
  return (
    <Hoja titulo={t('pantalla-archivos.notas.notas_de', { nombre })} bajada={t('pantalla-archivos.notas.bajada')} acciones={<><ElegirApp /><Button size="md" variant="primary" onClick={() => setNueva(true)}><Plus /> {t('pantalla-archivos.notas.nueva_nota')}</Button></>}>
      <div className="flex flex-wrap items-center gap-3">
        <Pestanas etiqueta={t('pantalla-archivos.notas.cuales_notas')} valor={cual} alCambiar={setCual} opciones={[['pendientes', t('pantalla-archivos.notas.pendientes', { n: cuenta('pendientes') })], ['hechas', t('pantalla-archivos.notas.hechas', { n: cuenta('hechas') })], ['todas', t('pantalla-archivos.notas.todas')]]} />
        <Pestanas etiqueta={t('pantalla-archivos.notas.donde_ligadas')} valor={donde} alCambiar={setDonde} opciones={opcionesDonde} />
      </div>
      {error && !notas ? (
        <Dicho der={<Button size="md" onClick={() => void cargar(app)}>{t('pantalla-archivos.notas.intentar_de_nuevo')}</Button>}>{error}</Dicho>
      ) : !notas ? (
        <Espera>{t('pantalla-archivos.notas.leyendo')}</Espera>
      ) : !ver.length ? (
        <div className="rounded-md bg-card px-6 py-10 text-center text-muted-foreground">
          {notas.length ? t('pantalla-archivos.notas.no_hay_asi') : t('pantalla-archivos.notas.vacio', { anotar: t('pantalla-archivos.comun.anotar') })}
        </div>
      ) : (
        <ul className="space-y-px overflow-hidden rounded-md" aria-label={t('pantalla-archivos.notas.titulo')}>
          {ver.map((n) => {
            const aviso = dondeEnPalabras(n)
            const hecha = n.estado === 'hecha'
            const destino = n.ligada.tipo !== 'app' && !(abierta && n.ligada.tipo === 'pieza')
            return (
              <li key={n.id} className="flex items-start gap-3 bg-card px-4 py-3.5">
                <button type="button" aria-pressed={hecha} aria-label={hecha ? t('pantalla-archivos.notas.hecha_marcar_pendiente') : t('pantalla-archivos.notas.pendiente_marcar_hecha')} title={hecha ? t('pantalla-archivos.notas.marcar_pendiente') : t('pantalla-archivos.notas.marcar_hecha')} onClick={() => hacer(cambiar(app, n.id, { estado: hecha ? 'pendiente' : 'hecha' }))} className={cn('mt-0.5 grid size-7 shrink-0 cursor-pointer place-items-center rounded-full', hecha ? 'bg-enlace/15 text-enlace' : 'bg-[var(--boton-gris)] text-muted-foreground hover:bg-[var(--boton-gris-encima)] hover:text-foreground')}>
                  {hecha ? <Check className="size-4" aria-hidden /> : <Circle className="size-3 opacity-0" aria-hidden />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={cn('break-words whitespace-pre-wrap', hecha && 'text-muted-foreground line-through')}>{n.texto}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {destino ? (
                      <button type="button" className="cursor-pointer text-enlace hover:underline" onClick={() => { const a = irA(app, n); if (a) void ir({ to: a }) }}>{ligadaEnPalabras(n.ligada)} <ArrowUpRight className="inline size-3.5" aria-hidden /></button>
                    ) : (
                      ligadaEnPalabras(n.ligada)
                    )}
                    <span> · {new Date(n.creada).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })}</span>
                  </p>
                  {aviso && <p className={cn('mt-1 text-sm', n.donde && !n.donde.esta ? 'text-aviso' : 'text-muted-foreground')}>{aviso}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap justify-end gap-1">
                  <Button size="sm" variant="ghost" onClick={() => void ir({ to: pedirALaIa(app, n) })} title={t('pantalla-archivos.notas.dejar_en_chat')}><Sparkles /> {t('pantalla-archivos.notas.pedir_ia')}</Button>
                  <Button size="icon-sm" variant="ghost" aria-label={t('pantalla-archivos.notas.cambiar_nota')} title={t('pantalla-archivos.notas.cambiar_nota')} onClick={() => setEditando(n)}><Pencil /></Button>
                  <Button size="icon-sm" variant="ghost" aria-label={t('pantalla-archivos.notas.borrar_nota')} title={t('pantalla-archivos.notas.borrar_nota')} onClick={() => window.confirm(t('pantalla-archivos.notas.confirmar_borrar')) && hacer(borrar(app, n.id))}><Trash2 /></Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {editando && <CuadroNota app={app} ligada={editando.ligada} nota={editando} alCerrar={() => setEditando(null)} />}
      {nueva && <CuadroNota app={app} ligada={{ tipo: 'app' }} alCerrar={() => setNueva(false)} />}
    </Hoja>
  )
}
