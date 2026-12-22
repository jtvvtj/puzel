/**
 * Config de Puck generada desde el manifest del registry + primitivas del exportador.
 * - Primitivas: `inline` (sin <div> envolvente) y render a partir del MISMO ElementSpec que exporta el exportador.
 * - Items del registry: tipo = item.id; campos desde `item.props` (+ vista Demo/Componente y alto para items "fill").
 * - CustomJSX: se compila en el navegador con sucrase.
 */
import { Component, createElement, useMemo, type ReactNode } from 'react'
import * as React from 'react'
import type { ComponentConfig, Config, Field, Fields } from '@puckeditor/core'
import { transform } from 'sucrase'
import type { ManifestEntry, PropField } from '@puzel/registry/schema'
import { PRIMITIVES, normalizeCustomCode, type PrimitiveDef, type PrimitiveField } from '@puzel/exporter'
import { FILL_HEIGHT_LABELS, HEIGHT_PROP, VIEW_PROP, idNuevo, isFillItem, defaultView, propsNuevas } from '@puzel/exporter/registry-node'
import { items, initialProps } from '@/lib/registry-full'
import { t as tr, useT } from '@/lib/idioma'
import { renderSpec } from './primitives-render'
import { RegistryNode } from './registry-node'
import { IconPickerField } from './IconPickerField'
import { textoBloque } from './textos-bloques'

type AnyProps = Record<string, unknown>
type PuckCtx = { dragRef?: ((el: Element | null) => void) | null; isEditing?: boolean }

/* ───────────────────────── campos ───────────────────────── */

function ColorField({ value, onChange, label }: { value: unknown; onChange: (v: string) => void; label: string }) {
  const t = useT()
  const v = typeof value === 'string' ? value : ''
  return (
    <label className="flex flex-col gap-1 text-xs">
      <span className="font-medium">{label}</span>
      <span className="flex items-center gap-2">
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(v) ? v : '#000000'} onChange={(e) => onChange(e.target.value)} className="h-8 w-10 cursor-pointer rounded bg-[var(--campo)]" />
        <input type="text" value={v} placeholder={t('pantalla-lienzo-2.config.color_vacio')} onChange={(e) => onChange(e.target.value)} className="h-8 flex-1 rounded bg-[var(--campo)] px-2 font-mono" />
      </span>
    </label>
  )
}

function CodeField({ value, onChange, label }: { value: unknown; onChange: (v: string) => void; label: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs">
      <span className="font-medium">{label}</span>
      <textarea
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        rows={16}
        className="w-full resize-y rounded bg-neutral-950 p-2 font-mono text-[11px] leading-relaxed text-neutral-100"
      />
    </label>
  )
}

const colorField = (label: string): Field => ({ type: 'custom', label, render: ({ value, onChange }) => <ColorField value={value} onChange={onChange} label={label} /> })

function primitiveField(f: PrimitiveField): Field {
  const label = textoBloque(f.label)
  switch (f.type) {
    case 'text':
    case 'textarea':
      return { type: f.type, label }
    case 'number':
      return { type: 'number', label, min: f.min, max: f.max, step: f.step }
    case 'select':
    case 'radio':
      return { type: f.type, label, options: f.options.map((o) => ({ label: textoBloque(o.label), value: o.value })) } as Field
    case 'slot':
      return { type: 'slot', disallow: f.disallow } as Field
    case 'color':
      return colorField(label)
    case 'code':
      return { type: 'custom', label, render: ({ value, onChange }) => <CodeField value={value} onChange={onChange} label={label} /> }
    case 'icon':
      return {
        type: 'custom',
        label,
        render: ({ value, onChange }) => <IconPickerField value={value} onChange={onChange} label={label} optional={/opcional/i.test(f.label)} />,
      }
  }
}

function registryField(f: PropField, key: string): Field {
  const label = ('label' in f && f.label) || key
  switch (f.type) {
    case 'text':
      return { type: 'text', label }
    case 'textarea':
      return { type: 'textarea', label }
    case 'number':
      return { type: 'number', label, min: f.min, max: f.max, step: f.step }
    case 'boolean':
      return { type: 'radio', label, options: [{ label: tr('pantalla-lienzo-2.config.si'), value: true }, { label: tr('pantalla-lienzo-2.config.no'), value: false }] }
    case 'color':
      return colorField(label)
    case 'select':
      return { type: 'select', label, options: f.options.map((o) => (typeof o === 'string' ? { label: o, value: o } : o)) } as Field
    case 'slot':
      return { type: 'slot' } as Field
    default:
      return { type: 'text', label }
  }
}

/* ───────────────────────── CustomJSX ───────────────────────── */

const compiled = new Map<string, React.ComponentType | Error>()

function compileCustom(code: string, name: string): React.ComponentType | Error {
  const key = `${name}\n${code}`
  const hit = compiled.get(key)
  if (hit) return hit
  let out: React.ComponentType | Error
  try {
    const src = normalizeCustomCode(code, name)
    const js = transform(src, { transforms: ['jsx', 'typescript', 'imports'], jsxRuntime: 'classic', production: true }).code
    const module = { exports: {} as Record<string, unknown> }
    const require = (m: string) => {
      if (m === 'react') return React
      throw new Error(tr('pantalla-lienzo-2.config.solo_react', { m }))
    }
    new Function('React', 'require', 'module', 'exports', js)(React, require, module, module.exports)
    const C = (module.exports.default ?? Object.values(module.exports).find((v) => typeof v === 'function')) as React.ComponentType | undefined
    out = C ?? new Error(tr('pantalla-lienzo-2.config.sin_componente'))
  } catch (e) {
    out = e instanceof Error ? e : new Error(String(e))
  }
  if (compiled.size > 50) compiled.clear()
  compiled.set(key, out)
  return out
}

class CustomBoundary extends Component<{ children: ReactNode; resetKey: string }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }
  render() {
    return this.state.error ? <CustomError message={this.state.error.message} /> : this.props.children
  }
}

const CustomError = ({ message }: { message: string }) => (
  <div role="alert" className="m-2 rounded-lg bg-red-500/10 p-3 font-sans text-xs text-red-700">
    <p className="font-semibold">{tr('pantalla-lienzo-2.config.error_jsx')}</p>
    <p className="mt-1 font-mono break-words">{message}</p>
  </div>
)

function CustomJsxNode({ code, componentName }: { code: string; componentName: string }) {
  const C = useMemo(() => compileCustom(code, componentName || 'BloquePersonalizado'), [code, componentName])
  if (C instanceof Error) return <CustomError message={C.message} />
  return <CustomBoundary resetKey={code}>{createElement(C)}</CustomBoundary>
}

/* ───────────────────────── componentes ───────────────────────── */

function primitiveConfig(p: PrimitiveDef): ComponentConfig<AnyProps> {
  const fields: Fields<AnyProps> = {}
  for (const [k, f] of Object.entries(p.fields)) fields[k] = primitiveField(f)
  if (p.name === 'CustomJSX') {
    return {
      label: textoBloque(p.label),
      fields,
      defaultProps: p.defaultProps,
      render: (props) => <CustomJsxNode code={String(props.code ?? '')} componentName={String(props.componentName ?? '')} />,
    }
  }
  return {
    label: textoBloque(p.label),
    fields,
    defaultProps: p.defaultProps,
    inline: true,
    render: ({ puck, ...props }) => {
      const ctx = puck as PuckCtx | undefined
      return <>{renderSpec(p.spec!(props), props, undefined, (ctx?.dragRef ?? null) as never, true)}</>
    },
  }
}

export function itemDefaultProps(item: ManifestEntry): AnyProps {
  const out: AnyProps = { ...initialProps(item) }
  for (const [k, f] of Object.entries(item.props)) if (f.type === 'slot') out[k] = []
  out[VIEW_PROP] = defaultView(item)
  if (isFillItem(item)) out[HEIGHT_PROP] = 'md'
  return out
}

function itemConfig(item: ManifestEntry): ComponentConfig<AnyProps> {
  const fields: Fields<AnyProps> = {}
  if (item.demo && Object.keys(item.props).length) {
    fields[VIEW_PROP] = { type: 'radio', label: tr('pantalla-lienzo-2.config.vista'), options: [{ label: tr('pantalla-lienzo-2.config.vista_componente'), value: 'component' }, { label: tr('pantalla-lienzo-2.config.vista_demo'), value: 'demo' }] }
  }
  if (isFillItem(item)) {
    fields[HEIGHT_PROP] = { type: 'select', label: tr('pantalla-lienzo-2.config.alto_contenedor'), options: Object.entries(FILL_HEIGHT_LABELS).map(([value, label]) => ({ value, label: textoBloque(label) })) }
  }
  for (const [k, f] of Object.entries(item.props) as [string, PropField][]) fields[k] = registryField(f, k)
  return {
    label: `${item.title} · ${item.library}`,
    fields,
    defaultProps: itemDefaultProps(item),
    render: ({ puck: _puck, ...props }) => <RegistryNode item={item} props={props} />,
  }
}

export const PRIMITIVE_NAMES = PRIMITIVES.map((p) => p.name)

export function buildConfig(): Config {
  const components: Record<string, ComponentConfig<AnyProps>> = {}
  for (const p of PRIMITIVES) components[p.name] = primitiveConfig(p)
  for (const item of items) if (item.runtime !== 'react-native') components[item.id] = itemConfig(item)
  return {
    components,
    root: {
      fields: { title: { type: 'text', label: tr('pantalla-lienzo-2.config.titulo_pagina') } },
      render: ({ children }: { children?: ReactNode }) => <div className="min-h-screen bg-background font-sans text-foreground antialiased">{children}</div>,
    },
  } as Config
}

/* ───────────────────────── saneo de datos cargados/importados ───────────────────────── */

type Node = { type: string; props: AnyProps }
const SCALAR = new Set(['string', 'number', 'boolean'])

/**
 * Reconstruye el árbol desde la config: descarta tipos desconocidos y deja solo los campos
 * declarados de cada componente (+ id). Valores no-slot deben ser escalares; los slots se
 * sanean recursivamente. Así un JSON importado no puede inyectar dangerouslySetInnerHTML,
 * handlers on*, ref, etc.
 */
export function sanitizeData<T extends { content?: unknown; root?: unknown }>(data: T, config: Config): T {
  const nodes = (v: unknown): Node[] => (Array.isArray(v) ? v.map(node).filter((n): n is Node => n !== null) : [])
  const node = (v: unknown): Node | null => {
    if (!v || typeof v !== 'object') return null
    const { type: crudo, props } = v as { type?: unknown; props?: unknown }
    // proyectos de antes de llamarse Puzel: ids tgh-mobile/… y props _tghView/_tghHeight
    const type = typeof crudo === 'string' ? idNuevo(crudo) : crudo
    if (typeof type !== 'string' || !Object.hasOwn(config.components, type)) return null
    const fields = (config.components[type]!.fields ?? {}) as Record<string, { type: string }>
    const src = props && typeof props === 'object' ? (propsNuevas(props as AnyProps) as AnyProps) : {}
    const out: AnyProps = { id: typeof src.id === 'string' ? src.id : `${type}-${Math.random().toString(36).slice(2, 10)}` }
    for (const [k, f] of Object.entries(fields)) {
      if (!Object.hasOwn(src, k)) continue
      const val = src[k]
      if (f.type === 'slot') out[k] = nodes(val)
      else if (val === null || SCALAR.has(typeof val)) out[k] = val
    }
    return { type, props: out }
  }
  const root = (data.root && typeof data.root === 'object' ? data.root : {}) as { props?: AnyProps }
  const title = root.props?.title
  return { ...data, root: { props: typeof title === 'string' ? { title } : {} }, content: nodes(data.content) } as T
}
