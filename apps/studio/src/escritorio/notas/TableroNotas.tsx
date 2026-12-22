/**
 * El tablero de notas: lo que abre «Anotar». Arriba, qué notas ver (las de lo que se está mirando o las de toda la app)
 * y el color del papel; abajo, la nota nueva y las notas como papeles de colores. Plano, como un editor de código: sin
 * bordes ni sombras, las zonas separadas por el tono del fondo.
 *
 * Teclado: Esc cierra (o deja de cambiar una nota), Ctrl+Enter agrega la nota (o guarda la que se está cambiando).
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Check, Info, Pencil, Sparkles, Trash2, X } from '@/components/icons'
import { cn } from '@/lib/cn'
import { locale, useT } from '@/lib/idioma'
import { COLORES_NOTA, pedirALaIa, useNotas, type ColorNota, type Ligada, type NotaT } from '@/lib/notas'
import { useMia, textoDe } from '@/lib/taller'
import { useNotasDe } from '../Notas'
import { colorDe, colorGuardado, cuandoCorto, cuantas, dondeCorto, esRuta, filtrar, guardarColor, nombreCorto, PAPELES, type Vista } from './tablero'

/** Las variables del papel: el fondo y la esquina doblada, en claro y en oscuro. */
const papel = (c: ColorNota) => ({ '--p': PAPELES[c].claro, '--pd': PAPELES[c].doblezClaro, '--po': PAPELES[c].oscuro, '--pdo': PAPELES[c].doblezOscuro }) as CSSProperties
const FONDO_PAPEL = 'bg-[var(--p)] dark:bg-[var(--po)]'
const TINTA = 'text-[#24221a]'
/** Botón relleno oscuro sobre el papel. */
const BOTON_PAPEL = 'inline-flex h-7 cursor-pointer items-center rounded-[4px] bg-[#24221a] px-3 text-[12px] font-medium text-[#f2efe2] hover:bg-[#3a372b] disabled:cursor-default disabled:opacity-50'
/** Botón de ícono sobre el papel. */
const ICONO_PAPEL = 'grid size-7 shrink-0 cursor-pointer place-items-center rounded-[4px] text-[#4a4636] hover:bg-[#24221a]/10 hover:text-[#24221a] focus-visible:outline-1 focus-visible:outline-[#24221a]'

/** Le quita a lo ligado lo que el motor vuelve a leer del archivo (para «Deshacer»). */
const sinTexto = (n: NotaT): Ligada => {
  const l = n.ligada
  if (l.tipo !== 'archivo' || !l.desde) return l
  const d = n.donde?.esta ? n.donde : null
  return d ? { tipo: 'archivo', ruta: l.ruta, desde: d.desde, hasta: d.hasta } : { tipo: 'archivo', ruta: l.ruta }
}

export function TableroNotas({ app, ligada, conPagina, alCerrar }: { app: string; ligada: Ligada; conPagina?: boolean; alCerrar: () => void }) {
  const t = useT()
  const ir = useNavigate()
  const ref = useRef<HTMLDialogElement>(null)
  const borradorRef = useRef<HTMLTextAreaElement>(null)
  const nombreApp = useMia((s) => s.apps?.find((a) => a.id === app)?.nombre) ?? app
  const notas = useNotasDe(app)
  const { error: errorLeer, crear, cambiar, borrar, cargar } = useNotas()

  const [pagina, setPagina] = useState(ligada.tipo === 'pagina' ? ligada.ruta : '/')
  const aqui: Ligada = conPagina ? { tipo: 'pagina', ruta: pagina.trim().startsWith('/') ? pagina.trim() : `/${pagina.trim()}` } : ligada
  const soloApp = aqui.tipo === 'app'
  const [vista, setVista] = useState<Vista>(soloApp ? 'todas' : 'aqui')
  const [color, setColorBorrador] = useState<ColorNota>(colorGuardado)
  const [borrador, setBorrador] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [editando, setEditando] = useState<{ id: string; texto: string } | null>(null)
  const [quitada, setQuitada] = useState<NotaT | null>(null)

  const ver = useMemo(() => filtrar(notas ?? [], vista, aqui), [notas, vista, aqui.tipo, 'ruta' in aqui ? aqui.ruta : '', 'nombre' in aqui ? aqui.nombre : '']) // eslint-disable-line react-hooks/exhaustive-deps
  const nAqui = cuantas(notas ?? [], aqui)
  const nTodas = notas?.length ?? 0

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    borradorRef.current?.focus()
  }, [])
  // «Deshacer» se ofrece un rato
  useEffect(() => {
    if (!quitada) return
    const x = setTimeout(() => setQuitada(null), 8000)
    return () => clearTimeout(x)
  }, [quitada])

  const elegirColor = (c: ColorNota) => {
    setColorBorrador(c)
    guardarColor(c)
  }
  const hacer = (p: Promise<unknown>) => void p.catch((e) => setError(textoDe(e)))
  const agregar = async () => {
    const texto = borrador.trim()
    if (!texto || guardando) return
    setGuardando(true)
    setError('')
    try {
      await crear(app, texto, aqui, color)
      setBorrador('')
      if (!soloApp) setVista('aqui')
      borradorRef.current?.focus()
    } catch (e) {
      setError(textoDe(e))
    } finally {
      setGuardando(false)
    }
  }
  const guardarCambio = async () => {
    if (!editando) return
    const texto = editando.texto.trim()
    if (!texto) return
    setError('')
    try {
      await cambiar(app, editando.id, { texto })
      setEditando(null)
    } catch (e) {
      setError(textoDe(e))
    }
  }
  const quitar = (n: NotaT) => {
    setError('')
    if (editando?.id === n.id) setEditando(null)
    hacer(borrar(app, n.id).then(() => setQuitada(n)))
  }
  const deshacer = async () => {
    const n = quitada
    if (!n) return
    setQuitada(null)
    try {
      const otra = await crear(app, n.texto, sinTexto(n), colorDe(n))
      if (n.estado === 'hecha') await cambiar(app, otra.id, { estado: 'hecha' })
    } catch (e) {
      setError(textoDe(e))
    }
  }

  const segmento = (si: boolean) => cn('flex h-7 cursor-pointer items-center gap-1.5 rounded-[4px] px-3 text-[12px]', si ? 'bg-white text-foreground dark:bg-[#3a3d41] dark:text-white' : 'text-muted-foreground hover:text-foreground')

  return (
    <dialog
      ref={ref}
      aria-labelledby="tablero-notas-titulo"
      data-tablero-notas
      onCancel={(e) => {
        e.preventDefault()
        if (editando) setEditando(null)
        else alCerrar()
      }}
      onClick={(e) => e.target === ref.current && alCerrar()}
      onKeyDown={(e) => {
        if (!(e.ctrlKey || e.metaKey) || e.key !== 'Enter') return
        e.preventDefault()
        if (editando) void guardarCambio()
        else void agregar()
      }}
      className="puzel-dialog puzel-dialog-center m-0 bg-transparent p-0 text-[13px] text-foreground backdrop:bg-black/60"
    >
      <div className="mx-auto mt-[max(1.5rem,7vh)] flex h-[min(760px,calc(100dvh-3rem))] w-[min(1100px,calc(100vw-2rem))] flex-col overflow-hidden rounded-lg bg-card text-card-foreground">
        <header className="flex h-12 shrink-0 items-center gap-3 bg-secondary pr-2.5 pl-[18px]">
          <h2 id="tablero-notas-titulo" className="text-[14px] font-semibold">{t('pantalla-archivos.notas.titulo')}</h2>
          <span className="min-w-0 truncate text-muted-foreground">{nombreApp}</span>
          {!soloApp && (
            <div role="group" aria-label={t('pantalla-archivos.notas.tablero.que_ver')} className="ml-[18px] flex shrink-0 gap-0.5 rounded-md bg-[#dfe4e7] p-0.5 dark:bg-[#161719]">
              <button type="button" aria-pressed={vista === 'aqui'} onClick={() => setVista('aqui')} className={segmento(vista === 'aqui')}>
                <span className={cn('max-w-56 truncate', esRuta(aqui) && 'font-mono')}>{nombreCorto(aqui)}</span>
                <span className="font-mono text-muted-foreground tabular-nums">{nAqui}</span>
              </button>
              <button type="button" aria-pressed={vista === 'todas'} onClick={() => setVista('todas')} className={segmento(vista === 'todas')}>
                {t('pantalla-archivos.notas.tablero.toda_la_app')}
                <span className="font-mono text-muted-foreground tabular-nums">{nTodas}</span>
              </button>
            </div>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <span id="tablero-notas-color" className="text-[12px] text-muted-foreground">{t('pantalla-archivos.notas.tablero.color')}</span>
            <div role="group" aria-labelledby="tablero-notas-color" className="flex gap-1">
              {COLORES_NOTA.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={t(`pantalla-archivos.notas.tablero.color_${c}`)}
                  title={t(`pantalla-archivos.notas.tablero.color_${c}`)}
                  aria-pressed={color === c}
                  data-color={c}
                  onClick={() => elegirColor(c)}
                  style={papel(c)}
                  className={cn('grid size-7 cursor-pointer place-items-center rounded-[5px]', color === c ? 'bg-black/10 dark:bg-[#45484e]' : 'hover:bg-black/5 dark:hover:bg-white/5')}
                >
                  <span className={cn('size-3.5 rounded-[3px]', FONDO_PAPEL)} aria-hidden />
                </button>
              ))}
            </div>
            <button type="button" aria-label={t('pantalla-archivos.notas.tablero.cerrar')} title={t('pantalla-archivos.notas.tablero.cerrar')} onClick={alCerrar} className="ml-2 grid size-8 cursor-pointer place-items-center rounded-[5px] text-muted-foreground hover:bg-black/5 hover:text-foreground dark:hover:bg-white/5">
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,230px),1fr))] items-start gap-3.5">
            {/* la nota nueva */}
            <form
              style={papel(color)}
              className={cn('flex min-h-[200px] flex-col rounded-[3px]', FONDO_PAPEL, TINTA)}
              onSubmit={(e) => (e.preventDefault(), void agregar())}
              data-nota-nueva
            >
              {conPagina ? (
                <div className="flex items-center gap-1 px-3 pt-2.5 text-[11px] font-semibold tracking-[.04em] text-[#3d3a2c]">
                  <label htmlFor="tablero-nota-pagina" className="shrink-0 uppercase">{t('pantalla-archivos.notas.tablero.nota_nueva_pagina')}</label>
                  <input id="tablero-nota-pagina" value={pagina} onChange={(e) => setPagina(e.target.value)} maxLength={300} placeholder="/carrito" className="h-6 min-w-0 flex-1 rounded-[3px] bg-[#24221a]/10 px-1.5 font-mono text-[11px] font-normal tracking-normal text-[#24221a] outline-none placeholder:text-[#24221a]/45 focus-visible:bg-[#24221a]/15" />
                </div>
              ) : (
                <label htmlFor="tablero-nota-nueva" className="truncate px-3 pt-2.5 text-[11px] font-semibold tracking-[.04em] text-[#3d3a2c]">
                  <span className="uppercase">{t('pantalla-archivos.notas.tablero.nota_nueva')}</span>
                  {!soloApp && <> · <span className={cn(esRuta(aqui) && 'font-mono font-medium tracking-normal')}>{dondeCorto({ ligada: aqui })}</span></>}
                </label>
              )}
              <textarea
                id="tablero-nota-nueva"
                ref={borradorRef}
                value={borrador}
                onChange={(e) => setBorrador(e.target.value)}
                maxLength={2000}
                aria-label={conPagina ? t('pantalla-archivos.notas.que_anotar') : undefined}
                placeholder={t('pantalla-archivos.notas.tablero.escribe')}
                className="mx-3 mt-1.5 min-h-[110px] flex-1 resize-none bg-transparent text-[14px] leading-[21px] text-[#24221a] outline-none placeholder:text-[#24221a]/45"
              />
              <div className="flex items-center justify-end gap-2 p-2">
                <span className="font-mono text-[11px] text-[#4a4636]/80" aria-hidden>Ctrl+Enter</span>
                <button type="submit" disabled={!borrador.trim() || guardando} className={BOTON_PAPEL}>
                  {guardando ? t('pantalla-archivos.comun.guardando') : t('pantalla-archivos.notas.tablero.agregar')}
                </button>
              </div>
            </form>

            {ver.map((n) => {
              const c = colorDe(n)
              const hecha = n.estado === 'hecha'
              const enEdicion = editando?.id === n.id
              const donde = dondeCorto(n)
              return (
                <article key={n.id} data-nota={n.id} data-color={c} style={papel(c)} className={cn('group relative flex min-h-[200px] flex-col rounded-[3px]', FONDO_PAPEL, TINTA, hecha && !enEdicion && 'opacity-60')}>
                  {/* la esquina doblada */}
                  <div aria-hidden className="absolute top-0 right-0 size-0 border-solid border-t-transparent border-r-card border-b-[var(--pd)] border-l-transparent [border-width:0_16px_16px_0] dark:border-b-[var(--pdo)]" />
                  {enEdicion ? (
                    <div className="flex flex-1 flex-col">
                      <textarea
                        autoFocus
                        value={editando.texto}
                        onChange={(e) => setEditando({ id: n.id, texto: e.target.value })}
                        maxLength={2000}
                        aria-label={t('pantalla-archivos.notas.cambiar_nota')}
                        className="mx-3 mt-3.5 mr-[18px] min-h-[110px] flex-1 resize-none rounded-[3px] bg-[#24221a]/[.06] p-1 text-[14px] leading-[21px] text-[#24221a] outline-none"
                      />
                      <div className="flex items-center justify-end gap-1.5 p-2">
                        <button type="button" onClick={() => setEditando(null)} className="h-7 cursor-pointer rounded-[4px] px-3 text-[12px] font-medium text-[#3d3a2c] hover:bg-[#24221a]/10">{t('pantalla-archivos.comun.cancelar')}</button>
                        <button type="button" onClick={() => void guardarCambio()} disabled={!editando.texto.trim()} className={BOTON_PAPEL}>{t('pantalla-archivos.notas.guardar_nota')}</button>
                      </div>
                    </div>
                  ) : (
                    <p className={cn('flex-1 pt-3.5 pr-[18px] pb-2.5 pl-3 text-[14px] leading-[21px] break-words whitespace-pre-wrap', hecha && 'line-through')}>{n.texto}</p>
                  )}
                  <div className="flex items-center gap-1 bg-[#24221a]/[.07] py-1.5 pr-1.5 pl-3 text-[11px] text-[#4a4636]">
                    <span title={donde} className={cn('min-w-0 flex-1 truncate', esRuta(n.ligada) && 'font-mono')}>{donde}</span>
                    <span className="shrink-0 pr-1 group-focus-within:hidden group-hover:hidden">{cuandoCorto(n.creada, new Date(), locale())}</span>
                    <span className="hidden shrink-0 group-focus-within:flex group-hover:flex">
                      {!enEdicion && (
                        <button type="button" aria-label={t('pantalla-archivos.notas.cambiar_nota')} title={t('pantalla-archivos.notas.cambiar_nota')} onClick={() => setEditando({ id: n.id, texto: n.texto })} className={ICONO_PAPEL}>
                          <Pencil className="size-[13px]" aria-hidden />
                        </button>
                      )}
                      <button type="button" aria-label={t('pantalla-archivos.notas.pedir_ia')} title={t('pantalla-archivos.notas.dejar_en_chat')} onClick={() => { alCerrar(); void ir({ to: pedirALaIa(app, n) }) }} className={ICONO_PAPEL}>
                        <Sparkles className="size-[13px]" aria-hidden />
                      </button>
                      <button type="button" aria-pressed={hecha} aria-label={hecha ? t('pantalla-archivos.notas.hecha_marcar_pendiente') : t('pantalla-archivos.notas.pendiente_marcar_hecha')} title={hecha ? t('pantalla-archivos.notas.marcar_pendiente') : t('pantalla-archivos.notas.marcar_hecha')} onClick={() => hacer(cambiar(app, n.id, { estado: hecha ? 'pendiente' : 'hecha' }))} className={cn(ICONO_PAPEL, hecha && 'bg-[#24221a]/10 text-[#24221a]')}>
                        <Check className="size-[13px]" aria-hidden />
                      </button>
                    </span>
                    <button type="button" aria-label={t('pantalla-archivos.notas.tablero.quitar')} title={t('pantalla-archivos.notas.tablero.quitar')} onClick={() => quitar(n)} className={ICONO_PAPEL}>
                      <Trash2 className="size-[13px]" aria-hidden />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
          {errorLeer && !notas ? (
            <p role="alert" className="mt-6 text-destructive">
              {errorLeer}{' '}
              <button type="button" onClick={() => void cargar(app)} className="cursor-pointer text-enlace hover:underline">{t('pantalla-archivos.notas.intentar_de_nuevo')}</button>
            </p>
          ) : !notas ? (
            <p className="mt-6 text-muted-foreground">{t('pantalla-archivos.notas.leyendo')}</p>
          ) : !ver.length ? (
            <p className="mt-6 text-muted-foreground">{vista === 'todas' ? t('pantalla-archivos.notas.tablero.sin_notas_app') : aqui.tipo === 'archivo' ? t('pantalla-archivos.notas.tablero.sin_notas_archivo') : t('pantalla-archivos.notas.tablero.sin_notas_aqui')}</p>
          ) : null}
        </div>

        <footer className="flex h-[30px] shrink-0 items-center gap-2 bg-[#e8ecee] px-[18px] text-[12px] text-muted-foreground dark:bg-[#18191b]">
          {error ? (
            <p role="alert" className="min-w-0 flex-1 truncate text-destructive">{error}</p>
          ) : quitada ? (
            <p role="status" className="flex min-w-0 flex-1 items-center gap-2">
              {t('pantalla-archivos.notas.tablero.quitada')}
              <button type="button" onClick={() => void deshacer()} className="h-[22px] cursor-pointer rounded-[4px] bg-primary px-2 text-[12px] font-medium text-primary-foreground hover:opacity-90">{t('pantalla-archivos.notas.tablero.deshacer')}</button>
            </p>
          ) : (
            <p className="flex min-w-0 flex-1 items-center gap-2 truncate">
              <Info className="size-[13px] shrink-0" aria-hidden />
              {t('pantalla-archivos.notas.tablero.pie')}
            </p>
          )}
        </footer>
      </div>
    </dialog>
  )
}
