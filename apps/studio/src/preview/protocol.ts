import { basePiezas } from '@/escritorio/origen'

/** Mensajes entre el Studio (padre) y el iframe de preview. */
export type ToPreview =
  | { type: 'tgh:props'; props: Record<string, unknown> }
  | { type: 'tgh:theme'; theme: 'light' | 'dark' }
  | { type: 'tgh:remount' }
  /** modo playground: código ya transpilado (CommonJS) por archivo + archivo de entrada */
  | { type: 'tgh:code'; files: Record<string, string>; entry: string }

export type FromPreview =
  | { type: 'tgh:ready'; id: string }
  | { type: 'tgh:rendered'; id: string }
  | { type: 'tgh:error'; id: string; message: string }
  | { type: 'tgh:size'; id: string; height: number }

export type PreviewMode = 'demo' | 'component' | 'playground'

export function previewUrl(opts: { id: string; mode?: PreviewMode; theme?: 'light' | 'dark'; props?: Record<string, unknown> }) {
  const p = new URLSearchParams({ id: opts.id, mode: opts.mode ?? 'demo', theme: opts.theme ?? 'light' })
  if (opts.props) p.set('props', JSON.stringify(opts.props))
  return `${basePiezas()}preview.html?${p.toString()}`
}
