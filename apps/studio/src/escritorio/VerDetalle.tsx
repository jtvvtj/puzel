/** Lo técnico de un error (lo que dijo el programa), plegado: casi nadie lo necesita, pero quien lo quiera lo tiene. */
import { useT } from '@/lib/idioma'

export function VerDetalle({ detalle }: { detalle: string }) {
  const t = useT()
  if (!detalle) return null
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-sm text-muted-foreground">{t('pantalla-ajustes-2.asivaquedando.ver_detalle')}</summary>
      <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-muted-foreground">{detalle}</pre>
    </details>
  )
}
