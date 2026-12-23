/**
 * El chat con la IA, a la derecha de «Archivos», como en Codex o Claude Desktop: lo que escribes, lo que responde (con
 * formato y código con colores), los pasos que dio, los cambios en verde y rojo, y las preguntas de permiso.
 * Por dentro usa Claude Code, OpenCode o Codex encerrados en la carpeta de la app (packages/puzel/src/chat.ts).
 */
import { Fragment, useEffect, useMemo, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent, type ReactNode } from 'react'
import * as L from '@/components/icons'
import { CodeView } from '@/components/CodeView'
import { ElegirModelo } from '@/components/ElegirModelo'
import { Selector } from '@/components/Selector'
import { Button, Dialog } from '@/components/ui'
import { cn } from '@/lib/cn'
import { chat, sigueEnTerminal, terminoAhora, tituloDeChat, useConversacion, useListaChat, type AdjuntoChat, type EventoChat, type FinVisto, type Permisos, type Programa } from '@/lib/chat'
import { textoDe } from '@/lib/taller'
import { EVENTO as EVENTO_BORRADOR, tomarBorrador } from '@/lib/borrador-chat'
import { t as tr, useT, locale } from '@/lib/idioma'
import { arrobaEn, ID_LISTA, ListaArchivos, ponMencion, type Arroba } from './chat/Mencion'
import { Ficha, partes } from './chat/Ficha'
import { miniatura } from './chat/miniatura'

type Ev<T extends EventoChat['tipo']> = Extract<EventoChat, { tipo: T }>
export interface ChatProps {
  app: string
  /** el archivo abierto en «Archivos», para adjuntarlo con un clic */
  archivoActual?: string | null
  /** renglones marcados en el editor */
  renglones?: { ruta: string; desde: number; hasta: number; texto: string } | null
  onVerEnArchivos?: (archivo: string) => void
  /** si no se da, se deshace aquí mismo (vuelve el archivo a como estaba, si nadie lo tocó después) */
  onDeshacer?: (x: { conversacion: string; cambio: string; archivo: string }) => void | Promise<void>
  onAbrirEnTerminal?: (x: { agente: string; modelo: string; sesion: string; conversacion: string }) => void
  /** esconde el panel del chat (lo que se conversó no se pierde) */
  onCerrar?: () => void
  /** al terminar cada respuesta, con los archivos que cambiaron (para refrescar las pestañas) */
  onCambios?: (archivos: string[]) => void
  className?: string
}

/** una imagen que se puede ver en chico */
const conMini = (a: AdjuntoChat): a is Extract<AdjuntoChat, { tipo: 'imagen' }> & { mini: string } => a.tipo === 'imagen' && !!a.mini
const PERMISOS: { id: Permisos; titulo: string }[] = [
  { id: 'cambios', get titulo() { return tr('pantalla-chat.chat.permisos.commandos') } },
  { id: 'preguntar', get titulo() { return tr('pantalla-chat.chat.permisos.cambios') } },
  { id: 'todo', get titulo() { return tr('pantalla-chat.chat.permisos.nada') } },
]
const plata = (d: number) => (d <= 0 ? tr('pantalla-chat.chat.gratis') : d < 0.01 ? tr('pantalla-chat.chat.menos_centavo') : d < 1 ? tr('pantalla-chat.chat.centavos', { n: Math.round(d * 100) }) : tr('pantalla-chat.chat.dolares', { n: d.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }))
const clave = (app: string) => `puzel-chat-${app}`
const leerUltima = (app: string) => {
  try {
    return localStorage.getItem(clave(app))
  } catch {
    return null
  }
}
const guardarUltima = (app: string, id: string | null) => {
  try {
    if (id) localStorage.setItem(clave(app), id)
    else localStorage.removeItem(clave(app))
  } catch {}
}

export function Chat({ app, archivoActual, renglones, onVerEnArchivos, onDeshacer, onAbrirEnTerminal, onCambios, onCerrar, className }: ChatProps) {
  const t = useT()
  const { l, error: errorLista, cargar } = useListaChat(app)
  const [conv, setConv] = useState<string | null>(() => leerUltima(app))
  const { c, error: errorConv } = useConversacion(app, conv)
  const [elegido, setElegido] = useState('')
  const [permisos, setPermisos] = useState<Permisos>('cambios')
  const [texto, setTexto] = useState('')
  const [adjuntos, setAdjuntos] = useState<AdjuntoChat[]>([])
  const ultimos = useRef(adjuntos)
  ultimos.current = adjuntos
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [verLista, setVerLista] = useState(false)
  const [arroba, setArroba] = useState<Arroba | null>(null)
  const [grande, setGrande] = useState<{ nombre: string; src: string } | null>(null)
  const [encima, setEncima] = useState(false)
  const [marcada, setMarcada] = useState<string>()
  const [cargando, setCargando] = useState(0)
  const cuadro = useRef<HTMLTextAreaElement>(null)
  const teclas = useRef<((e: KeyboardEvent) => boolean) | null>(null)
  const abajo = useRef<HTMLDivElement>(null)
  const caja = useRef<HTMLDivElement>(null)
  const pegado = useRef(true)
  const altura = useRef(0)
  // la recién creada todavía no sale en la lista: no se toma por borrada
  const creadas = useRef(new Set<string>())

  useEffect(() => setConv(leerUltima(app)), [app])
  // un primer mensaje que dejó otra página: se escribe en la caja y no se envía solo
  useEffect(() => {
    const tomar = () => {
      const b = tomarBorrador(app)
      if (b) setTexto(b)
    }
    tomar()
    const f = (e: Event) => (e as CustomEvent<string>).detail === app && tomar()
    window.addEventListener(EVENTO_BORRADOR, f)
    return () => window.removeEventListener(EVENTO_BORRADOR, f)
  }, [app])
  // la conversación guardada ya no existe: se parte con una nueva
  useEffect(() => {
    if (l && conv && !creadas.current.has(conv) && !l.conversaciones.some((x) => x.id === conv)) (setConv(null), guardarUltima(app, null))
  }, [l, conv, app])
  useEffect(() => {
    if (c) (setElegido(`${c.agente}|${c.modelo}`), setPermisos(c.permisos))
  }, [c?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // si la IA de este computador que usaba ya no está, no se cambia sola por una de internet: la elige la persona
  const programa: Programa | undefined = l?.programas.find((p) => `${p.agente}|${p.modelo}` === elegido) ?? (elegido.includes('|local/') ? undefined : l?.programas[0])

  // al terminar una respuesta: la lista se ordena de nuevo y las pestañas se refrescan
  const ultimoFin = c?.eventos.findLast((e) => e.tipo === 'fin') as Ev<'fin'> | undefined
  const finVisto = useRef<FinVisto | null>(null)
  useEffect(() => {
    if (!c) return
    const ahora = { conv: c.id, n: ultimoFin?.n ?? 0 }
    const termino = terminoAhora(finVisto.current, ahora)
    finVisto.current = ahora
    if (!termino) return
    cargar()
    if (ultimoFin?.archivos.length) onCambios?.(ultimoFin.archivos)
  }, [c?.id, ultimoFin, cargar, onCambios]) // eslint-disable-line react-hooks/exhaustive-deps
  // otra conversación de esta app sigue trabajando: aquí no llega cuando termina, así que se pregunta hasta que se pueda escribir
  const otra = !!l?.trabajando && l.trabajando !== conv
  useEffect(() => {
    if (!otra) return
    const r = setInterval(cargar, 2000)
    return () => clearInterval(r)
  }, [otra, cargar])

  // se baja solo mientras la persona esté mirando lo último
  // al adjuntar, el pie crece y la conversación se achica; al abrirla, el texto termina de acomodarse: lo último que se leía sigue a la vista
  useEffect(() => {
    const d = caja.current
    if (!d) return
    const o = new ResizeObserver(() => {
      if (pegado.current) d.scrollTop = d.scrollHeight
    })
    o.observe(d)
    if (d.firstElementChild) o.observe(d.firstElementChild)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    if (pegado.current) abajo.current?.scrollIntoView({ block: 'end' })
  }, [c?.eventos])

  const elegir = (id: string | null) => {
    setConv(id)
    guardarUltima(app, id)
    setVerLista(false)
    setError('')
  }
  const enviar = async () => {
    const t = texto.trim()
    if ((!t && !adjuntos.length) || enviando || cargando || !programa) return
    setEnviando(true)
    setError('')
    try {
      let id = conv
      if (!id) {
        id = (await chat.nueva(app, { agente: programa.agente, modelo: programa.modelo, permisos })).id
        creadas.current.add(id)
        elegir(id)
      }
      await chat.enviar(app, id, { texto: t, adjuntos, agente: programa.agente, modelo: programa.modelo, permisos })
      setTexto('')
      setAdjuntos([])
      pegado.current = true
      cargar()
    } catch (e) {
      setError(textoDe(e))
    } finally {
      setEnviando(false)
    }
  }
  // lo mismo que revisa el motor, dicho antes de enviar: 8 adjuntos, y que todo quepa en un pedido
  const agregar = (...nuevos: AdjuntoChat[]) => {
    const xs = [...ultimos.current]
    for (const a of nuevos) {
      if (xs.some((x) => JSON.stringify(x) === JSON.stringify(a))) continue
      if (xs.length >= 8 || [...xs, a].reduce((n, x) => n + (x.tipo === 'imagen' ? x.datos.length : 0), 0) > 26_000_000) {
        setError(t('pantalla-chat.chat.muchos_adjuntos'))
        break
      }
      xs.push(a)
    }
    ultimos.current = xs
    setAdjuntos(xs)
  }
  const imagenes = async (fs: FileList | File[]) => {
    const todas = Array.from(fs).filter((f) => /^image\/(png|jpeg|webp|gif)$/.test(f.type))
    const buenas = todas.filter((f) => f.size <= 5_000_000)
    if (buenas.length < todas.length) setError(t('pantalla-chat.chat.imagen_grande'))
    if (!buenas.length) return
    // juntas y en el orden en que se eligieron; mientras cargan no se envía
    setCargando((n) => n + 1)
    try {
      const xs = await Promise.all(buenas.map(async (f): Promise<AdjuntoChat> => {
        const entera = await new Promise<string>((ok, no) => {
          const r = new FileReader()
          r.onload = () => ok(String(r.result))
          r.onerror = () => no(r.error)
          r.readAsDataURL(f)
        })
        const mini = await miniatura(entera)
        return { tipo: 'imagen', nombre: f.name || t('pantalla-chat.chat.imagen_pegada'), mime: f.type, datos: entera.split(',')[1] ?? '', ...(mini ? { mini } : {}) }
      }))
      agregar(...xs)
    } catch (e) {
      setError(textoDe(e))
    } finally {
      setCargando((n) => n - 1)
    }
  }
  const alPegar = (e: ClipboardEvent) => {
    const fs = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith('image/'))
    if (fs.length) (e.preventDefault(), void imagenes(fs))
  }
  // arrastrar una imagen hasta el chat
  const alSoltar = (e: DragEvent) => {
    setEncima(false)
    setError('')
    // una carpeta sigue de largo: soltarla en Puzel la abre
    if (!e.dataTransfer.types.includes('Files') || e.dataTransfer.items[0]?.webkitGetAsEntry()?.isDirectory) return
    e.preventDefault()
    e.stopPropagation()
    const fs = Array.from(e.dataTransfer.files)
    if (fs.some((f) => !/^image\/(png|jpeg|webp|gif)$/.test(f.type))) setError(t('pantalla-chat.chat.solo_imagenes'))
    void imagenes(fs)
  }
  const mirarArroba = () => {
    const c = cuadro.current
    setArroba(c && c.selectionStart === c.selectionEnd ? arrobaEn(c.value, c.selectionStart) : null)
  }
  const dejarCursor = (en: number) =>
    requestAnimationFrame(() => {
      cuadro.current?.focus()
      cuadro.current?.setSelectionRange(en, en)
      mirarArroba()
    })
  const mencionar = (ruta: string) => {
    if (!arroba) return
    const r = ponMencion(texto, arroba, ruta)
    setTexto(r.texto)
    setArroba(null)
    agregar({ tipo: 'archivo', ruta })
    dejarCursor(r.cursor)
  }
  const ponerArroba = () => {
    const en = cuadro.current?.selectionStart ?? texto.length
    const antes = texto.slice(0, en)
    const pon = `${antes && !/\s$/.test(antes) ? ' ' : ''}@`
    setTexto(antes + pon + texto.slice(en))
    dejarCursor(en + pon.length)
  }
  const deshacer = async (x: Ev<'cambio'>) => {
    if (!conv) return
    try {
      if (onDeshacer) await onDeshacer({ conversacion: conv, cambio: x.id, archivo: x.archivo })
      else {
        await chat.deshacer(app, conv, x.id)
        onCambios?.([x.archivo])
      }
    } catch (e) {
      setError(textoDe(e))
    }
  }
  const responder = (id: string, si: boolean) => conv && void chat.permiso(app, conv, id, si).catch((e) => setError(textoDe(e)))
  const trabajando = !!c?.trabajando

  const yaEsta = adjuntos.some((a) => a.tipo === 'archivo' && a.ruta === archivoActual)
  const ofrece = (!!archivoActual && !yaEsta) || !!renglones
  const rutas = adjuntos.map((a) => (a.tipo === 'imagen' ? a.nombre : a.ruta))
  return (
    <section aria-label={t('pantalla-chat.chat.aria')} className={cn('flex h-full min-h-0 min-w-0 flex-col bg-fondo text-sm', encima && 'ring-2 ring-ring ring-inset', className)} onDragOver={(e) => e.dataTransfer.types.includes('Files') && (e.preventDefault(), e.stopPropagation(), setEncima(true))} onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setEncima(false)} onDrop={alSoltar}>
      <header className="flex items-center gap-1 bg-card px-2 py-1.5">
        <div className="relative min-w-0 flex-1">
          <button type="button" className="flex w-full min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-left hover:bg-accent" aria-expanded={verLista} onClick={() => setVerLista((v) => !v)}>
            <L.History className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="truncate font-medium">{c ? tituloDeChat(c.titulo) : t('pantalla-chat.chat.conversacion_nueva')}</span>
            <L.ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          </button>
          {verLista && (
            <div className="absolute top-full left-0 z-20 mt-1 max-h-80 w-72 overflow-auto rounded-lg bg-popover p-1 shadow-[0_8px_28px_rgb(0_0_0/0.3)]" role="menu">
              {!l?.conversaciones.length && <p className="px-3 py-2 text-muted-foreground">{t('pantalla-chat.chat.sin_conversaciones')}</p>}
              {l?.conversaciones.map((x) => (
                <div key={x.id} className={cn('group flex items-center rounded-md', x.id === conv && 'bg-accent')}>
                  <button type="button" role="menuitem" className="min-w-0 flex-1 px-3 py-2 text-left" onClick={() => elegir(x.id)}>
                    <span className="block truncate">{tituloDeChat(x.titulo)}</span>
                    <span className="block text-xs text-muted-foreground">{new Date(x.cambiado).toLocaleString(locale(), { dateStyle: 'short', timeStyle: 'short' })}{l.trabajando === x.id ? t('pantalla-chat.chat.respondiendo') : ''}</span>
                  </button>
                  <button
                    type="button"
                    className="mr-1 rounded p-1.5 text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-background focus-visible:opacity-100"
                    aria-label={t('pantalla-chat.chat.borrar', { titulo: tituloDeChat(x.titulo) })}
                    onClick={() => void chat.borrar(app, x.id).then(() => (x.id === conv && elegir(null), cargar()), (e) => setError(textoDe(e)))}
                  >
                    <L.Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <Button variant="ghost" size="icon-sm" title={t('pantalla-chat.chat.nueva_conversacion')} aria-label={t('pantalla-chat.chat.nueva_conversacion')} onClick={() => elegir(null)}>
          <L.Plus className="size-4" />
        </Button>
        {onAbrirEnTerminal && sigueEnTerminal(c?.agente ?? programa?.agente, c?.modelo ?? programa?.modelo) && (
          <Button variant="ghost" size="icon-sm" title={t('pantalla-chat.chat.abrir_terminal')} aria-label={t('pantalla-chat.chat.abrir_terminal')} disabled={!c?.sesion} onClick={() => c && onAbrirEnTerminal({ agente: c.agente, modelo: c.modelo, sesion: c.sesion, conversacion: c.id })}>
            <L.Terminal className="size-4" />
          </Button>
        )}
        {onCerrar && (
          <Button variant="ghost" size="icon-sm" title={t('pantalla-chat.chat.esconder_titulo')} aria-label={t('pantalla-chat.chat.esconder')} onClick={onCerrar}>
            <L.X className="size-4" />
          </Button>
        )}
      </header>

      <div
        ref={caja}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
        onScroll={(e) => {
          const d = e.currentTarget
          // solo se suelta si la persona sube: que el texto crezca o el pie empuje no cuenta
          if (d.scrollHeight - d.scrollTop - d.clientHeight < 60) pegado.current = true
          else if (d.scrollTop < altura.current - 1) pegado.current = false
          altura.current = d.scrollTop
        }}
      >
        <div>
        {!c?.eventos.length && (
          <div className="mt-10 px-4 text-center text-muted-foreground">
            <L.Sparkles className="mx-auto mb-3 size-6" aria-hidden />
            <p className="font-medium text-foreground">{t('pantalla-chat.chat.pide')}</p>
            <p className="mt-1">{t('pantalla-chat.chat.ejemplo')}</p>
          </div>
        )}
        {c && <Mensajes eventos={c.eventos} trabajando={trabajando} onVer={onVerEnArchivos} onDeshacer={deshacer} onResponder={responder} onAgrandar={setGrande} />}
        <div ref={abajo} />
        </div>
      </div>

      <div className="bg-card p-2">
        {(error || errorConv || errorLista) && (
          <p role="alert" className="mb-2 rounded-md bg-red-500/10 px-3 py-2 text-red-700 dark:text-red-300">
            {error || errorConv || errorLista}
          </p>
        )}
        {otra && <p className="mb-2 px-1 text-muted-foreground">{t('pantalla-chat.chat.otra_respondiendo')}</p>}
        {(adjuntos.length > 0 || archivoActual || renglones) && (
          // las imágenes arriba y los archivos juntos abajo
          <div className="mb-2 max-h-40 space-y-1.5 overflow-y-auto">
            {adjuntos.some(conMini) && (
              <div className="flex flex-wrap gap-1.5">
                {adjuntos.map((a, i) => conMini(a) && (
                  <span key={i} className="relative">
                    <button type="button" title={a.nombre} aria-label={t('pantalla-chat.chat.ver_imagen', { nombre: a.nombre })} onClick={() => setGrande({ nombre: a.nombre, src: `data:${a.mime};base64,${a.datos}` })} className="block size-16 cursor-zoom-in overflow-hidden rounded-md bg-[var(--boton-gris)]">
                      <img src={a.mini} alt="" draggable={false} className="size-full object-cover" />
                    </button>
                    <button type="button" className="absolute top-0.5 right-0.5 rounded bg-black/70 p-0.5 text-white hover:bg-black" aria-label={t('pantalla-chat.chat.quitar_adjunto')} onClick={() => setAdjuntos((xs) => xs.filter((_, k) => k !== i))}>
                      <L.X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            {(adjuntos.some((a) => !conMini(a)) || ofrece) && (
              <div className="flex flex-wrap gap-1.5">
                {adjuntos.map((a, i) => !conMini(a) && (
                  <Ficha key={i} ruta={a.tipo === 'imagen' ? a.nombre : a.ruta} todas={rutas} imagen={a.tipo === 'imagen'} extra={a.tipo === 'renglones' ? t('pantalla-chat.chat.renglones_adjunto', { desde: a.desde, hasta: a.hasta }) : undefined}>
                    <button type="button" className="rounded p-0.5 hover:bg-[var(--boton-gris-encima)]" aria-label={t('pantalla-chat.chat.quitar_adjunto')} onClick={() => setAdjuntos((xs) => xs.filter((_, k) => k !== i))}>
                      <L.X className="size-3" />
                    </button>
                  </Ficha>
                ))}
                {archivoActual && !yaEsta && (
                  <button type="button" className="inline-flex items-center gap-1 rounded-md bg-[var(--boton-gris)] h-6 px-2 text-xs text-muted-foreground hover:bg-[var(--boton-gris-encima)] hover:text-foreground" onClick={() => agregar({ tipo: 'archivo', ruta: archivoActual })}>
                    <L.Plus className="size-3" aria-hidden /> {archivoActual.split('/').pop()}
                  </button>
                )}
                {renglones && (
                  <button type="button" className="inline-flex items-center gap-1 rounded-md bg-[var(--boton-gris)] h-6 px-2 text-xs text-muted-foreground hover:bg-[var(--boton-gris-encima)] hover:text-foreground" onClick={() => agregar({ tipo: 'renglones', ...renglones })}>
                    <L.Plus className="size-3" aria-hidden /> {t('pantalla-chat.chat.renglones', { desde: renglones.desde, hasta: renglones.hasta })}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        <div className="relative rounded-lg bg-[var(--campo)] focus-within:ring-2 focus-within:ring-ring">
          {arroba && <ListaArchivos app={app} busca={arroba.busca} actual={archivoActual} alElegir={mencionar} alCerrar={() => setArroba(null)} alMarcar={setMarcada} teclas={teclas} />}
          <label htmlFor={`chat-${app}`} className="sr-only">
            {t('pantalla-chat.chat.escribele')}
          </label>
          <textarea
            ref={cuadro}
            id={`chat-${app}`}
            rows={3}
            className="block max-h-60 w-full resize-none bg-transparent px-3 py-2 outline-none placeholder:text-muted-foreground"
            placeholder={trabajando ? t('pantalla-chat.chat.espera') : t('pantalla-chat.chat.placeholder')}
            value={texto}
            onChange={(e) => (setTexto(e.target.value), mirarArroba())}
            onClick={mirarArroba}
            onKeyUp={(e) => ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) && mirarArroba()}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={!!arroba}
            aria-controls={arroba ? ID_LISTA : undefined}
            aria-activedescendant={arroba ? marcada : undefined}
            onBlur={() => setArroba(null)}
            onPaste={alPegar}
            onKeyDown={(e) => {
              if (!e.nativeEvent.isComposing && teclas.current?.(e)) return e.preventDefault()
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) (e.preventDefault(), void enviar())
            }}
          />
          <div className="flex flex-wrap items-center gap-1 px-1.5 pb-1.5">
            <label className="relative cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-[var(--boton-gris)] hover:text-foreground" title={t('pantalla-chat.chat.adjuntar_imagen')}>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="sr-only" onChange={(e) => (e.target.files && void imagenes([...e.target.files]), (e.target.value = ''))} />
              <L.ImagePlus className="size-4" aria-hidden />
              <span className="sr-only">{t('pantalla-chat.chat.adjuntar_imagen')}</span>
            </label>
            <button type="button" title={t('pantalla-chat.chat.mencionar')} aria-label={t('pantalla-chat.chat.mencionar')} onMouseDown={(e) => e.preventDefault()} onClick={ponerArroba} className="cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-[var(--boton-gris)] hover:text-foreground">
              <L.AtSign className="size-4" aria-hidden />
            </button>
            <ElegirModelo chico etiqueta={t('pantalla-chat.chat.que_ia')} opciones={l?.programas ?? []} valor={programa?.modelo ?? elegido.split('|')[1] ?? ''} alElegir={(p) => setElegido(`${p.agente}|${p.modelo}`)} disabled={trabajando} />
            <Selector tamano="compacto" etiqueta={t('pantalla-chat.chat.cuando_permiso')} className="max-w-48" anchoMenu={220} valor={permisos} onCambio={(v) => setPermisos(v as Permisos)} opciones={PERMISOS.map((p) => ({ valor: p.id, texto: p.titulo }))} disabled={trabajando} />
            <span className="flex-1" />
            {trabajando ? (
              <Button size="sm" variant="secondary" onClick={() => conv && void chat.detener(app, conv).catch((e) => setError(textoDe(e)))}>
                <L.Square className="size-3.5" aria-hidden /> {t('pantalla-chat.chat.detener')}
              </Button>
            ) : (
              <Button size="sm" variant="primary" disabled={enviando || !!cargando || otra || !programa || (!texto.trim() && !adjuntos.length)} onClick={() => void enviar()}>
                <L.Send className="size-3.5" aria-hidden /> {t('pantalla-chat.chat.enviar')}
              </Button>
            )}
          </div>
        </div>
        {l && !programa && elegido && <p role="status" className="mt-1.5 px-1 text-xs text-muted-foreground">{t('ia-local.chat.falta')}</p>}
        {programa && <p className="mt-1.5 px-1 text-xs text-muted-foreground">{programa.queEs}{c && c.costo > 0 ? ` ${t('pantalla-chat.chat.en_esta_conversacion', { costo: plata(c.costo) })}` : ''}</p>}
      </div>
      <Dialog open={!!grande} onClose={() => setGrande(null)} title={grande?.nombre ?? ''} className="max-w-4xl">
        <div className="px-6 pb-6">{grande && <img src={grande.src} alt={grande.nombre} className="mx-auto max-h-[70vh] max-w-full rounded-md object-contain" />}</div>
      </Dialog>
    </section>
  )
}

/** Los mensajes, de a turnos: lo tuyo a la derecha y lo de la IA a la izquierda, con sus pasos plegados. */
function Mensajes({ eventos, trabajando, onVer, onDeshacer, onResponder, onAgrandar }: { onAgrandar: (x: { nombre: string; src: string }) => void; eventos: EventoChat[]; trabajando: boolean; onVer?: (a: string) => void; onDeshacer: (c: Ev<'cambio'>) => void; onResponder: (id: string, si: boolean) => void }) {
  const t = useT()
  // los pasos seguidos van juntos, en una sola lista que se abre
  const grupos = useMemo(() => {
    const g: (EventoChat | Ev<'paso'>[])[] = []
    for (const e of eventos) {
      const ult = g.at(-1)
      if (e.tipo === 'paso' && Array.isArray(ult)) ult.push(e)
      else g.push(e.tipo === 'paso' ? [e] : e)
    }
    return g
  }, [eventos])
  const ultimoTurno = eventos.at(-1)?.turno
  return (
    <div className="space-y-3">
      {grupos.map((g, i) => {
        if (Array.isArray(g)) return <Pasos key={`p${g[0]!.n}`} pasos={g} enCurso={trabajando && i === grupos.length - 1} />
        const e = g
        if (e.tipo === 'usuario')
          return (
            <div key={e.n} className="flex justify-end">
              <div className="max-w-[85%] rounded-lg bg-card px-3.5 py-2">
                <p className="break-words whitespace-pre-wrap">{e.texto}</p>
                {e.adjuntos.some((a) => a.mini) && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {e.adjuntos.map((a, i) => a.mini && (
                      <button key={i} type="button" title={a.nombre} aria-label={t('pantalla-chat.chat.ver_imagen', { nombre: a.nombre })} onClick={() => onAgrandar({ nombre: a.nombre, src: a.mini! })} className="block size-16 cursor-zoom-in overflow-hidden rounded-md bg-[var(--boton-gris)]">
                        <img src={a.mini} alt="" draggable={false} className="size-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
                {e.adjuntos.some((a) => !a.mini) && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {e.adjuntos.map((a, i) => {
                      if (a.mini) return null
                      const x = partes(a.nombre)
                      return <Ficha key={i} ruta={x.ruta} todas={e.adjuntos.map((y) => partes(y.nombre).ruta)} imagen={a.tipo === 'imagen'} extra={x.hasta ? t('pantalla-chat.chat.renglones_adjunto', { desde: x.desde!, hasta: x.hasta }) : undefined} />
                    })}
                  </div>
                )}
              </div>
            </div>
          )
        if (e.tipo === 'texto') return <Markdown key={`${e.turno}-${e.id}`} texto={e.texto} />
        if (e.tipo === 'cambio') return <TarjetaCambio key={`${e.turno}-${e.id}`} c={e} onVer={onVer} onDeshacer={onDeshacer} />
        if (e.tipo === 'permiso') return <TarjetaPermiso key={`${e.turno}-${e.id}`} p={e} onResponder={onResponder} />
        if (e.tipo === 'error')
          return (
            <p key={e.n} role="alert" className="flex gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-red-700 dark:text-red-300">
              <L.AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              {e.texto}
            </p>
          )
        return e.tipo === 'fin' ? <Resumen key={e.n} f={e} fallo={eventos.some((x) => x.tipo === 'error' && x.turno === e.turno)} /> : null
      })}
      {trabajando && eventos.at(-1)?.turno === ultimoTurno && eventos.at(-1)?.tipo !== 'permiso' && (
        <p className="flex items-center gap-2 text-muted-foreground" role="status">
          <L.Loader2 className="size-4 animate-spin" aria-hidden /> {t('pantalla-chat.chat.trabajando')}
        </p>
      )}
    </div>
  )
}

function Pasos({ pasos, enCurso }: { pasos: Ev<'paso'>[]; enCurso: boolean }) {
  const t = useT()
  const [abierto, setAbierto] = useState(false)
  const ultimo = pasos.at(-1)!
  return (
    <div className="rounded-lg bg-card">
      <button type="button" className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-muted-foreground hover:text-foreground" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>
        <L.ChevronRight className={cn('size-3.5 shrink-0 transition-transform', abierto && 'rotate-90')} aria-hidden />
        {enCurso && ultimo.estado === 'andando' ? <L.Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden /> : null}
        <span className="truncate">{abierto ? t('pantalla-chat.chat.pasos', { n: pasos.length }) : ultimo.frase}</span>
        {!abierto && pasos.length > 1 && <span className="ml-auto shrink-0 text-xs">+{pasos.length - 1}</span>}
      </button>
      {abierto && (
        <ol className="space-y-1 px-3 pt-1 pb-2">
          {pasos.map((p) => (
            <Paso key={p.id} p={p} />
          ))}
        </ol>
      )}
    </div>
  )
}
function Paso({ p }: { p: Ev<'paso'> }) {
  const t = useT()
  const [ver, setVer] = useState(false)
  return (
    <li>
      <button type="button" className="flex w-full items-center gap-2 text-left disabled:cursor-default" disabled={!p.detalle} onClick={() => setVer((v) => !v)}>
        {p.estado === 'andando' ? <L.Loader2 className="size-3.5 shrink-0 animate-spin text-muted-foreground" aria-hidden /> : p.estado === 'fallo' ? <L.X className="size-3.5 shrink-0 text-red-600 dark:text-red-400" aria-label={t('pantalla-chat.chat.no_resulto')} /> : <L.Check className="size-3.5 shrink-0 text-green-700 dark:text-green-400" aria-label={t('pantalla-chat.comun.listo')} />}
        <span className="min-w-0 truncate font-mono text-xs">{p.frase}</span>
      </button>
      {ver && p.detalle && <pre className="mt-1 ml-5 max-h-48 overflow-auto rounded bg-background p-2 text-xs whitespace-pre-wrap text-muted-foreground">{p.detalle}</pre>}
    </li>
  )
}

function Diff({ diff }: { diff: string }) {
  return (
    <pre className="max-h-72 overflow-auto bg-background py-1 font-mono text-xs leading-relaxed">
      {diff.split('\n').map((l, i) => (
        <div key={i} className={cn('px-3 whitespace-pre', l.startsWith('+') ? 'bg-green-500/15 text-green-800 dark:text-green-300' : l.startsWith('-') ? 'bg-red-500/15 text-red-800 dark:text-red-300' : l.startsWith('@@') ? 'text-sky-700 dark:text-sky-400/80' : 'text-muted-foreground')}>
          {l || ' '}
        </div>
      ))}
    </pre>
  )
}
function TarjetaCambio({ c, onVer, onDeshacer }: { c: Ev<'cambio'>; onVer?: (a: string) => void; onDeshacer: (c: Ev<'cambio'>) => void }) {
  const t = useT()
  const [abierto, setAbierto] = useState(true)
  return (
    <div className={cn('overflow-hidden rounded-lg bg-card', c.deshecho && 'opacity-60')}>
      <div className="flex items-center gap-2 px-3 py-1.5">
        <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>
          <L.FileCode2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate font-mono text-xs">{c.archivo}</span>
          {c.nuevo && <span className="shrink-0 rounded bg-green-500/15 px-1.5 text-xs text-green-800 dark:text-green-300">{t('pantalla-chat.chat.nuevo')}</span>}
          {c.deshecho && <span className="shrink-0 text-xs text-muted-foreground">{t('pantalla-chat.chat.deshecho')}</span>}
          <span className="ml-auto shrink-0 font-mono text-xs">
            <span className="text-green-700 dark:text-green-400">+{c.mas}</span> <span className="text-red-600 dark:text-red-400">−{c.menos}</span>
          </span>
        </button>
      </div>
      {abierto && (c.diff ? <Diff diff={c.diff} /> : <p className="px-3 py-2 text-xs text-muted-foreground">{t('pantalla-chat.chat.entero')}</p>)}
      <div className="flex gap-1 px-2 py-1.5">
        {onVer && (
          <Button size="xs" variant="ghost" onClick={() => onVer(c.archivo)}>
            <L.Eye className="size-3.5" aria-hidden /> {t('pantalla-chat.chat.ver_archivos')}
          </Button>
        )}
        {c.deshacible && !c.deshecho && (
          <Button size="xs" variant="ghost" onClick={() => onDeshacer(c)}>
            <L.Undo2 className="size-3.5" aria-hidden /> {t('pantalla-chat.chat.deshacer_cambio')}
          </Button>
        )}
      </div>
    </div>
  )
}
function TarjetaPermiso({ p, onResponder }: { p: Ev<'permiso'>; onResponder: (id: string, si: boolean) => void }) {
  const t = useT()
  const esDiff = /^(@@|[-+] )/m.test(p.detalle)
  return (
    <div className={cn('overflow-hidden rounded-lg', p.respuesta ? 'bg-card' : 'bg-amber-400/10')}>
      <p className="px-3 py-2 font-medium">{p.frase}</p>
      {p.detalle && (esDiff ? <Diff diff={p.detalle} /> : <pre className="max-h-40 overflow-auto bg-background px-3 py-2 font-mono text-xs whitespace-pre-wrap">{p.detalle}</pre>)}
      <div className="flex items-center gap-2 px-3 py-2">
        {p.respuesta ? (
          <span className="text-muted-foreground">{p.respuesta === 'si' ? t('pantalla-chat.chat.dio_permiso') : t('pantalla-chat.chat.dijo_no')}</span>
        ) : (
          <>
            <Button size="sm" variant="primary" onClick={() => onResponder(p.id, true)}>
              {t('pantalla-chat.chat.permitir')}
            </Button>
            <Button size="sm" onClick={() => onResponder(p.id, false)}>
              {t('pantalla-chat.comun.no')}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
/** El costo, solo si el programa lo informa: Codex usa el cupo de la cuenta y dice 0, que no es «gratis». */
function Resumen({ f, fallo }: { f: Ev<'fin'>; /** la detuvo Puzel, y arriba dice por qué: no fue la persona */ fallo: boolean }) {
  const t = useT()
  const partes = [f.detenido ? t(fallo ? 'pantalla-chat.chat.se_detuvo' : 'pantalla-chat.chat.detuviste') : t('pantalla-chat.comun.listo'), f.archivos.length ? (f.archivos.length === 1 ? t('pantalla-chat.chat.cambio_uno') : t('pantalla-chat.chat.cambios_varios', { n: f.archivos.length })) : t('pantalla-chat.chat.sin_cambios'), f.segundos < 60 ? t('pantalla-chat.chat.segundos', { n: f.segundos }) : t('pantalla-chat.chat.minutos', { n: Math.round(f.segundos / 60) }), ...(f.costo > 0 ? [plata(f.costo)] : [])]
  return (
    <p className="flex items-center gap-2 pt-1 text-xs text-muted-foreground" title={f.archivos.join('\n')}>
      {!(f.detenido && fallo) && <L.Check className="size-3.5" aria-hidden />}
      {partes.join(' · ')}
    </p>
  )
}

// ---------- markdown sencillo, sin HTML de la IA ----------

const LENGUAJE: Record<string, 'tsx' | 'css' | 'json' | 'bash'> = { css: 'css', json: 'json', bash: 'bash', sh: 'bash', shell: 'bash', console: 'bash' }
/** A qué sitio va de verdad un enlace, si su texto no lo dice: lo escribe la IA, y puede venir de un correo tramposo. */
export function aDonde(texto: string, url: string): string {
  try {
    const sitio = new URL(url).host
    return texto.trim() === url || texto.trim().replace(/^https?:\/\//, '').replace(/\/$/, '') === sitio ? '' : ` (${sitio})`
  } catch {
    return ''
  }
}
function enLinea(t: string): ReactNode[] {
  return t.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\s]+\))/g).map((p, i) => {
    if (/^`[^`]+`$/.test(p)) return <code key={i} className="rounded bg-background px-1 py-0.5 font-mono text-[0.85em]">{p.slice(1, -1)}</code>
    if (/^\*\*[^*]+\*\*$/.test(p)) return <strong key={i}>{p.slice(2, -2)}</strong>
    const m = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(p)
    // un enlace a un archivo de la app (así los nombra Codex): se muestra el nombre
    const local = m ? null : /^\[([^\]]+)\]\([^)\s]+\)$/.exec(p)
    if (local) return <code key={i} className="rounded bg-background px-1 py-0.5 font-mono text-[0.85em]">{local[1]}</code>
    if (m) return <a key={i} href={m[2]} target="_blank" rel="noreferrer noopener" className="text-enlace underline" title={m[2]}>{m[1]}{aDonde(m[1]!, m[2]!)}</a>
    return <Fragment key={i}>{p}</Fragment>
  })
}
export function Markdown({ texto }: { texto: string }) {
  const bloques: ReactNode[] = []
  const ls = texto.split('\n')
  for (let i = 0; i < ls.length; ) {
    const l = ls[i]!
    const cerco = /^```\s*([\w-]*)/.exec(l)
    if (cerco) {
      const cod: string[] = []
      for (i++; i < ls.length && !/^```/.test(ls[i]!); i++) cod.push(ls[i]!)
      i++
      bloques.push(<CodeView key={bloques.length} code={cod.join('\n')} lang={LENGUAJE[cerco[1]!.toLowerCase()] ?? 'tsx'} maxHeight={360} className="my-1" />)
      continue
    }
    const tit = /^(#{1,4})\s+(.*)/.exec(l)
    if (tit) {
      bloques.push(<p key={bloques.length} className="font-semibold">{enLinea(tit[2]!)}</p>)
      i++
      continue
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const items: string[] = []
      const numerada = /^\s*\d+\./.test(l)
      for (; i < ls.length && /^\s*([-*]|\d+\.)\s+/.test(ls[i]!); i++) items.push(ls[i]!.replace(/^\s*([-*]|\d+\.)\s+/, ''))
      const Lista = numerada ? 'ol' : 'ul'
      bloques.push(
        <Lista key={bloques.length} className={cn('space-y-0.5 pl-5', numerada ? 'list-decimal' : 'list-disc')}>
          {items.map((x, k) => (
            <li key={k}>{enLinea(x)}</li>
          ))}
        </Lista>,
      )
      continue
    }
    if (!l.trim()) {
      i++
      continue
    }
    const par: string[] = []
    for (; i < ls.length && ls[i]!.trim() && !/^(```|#{1,4}\s|\s*([-*]|\d+\.)\s+)/.test(ls[i]!); i++) par.push(ls[i]!)
    bloques.push(
      <p key={bloques.length} className="break-words whitespace-pre-wrap">
        {enLinea(par.join('\n'))}
      </p>,
    )
  }
  return <div className="space-y-2 leading-relaxed">{bloques}</div>
}
