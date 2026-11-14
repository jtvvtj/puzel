// Compatibilidad: 'react-icons/fa' no está instalado en el registry; equivalentes con lucide-react / @iconify/react
import { Icon } from '@iconify/react'
import type { SVGProps } from 'react'

type P = Omit<SVGProps<SVGSVGElement>, 'ref'> & { size?: number | string; color?: string; title?: string }
const make = (icon: string) => ({ size, color, title, style, ...rest }: P) => <Icon icon={icon} width={size ?? '1em'} height={size ?? '1em'} style={{ color, ...style }} aria-label={title} {...(rest as object)} />
export const FaApple = make('fa-brands:apple')
export const FaAws = make('fa-brands:aws')
export const FaDocker = make('fa-brands:docker')
export const FaGithub = make('fa-brands:github')
export const FaGoogle = make('fa-brands:google')
export const FaInstagram = make('fa-brands:instagram')
export const FaLinkedin = make('fa-brands:linkedin')
export const FaNodeJs = make('fa-brands:node-js')
export const FaReact = make('fa-brands:react')
export const FaTwitter = make('fa-brands:twitter')
