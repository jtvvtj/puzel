/**
 * Elegir qué IA trabaja: una lista desplegable propia (el <select> del sistema no admite imágenes) con el símbolo de cada
 * programa al lado, igual que en la terminal, y los modelos agrupados por cómo se pagan. Se usa con el teclado: flechas,
 * Inicio/Fin, Enter o Espacio para elegir, Escape para cerrar, y escribir la primera letra salta a ese modelo. Usa la
 * misma base que los demás selectores de Puzel (components/Selector.tsx).
 */
import { useMemo } from 'react'
import { logoDe } from '@/components/LogoDe'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { Selector, type OpcionSelector } from '@/components/Selector'

export interface OpcionIA { agente: string; modelo: string; titulo: string; programa?: string }
type Grupo = 'gratis' | 'local' | 'claude' | 'codex' | 'plan' | 'uso'
/** Un grupo por programa; el de OpenCode va en dos, porque unos modelos son gratis y otros piden su plan. */
export const grupoDe = (o: OpcionIA): Grupo => (o.modelo.startsWith('local/') ? 'local' : o.modelo.endsWith('-free') ? 'gratis' : o.modelo.startsWith('opencode-go/') ? 'plan' : o.agente === 'claude' || o.agente === 'codex' ? o.agente : 'uso')
/** La lista del plan es la más larga: va después, para que Claude y Codex no queden al fondo. */
const ORDEN: Grupo[] = ['gratis', 'local', 'claude', 'codex', 'plan', 'uso']
/** «DeepSeek V4.1 Flash, gratis» → «DeepSeek V4.1 Flash»: dentro de la lista, el encabezado ya dice cómo se paga. */
const nombre = (o: OpcionIA) => o.titulo.split(/[,，]/)[0]!.trim()

/** El símbolo del programa: su logo (data/infra/logos: OpenCode el oficial; Claude Code y Codex el ícono público de su
 *  sitio, ver docs/permisos-logos.md). Si se quita el archivo, Claude Code vuelve al ✳ de su título y los demás a un punto. */
export function LogoIA({ agente, className }: { agente: string; className?: string }) {
  const l = agente ? logoDe(agente) : null
  if (!l?.claro && agente === 'claude') return <span aria-hidden className={cn('grid w-4 shrink-0 place-items-center text-[15px] leading-none text-[#c96442] dark:text-[#e8be74]', className)}>✳</span>
  if (l?.claro)
    return (
      <span aria-hidden className={cn('grid w-4 shrink-0 place-items-center', className)}>
        <img src={l.claro} alt="" className={cn('h-3.5 w-auto', l.oscuro && 'dark:hidden')} />
        {l.oscuro && <img src={l.oscuro} alt="" className="h-3.5 w-auto not-dark:hidden" />}
      </span>
    )
  return <span aria-hidden className={cn('grid w-4 shrink-0 place-items-center', className)}><span className="size-2 rounded-full bg-muted-foreground/60" /></span>
}

export function ElegirModelo({
  opciones,
  valor,
  alElegir,
  etiqueta,
  id,
  chico,
  disabled,
  className,
}: {
  opciones: OpcionIA[]
  /** el modelo elegido */
  valor: string
  alElegir: (o: OpcionIA) => void
  /** para lectores de pantalla, si no hay un <label htmlFor> */
  etiqueta?: string
  id?: string
  /** la versión chica, para la barra del chat */
  chico?: boolean
  disabled?: boolean
  className?: string
}) {
  const t = useT()
  const clave = (o: OpcionIA) => `${o.agente}|${o.modelo}`
  // en el orden de los grupos, con el símbolo de cada programa
  const lista = useMemo<OpcionSelector[]>(
    () =>
      ORDEN.flatMap((g) =>
        opciones
          .filter((o) => grupoDe(o) === g)
          .map((o) => ({ valor: clave(o), texto: nombre(o), grupo: t(`pantalla-barrido.ia.${g}`), icono: <LogoIA agente={o.agente} />, detalle: chico ? undefined : o.programa })),
      ),
    [opciones, chico, t],
  )
  // si la de tu computador ya no está, no se muestra otra en su lugar: esa sería de internet
  const actual = opciones.find((o) => o.modelo === valor) ?? (valor.startsWith('local/') ? undefined : opciones[0])
  return (
    <Selector
      id={id}
      etiqueta={etiqueta}
      valor={actual ? clave(actual) : ''}
      onCambio={(v) => {
        const o = opciones.find((x) => clave(x) === v)
        if (o) alElegir(o)
      }}
      opciones={lista}
      tamano={chico ? 'compacto' : 'grande'}
      estilo={chico ? 'plano' : 'campo'}
      textoBoton={actual?.titulo}
      vacio={t(opciones.length ? 'ia-local.lista.elige' : 'pantalla-barrido.ia.falta')}
      anchoMenu={300}
      buscador={false}
      disabled={disabled || !opciones.length}
      className={cn(chico ? 'max-w-56' : 'w-full', className)}
    />
  )
}
