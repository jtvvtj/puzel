/**
 * Íconos planos del «Diseño del sistema»: uno por tipo de componente (trazo de 1,8 px, 24×24), el cuadrito de la tarjeta
 * con el logo oficial del proveedor cuando lo hay (data/infra/logos → IconoConexion de la Tienda → ícono del tipo), y la
 * marca del origen (en el código, en la configuración, en tu cuenta, lo agregaste tú, recomendado). Decorativos: el
 * nombre va siempre escrito al lado.
 */
import { logoDe } from '@/components/LogoDe'
import { cn } from '@/lib/cn'
import { IconoConexion } from '@/routes/conexiones/IconoConexion'
import { type Componente, type Franja, type Origen, type TipoComponente } from './modelo'

const TRAZOS: Record<TipoComponente | 'grupo', string> = {
  navegador: 'M3 4h18v16H3zM3 9h18M7 13h6M7 16h4',
  movil: 'M7 2h10v20H7zM11 18h2',
  admin: 'M3 4h18v13H3zM8 21h8M12 17v4M8 12l2-3 2 2 3-4',
  cdn: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18',
  dns: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18',
  middleware: 'M4 6h16M4 12h16M4 18h16M9 3v6M15 9v6M9 15v6',
  proxy: 'M3 12h6M15 12h6M9 7h6v10H9zM18 9l3 3-3 3',
  web: 'M3 4h18v16H3zM3 9h18M8 13l-2 2 2 2M16 13l2 2-2 2',
  api: 'M8 3H6a2 2 0 00-2 2v4l-2 3 2 3v4a2 2 0 002 2h2M16 3h2a2 2 0 012 2v4l2 3-2 3v4a2 2 0 01-2 2h-2M9 12h6M13 9l3 3-3 3',
  worker: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  cron: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
  funcion: 'M5 20l6-16M10 12h6M13 4c3 0 3 2 3 4M8 20c-3 0-3-2-3-4',
  'tiempo-real': 'M4 12h3l2-6 4 12 2-6h5',
  base: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  cache: 'M13 2L4 14h7l-1 8 9-12h-7z',
  archivos: 'M3 7h7l2 2h9v11H3zM3 7V5h6',
  cola: 'M3 6h4v12H3zM10 6h4v12h-4zM17 6h4v12h-4z',
  busqueda: 'M10 4a6 6 0 100 12 6 6 0 000-12zM15 15l6 6',
  pagos: 'M2 6h20v12H2zM2 10h20M6 15h4',
  correo: 'M3 5h18v14H3zM3 6l9 7 9-7',
  sms: 'M4 4h16v12H8l-4 4zM8 9h8M8 12h5',
  ia: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM19 15l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  auth: 'M7 11V8a5 5 0 0110 0v3M5 11h14v10H5zM12 15v2',
  mapas: 'M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12zM12 6.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
  analitica: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  tercero: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  nube: 'M7 18a5 5 0 01-.5-10A6 6 0 0118 9a4.5 4.5 0 01-.5 9z',
  errores: 'M12 3l10 18H2zM12 10v5M12 18v.5',
  logs: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
  metricas: 'M3 17l5-6 4 3 8-9M15 5h5v5',
  grupo: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
}
export function IconoTipo({ tipo, className }: { tipo: TipoComponente | 'grupo'; className?: string }) {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={TRAZOS[tipo] ?? TRAZOS.tercero} />
    </svg>
  )
}

/** El cuadrito de la tarjeta: logo oficial si hay, ícono de la Tienda si es una conexión, o el ícono del tipo. */
export function Cuadrito({ c, franja, tam = 34 }: { c?: Componente; franja: Franja; tam?: number }) {
  const caja = 'inline-grid shrink-0 place-items-center rounded-[8px]'
  const st = { width: tam, height: tam }
  const p = c?.proveedor
  const oficial = p ? (logoDe(p.id) ?? logoDe(p.nombre)) : null
  if (oficial?.claro) {
    return (
      <span className={cn(caja, 'bg-white', oficial.oscuro && 'dark:bg-[#121314]')} style={st} aria-hidden data-logo={p!.id}>
        <img src={oficial.claro} alt="" className={cn('size-[58%] object-contain', oficial.oscuro && 'dark:hidden')} />
        {oficial.oscuro && <img src={oficial.oscuro} alt="" className="size-[58%] object-contain not-dark:hidden" />}
      </span>
    )
  }
  if (p?.conexion) {
    return (
      <span className={cn(caja, 'bg-white dark:bg-white/90')} style={st} aria-hidden data-logo={p.conexion}>
        <IconoConexion c={{ nombre: p.nombre, categoria: c?.tipo === 'pagos' ? 'pagos' : c?.tipo === 'ia' ? 'ia' : c?.tipo === 'correo' || c?.tipo === 'sms' ? 'mensajes' : 'datos', icono: `${p.conexion}.png` }} tam="xs" />
      </span>
    )
  }
  return (
    <span className={cn(caja, 'pz-tinte')} style={{ ...st, ['--tinte' as string]: `var(--f-${franja})` }} aria-hidden>
      <IconoTipo tipo={c?.tipo ?? 'grupo'} />
    </span>
  )
}

const MARCAS: Record<Origen, string> = {
  codigo: 'M8 7l-5 5 5 5M16 7l5 5-5 5',
  config: 'M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1',
  cuenta: 'M7 18a5 5 0 01-.5-10A6 6 0 0118 9a4.5 4.5 0 01-.5 9z',
  persona: 'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',
  recomendado: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z',
}
export function MarcaOrigen({ origen, className }: { origen: Origen; className?: string }) {
  return (
    <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={MARCAS[origen]} />
    </svg>
  )
}

