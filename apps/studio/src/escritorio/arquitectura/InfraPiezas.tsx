/**
 * Piezas comunes de «Infraestructura»: colores de los dos temas, el ícono de cada parte, el logo del proveedor y las
 * etiquetas de origen y estado. Plano, sin bordes ni sombras: zonas por tono de fondo y color solo como marcador.
 */
import type { ComponentType, ReactNode } from 'react'
import Activity from 'lucide-react/icons/activity'
import AppWindow from 'lucide-react/icons/app-window'
import Bug from 'lucide-react/icons/bug'
import ChartColumn from 'lucide-react/icons/chart-column'
import Clock from 'lucide-react/icons/clock'
import Cloud from 'lucide-react/icons/cloud'
import Cog from 'lucide-react/icons/cog'
import CreditCard from 'lucide-react/icons/credit-card'
import Database from 'lucide-react/icons/database'
import Gauge from 'lucide-react/icons/gauge'
import GitBranch from 'lucide-react/icons/git-branch'
import Globe from 'lucide-react/icons/globe'
import HardDrive from 'lucide-react/icons/hard-drive'
import Inbox from 'lucide-react/icons/inbox'
import KeyRound from 'lucide-react/icons/key-round'
import Link2 from 'lucide-react/icons/link'
import Mail from 'lucide-react/icons/mail'
import MapIcon from 'lucide-react/icons/map'
import MessageSquare from 'lucide-react/icons/message-square'
import Monitor from 'lucide-react/icons/monitor'
import Network from 'lucide-react/icons/network'
import PanelsTopLeft from 'lucide-react/icons/panels-top-left'
import Plug from 'lucide-react/icons/plug'
import Radio from 'lucide-react/icons/radio'
import ScrollText from 'lucide-react/icons/scroll-text'
import Search from 'lucide-react/icons/search'
import Server from 'lucide-react/icons/server'
import Shield from 'lucide-react/icons/shield'
import Smartphone from 'lucide-react/icons/smartphone'
import Sparkles from 'lucide-react/icons/sparkles'
import UserCog from 'lucide-react/icons/user-cog'
import Users from 'lucide-react/icons/users'
import Zap from 'lucide-react/icons/zap'
import { logoDe } from '@/components/LogoDe'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { etiquetaOrigen } from './infra-modelo'
import type { Capa, Componente, Estado, Origen, TipoComponente } from './infra-tipos'

/** Colores de los dos temas (claro por defecto; `.dark` arriba los cambia). */
export const CSS_INFRA = `
.pz-infra{--i-fondo:#ffffff;--i-banda:#f5f6f8;--i-alt:#fafbfc;--i-cab:#f0f1f3;--i-chip:#e8eaed;--i-chip-h:#dcdfe3;--i-tarjeta:#ffffff;--i-mapa:#eef0f3;--i-franja1:#e6e8ec;--i-franja2:#e2e5e9;--i-tx:#24292f;--i-tx-f:#0d1117;--i-tx2:#57606a;--i-tx3:#6e7781;--i-linea:#8c959f;--i-ambar:#9a6700;--i-ambar-bg:#fff5d6;--i-verde:#1a7f37;--i-acento:#0969da;--i-sel:#dde9f8;--i-seg:#e8eaed;--i-seg-on:#ffffff;--i-rojo:#cf222e;
--c-cliente:#1f8a80;--c-borde:#8250df;--c-servidor:#0969da;--c-datos:#8250df;--c-terceros:#9a6700;--c-observabilidad:#cf222e;--c-ci:#57606a}
.dark .pz-infra{--i-fondo:#1e1f22;--i-banda:#232427;--i-alt:#212226;--i-cab:#232427;--i-chip:#2f3135;--i-chip-h:#3a3d41;--i-tarjeta:#2b2d31;--i-mapa:#191a1c;--i-franja1:#1d1e21;--i-franja2:#212226;--i-tx:#dfe1e5;--i-tx-f:#f0f1f3;--i-tx2:#9da0a6;--i-tx3:#8b8f96;--i-linea:#5a5e65;--i-ambar:#d9a440;--i-ambar-bg:#2d2717;--i-verde:#7fcf96;--i-acento:#6cb6eb;--i-sel:#28374a;--i-seg:#1a1b1e;--i-seg-on:#3a3d41;--i-rojo:#f08a8a;
--c-cliente:#4fc0b2;--c-borde:#c49cf0;--c-servidor:#6cb6eb;--c-datos:#b49cf0;--c-terceros:#d9a440;--c-observabilidad:#f08a8a;--c-ci:#c4c7cc}
.pz-infra{font-size:13px;color:var(--i-tx)}
.pz-infra .pz-mono{font-family:var(--font-mono)}
.pz-infra button:focus-visible,.pz-infra a:focus-visible,.pz-infra select:focus-visible,.pz-infra input:focus-visible,.pz-infra [tabindex]:focus-visible{outline:2px solid var(--i-acento);outline-offset:2px}
`

const ICONO: Record<TipoComponente, ComponentType<{ className?: string; strokeWidth?: number }>> = {
  navegador: AppWindow, movil: Smartphone, admin: UserCog,
  cdn: Globe, middleware: Shield, proxy: Network, dns: Link2,
  web: PanelsTopLeft, api: Server, worker: Cog, cron: Clock, funcion: Zap, 'tiempo-real': Radio,
  base: Database, cache: Gauge, archivos: HardDrive, cola: Inbox, busqueda: Search,
  pagos: CreditCard, correo: Mail, sms: MessageSquare, ia: Sparkles, auth: KeyRound, mapas: MapIcon, analitica: ChartColumn, tercero: Plug, nube: Cloud,
  errores: Bug, logs: ScrollText, metricas: Activity,
}
export const colorCapa = (capa: Capa | 'ci' | 'personas') => (capa === 'personas' ? 'var(--c-cliente)' : `var(--c-${capa})`)

/** El ícono de la parte, en un cuadrado con el tinte de su capa. */
export function IconoParte({ tipo, capa, tam = 30, personas, ci }: { tipo?: TipoComponente; capa: Capa | 'ci' | 'personas'; tam?: number; personas?: boolean; ci?: boolean }) {
  const I = personas ? Users : ci ? GitBranch : tipo ? ICONO[tipo] ?? Plug : Plug
  const color = colorCapa(capa)
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-[7px]" style={{ width: tam, height: tam, color, background: `color-mix(in srgb, ${color} 16%, transparent)` }}>
      <I className={tam > 32 ? 'size-[18px]' : 'size-4'} strokeWidth={1.8} />
    </span>
  )
}

/** Logo oficial del proveedor (data/infra/logos, variante para fondo claro u oscuro), o su ícono neutro con el tinte. */
export function LogoProveedor({ nombre, id, tipo, capa, tam = 30 }: { nombre?: string; id?: string; tipo?: TipoComponente; capa: Capa; tam?: number }) {
  const l = (id && logoDe(id)) || (nombre && logoDe(nombre)) || null
  if (!l?.claro) return <IconoParte tipo={tipo} capa={capa} tam={tam} />
  const img = Math.round(tam * 0.58)
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-[7px] bg-[var(--i-chip)]" style={{ width: tam, height: tam }} data-logo={id ?? nombre}>
      <img src={l.claro} alt="" className={cn('object-contain', l.oscuro && 'dark:hidden')} style={{ width: img, height: img }} />
      {l.oscuro && <img src={l.oscuro} alt="" className="object-contain not-dark:hidden" style={{ width: img, height: img }} />}
    </span>
  )
}
/** Nombre legible de un proveedor del despliegue ('vercel' → «Vercel»). */
const NOMBRES: Record<string, string> = { vercel: 'Vercel', netlify: 'Netlify', cloudflare: 'Cloudflare', render: 'Render', railway: 'Railway', fly: 'Fly.io', aws: 'AWS', gcp: 'Google Cloud', supabase: 'Supabase', neon: 'Neon', resend: 'Resend', stripe: 'Stripe', sentry: 'Sentry', github: 'GitHub', heroku: 'Heroku', firebase: 'Firebase', upstash: 'Upstash', computador: '' }
export const nombreProveedor = (id: string, c?: Componente) => (c?.proveedor?.id === id ? c.proveedor.nombre : undefined) ?? NOMBRES[id] ?? id

export function EtiquetaOrigen({ origen, fecha, chica }: { origen: Origen; fecha?: string; chica?: boolean }) {
  const tono = origen === 'recomendado' ? 'var(--i-acento)' : origen === 'cuenta' ? 'var(--i-verde)' : origen === 'persona' ? 'var(--i-ambar)' : 'var(--i-tx2)'
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded px-1.5 whitespace-nowrap', chica ? 'h-[18px] text-[11px]' : 'h-5 text-[12px]')} style={{ background: 'var(--i-chip)', color: 'var(--i-tx2)' }} data-origen={origen}>
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: tono }} />
      {etiquetaOrigen(origen, fecha)}
    </span>
  )
}

export function EtiquetaEstado({ estado }: { estado: Estado }) {
  const t = useT()
  const color = estado === 'funciona' ? 'var(--i-verde)' : estado === 'falta' || estado === 'prueba' ? 'var(--i-ambar)' : 'var(--i-tx3)'
  return (
    <span className="inline-flex h-5 items-center gap-1.5 rounded px-1.5 text-[12px] whitespace-nowrap" style={{ background: 'var(--i-chip)', color: 'var(--i-tx2)' }}>
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: color }} />
      {t(`arquitectura-infra.estado.${estado}`)}
    </span>
  )
}

export const Rotulo = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn('text-[11px] font-semibold tracking-[0.05em] text-[var(--i-tx3)] uppercase', className)}>{children}</span>
)

/** Abrir un archivo en «Archivos»: se suma a sus pestañas y queda a la vista (igual que el mapa). */
export function abrirEnArchivos(app: string, ruta: string) {
  const k = `puzel-pestanas:${app}`
  let antes: { pestanas: string[]; activa: string | null } = { pestanas: [], activa: null }
  try {
    antes = JSON.parse(localStorage.getItem(k) ?? 'null') ?? antes
  } catch {}
  const pestanas = antes.pestanas.includes(ruta) ? antes.pestanas : [...antes.pestanas, ruta].slice(-20)
  localStorage.setItem(k, JSON.stringify({ pestanas, activa: ruta }))
}

export const BOTON = 'inline-flex h-[26px] cursor-pointer items-center gap-1.5 rounded px-2.5 text-[12px] whitespace-nowrap bg-[var(--i-chip)] text-[var(--i-tx)] hover:bg-[var(--i-chip-h)] disabled:cursor-default disabled:opacity-50'
export const BOTON_FUERTE = 'inline-flex h-[26px] cursor-pointer items-center gap-1.5 rounded px-2.5 text-[12px] font-medium whitespace-nowrap bg-[var(--i-acento)] text-white hover:opacity-90 dark:text-[#10161d] disabled:cursor-default disabled:opacity-50'
