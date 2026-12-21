/** Las partes que se repiten en las páginas de «Mi app», con el mismo aspecto en todas. */
import { useEffect, useId, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { AlertTriangle, Check, ChevronDown, Image, ImageOff, Puzzle } from '@/components/icons'
import { cn } from '@/lib/cn'
import { useFoto, useMia } from '@/lib/taller'
import { btn } from './ui'

export function Hoja({ titulo, bajada, acciones, ancho = 'max-w-[1120px]', children }: { titulo: ReactNode; bajada?: ReactNode; acciones?: ReactNode; ancho?: string; children: ReactNode }) {
  return (
    <div className="h-full overflow-y-auto">
      <div className={cn('mx-auto flex flex-col gap-5 px-4 pt-6 pb-10 text-[15px] sm:px-8 sm:pt-8', ancho)}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 flex-[1_1_320px]">
            <h1 className="text-[26px] leading-tight font-semibold tracking-tight text-balance sm:text-[28px]">{titulo}</h1>
            {bajada && <p className="mt-1.5 max-w-[68ch] text-base text-pretty text-muted-foreground">{bajada}</p>}
          </div>
          {acciones && <div className="flex flex-wrap items-center gap-2.5">{acciones}</div>}
        </div>
        {children}
      </div>
    </div>
  )
}
export const Caja = ({ className, children }: { className?: string; children: ReactNode }) => <section className={cn('min-w-0 rounded-xl border bg-card', className)}>{children}</section>
export function Cabeza({ children, nota, der }: { children: ReactNode; nota?: ReactNode; der?: ReactNode }) {
  return (
    <div className="flex min-h-[54px] flex-wrap items-center gap-x-3 gap-y-2 border-b px-5 py-2.5">
      <h2 className="text-base font-semibold">{children}</h2>
      {nota && <span className="text-sm text-muted-foreground">{nota}</span>}
      {der && <div className="ml-auto flex items-center gap-2">{der}</div>}
    </div>
  )
}
export const Lista = ({ children }: { children: ReactNode }) => <ul className="divide-y">{children}</ul>
export function Renglon({ antes, titulo, detalle, children }: { antes?: ReactNode; titulo: ReactNode; detalle?: ReactNode; children?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-5 py-3.5">
      {antes}
      <div className="min-w-0 flex-[1_1_220px]">
        <div className="font-semibold break-words">{titulo}</div>
        {detalle && <div className="text-sm break-words text-muted-foreground">{detalle}</div>}
      </div>
      {children}
    </li>
  )
}
export function Punto({ estado = 'listo' }: { estado?: 'listo' | 'ahora' | 'falta' | 'mal' }) {
  const texto = { listo: 'Listo', ahora: 'Sigue este', falta: 'Pendiente', mal: 'Con un problema' }[estado]
  return (
    <span role="img" aria-label={texto} className={cn('grid size-6 shrink-0 place-items-center rounded-[7px]', estado === 'listo' && 'pz-azul', estado === 'ahora' && 'border-2 border-ring', estado === 'falta' && 'border border-dashed border-tenue', estado === 'mal' && 'border border-destructive text-destructive')}>
      {estado === 'listo' && <Check className="size-3.5" />}
      {estado === 'ahora' && <span className="size-2 rounded-[2px] bg-ring" />}
      {estado === 'mal' && <AlertTriangle className="size-3.5" />}
    </span>
  )
}
export const Etiqueta = ({ children, azul }: { children: ReactNode; azul?: boolean }) => <span className={cn('inline-flex h-6 shrink-0 items-center rounded-md border border-input px-2 text-[13px] whitespace-nowrap', azul ? 'text-enlace' : 'text-muted-foreground')}>{children}</span>
export function Barra({ parte, className }: { parte: number; className?: string }) {
  return (
    <span className={cn('flex h-2 min-w-20 flex-1 gap-[3px]', className)} aria-hidden>
      <span className="rounded-[2px] bg-ring transition-[flex-basis] duration-500" style={{ flexBasis: `${Math.max(0, Math.min(100, parte))}%` }} />
      <span className="flex-1 rounded-[2px] bg-input" />
    </span>
  )
}
export function Numero({ titulo, valor, nota }: { titulo: string; valor: ReactNode; nota?: ReactNode }) {
  return (
    <div className="min-w-0 flex-[1_1_160px] rounded-xl border bg-card px-5 py-4">
      <div className="text-sm text-muted-foreground">{titulo}</div>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-2xl font-semibold tracking-tight tabular-nums">
        {valor}
        {nota && <span className="text-sm font-normal tracking-normal text-muted-foreground">{nota}</span>}
      </div>
    </div>
  )
}
export function Dicho({ tono = 'mal', titulo, children, der }: { tono?: 'mal' | 'aviso' | 'azul'; titulo?: ReactNode; children?: ReactNode; der?: ReactNode }) {
  return (
    <div role={tono === 'mal' ? 'alert' : 'status'} className={cn('flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border px-5 py-4', tono === 'mal' && 'border-destructive bg-destructive/8', tono === 'aviso' && 'border-aviso/70 bg-card', tono === 'azul' && 'border-ring bg-card')}>
      <div className="min-w-0 flex-[1_1_280px]">
        {titulo && <div className="font-semibold">{titulo}</div>}
        {children && <div className="break-words text-foreground/85">{children}</div>}
      </div>
      {der && <div className="flex flex-wrap gap-2">{der}</div>}
    </div>
  )
}
export function Pestanas<T extends string>({ opciones, valor, alCambiar, etiqueta }: { opciones: [T, ReactNode][]; valor: T; alCambiar: (v: T) => void; etiqueta: string }) {
  const id = useId()
  return (
    <div role="radiogroup" aria-label={etiqueta} className="inline-flex max-w-full flex-wrap gap-0.5 self-start rounded-[10px] border bg-fondo p-[3px]">
      {opciones.map(([v, t]) => (
        <label key={v} className={cn('relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[7px] px-3 text-sm font-medium whitespace-nowrap select-none has-focus-visible:outline-2 has-focus-visible:outline-ring [&_svg]:size-4', v === valor ? 'pz-gris' : 'border border-transparent text-muted-foreground hover:text-foreground')}>
          <input type="radio" name={id} className="sr-only" checked={v === valor} onChange={() => alCambiar(v)} />
          {t}
        </label>
      ))}
    </div>
  )
}
export const entrada = 'w-full min-w-0 rounded-[9px] border border-input bg-background px-3.5 py-2.5 text-base dark:bg-fondo shadow-[inset_0_1px_3px_rgb(0_0_0/0.15)] outline-none placeholder:text-tenue focus-visible:ring-2 focus-visible:ring-ring dark:shadow-[inset_0_1px_3px_rgb(0_0_0/0.35)]'

/** Una foto que se pide al taller. Si no hay, lo dice: nunca una imagen inventada. */
export function Foto({ ruta, alt, sin = 'Todavía no hay foto', className }: { ruta: string | null; alt: string; sin?: string; className?: string }) {
  const u = useFoto(ruta)
  if (u) return <img src={u} alt={alt} className={cn('block w-full object-cover object-top', className)} />
  return (
    <span role={u === undefined ? 'status' : 'img'} aria-label={u === undefined ? 'Cargando la foto' : sin} className={cn('flex w-full flex-col items-center justify-center gap-2 bg-fondo text-center text-sm text-muted-foreground', className)}>
      {u === undefined ? <Image className="size-6 motion-safe:animate-pulse" /> : <><ImageOff className="size-6" />{sin}</>}
    </span>
  )
}

/** Carga las apps y deja elegir con cuál se trabaja. */
export function useMiApp() {
  const { apps, id, error, cargar } = useMia()
  useEffect(() => {
    if (!apps) void cargar()
  }, [apps, cargar])
  return { apps, error, app: apps?.find((a) => a.id === id) ?? null }
}
export function ElegirApp() {
  const { apps, id, elegir } = useMia()
  if (!apps || apps.length < 2) return null
  return (
    <label className="pz-gris relative inline-flex h-10 max-w-full items-center gap-2 rounded-lg pr-9 pl-3 text-[15px] has-focus-visible:outline-2 has-focus-visible:outline-ring">
      <Puzzle className="size-4 shrink-0 opacity-80" aria-hidden />
      <span className="sr-only">Con qué app trabajas</span>
      <select value={id ?? ''} onChange={(e) => elegir(e.target.value)} className="max-w-52 cursor-pointer appearance-none truncate bg-transparent outline-none [&>option]:bg-background [&>option]:text-foreground">
        {apps.map((a) => (
          <option key={a.id} value={a.id}>
            {a.nombre}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 size-4" aria-hidden />
    </label>
  )
}
/** Lo que se muestra en «Mi app» cuando todavía no hay ninguna. */
export function SinApp({ para }: { para: string }) {
  return (
    <div className="grid h-full place-items-center px-6 text-center">
      <div className="max-w-md">
        <h1 className="text-2xl font-semibold">Todavía no tienes una app</h1>
        <p className="mt-2 text-base text-muted-foreground">{para}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/crear" search={{}} className={btn({ variant: 'primary', size: 'lg' })}>
            Crear una app
          </Link>
          <Link to="/hechas" search={{}} className={btn({ size: 'lg' })}>
            Empezar con una ya hecha
          </Link>
        </div>
      </div>
    </div>
  )
}
export const Espera = ({ children = 'Un momento…' }: { children?: ReactNode }) => (
  <p role="status" className="p-8 text-base text-muted-foreground">
    {children}
  </p>
)
