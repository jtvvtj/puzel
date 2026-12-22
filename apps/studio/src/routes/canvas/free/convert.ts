/**
 * «Convertir en página»: del canvas libre al árbol de Puck. La estructura la deduce `@puzel/layout-infer` (capas,
 * filas y columnas con su separación y alineación) y cada elemento pasa a una primitiva libre con sus medidas, así
 * la página exportada se ve como la dejó la persona, pero ordenada y adaptable (las filas se apilan en móvil).
 */
import { infer, type Box, type LNode } from '@puzel/layout-infer'
import type { PuckData, PuckNode } from '@puzel/exporter'
import { DEVICES, fuenteCss, type FreeDoc, type FreeEl } from './model'

const FRAME = '__mesa__'
let seq = 0
const nid = (t: string) => `${t}-${(++seq).toString(36)}${Math.random().toString(36).slice(2, 6)}`

function leaf(el: FreeEl): PuckNode {
  const p = el.props
  switch (el.type) {
    case 'text': {
      const size = Number(p.size) || 16
      return { type: 'FreeText', props: { id: nid('t'), text: p.text, tag: size >= 34 ? 'h1' : size >= 22 ? 'h2' : 'p', size, weight: p.weight, color: p.color, align: p.align, width: el.w, ...(fuenteCss(p.font) && { font: fuenteCss(p.font) }) } }
    }
    case 'image':
      return { type: 'FreeImage', props: { id: nid('img'), src: p.src, alt: p.alt, width: el.w, height: el.h, radius: p.radius, fit: p.fit } }
    case 'shape':
      return { type: 'FreeShape', props: { id: nid('shape'), width: el.w, height: el.h, fill: p.fill, radius: p.radius } }
    case 'button':
      return { type: 'FreeButton', props: { id: nid('btn'), label: p.label, href: p.href, background: p.background, color: p.color, size: p.size, radius: p.radius, width: el.w, height: el.h, ...(fuenteCss(p.font) && { font: fuenteCss(p.font) }) } }
    case 'component':
      // el componente del libro dentro de una capa con su tamaño
      return {
        type: 'FreeLayer',
        props: { id: nid('layer'), width: el.w, minHeight: el.h, padding: 0, background: '', image: '', radius: 0, align: 'start', children: [{ type: String(p.item), props: { id: nid('c'), ...(p.props as Record<string, unknown>) } }] },
      }
  }
}

function toNodes(n: LNode, byId: Map<string, FreeEl>, frameBg: string): PuckNode {
  if (n.kind === 'leaf') return n.id === FRAME ? { type: 'FreeGroup', props: { id: nid('g'), direction: 'column', gap: 0, padding: 0, align: 'start', justify: 'start', stackOnMobile: true, width: 0, items: [] } } : leaf(byId.get(n.id)!)
  if (n.kind === 'group') {
    const kids = n.children.map((c) => toNodes(c, byId, frameBg))
    // alineaciones mezcladas: el grupo estira a sus hijos y cada uno va en su propio grupo alineado
    const items = n.selfAlign
      ? kids.map((k, i) => ({ type: 'FreeGroup', props: { id: nid('g'), direction: n.dir === 'column' ? 'column' : 'row', gap: 0, padding: 0, align: n.selfAlign![i], justify: 'start', stackOnMobile: false, width: 0, items: [k] } }))
      : kids
    return { type: 'FreeGroup', props: { id: nid('g'), direction: n.dir, gap: n.gap, padding: 0, align: n.selfAlign ? 'stretch' : n.align, justify: 'start', stackOnMobile: true, width: 0, items } }
  }
  // capa: el fondo (imagen o forma) con el contenido encima, alineado como estaba
  const bg = n.id === FRAME ? null : byId.get(n.id)!
  const content = n.content ? [{ type: 'FreeGroup', props: { id: nid('g'), direction: 'column', gap: 0, padding: 0, align: n.hAlign === 'stretch' ? 'start' : n.hAlign, justify: 'start', stackOnMobile: true, width: 0, items: [toNodes(n.content, byId, frameBg)] } }] : []
  return {
    type: 'FreeLayer',
    props: {
      id: nid('layer'),
      width: n.id === FRAME ? 0 : n.rect.w,
      minHeight: n.id === FRAME ? 0 : n.rect.h,
      padding: n.padding,
      background: bg?.type === 'shape' ? bg.props.fill : n.id === FRAME ? frameBg : '',
      image: bg?.type === 'image' ? bg.props.src : '',
      radius: bg ? (bg.props.radius ?? 0) : 0,
      align: n.align,
      children: content,
    },
  }
}

/** Cajas para la inferencia: imágenes y formas pueden ser fondo de otros elementos. */
export const boxesOf = (els: FreeEl[]): Box[] => els.map((e) => ({ id: e.id, x: e.x, y: e.y, w: e.w, h: e.h, container: e.type === 'image' || e.type === 'shape' }))

export function toPuck(doc: FreeDoc, title?: string): PuckData {
  if (!doc.elements.length) return { root: { props: title ? { title } : {} }, content: [] }
  const byId = new Map(doc.elements.map((e) => [e.id, e]))
  const width = DEVICES[doc.device].width
  // la mesa misma es una capa: así se deducen sus márgenes y si el contenido iba centrado
  const tree = infer([{ id: FRAME, x: 0, y: 0, w: width, h: Math.max(doc.height, ...doc.elements.map((e) => e.y + e.h)), container: true }, ...boxesOf(doc.elements)])
  const content: PuckNode[] = []
  if (tree?.kind === 'layer' && tree.id === FRAME) content.push(toNodes(tree, byId, doc.background))
  else if (tree) content.push(toNodes(tree, byId, doc.background))
  return { root: { props: title ? { title } : {} }, content }
}
