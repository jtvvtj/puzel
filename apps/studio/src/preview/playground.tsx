/**
 * Runtime del modo "playground" (editor en vivo del libro). Corre dentro del iframe de preview.
 *
 * El Studio transpila el código con sucrase (Web Worker) y envía `puzel:code` con los archivos ya en
 * CommonJS. Aquí se evalúan con un `require` propio que resuelve:
 *   1. archivos editados del mismo item (./foo)
 *   2. archivos originales del item / de otros items (@reg/<lib>/<name>/<file>) y @reg/lib/*
 *   3. react, react-dom, react/jsx-runtime y algunos paquetes livianos disponibles en el Studio
 *   4. paquetes extra que exponga `packages/registry/lib/playground-deps.ts` (opcional:
 *      `export const deps: Record<string, () => Promise<unknown>>`), para que el registry pueda
 *      ofrecer motion, three, etc. sin que el Studio dependa de ellos.
 * Los módulos se precargan de forma asíncrona y luego el código corre sincrónicamente.
 */
import { PUZEL } from '@/escritorio/origen'
import { t as tr, useT } from '@/lib/idioma'
import * as React from 'react'
import { Component, useEffect, useState, type ComponentType, type ReactNode } from 'react'
import * as ReactDOM from 'react-dom'
import * as JsxRuntime from 'react/jsx-runtime'
import type { ManifestEntry } from '@puzel/registry/schema'
import { getItem, initialProps, loadModule, loadSource } from '../lib/registry-detail'
import type { FromPreview, ToPreview } from './protocol'

const params = new URLSearchParams(location.search)
const id = params.get('id') ?? ''
const item = await getItem(id)
const post = (msg: FromPreview) => parent !== window && parent.postMessage(msg, PUZEL)

type Mod = Record<string, unknown>
const asEsm = (m: unknown): Mod => (m && typeof m === 'object' ? { ...(m as Mod), __esModule: true } : { default: m, __esModule: true })

const STATIC: Record<string, () => Promise<unknown>> = {
  react: async () => React,
  'react-dom': async () => ReactDOM,
  'react/jsx-runtime': async () => JsxRuntime,
  'react/jsx-dev-runtime': async () => JsxRuntime,
  'react-dom/client': () => import('react-dom/client'),
  clsx: () => import('clsx'),
  'tailwind-merge': () => import('tailwind-merge'),
  'lucide-react': () => import('lucide-react'),
}

const REG = '../../../../packages/registry/'
const libModules = import.meta.glob<Mod>('../../../../packages/registry/lib/*.{ts,tsx}')
let extraDeps: Record<string, () => Promise<unknown>> | null = null
async function getExtraDeps() {
  if (extraDeps) return extraDeps
  const loader = libModules[`${REG}lib/playground-deps.ts`]
  extraDeps = loader ? (((await loader()).deps as Record<string, () => Promise<unknown>>) ?? {}) : {}
  return extraDeps
}

const EXTS = ['', '.tsx', '.ts', '.jsx', '.js']
const strip = (f: string) => f.replace(/^\.\//, '')

async function loadItemFile(entry: ManifestEntry, file: string): Promise<Mod> {
  for (const ext of EXTS) {
    try {
      return await loadModule(entry, strip(file) + ext)
    } catch {}
  }
  throw new Error(tr('catalogo-inicio.playground.no_archivo', { item: entry.id, archivo: file }))
}

class PlaygroundError extends Error {}

/** Evalúa un conjunto de archivos transpilados y devuelve el módulo de entrada. */
async function evaluate(entryItem: ManifestEntry, files: Record<string, string>, entry: string): Promise<Mod> {
  const cache = new Map<string, Mod>()
  const external = new Map<string, Mod>()
  const findLocal = (spec: string) => {
    const base = strip(spec)
    return Object.keys(files).find((f) => f === base || f.replace(/\.(tsx?|jsx?)$/, '') === base)
  }
  const deps = await getExtraDeps()

  // 1) precargar todo lo que se pide con require("…") (recursivo sobre los archivos editados)
  const seen = new Set<string>()
  const pending: Promise<void>[] = []
  const scan = (code: string) => {
    for (const m of code.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const spec = m[1]!
      if (seen.has(spec)) continue
      seen.add(spec)
      const local = spec.startsWith('.') ? findLocal(spec) : undefined
      if (local) {
        scan(files[local]!)
        continue
      }
      pending.push(
        resolveExternal(spec).then((mod) => {
          external.set(spec, asEsm(mod))
        }),
      )
    }
  }
  const resolveExternal = async (spec: string): Promise<unknown> => {
    if (spec.startsWith('./') || spec.startsWith('../')) {
      if (spec.startsWith('../')) throw new PlaygroundError(tr('catalogo-inicio.playground.import_fuera', { spec }))
      return loadItemFile(entryItem, spec)
    }
    if (spec.startsWith('@reg/lib/')) {
      const name = spec.slice('@reg/lib/'.length)
      const loader = libModules[`${REG}lib/${name}.ts`] ?? libModules[`${REG}lib/${name}.tsx`] ?? libModules[`${REG}lib/${name}`]
      if (!loader) throw new PlaygroundError(tr('catalogo-inicio.playground.no_existe_modulo', { spec }))
      return loader()
    }
    if (spec.startsWith('@reg/')) {
      const [lib, name, ...rest] = spec.slice(5).split('/')
      const other = await getItem(`${lib}/${name}`)
      if (!other) throw new PlaygroundError(tr('catalogo-inicio.playground.no_existe_item', { lib, name }))
      return loadItemFile(other, rest.join('/') || other.files[0]!)
    }
    const loader = STATIC[spec] ?? deps[spec]
    if (!loader)
      throw new PlaygroundError(
        tr('catalogo-inicio.playground.paquete_no_disponible', { spec }),
      )
    return loader()
  }
  scan(files[entry]!)
  await Promise.all(pending)

  // 2) ejecutar sincrónicamente (CommonJS)
  const run = (file: string): Mod => {
    const hit = cache.get(file)
    if (hit) return hit
    const module = { exports: {} as Mod }
    cache.set(file, module.exports)
    const require = (spec: string) => {
      const local = spec.startsWith('.') ? findLocal(spec) : undefined
      if (local) return run(local)
      const ext = external.get(spec)
      if (!ext) throw new PlaygroundError(tr('catalogo-inicio.playground.no_resolver', { spec }))
      return ext
    }
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const fn = new Function('require', 'module', 'exports', 'React', `${files[file]}\n//# sourceURL=playground/${file}`)
    fn(require, module, module.exports, React)
    cache.set(file, module.exports)
    return module.exports
  }
  return run(entry)
}

class Boundary extends Component<{ children: ReactNode; resetKey: number }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error) {
    post({ type: 'puzel:error', id, message: error.message })
  }
  componentDidUpdate(prev: { resetKey: number }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }
  render() {
    if (this.state.error) return <ErrorBox title={tr('catalogo-inicio.playground.error_renderizar')} message={this.state.error.message} />
    return this.props.children
  }
}

const ErrorBox = ({ title, message }: { title: string; message: string }) => (
  <div className="m-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 font-mono text-xs text-red-700 dark:text-red-300">
    <b>{title}</b>
    <pre className="mt-1 whitespace-pre-wrap">{message}</pre>
  </div>
)

export default function PlaygroundRoot() {
  const t = useT()
  const [node, setNode] = useState<{ C: ComponentType<Record<string, unknown>>; withProps: boolean } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  // CSS crudo aislado del item
  useEffect(() => {
    if (!item?.css) return
    let el: HTMLStyleElement | null = null
    void loadSource(item, item.css).then((css) => {
      el = document.createElement('style')
      el.textContent = css
      document.head.appendChild(el)
    })
    return () => el?.remove()
  }, [])

  useEffect(() => {
    if (!item) return
    let seq = 0
    const onMsg = async (e: MessageEvent<ToPreview>) => {
      if (e.origin !== PUZEL || e.source !== window.parent) return
      const m = e.data
      if (!m || typeof m !== 'object') return
      if (m.type === 'puzel:theme') document.documentElement.classList.toggle('dark', m.theme === 'dark')
      if (m.type !== 'puzel:code') return
      const my = ++seq
      try {
        const mod = await evaluate(item, m.files, m.entry)
        if (my !== seq) return
        const isDemo = m.entry === item.demo
        const C = (isDemo ? mod.default : (mod[item.exportName] ?? mod.default)) ?? Object.values(mod).find((v) => typeof v === 'function')
        if (typeof C !== 'function' && !(C && typeof C === 'object' && '$$typeof' in C))
          throw new PlaygroundError(isDemo ? tr('catalogo-inicio.playground.demo_export') : tr('catalogo-inicio.playground.no_export', { exportName: item.exportName }))
        setError(null)
        setNode({ C: C as ComponentType<Record<string, unknown>>, withProps: !isDemo })
        setVersion((v) => v + 1)
        post({ type: 'puzel:rendered', id })
      } catch (err) {
        if (my !== seq) return
        const msg = err instanceof Error ? err.message : String(err)
        setError(msg)
        post({ type: 'puzel:error', id, message: msg })
      }
    }
    const handler = (e: MessageEvent<ToPreview>) => void onMsg(e)
    window.addEventListener('message', handler)
    post({ type: 'puzel:ready', id })
    return () => window.removeEventListener('message', handler)
  }, [])

  if (!item) return <div className="p-4 font-mono text-sm">{t('catalogo-inicio.preview.no_encontrado', { id })}</div>
  if (error) return <ErrorBox title={t('catalogo-inicio.playground.no_ejecutar')} message={error} />
  if (!node) return <div className="grid h-full place-items-center text-xs text-muted-foreground">{t('catalogo-inicio.playground.compilando')}</div>
  const { C, withProps } = node
  const { children, ...rest } = withProps ? initialProps(item) : {}
  const layout = item.preview.layout
  return (
    <Boundary resetKey={version}>
      <div
        key={version}
        className={layout === 'fill' ? 'relative h-full w-full overflow-hidden' : layout === 'padded' ? 'min-h-full w-full p-6' : 'flex min-h-full w-full items-center justify-center p-6'}
        style={item.preview.background ? { background: item.preview.background } : undefined}
      >
        {withProps ? <C {...rest}>{children as ReactNode}</C> : <C />}
      </div>
    </Boundary>
  )
}
