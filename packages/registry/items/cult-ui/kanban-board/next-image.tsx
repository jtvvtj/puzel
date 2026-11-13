// Shim de next/image → <img> (sin optimizador de imágenes)
import type { CSSProperties, ImgHTMLAttributes } from 'react'

export type StaticImport = { src: string; width?: number; height?: number; blurDataURL?: string }

export type ImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'width' | 'height'> & {
  src: string | { src: string; width?: number; height?: number }
  width?: number | string
  height?: number | string
  fill?: boolean
  priority?: boolean
  quality?: number
  placeholder?: string
  blurDataURL?: string
  unoptimized?: boolean
  loader?: unknown
  sizes?: string
}

export default function Image({ src, fill, priority, quality, placeholder, blurDataURL, unoptimized, loader, style, ...rest }: ImageProps) {
  void quality, void placeholder, void blurDataURL, void unoptimized, void loader
  const url = typeof src === 'string' ? src : src.src
  const fillStyle: CSSProperties = fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%' } : {}
  return <img src={url} loading={priority ? 'eager' : 'lazy'} style={{ ...fillStyle, ...style }} {...rest} />
}
