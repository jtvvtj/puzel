/**
 * Los archivos que la IA del chat no cambia sin preguntar, aunque el chat esté en «pregunta antes de correr comandos»:
 * los ocultos (los que empiezan con punto) y los que leen las IA. Pueden correr solos después, fuera del encierro: un
 * gancho de Git, una tarea del editor, una IA que se abre en otra ventana. Vale igual para Claude Code, OpenCode y Codex.
 */
import { safeTarget } from './add'

/** Ocultos que solo dicen qué ignorar o qué versión usar. */
const INOFENSIVOS = new Set(['.gitignore', '.gitkeep', '.dockerignore', '.prettierignore', '.eslintignore', '.nvmrc', '.node-version', '.editorconfig', '.env.ejemplo', '.env.example'])
/** Los que leen las IA y los editores, y no empiezan con punto. */
const DE_IA = /^(agents|claude|gemini)(\.[\w-]+)?\.md$|^opencode\.jsonc?$|\.code-workspace$|^lefthook([-.][\w-]+)*\.(ya?ml|toml|json)$|^mise(\.[\w-]+)*\.toml$/

export function delicado(rel: string): boolean {
  const partes = rel.toLowerCase().split(/[\\/]/).filter((x) => x && x !== '.')
  // un inofensivo lo es por sí mismo, no por estar dentro de una carpeta oculta
  return partes.some((x, i) => (x.startsWith('.') && !(i === partes.length - 1 && INOFENSIVOS.has(x))) || DE_IA.test(x))
}

/** Un cambio que puede hacerse sin preguntar: todo adentro de la app (ni a través de un enlace) y nada delicado. */
export function cambioTranquilo(dir: string, rutas: string[], relDe: (dir: string, x: unknown) => string): boolean {
  return (
    rutas.length > 0 &&
    rutas.every((x) => {
      const rel = relDe(dir, x)
      try {
        return !!rel && !delicado(rel) && !!safeTarget(dir, rel)
      } catch {
        return false
      }
    })
  )
}
