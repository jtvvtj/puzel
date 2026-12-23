/**
 * Los comandos que se pueden permitir desde el celular: una lista corta, no un filtro. Tiene que ser un solo comando simple,
 * con palabras y opciones conocidas. Lo que no calza (comillas, barras invertidas, varios renglones, operadores, variables,
 * comodines, otra opción) no se intenta entender: se permite solo en Puzel.
 */
interface Forma {
  /** cómo empieza, palabra por palabra */
  inicio: RegExp
  /** las opciones que acepta, escritas enteras */
  opciones?: RegExp
  /** lo demás son rutas de la app (que se comprueban aparte); si no, no acepta nada más */
  rutas?: boolean
}
const FORMAS: Forma[] = [
  { inicio: /^(npm|pnpm|yarn) (test|run (build|test|lint|typecheck))$/ },
  { inicio: /^npx tsc --noEmit$/ },
  { inicio: /^git status/, opciones: /^(-s|-sb|--short|--porcelain)$/ },
  { inicio: /^git diff/, opciones: /^(--stat|--name-only|--cached|--staged)$/, rutas: true },
  { inicio: /^git log/, opciones: /^(--oneline|--stat|-\d{1,3})$/ },
  { inicio: /^ls/, opciones: /^-[al1h]{1,4}$/, rutas: true },
]
/** Palabras de letras, números y pocos signos, separadas por un solo espacio. */
const SIMPLE = /^[\w@+./-]+( [\w@+./-]+)*$/

/** Las rutas que nombra el comando, o null si no es una de las formas conocidas. */
export function comandoConocido(comando: string): string[] | null {
  // sin la bandera «m», «$» es el final de todo; un salto al final tampoco calza
  if (comando.length > 500 || !SIMPLE.test(comando)) return null
  for (const f of FORMAS) {
    const inicio = f.inicio.exec(comando)?.[0]
    if (!inicio || (comando.length > inicio.length && comando[inicio.length] !== ' ')) continue
    const resto = comando.slice(inicio.length).split(' ').filter(Boolean)
    const rutas = resto.filter((p) => !p.startsWith('-'))
    return resto.every((p) => (p.startsWith('-') ? f.opciones?.test(p) : f.rutas)) ? rutas : null
  }
  return null
}
