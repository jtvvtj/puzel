/** Un archivo de la app: se mira, se cambia y se pide que lo expliquen. Los renglones nuevos van marcados. */
import { useEffect, useMemo, useState } from 'react'
import CodeMirror, { Decoration, EditorView, type Extension } from '@uiw/react-codemirror'
import { css } from '@codemirror/lang-css'
import { html } from '@codemirror/lang-html'
import { javascript } from '@codemirror/lang-javascript'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import { Button } from '@/components/ui'
import { Dicho, Espera } from '@/components/piezas-ui'
import { useTheme } from '@/lib/theme'
import { pedir, textoDe, useMia } from '@/lib/taller'
import { pedirEnTerminal } from './pedir'
import { hayEscritorio } from './conexion'

interface Abierto { texto: string; huella: string; nuevos: [number, number][] }
const marca = Decoration.line({ class: 'puzel-nuevo' })
const tema = EditorView.theme({ '&': { backgroundColor: 'transparent', height: '100%', fontSize: '14px' }, '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: 'var(--tenue)' }, '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.7' }, '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'transparent' }, '.puzel-nuevo': { backgroundColor: 'color-mix(in srgb, var(--ring) 22%, transparent)' }, '&.cm-focused': { outline: 'none' } })
const colores = (oscuro: boolean) => {
  const [clave, texto, dato, gris] = oscuro ? ['#62b4d8', '#e8be74', '#a6d5e9', '#85898c'] : ['#1f6a8c', '#805300', '#2b5d73', '#667177']
  return syntaxHighlighting(HighlightStyle.define([
    { tag: [t.keyword, t.modifier, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword], color: clave },
    { tag: [t.string, t.special(t.string), t.regexp], color: texto },
    { tag: [t.number, t.bool, t.null, t.atom, t.attributeName, t.propertyName], color: dato },
    { tag: [t.comment, t.meta], color: gris },
    { tag: [t.tagName, t.typeName, t.className], color: 'var(--foreground)', fontWeight: '500' },
  ]))
}
const lenguaje = (r: string): Extension[] => (/\.(tsx?|jsx?|mjs|cjs|json)$/.test(r) ? [javascript({ jsx: true, typescript: /\.tsx?$/.test(r) })] : /\.css$/.test(r) ? [css()] : /\.(html|svg)$/.test(r) ? [html()] : [])

export function Codigo({ ruta, nombre }: { ruta: string; nombre: string }) {
  const id = useMia((s) => s.id)!
  const oscuro = useTheme((s) => s.theme === 'dark')
  const [a, setA] = useState<Abierto | null>(null)
  const [texto, setTexto] = useState('')
  const [editando, setEditando] = useState(false)
  const [estado, setEstado] = useState<'' | 'guardando' | 'mal' | 'bien'>('')
  const [error, setError] = useState('')
  useEffect(() => {
    let vivo = true
    setA(null)
    setEditando(false)
    setError('')
    setEstado('')
    pedir<Abierto>(`/apps/${id}/archivo?ruta=${encodeURIComponent(ruta)}`).then((x) => vivo && (setA(x), setTexto(x.texto)), (e) => vivo && setError(textoDe(e)))
    return () => void (vivo = false)
  }, [id, ruta])
  const ext = useMemo(
    () => [
      ...lenguaje(ruta),
      tema,
      colores(oscuro),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': `Código de ${nombre}` }),
      ...(a && !editando ? [EditorView.decorations.of((v) => Decoration.set(a.nuevos.flatMap(([d, n]) => Array.from({ length: n }, (_, i) => d + i)).filter((l) => l <= v.state.doc.lines).map((l) => marca.range(v.state.doc.line(l).from))))] : []),
    ],
    [ruta, nombre, a, editando, oscuro],
  )
  if (error && !a) return <div className="p-5"><Dicho>{error}</Dicho></div>
  if (!a) return <Espera>Abriendo…</Espera>
  const nuevos = a.nuevos.reduce((s, [, n]) => s + n, 0)
  const guardar = async () => {
    setEstado('guardando')
    setError('')
    try {
      const r = await pedir<Abierto & { compila: boolean; error: string }>(`/apps/${id}/escribir`, { ruta, texto, huella: a.huella })
      setA(r)
      setEditando(false)
      setEstado(r.compila ? 'bien' : 'mal')
      setError(r.error)
    } catch (e) {
      setEstado('')
      setError(textoDe(e))
    }
  }
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex min-h-12 flex-wrap items-center gap-2 border-b px-4 py-1.5 text-sm">
        <span className="font-medium">{nombre}</span>
        {nuevos > 0 && !editando && <span className="text-muted-foreground">{nuevos === 1 ? '1 renglón nuevo' : `${nuevos} renglones nuevos`}</span>}
        {estado === 'bien' && <span role="status" className="text-enlace">Guardado. La app sigue funcionando.</span>}
        <span className="ml-auto flex gap-2">
          {editando ? (
            <>
              <Button disabled={estado === 'guardando'} onClick={() => (setTexto(a.texto), setEditando(false), setError(''))}>Descartar</Button>
              <Button variant="primary" disabled={estado === 'guardando' || texto === a.texto} onClick={() => void guardar()}>{estado === 'guardando' ? 'Guardando y revisando…' : 'Guardar'}</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setEditando(true)}>Cambiar a mano</Button>
              {hayEscritorio() && <Button onClick={() => void pedirEnTerminal(`Explícame en simple, sin cambiar nada, qué hace el archivo ${ruta} y para qué sirve en mi app.`)}>Explícame esto</Button>}
            </>
          )}
        </span>
      </div>
      {error && <div className="p-3"><Dicho titulo={estado === 'mal' ? 'Quedó guardado, pero la app ya no arma' : undefined}>{error}{estado === 'mal' && ' Puedes arreglarlo, o volver a la versión anterior en «Versiones».'}</Dicho></div>}
      <CodeMirror className="min-h-0 flex-1 overflow-hidden" height="100%" theme="none" value={editando ? texto : a.texto} editable={editando} readOnly={!editando} onChange={setTexto} extensions={ext} basicSetup={{ foldGutter: false, highlightActiveLine: false, autocompletion: editando, lineNumbers: true }} />
    </div>
  )
}
