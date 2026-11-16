/* Shim de next/image para el registry (sin Next.js): <img> nativo, ignora props propias de Next. */
import type { ImgHTMLAttributes } from 'react'

export type StaticImageData = { src: string; height: number; width: number; blurDataURL?: string }
export type StaticImport = StaticImageData | { default: StaticImageData }
type Src = string | StaticImageData | { src: string }
export type NextImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src: Src
  fill?: boolean
  priority?: boolean
  quality?: number
  placeholder?: string
  blurDataURL?: string
  unoptimized?: boolean
  loader?: unknown
}

export default function Image({ src, fill, priority, quality, placeholder, blurDataURL, unoptimized, loader, style, ...rest }: NextImageProps) {
  void quality, void placeholder, void blurDataURL, void unoptimized, void loader
  const url = typeof src === 'string' ? src : src.src
  return (
    <img
      src={url}
      loading={priority ? 'eager' : 'lazy'}
      style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...style } : style}
      {...rest}
    />
  )
}
