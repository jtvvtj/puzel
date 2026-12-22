/**
 * Las decoraciones de Git para el árbol de archivos del Explorador (como VS Code): de dónde salen (el estado de Git de la
 * app, que se mira cada 5 s mientras se ve el árbol, y lo que Git ignora en cada carpeta abierta) y cómo se pintan: el
 * nombre de color, tachado si se borró, y a la derecha la letra (M, U, A…) o, en las carpetas, el punto.
 */
import { useEffect, useMemo } from 'react'
import { cn } from '@/lib/cn'
import { Codicon } from './Codicon'
import { armarMapa, decoArbol, desdeGrupos, VARIABLE, type DecoArbol, type Mapa } from './decoraciones-git'
import { useGit } from './estado'
import { alCambiarScm, pideEstado } from './evento'
import './decoraciones-git.css'

/** El mapa de decoraciones de la app; `ignorados` son los que mandó el motor al listar cada carpeta. */
export function useMapaGit(id: string, ignorados: ReadonlySet<string>, mirar: boolean): Mapa {
  const e = useGit((s) => s.de[id])
  useEffect(() => {
    if (!mirar) return
    const c = () => document.visibilityState === 'visible' && void useGit.getState().cargar(id)
    c()
    const r = setInterval(c, 5000)
    addEventListener('focus', c)
    const sin = alCambiarScm((d) => pideEstado(d, id) && void useGit.getState().cargar(id))
    return () => (clearInterval(r), removeEventListener('focus', c), sin())
  }, [id, mirar])
  return useMemo(() => armarMapa(e?.repo === false ? [] : desdeGrupos(e?.grupos), ignorados), [e, ignorados])
}

export const decoDeFila = decoArbol
/** El estilo del nombre: el color de su estado y tachado si se borró. */
export const estiloNombre = (d: DecoArbol | null): React.CSSProperties | undefined => (d?.color ? { color: `var(${VARIABLE[d.color]})`, ...(d.tachado ? { textDecoration: 'line-through' } : {}) } : undefined)
/** Lo de la derecha: la letra (archivo) o el punto (carpeta con cambios adentro). */
export function MarcaGit({ d, className }: { d: DecoArbol | null; className?: string }) {
  if (!d || (!d.letra && !d.burbuja)) return null
  const color = d.color ? `var(${VARIABLE[d.color]})` : undefined
  if (d.burbuja) return <Codicon n="circle-filled" className={cn('git-burbuja', className)} style={{ color, fontSize: 14 }} />
  return <span aria-hidden className={cn('git-letra', className)} style={{ color }} data-letra={d.letra}>{d.letra}</span>
}
