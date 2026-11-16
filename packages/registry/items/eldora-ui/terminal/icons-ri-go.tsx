// Compatibilidad: 'react-icons/go' no está instalado en el registry; equivalentes con lucide-react / @iconify/react
import { Icon } from '@iconify/react'
import type { SVGProps } from 'react'

type P = Omit<SVGProps<SVGSVGElement>, 'ref'> & { size?: number | string; color?: string; title?: string }
const make = (icon: string) => ({ size, color, title, style, ...rest }: P) => <Icon icon={icon} width={size ?? '1em'} height={size ?? '1em'} style={{ color, ...style }} aria-label={title} {...rest} />
export const GoTerminal = make('octicon:terminal-16')
