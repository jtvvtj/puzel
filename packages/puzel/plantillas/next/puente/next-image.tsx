import type { CSSProperties, ImgHTMLAttributes, Ref } from "react"

export interface StaticImageData { src: string; height: number; width: number; blurDataURL?: string }
export type StaticImport = StaticImageData | { default: StaticImageData }
export type ImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "width" | "height" | "alt"> & { src: string | StaticImport; alt: string; width?: number | `${number}`; height?: number | `${number}`; fill?: boolean; priority?: boolean; preload?: boolean; quality?: number | `${number}`; placeholder?: string; blurDataURL?: string; unoptimized?: boolean; loader?: unknown; overrideSrc?: string; onLoadingComplete?: unknown; ref?: Ref<HTMLImageElement> }
export default function Image({ src, fill, priority, preload, quality: _q, placeholder: _p, blurDataURL: _b, unoptimized: _u, loader: _l, overrideSrc, onLoadingComplete: _o, style, alt, loading, ...p }: ImageProps) {
  const d = typeof src === "string" ? null : "default" in src ? src.default : src
  const s: CSSProperties | undefined = fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style
  const ya = priority || preload
  return <img alt={alt} src={overrideSrc ?? d?.src ?? (src as string)} {...(d && !fill ? { width: d.width, height: d.height } : {})} loading={loading ?? (ya ? "eager" : "lazy")} fetchPriority={ya ? "high" : undefined} decoding="async" style={s} {...p} />
}
export const getImageProps = (p: ImageProps) => ({ props: { src: p.src as string, alt: p.alt, width: p.width, height: p.height } })
