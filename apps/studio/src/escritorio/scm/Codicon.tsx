/** Un ícono de VS Code (@vscode/codicons 0.0.36, CC BY 4.0: crédito en docs/licencias.md), por su nombre: `<Codicon n="git-commit" />`. */
import '@vscode/codicons/dist/codicon.css'
import { cn } from '@/lib/cn'

export function Codicon({ n, className, style, titulo }: { n: string; className?: string; style?: React.CSSProperties; titulo?: string }) {
  return <span className={cn('codicon', `codicon-${n}`, className)} style={style} aria-hidden={titulo ? undefined : true} role={titulo ? 'img' : undefined} aria-label={titulo} />
}
