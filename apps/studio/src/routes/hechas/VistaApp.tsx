/**
 * Lo que se ve de una app ya hecha, en este orden: la foto de su sitio; si no hay, la primera captura de su README; si es
 * un programa de terminal, su primer ejemplo de uso dibujado en una terminal; y si no hay nada, una tarjeta con su tipo,
 * nombre, descripción y el color de su lenguaje. Cuando no es una foto real, se dice discretamente de dónde sale.
 */
import type { ComponentType, CSSProperties } from 'react'
import {
  AppWindow, Bot, BookOpen, Boxes, Calculator, ChartColumn, Code2, FlaskConical, Film, Gamepad2, GraduationCap, Image, LayoutDashboard, LayoutTemplate, ListChecks, Lock, Megaphone, MessagesSquare, Monitor, Network, Newspaper, Package, Palette, Plug, Radio, ShieldCheck, ShoppingCart, Sparkles, Stethoscope, Terminal, WandSparkles, Wrench,
} from '@/components/icons'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { useFoto } from '@/lib/taller'

export interface ConVista { repo: string; nombre: string; que: string; queEs?: boolean; sitio: string | null; lenguaje: string | null; terminal?: boolean; imagen?: boolean; ejemplo?: string | null; cat?: string | null }
export type Fuente = 'cargando' | 'sitio' | 'readme' | 'ejemplo' | 'tarjeta'

/** De dónde sale lo que se muestra. Pide la captura del README solo si el sitio no dio foto. */
export function useVista(a: ConVista, pedir = true): { fuente: Fuente; url: string | null } {
  const sitio = useFoto(pedir && a.sitio ? `/hechas/foto?repo=${encodeURIComponent(a.repo)}` : null)
  const sinSitio = pedir && (!a.sitio || sitio === null)
  const readme = useFoto(sinSitio && a.imagen ? `/hechas/imagen?repo=${encodeURIComponent(a.repo)}` : null)
  if (!pedir || (a.sitio && sitio === undefined)) return { fuente: 'cargando', url: null }
  if (sitio) return { fuente: 'sitio', url: sitio }
  if (a.imagen && readme === undefined) return { fuente: 'cargando', url: null }
  if (readme) return { fuente: 'readme', url: readme }
  return { fuente: a.terminal && a.ejemplo ? 'ejemplo' : 'tarjeta', url: null }
}

/** Colores de los lenguajes (los de GitHub). Los que no están salen de su nombre. */
const COLOR: Record<string, string> = {
  TypeScript: '#3178c6', JavaScript: '#e8d44d', Python: '#3572a5', Go: '#00add8', Rust: '#dea584', Java: '#b07219', Kotlin: '#a97bff', Swift: '#f05138', C: '#6e6e6e', 'C++': '#f34b7d', 'C#': '#178600', PHP: '#4f5d95', Ruby: '#a91e50', Dart: '#00b4ab', Shell: '#89e051', Vue: '#41b883', Svelte: '#ff3e00', HTML: '#e34c26', CSS: '#663399', Elixir: '#6e4a7e', Scala: '#c22d40', Lua: '#4a4ad0', Zig: '#ec915c', Haskell: '#5e5086', 'Jupyter Notebook': '#da5b0b', 'Objective-C': '#438eff', Clojure: '#db5855', Nim: '#e0b000', OCaml: '#ef7a08', R: '#198ce7', Julia: '#a270ba', Astro: '#ff5a03', MDX: '#fcb32c', Perl: '#0298c3', Erlang: '#b83998', Elm: '#60b5cc', 'F#': '#b845fc', Gleam: '#e58fd8', V: '#4f87c4', Assembly: '#6e4c13', PowerShell: '#012456', Nix: '#7e7eff', Solidity: '#aa6746', Groovy: '#4298b8', 'Vim Script': '#199f4b', 'Emacs Lisp': '#c065db', Crystal: '#776791', Fortran: '#4d41b1', Makefile: '#427819', Dockerfile: '#384d54',
}
export const colorDe = (lenguaje: string | null) => {
  if (!lenguaje) return 'var(--color-muted-foreground)'
  if (COLOR[lenguaje]) return COLOR[lenguaje]
  let h = 0
  for (const c of lenguaje) h = (h * 31 + c.charCodeAt(0)) % 360
  return `hsl(${h} 55% 50%)`
}
type Icono = ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
const ICONO: Record<string, Icono> = {
  ecommerce: ShoppingCart, 'blog-cms': Newspaper, dashboard: LayoutDashboard, landing: LayoutTemplate, saas: AppWindow, chat: MessagesSquare, crm: Boxes, erp: Boxes, 'crm-erp': Boxes, docs: BookOpen, finance: Calculator, 'finanzas-personales': Calculator, auth: Lock, forms: ListChecks, productivity: ListChecks, education: GraduationCap, health: Stethoscope, media: Film, analytics: ChartColumn, design: Palette, iot: Radio, juegos: Gamepad2, games: Gamepad2, programacion: Code2, devtools: Code2, ciencia: FlaskConical, seguridad: ShieldCheck, 'programas-base': Package, terminal: Terminal, 'apps-con-ia': Sparkles, agentes: Bot, 'aprendizaje-automatico': Network, 'ia-entrenar': Network, 'ia-imagenes': Image, 'ia-voz': Megaphone, 'ia-llm-local': Monitor, 'herramientas-ia': WandSparkles, electronica: Plug, 'ingenieria-inversa': Wrench,
}

/** La etiqueta chica de abajo: de dónde sale la imagen. */
function Origen({ children, icono: I }: { children: string; icono: Icono }) {
  return (
    <span className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-1 rounded-md border bg-card/90 px-1.5 py-0.5 text-xs text-muted-foreground backdrop-blur-sm">
      <I className="size-3.5" aria-hidden /> {children}
    </span>
  )
}

export function VistaApp({ a, grande = false, pedir = true, className }: { a: ConVista; grande?: boolean; pedir?: boolean; className?: string }) {
  const t = useT()
  const v = useVista(a, pedir)
  if (v.fuente === 'cargando')
    return (
      <span role="status" aria-label={t('pantalla-marco.foto.cargando')} className={cn('flex w-full items-center justify-center bg-fondo text-muted-foreground', className)}>
        <Image className="size-6 motion-safe:animate-pulse" aria-hidden />
      </span>
    )
  if (v.fuente === 'sitio') return <img src={v.url!} alt={t('pantalla-conectar-hechas.hechas.asi_se_ve', { nombre: a.nombre })} draggable={false} className={cn('block w-full object-cover object-top', className)} />
  if (v.fuente === 'readme')
    return (
      <div className={cn('relative w-full overflow-hidden bg-fondo', className)}>
        <img src={v.url!} alt={t('pantalla-conectar-hechas.vista.readme_alt', { nombre: a.nombre })} draggable={false} className={cn('block size-full', grande ? 'object-contain' : 'object-cover object-top')} />
        <Origen icono={Image}>{t('pantalla-conectar-hechas.vista.imagen_readme')}</Origen>
      </div>
    )
  if (v.fuente === 'ejemplo') return <TerminalDibujada a={a} grande={grande} className={className} />
  return <Tarjeta a={a} grande={grande} className={className} />
}

/** Una terminal dibujada con el ejemplo del README. Es solo texto: nada se ejecuta. */
function TerminalDibujada({ a, grande, className }: { a: ConVista; grande: boolean; className?: string }) {
  const t = useT()
  const lineas = (a.ejemplo ?? '').split('\n')
  return (
    <div role="img" aria-label={t('pantalla-conectar-hechas.vista.ejemplo_alt', { nombre: a.nombre })} className={cn('relative flex w-full flex-col justify-center overflow-hidden bg-fondo', grande ? 'p-8' : 'p-3 pb-9', className)}>
      <div className="flex max-h-full min-h-0 flex-col overflow-hidden rounded-lg border border-black/40 bg-[#16181d] shadow-sm" aria-hidden>
        <div className="flex shrink-0 items-center gap-1.5 border-b border-white/10 bg-[#1f2228] px-3 py-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-2 truncate font-mono text-[11px] text-white/50">{a.repo.split('/')[1]}</span>
        </div>
        <pre className={cn('min-h-0 overflow-hidden px-3 font-mono leading-relaxed whitespace-pre text-[#d7dae0]', grande ? 'py-4 text-[15px]' : 'py-2 text-[11.5px]')}>
          {lineas.map((l, i) => {
            const p = /^(\s*)(\$|>|%)(\s)(.*)$/.exec(l)
            return (
              <div key={i} className={cn('truncate', l.trim().startsWith('#') && 'text-[#7f8794]')}>
                {p ? <>{p[1]}<span className="text-[#5fd38d]">{p[2]}</span>{p[3]}<span className="text-white">{p[4]}</span></> : l || ' '}
              </div>
            )
          })}
        </pre>
      </div>
      <Origen icono={Terminal}>{t('pantalla-conectar-hechas.vista.ejemplo_uso')}</Origen>
    </div>
  )
}

/** Sin foto ni imagen: su tipo, su nombre y qué es, con el color de su lenguaje. */
function Tarjeta({ a, grande, className }: { a: ConVista; grande: boolean; className?: string }) {
  const t = useT()
  const I = (a.cat && ICONO[a.cat]) || (a.terminal ? Terminal : AppWindow)
  const color = colorDe(a.lenguaje)
  const estilo = { '--c': color, backgroundImage: 'radial-gradient(120% 90% at 100% 0%, color-mix(in oklab, var(--c) 22%, transparent), transparent 60%), linear-gradient(180deg, color-mix(in oklab, var(--c) 6%, var(--color-card)), var(--color-card))' } as CSSProperties
  return (
    <div role="img" aria-label={t('pantalla-conectar-hechas.vista.tarjeta_alt', { nombre: a.nombre })} style={estilo} className={cn('relative flex w-full flex-col justify-between overflow-hidden bg-card', grande ? 'gap-6 p-8' : 'gap-3 p-4', className)}>
      <div aria-hidden className="pointer-events-none absolute -right-6 -bottom-8 opacity-[0.07]" style={{ color }}>
        <I className={grande ? 'size-64' : 'size-36'} aria-hidden />
      </div>
      <span aria-hidden className={cn('flex shrink-0 items-center justify-center rounded-xl border', grande ? 'size-16' : 'size-11')} style={{ color, backgroundColor: `color-mix(in oklab, ${color} 14%, var(--color-card))`, borderColor: `color-mix(in oklab, ${color} 30%, transparent)` }}>
        <I className={grande ? 'size-8' : 'size-5.5'} aria-hidden />
      </span>
      <div aria-hidden className="relative min-w-0">
        <p className={cn('truncate font-semibold tracking-tight text-foreground', grande ? 'text-3xl' : 'text-lg')}>{a.nombre}</p>
        {a.que && <p className={cn('mt-1 text-muted-foreground', grande ? 'line-clamp-3 max-w-[56ch] text-base' : 'line-clamp-2 text-[13px] leading-snug')} lang={a.queEs ? undefined : 'en'}>{a.que}</p>}
        {a.lenguaje && (
          <p className={cn('mt-2 flex items-center gap-1.5 text-muted-foreground', grande ? 'text-sm' : 'text-xs')}>
            <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} /> {a.lenguaje}
          </p>
        )}
      </div>
    </div>
  )
}
