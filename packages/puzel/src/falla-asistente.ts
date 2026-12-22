/**
 * Por qué falló el asistente. OpenCode responde a veces «Unexpected server error. Check server logs for details.»: la
 * causa va solo en su salida de error, en un renglón level=ERROR con la misma referencia (err_…). Aquí se busca esa
 * causa, se le quitan las claves, las sesiones y las rutas de la persona, y se dice en simple qué pasó y qué hacer.
 */
import { homedir } from 'node:os'
import { t as tr } from './idioma'

/** Lo que se guarda para consultar después, como máximo. */
export const LARGO_DETALLE = 1500
/** Lo último de la salida de error que se tiene en memoria mientras el asistente trabaja. */
const LARGO_REGISTRO = 12_000
/** Deja el final. El renglón que quedó cortado se bota: a media clave ya no se la reconoce para ocultarla. */
export const elFinal = (x: string, largo = LARGO_REGISTRO) => (x.length <= largo ? x : x.slice(-largo).replace(/^[^\n]*\n?/, ''))
export const sumarRegistro = (registro: string, linea: string) => elFinal(`${registro}${linea.slice(0, 3000)}\n`)

/** Un error que no dice nada: solo manda a mirar los registros. */
export const esGenerico = (error: string) => /unexpected server error|check (the )?server logs|^\W*(unknown ?error|internal server error)\W*$/i.test(error)

const OCULTO = '[oculto]'
const MAXIMO = 40_000
/** Sin claves, sesiones, correos ni rutas de la persona. `claves`: las que se le prestaron, para quitarlas tal cual. */
export function sinSecretos(texto: string, claves: string[] = []): string {
  let x = texto
  for (const c of claves) if (c.length >= 6) x = x.replaceAll(c, OCULTO)
  const casa = homedir()
  if (casa.length > 1) x = x.replaceAll(casa, '/home/yo')
  // con tope: esto lo escribe el asistente, y puede ser tan largo como quiera
  return x
    .slice(-MAXIMO)
    .replace(/\b(https?:\/\/)[^\s/@"']{1,300}@/gi, '$1')
    .replace(/(https?:\/\/[^\s?#"')]{1,1000})[?#][^\s"')]*/gi, '$1')
    // en Windows el nombre de la persona puede llevar espacios: hasta la barra que sigue
    .replace(/\b[a-z]:\\{1,4}Users\\{1,4}[^\\"'\n]{1,80}(\\[^\s"'`),;:]*)?/gi, '~/…')
    .replace(/\\{2,8}(wsl[\w.$]{0,20}\\)[^\s"'`),;]+/gi, '~/…')
    .replace(/(\/home\/|\/Users\/)[^\s"'`),;:]+/gi, '~/…')
    .replace(/\b((?:set-)?cookie\\?["']?\s{0,5}[:=]\s{0,5})[^\n]+/gi, `$1${OCULTO}`)
    .replace(/(["']key\\?["']\s{0,5}:\s{0,5}\\?["'])[^"'\\]+/gi, `$1${OCULTO}`)
    .replace(/(?<![\w.+-])[\w.+-]{1,100}@[\w-]{1,63}(\.[\w-]{1,63}){1,8}/g, OCULTO)
    .replace(/\b(bearer|basic)\s+[\w.~+/=-]+/gi, `$1 ${OCULTO}`)
    // clave=…, "apiKey":"…", x-api-key: …
    .replace(/((?:api[_-]?key|token(?!s\\?["']?\s{0,5}[:=]\s{0,5}\d)|secret|password|passwd|authorization|cookie|credential)[\w-]{0,40}\\?["']?\s{0,5}[:=]\s{0,5})(?!bearer|basic)(\\?["'])?[^\s"',;}\\]+/gi, `$1$2${OCULTO}`)
    .replace(/\b(sk|pk|rk|ghp|gho|github_pat|xox[a-z]|npm|gsk)[-_][\w-]{6,}/gi, OCULTO)
    .replace(/\b(AKIA|ASIA)[A-Z0-9]{12,}/g, OCULTO)
    .replace(/\beyJ[\w-]+(\.[\w-]+)*/g, OCULTO)
    .replace(/\b(ses|msg|prt|per)_\w+/g, OCULTO)
    .replace(/[A-Za-z0-9+=_]{24,}|[A-Za-z0-9+/=_-]{36,}/g, (s) => (/\d/.test(s) ? OCULTO : s))
}

/** Los datos de un renglón de registro: message="…" ref=… error="…" */
function campos(linea: string): Record<string, string> {
  const r: Record<string, string> = {}
  for (const m of linea.matchAll(/(?<![\w.])([\w.]{1,80})=("(?:[^"\\]|\\.)*"|\S+)/g)) {
    let v = m[2]!
    if (v.startsWith('"')) {
      try {
        v = JSON.parse(v) as string
      } catch {
        v = v.slice(1, -1)
      }
    }
    r[m[1]!] = v
  }
  return r
}
/** Lo que dice el renglón, sin la pila de llamadas. */
function dicho(c: Record<string, string>): string {
  const porque = (c.error ?? c['error.error'] ?? c.cause ?? '').split(/\n\s*at /)[0]!
  const que = c.message && c.message !== 'failed' ? c.message : ''
  return [que, porque].filter(Boolean).join(': ').replace(/\s+/g, ' ').trim()
}

export interface Falla {
  /** qué pasó y qué hacer, en el idioma de la persona; '' si no se sabe nada que agregar */
  texto: string
  /** lo técnico, ya limpio y acotado */
  detalle: string
}
const TIPOS: [clave: string, senal: RegExp][] = [
  ['taller.aviso.falla_disco', /ENOSPC|no space left|SQLITE_FULL|disk is full/i],
  ['taller.aviso.falla_modelo', /ModelNotFound|model not found/i],
  ['taller.aviso.falla_sesion', /\b401\b|unauthorized|(invalid|missing|incorrect) (api[ _-]?key|token|credentials?)|token (has )?expired|expired token/i],
  ['taller.aviso.falla_ocupado', /\b(429|50[234]|529)\b|rate.?limit|too many requests|overloaded|service unavailable|bad gateway/i],
  ['taller.aviso.falla_red', /ENOTFOUND|EAI_AGAIN|ECONN\w+|ETIMEDOUT|ENETUNREACH|fetch failed|failed to fetch|unable to connect|transport error|socket (hang up|connection)|connection (was )?(closed|refused|reset)|network (error|is unreachable)/i],
]

/**
 * `error`: lo que dijo el asistente ('' si se cerró callado). `ref`: la referencia del error, si la trajo. `registro`: su
 * salida de error. Un error que ya se entiende no se cambia; a uno que no dice nada se le busca la causa.
 */
export function explicarFalla(x: { error: string; ref?: string; registro: string; claves?: string[] }): Falla {
  const lineas = x.registro.split('\n').filter((l) => l.trim())
  // small=true: el modelo chico que le pone título a la conversación; su error no detiene nada
  const malas = lineas.filter((l) => /\blevel=ERROR\b/.test(l) && !/\bsmall=true\b/.test(l)).map(campos)
  const otras = lineas.filter((l) => !/\blevel=[A-Z]+\b/.test(l))
  const suya = (x.ref && malas.find((c) => c.ref === x.ref)) || malas.findLast((c) => c.message !== 'share subscriber failed')
  const causa = suya ? dicho(suya) : (otras.at(-1)?.trim() ?? '')
  const limpia = (t: string) => sinSecretos(t, x.claves)
  const detalle = limpia([...new Set([x.error, ...malas.map(dicho), ...otras.slice(-5)].filter(Boolean))].join('\n')).slice(0, LARGO_DETALLE)
  const generico = esGenerico(x.error)
  if (x.error && !generico) return { texto: limpia(x.error), detalle }
  let clave = TIPOS.find(([, s]) => s.test(causa))?.[0]
  // algo de este mismo computador que no contesta no es la conexión a internet
  if (clave === 'taller.aviso.falla_red' && /\b(127\.0\.0\.1|localhost)\b|\[::1\]/.test(causa)) clave = undefined
  // el modelo no aparece porque no se pudo bajar la lista de modelos: es la conexión, no el modelo
  if (clave === 'taller.aviso.falla_modelo' && malas.some((c) => /fetch models/i.test(c.message ?? ''))) clave = 'taller.aviso.falla_red'
  if (clave) return { texto: tr(clave), detalle }
  if (!generico) return { texto: '', detalle }
  return { texto: causa ? tr('taller.aviso.falla_con_causa', { causa: limpia(causa).slice(0, 200) }) : tr('taller.aviso.falla_sin_causa'), detalle }
}
