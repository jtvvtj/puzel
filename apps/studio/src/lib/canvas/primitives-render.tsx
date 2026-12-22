/**
 * Render en React de las primitivas del canvas a partir del MISMO `ElementSpec` que usa el
 * exportador (packages/exporter/src/primitives.ts): lo que se ve es lo que se exporta.
 *
 * Las primitivas se registran como `inline` en Puck: no hay <div> envolvente; el `dragRef`
 * se pone en el elemento raíz, así el DOM del canvas es idéntico al del page.tsx exportado.
 */
import { createElement, Fragment, type ReactNode, type Ref } from 'react'
import { isVoidTag } from '@puzel/exporter/jsx'
import type { ElementSpec, SpecChild } from '@puzel/exporter/primitives'
import { IconifyIcon } from './iconify'

type SlotComponent = (props: Record<string, unknown>) => ReactNode

/** Props de React a partir de los atributos del spec (class → className ya viene resuelto). */
function domAttrs(el: ElementSpec): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(el.attrs ?? {})) if (v !== undefined && v !== '') out[k] = v
  if (el.className) out.className = el.className
  if (el.style && Object.keys(el.style).length) out.style = el.style
  return out
}

/** Clic en enlaces dentro del editor: no navegar (rompería el canvas). */
const blockNav = (e: { preventDefault: () => void }) => e.preventDefault()

export function renderSpec(spec: SpecChild, props: Record<string, unknown>, key?: number | string, rootRef?: Ref<Element> | null, editing = true): ReactNode {
  if (typeof spec === 'string') {
    // texto suelto (p. ej. un Text <span> sin clases): si es raíz necesita un elemento para el dragRef
    return rootRef ? (
      <span key={key} ref={rootRef as Ref<HTMLSpanElement>}>
        {spec}
      </span>
    ) : (
      <Fragment key={key}>{spec}</Fragment>
    )
  }
  if ('iconify' in spec) {
    const { icon, width, height, color, className } = spec.iconify
    const node = <IconifyIcon icon={icon} width={width} height={height} color={color} className={className} />
    return rootRef ? (
      <span key={key} ref={rootRef as Ref<HTMLSpanElement>} style={{ display: 'inline-flex', lineHeight: 0 }}>
        {node}
      </span>
    ) : (
      <Fragment key={key}>{node}</Fragment>
    )
  }
  const el = spec as ElementSpec
  const attrs = domAttrs(el)
  if (rootRef) attrs.ref = rootRef
  if (editing && el.tag === 'a') attrs.onClick = blockNav
  if (editing && el.tag === 'button') attrs.type = 'button'
  attrs.key = key

  if (el.slot) {
    const Slot = props[el.slot] as SlotComponent | undefined
    if (typeof Slot === 'function') {
      const { key: _k, ...rest } = attrs
      return <Slot key={key} {...rest} as={el.tag} minEmptyHeight={56} />
    }
    // fuera del editor (o sin slot): elemento vacío
    return createElement(el.tag, attrs)
  }
  if (isVoidTag(el.tag)) return createElement(el.tag, attrs)
  const children = (el.children ?? []).map((c, i) => renderSpec(c, props, i, null, editing))
  return createElement(el.tag, attrs, ...children)
}
