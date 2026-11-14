// Compatibilidad: 'react-icons/si' no está instalado en el registry; equivalentes con lucide-react / @iconify/react
import { Icon } from '@iconify/react'
import type { SVGProps } from 'react'

type P = Omit<SVGProps<SVGSVGElement>, 'ref'> & { size?: number | string; color?: string; title?: string }
const make = (icon: string) => ({ size, color, title, style, ...rest }: P) => <Icon icon={icon} width={size ?? '1em'} height={size ?? '1em'} style={{ color, ...style }} aria-label={title} {...(rest as object)} />
export const SiFacebook = make('simple-icons:facebook')
export const SiNextdotjs = make('simple-icons:nextdotjs')
export const SiRedux = make('simple-icons:redux')
export const SiTypescript = make('simple-icons:typescript')
export const SiVercel = make('simple-icons:vercel')
