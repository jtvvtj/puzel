/** Un archivo de la app: se escribe directo y Ctrl+S lo guarda. Los renglones nuevos van marcados, y si alguien lo cambia afuera, se nota. */
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import CodeMirror, { Decoration, EditorView, StateEffect, StateField, type DecorationSet, type Extension, type Text } from '@uiw/react-codemirror'
import { css } from '@codemirror/lang-css'
import { html } from '@codemirror/lang-html'
import { javascript } from '@codemirror/lang-javascript'
import { HighlightStyle, foldGutter, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import { Button, toast } from '@/components/ui'
import { Espera } from '@/components/piezas-ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { useTheme } from '@/lib/theme'
import { pedir, textoDe, useMia } from '@/lib/taller'
import { IR } from '@/lib/notas'
import { Cuidado } from './documentos/Cuidado'
import { VisorDiferencias } from './scm/EditorDiferencias'
import { configMargen, margenGit, ponerBases } from './margen-git'
import { aBloque, type Bases, type Mapeo } from './scm/quick-diff'
import { SCM_CAMBIO, alCambiarScm, avisarScm } from './scm/evento'

// cada visor (y lo que trae para leer su formato) se baja recién al abrir un archivo de esos
const Md = lazy(() => import('./documentos/Md'))
const Pdf = lazy(() => import('./documentos/Pdf'))
const Tabla = lazy(() => import('./documentos/Tabla'))
const Word = lazy(() => import('./documentos/Word'))

/** Con un «for»: Uint8Array.from tarda un segundo con 20 MB. */
function enBytes(base64: string) {
  const s = atob(base64)
  const b = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i)
  return b
}

interface Abierto { texto: string; huella: string; nuevos: [number, number][]; soloLectura: boolean; binario?: boolean; imagen?: string; documento?: string }
type Guardado = { estado: 'guardando' } | { estado: 'bien' } | { estado: 'mal' | 'error'; texto: string } | null

const marca = Decoration.line({ class: 'puzel-nuevo' })
const ponerNuevos = StateEffect.define<[number, number][]>()
const lineas = (ns: [number, number][], doc: Text) => Decoration.set(ns.flatMap(([d, n]) => Array.from({ length: n }, (_, i) => d + i)).filter((l) => l >= 1 && l <= doc.lines).map((l) => marca.range(doc.line(l).from)))
/** Las marcas siguen a su renglón mientras se escribe encima. */
const nuevosCampo = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    let d = deco.map(tr.changes)
    for (const e of tr.effects) if (e.is(ponerNuevos)) d = lineas(e.value, tr.state.doc)
    return d
  },
  provide: (f) => EditorView.decorations.from(f),
})
export const tema = EditorView.theme({
  '&': { backgroundColor: 'transparent', height: '100%', fontSize: '14px' },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: 'var(--tenue)' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.65' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--foreground) 4%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--foreground)' },
  '.puzel-nuevo': { backgroundColor: 'color-mix(in srgb, var(--ring) 22%, transparent)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-cursor': { borderLeftColor: 'var(--foreground)' },
})
export const colores = (oscuro: boolean) => {
  const [clave, texto, dato, gris] = oscuro ? ['#62b4d8', '#e8be74', '#a6d5e9', '#85898c'] : ['#1f6a8c', '#805300', '#2b5d73', '#667177']
  return syntaxHighlighting(HighlightStyle.define([
    { tag: [t.keyword, t.modifier, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword], color: clave },
    { tag: [t.string, t.special(t.string), t.regexp], color: texto },
    { tag: [t.number, t.bool, t.null, t.atom, t.attributeName, t.propertyName], color: dato },
    { tag: [t.comment, t.meta], color: gris },
    { tag: [t.tagName, t.typeName, t.className], color: 'var(--foreground)', fontWeight: '500' },
  ]))
}
export const lenguaje = (r: string): Extension[] => (/\.(tsx?|jsx?|mjs|cjs|json)$/.test(r) ? [javascript({ jsx: true, typescript: /\.tsx?$/.test(r) })] : /\.css$/.test(r) ? [css()] : /\.(html|svg)$/.test(r) ? [html()] : [])

/**
 * `activo`: es la pestaña que se ve (solo esa mira cada 3 segundos si cambió afuera).
 * `onSucio`: avisa si quedó algo sin guardar, para el punto de la pestaña.
 */
export function Codigo({ ruta, activo = true, onSucio, onSeleccion }: { ruta: string; nombre?: string; activo?: boolean; onSucio?: (sucio: boolean) => void; onSeleccion?: (s: { desde: number; hasta: number; texto: string } | null) => void }) {
  const tr = useT()
  const id = useMia((s) => s.id)!
  const oscuro = useTheme((s) => s.theme === 'dark')
  const [a, setA] = useState<Abierto | null>(null)
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')
  const [guardado, setGuardado] = useState<Guardado>(null)
  const [porQue, setPorQue] = useState(false)
  const [afuera, setAfuera] = useState<Abierto | null>(null)
  const [verDif, setVerDif] = useState(false)
  const [seFue, setSeFue] = useState(false)
  // un .md se abre para escribir y una planilla de texto se abre como tabla: las dos se ven de las dos formas
  const esMd = /\.(md|markdown)$/i.test(ruta)
  const esPlanilla = /\.(csv|tsv)$/i.test(ruta)
  const [formado, setFormado] = useState(esPlanilla)
  const datos = useMemo(() => (a?.documento ? enBytes(a.documento) : null), [a?.documento])
  const vista = useRef<EditorView | null>(null)
  // los renglones marcados, para dárselos a la IA del lado
  const alSeleccionar = useRef(onSeleccion)
  alSeleccionar.current = onSeleccion
  // lo último, para lo que corre fuera de React (el reloj, Ctrl+S mientras se guarda)
  const ya = useRef({ a: null as Abierto | null, texto: '', afuera: null as Abierto | null, enVuelo: false, otraVez: false })
  const ponerA = useCallback((x: Abierto) => {
    ya.current.a = x
    setA(x)
  }, [])
  const ponerTexto = useCallback((x: string) => {
    ya.current.texto = x
    setTexto(x)
  }, [])
  const ponerAfuera = useCallback((x: Abierto | null) => {
    ya.current.afuera = x
    setAfuera(x)
    if (!x) setVerDif(false)
  }, [])
  const url = `/apps/${id}/archivo?ruta=${encodeURIComponent(ruta)}`

  useEffect(() => {
    let vivo = true
    pedir<Abierto>(url).then((x) => vivo && (ponerA(x), ponerTexto(x.texto)), (e) => vivo && setError(textoDe(e)))
    return () => void (vivo = false)
  }, [url, ponerA, ponerTexto])
  useEffect(() => {
    if (a && vista.current) vista.current.dispatch({ effects: ponerNuevos.of(a.nuevos) })
  }, [a])
  // las marcas del margen (Quick Diff de VS Code): contra el índice y, lo ya almacenado, contra el último commit. Se vuelve
  // a pedir al guardar, al volver a la ventana, cuando otra parte de Puzel almacena o confirma, y cada 5 s si se ve.
  const huella = a?.huella
  const traerBases = useCallback(async () => {
    const b = await pedirBases(id, ruta).catch(() => undefined)
    if (b !== undefined) vista.current?.dispatch({ effects: ponerBases.of(b) })
  }, [id, ruta])
  useEffect(() => {
    if (huella) void traerBases()
  }, [huella, traerBases])
  useEffect(() => {
    if (!activo) return
    const otra = () => void traerBases()
    const reloj = setInterval(() => document.visibilityState === 'visible' && otra(), 5000)
    window.addEventListener('focus', otra)
    const sin = alCambiarScm((d) => (!d.app || d.app === id) && otra())
    return () => (clearInterval(reloj), window.removeEventListener('focus', otra), sin())
  }, [activo, traerBases, id])

  const sucio = !!a && texto !== a.texto
  useEffect(() => onSucio?.(sucio), [sucio, onSucio])

  /** Mira la huella: si cambió y no hay nada sin guardar, trae lo nuevo; si hay, avisa. */
  const mirar = useCallback(async () => {
    const y = ya.current
    if (!y.a || y.enVuelo) return
    let h: string
    try {
      h = (await pedir<{ huella: string }>(`${url}&solo=huella`)).huella
    } catch (e) {
      setSeFue(/ya no está/.test(textoDe(e)))
      return
    }
    setSeFue(false)
    if (h === y.a.huella) return void (y.afuera && ponerAfuera(null))
    if (y.afuera?.huella === h) return
    const nuevo = await pedir<Abierto>(url).catch(() => null)
    if (!nuevo || y.enVuelo || nuevo.huella === y.a.huella) return
    if (y.texto === y.a.texto) {
      ponerA(nuevo)
      ponerTexto(nuevo.texto)
      ponerAfuera(null)
    } else ponerAfuera(nuevo)
  }, [url, ponerA, ponerTexto, ponerAfuera])
  useEffect(() => {
    if (!activo) return
    void mirar()
    const reloj = setInterval(() => document.visibilityState === 'visible' && void mirar(), 3000)
    const alVolver = () => void mirar()
    window.addEventListener('focus', alVolver)
    return () => (clearInterval(reloj), window.removeEventListener('focus', alVolver))
  }, [activo, mirar])

  /** Guarda lo que hay ahora. Mientras revisa que la app arme se puede seguir escribiendo; si se aprieta otra vez, guarda al terminar. */
  const guardar = useCallback(async (huellaNueva?: string) => {
    const y = ya.current
    if (!y.a || y.a.soloLectura || y.a.binario) return
    if (y.enVuelo) return void (y.otraVez = true)
    if (y.texto === y.a.texto && !huellaNueva) return
    y.enVuelo = true
    setGuardado({ estado: 'guardando' })
    setPorQue(false)
    const enviado = y.texto
    try {
      const r = await pedir<{ compila: boolean; error: string; huella: string; nuevos: [number, number][] }>(`/apps/${id}/escribir`, { ruta, texto: enviado, huella: huellaNueva ?? y.a.huella })
      ponerA({ ...y.a, texto: enviado, huella: r.huella, nuevos: r.nuevos })
      ponerAfuera(null)
      setGuardado(r.compila ? { estado: 'bien' } : { estado: 'mal', texto: r.error })
    } catch (e) {
      const m = textoDe(e)
      setGuardado(/cambió mientras/.test(m) ? null : { estado: 'error', texto: m })
      y.otraVez = false
      if (/cambió mientras/.test(m)) {
        y.enVuelo = false
        return void mirar()
      }
    } finally {
      y.enVuelo = false
    }
    if (y.otraVez) {
      y.otraVez = false
      void guardar()
    }
  }, [id, ruta, ponerA, ponerAfuera, mirar])

  // «Almacenar cambio provisionalmente» desde el peek: VS Code almacena lo que se ve; aquí se guarda primero si hace falta
  const almacenar = useRef<(m: Mapeo) => Promise<void>>(async () => {})
  almacenar.current = async (m: Mapeo) => {
    try {
      if (ya.current.a && ya.current.texto !== ya.current.a.texto) await guardar()
      await pedir(`/apps/${id}/scm/almacenar-bloque`, { ruta, bloques: [aBloque(m)] })
      avisarScm({ app: id })
      await traerBases()
    } catch (e) {
      toast(textoDe(e))
      throw e
    }
  }
  const guardarYa = useRef(() => {})
  guardarYa.current = () => void guardar()

  const ext = useMemo(
    () => [
      ...lenguaje(ruta),
      tema,
      colores(oscuro),
      nuevosCampo,
      margenGit,
      foldGutter(),
      configMargen.of({ nombre: ruta.split('/').pop() ?? ruta, oscuro, internas: [...lenguaje(ruta), tema, colores(oscuro)], almacenar: (m) => almacenar.current(m), guardar: () => guardarYa.current() }),
      EditorView.contentAttributes.of({ 'aria-label': tr('pantalla-archivos.codigo.aria', { ruta }) }),
      EditorView.updateListener.of((u) => {
        if (!u.selectionSet) return
        const r = u.state.selection.main
        if (r.empty) return alSeleccionar.current?.(null)
        const d = u.state.doc
        alSeleccionar.current?.({ desde: d.lineAt(r.from).number, hasta: d.lineAt(r.to).number, texto: d.sliceString(r.from, r.to).slice(0, 20_000) })
      }),
    ],
    [ruta, oscuro, tr],
  )

  if (error && !a) return <Mensaje>{error}</Mensaje>
  if (!a) return <Espera>{tr('pantalla-archivos.comun.abriendo')}</Espera>
  const nuevos = a.nuevos.reduce((s, [, n]) => s + n, 0)
  const partes = ruta.split('/')
  const nombre = partes.at(-1)!
  const dosFormas = !a.binario && (esMd || esPlanilla)
  const conFormato = dosFormas && formado && !(verDif && afuera)
  const antiguo = /\.(xls|doc)$/i.exec(ruta)?.[1]?.toLowerCase()
  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col"
      onKeyDownCapture={(e) => {
        if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's') {
          e.preventDefault()
          void guardar()
        }
      }}
    >
      <div className="flex h-8 shrink-0 items-center gap-3 border-b px-4 text-[13px] text-muted-foreground">
        <span className="min-w-0 truncate" title={ruta}>
          {partes.map((p, i) => (
            <span key={i}>
              {i > 0 && <span className="px-1 opacity-60">›</span>}
              <span className={i === partes.length - 1 ? 'text-foreground' : undefined}>{p}</span>
            </span>
          ))}
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-3">
          {dosFormas && (
            <span role="group" aria-label={tr('pantalla-documentos.como_se_ve', { nombre })} className="flex rounded-md bg-[var(--boton-gris)] text-xs">
              {[false, true].map((x) => (
                <button key={String(x)} type="button" aria-pressed={formado === x} onClick={() => setFormado(x)} className={cn('cursor-pointer rounded-md px-2 py-0.5', formado === x ? 'bg-[var(--boton-gris-encima)] text-foreground' : 'hover:text-foreground')}>
                  {tr(!x ? 'pantalla-documentos.ver_texto' : esMd ? 'pantalla-documentos.vista_previa' : 'pantalla-documentos.ver_tabla')}
                </button>
              ))}
            </span>
          )}
          {a.soloLectura && (!a.binario || datos) && <span>{tr('pantalla-archivos.codigo.solo_mirar')}</span>}
          {nuevos > 0 && <span className="text-enlace">{tr('pantalla-archivos.codigo.renglones_nuevos', { n: nuevos })}</span>}
          <Estado g={guardado} sucio={sucio} soloLectura={a.soloLectura} porQue={porQue} setPorQue={setPorQue} />
        </span>
      </div>
      {porQue && guardado && 'texto' in guardado && <div className="border-b bg-destructive/8 px-4 py-2 font-mono text-xs whitespace-pre-wrap">{guardado.texto || tr('pantalla-archivos.codigo.no_dijo')} {tr('pantalla-archivos.codigo.puedes_arreglar')}</div>}
      {seFue && <div role="status" className="border-b px-4 py-2 text-sm text-muted-foreground">{tr('pantalla-archivos.codigo.se_fue')}</div>}
      {afuera && (
        <div role="alert" className="flex flex-wrap items-center gap-2 border-b border-aviso/60 bg-aviso/10 px-4 py-2 text-sm">
          <span className="mr-auto font-medium">{tr('pantalla-archivos.codigo.cambio_afuera')}</span>
          <Button size="xs" onClick={() => (ponerA(afuera), ponerTexto(afuera.texto), ponerAfuera(null))}>{tr('pantalla-archivos.codigo.usar_nuevo')}</Button>
          {/* si lo nuevo ya no se puede editar, tampoco se pisa */}
          {!afuera.binario && <Button size="xs" onClick={() => void guardar(afuera.huella)}>{tr('pantalla-archivos.codigo.quedarme')}</Button>}
          {!afuera.binario && <Button size="xs" variant="ghost" aria-pressed={verDif} onClick={() => setVerDif((v) => !v)}>{verDif ? tr('pantalla-archivos.codigo.volver_mio') : tr('pantalla-archivos.codigo.ver_diferencias')}</Button>}
        </div>
      )}
      {verDif && afuera && (
        <div aria-label={tr('pantalla-archivos.codigo.diferencias')} className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 gap-4 border-b px-4 py-1.5 text-xs text-muted-foreground"><span><span className="text-destructive">−</span> {tr('pantalla-archivos.codigo.lo_tuyo')}</span><span><span className="text-enlace">+</span> {tr('pantalla-archivos.codigo.lo_nuevo')}</span></div>
          <VisorDiferencias original={texto} modificado={afuera.texto} ruta={ruta} vista="auto" tituloOriginal={tr('pantalla-archivos.codigo.lo_tuyo')} tituloModificado={tr('pantalla-archivos.codigo.lo_nuevo')} />
        </div>
      )}
      {a.imagen ? (
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-6"><img src={a.imagen} alt={partes.at(-1)} className="max-h-full max-w-full rounded border bg-[repeating-conic-gradient(#8882_0_25%,transparent_0_50%)] bg-[length:16px_16px]" /></div>
      ) : datos ? (
        <Cuidado key={a.huella} aviso={<Mensaje>{tr('pantalla-documentos.danado')}</Mensaje>}><Suspense fallback={<Espera>{tr('pantalla-documentos.abriendo')}</Espera>}>
          {/\.pdf$/i.test(ruta) ? <Pdf datos={datos} nombre={nombre} /> : /\.docx$/i.test(ruta) ? <Word datos={datos} nombre={nombre} /> : <Tabla datos={datos} nombre={nombre} />}
        </Suspense></Cuidado>
      ) : a.binario ? (
        <Mensaje>{antiguo ? tr('pantalla-documentos.formato_antiguo', { nuevo: `.${antiguo}x` }) : tr('pantalla-archivos.codigo.no_texto')}</Mensaje>
      ) : (
        <>
        {conFormato && (
          <Cuidado key={a.huella} aviso={<Mensaje>{tr('pantalla-documentos.danado')}</Mensaje>}><Suspense fallback={<Espera>{tr('pantalla-documentos.abriendo')}</Espera>}>
            {esMd ? <Md app={id} ruta={ruta} texto={texto} /> : <Tabla texto={texto} nombre={nombre} />}
          </Suspense></Cuidado>
        )}
        <CodeMirror
          className={cn('min-h-0 flex-1 overflow-hidden', ((verDif && afuera) || conFormato) && 'hidden')}
          height="100%"
          theme="none"
          value={texto}
          editable={!a.soloLectura}
          readOnly={a.soloLectura}
          onChange={ponerTexto}
          onCreateEditor={(v) => {
            vista.current = v
            v.dispatch({ effects: ponerNuevos.of(ya.current.a?.nuevos ?? []) })
            // desde «Notas»: el archivo se abre en los renglones de la nota, marcados
            const n = renglonDeNota(id, ruta)
            if (n) requestAnimationFrame(() => {
              const d = v.state.doc
              if (n.desde > d.lines) return
              const desde = d.line(n.desde).from
              v.dispatch({ selection: { anchor: desde, head: d.line(Math.min(n.hasta, d.lines)).to }, effects: EditorView.scrollIntoView(desde, { y: 'center' }) })
              v.focus()
            })
          }}
          extensions={ext}
          basicSetup={{ foldGutter: false, highlightActiveLine: true, autocompletion: !a.soloLectura, lineNumbers: true, searchKeymap: true }}
        />
        </>
      )}
    </div>
  )
}

/** Lo escucha el margen y lo avisan las demás partes del control de código cuando almacenan, quitan o confirman algo (scm/evento.ts). */
export { SCM_CAMBIO }
/**
 * Contra qué se compara el margen, como la extensión git de VS Code: la fuente principal es el índice (null si el
 * archivo no está en Git: sin marcas); la secundaria, el último commit, solo si el archivo tiene algo almacenado.
 */
async function pedirBases(app: string, ruta: string): Promise<Bases | null> {
  const r = encodeURIComponent(ruta)
  try {
    const [i, h] = await Promise.all(['indice', 'head'].map((de) => pedir<{ texto: string | null }>(`/apps/${app}/scm/original?ruta=${r}&de=${de}`)))
    if (i!.texto === null) return null
    return { arbol: i!.texto, indice: h!.texto === i!.texto ? null : (h!.texto ?? '') }
  } catch {
    // motor sin las rutas scm/: lo de antes, solo contra el último commit
    const b = await pedir<{ texto: string | null }>(`/apps/${app}/ultimo-commit?ruta=${r}`)
    return b.texto === null ? null : { arbol: b.texto, indice: null }
  }
}

/** Si «Notas» pidió abrir este archivo en unos renglones, se toman (una sola vez). */
function renglonDeNota(app: string, ruta: string): { desde: number; hasta: number } | null {
  try {
    const k = IR.renglon(app)
    const x = JSON.parse(localStorage.getItem(k) ?? 'null') as { ruta?: string; desde?: number; hasta?: number } | null
    if (!x || x.ruta !== ruta || !Number.isInteger(x.desde) || x.desde! < 1) return null
    localStorage.removeItem(k)
    return { desde: x.desde!, hasta: Number.isInteger(x.hasta) && x.hasta! >= x.desde! ? x.hasta! : x.desde! }
  } catch {
    return null
  }
}
const Mensaje = ({ children }: { children: ReactNode }) => <div className="flex min-h-0 flex-1 items-center justify-center p-8 text-center text-muted-foreground">{children}</div>

function Estado({ g, sucio, soloLectura, porQue, setPorQue }: { g: Guardado; sucio: boolean; soloLectura: boolean; porQue: boolean; setPorQue: (x: boolean) => void }) {
  const tr = useT()
  if (soloLectura) return null
  if (g?.estado === 'guardando') return <span role="status">{tr('pantalla-archivos.codigo.guardando_revisando')}</span>
  if (g?.estado === 'mal' || g?.estado === 'error')
    return (
      <button type="button" onClick={() => setPorQue(!porQue)} className="cursor-pointer text-destructive hover:underline">
        {g.estado === 'mal' ? tr('pantalla-archivos.codigo.guardado_no_arma') : g.texto}
        {g.estado === 'mal' && <span className="ml-1">{porQue ? tr('pantalla-archivos.codigo.ocultar') : tr('pantalla-archivos.codigo.ver_porque')}</span>}
      </button>
    )
  if (sucio) return <span>{tr('pantalla-archivos.codigo.sin_guardar')}</span>
  if (g?.estado === 'bien') return <span role="status" className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-enlace" aria-hidden />{tr('pantalla-archivos.codigo.guardado_bien')}</span>
  return null
}
