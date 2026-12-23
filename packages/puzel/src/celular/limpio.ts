/** Qué puede salir hacia el celular: nada que parezca una clave, y los archivos delicados no salen. */
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync, type Dirent } from 'node:fs'
import { isAbsolute, join, normalize, relative, sep } from 'node:path'
import { safeTarget } from '../add'
import { delicado } from '../delicados'
import { sinSecretos } from '../falla-asistente'
import { sinClaves } from '../revision-aws/copia'
import { comandoConocido } from './comandos'

/** Cómo se nombra la carpeta de la app, para no mandar la ruta de la persona. */
const CARPETA = '‹app›'
/** Letras que no se ven o que dan vuelta el texto. El salto de renglón y el tabulador sí se ven. */
const INVISIBLES = /[\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}\u115f\u1160\u3164\uffa0]|(?![\n\t])\p{Cc}/gu
const COMUN = /^(?:development|production|localhost|https?:\/\/(?:localhost|127\.0\.0\.1)\S*)$/i
const TOPE_TEXTO = 39_000

/** Los que traen el nombre de las claves, sin sus valores. */
const DE_EJEMPLO = /(^|[._-])(ejemplo|example|sample|template)([._-]|$)/i
const CODIGO = /\.([cm]?[jt]sx?|py|rb|go|rs|php|java|kt|swift|vue|svelte|css|html?|md)$/i
/**
 * El nombre de un archivo de claves, también los de ejemplo: `.env*`, `prod.env`, `prod.env.local`, `env.local`, `.dev.vars*`.
 * No lo son `env.ts`, `env.d.ts` ni `config.env.ts`. Es el único lugar donde se decide: vale para leerlos, para mandarlos
 * y para los permisos.
 */
export const esEnv = (n: string) => /^\.(env|dev\.vars)/i.test(n) || (/\.env(\.|$)|^env\.(local|dev|development|prod|production|test|testing|stag(e|ing)|preview|live|qa|ci|docker)(\.|$)/i.test(n) && !CODIGO.test(n))
/** Lo único que no se recorre. `dist`, `build` o `.vercel` también pueden traer un .env. */
const FUERA = new Set(['node_modules', '.git'])
/** Una app normal tiene cientos de carpetas. Si pasa de aquí, no se miraron todas y queda a ciegas. */
export const TOPE_CARPETAS = 20_000
/** Una clave de varios renglones: con saltos de verdad o con «\\n» escrito. */
const PARTES = /\r?\n|(?:\\r)?\\n/
const junto = (x: string) => x.replace(/\s+/g, ' ').trim()

/**
 * Los valores de los .env de la app: si la IA los repite, se tapan tal cual aunque no parezcan una clave. Una carpeta o un
 * archivo que falla no corta el recorrido. `ciego`: algo no se pudo mirar, así que no se sabe qué tapar.
 */
export function valoresEnv(dir: string, r = new Set<string>(), tope = TOPE_CARPETAS): { claves: Set<string>; ciego: boolean } {
  let ciego = false
  const leerEnv = (f: string) => {
    try {
      // sigue el enlace a propósito: lo que se lee aquí solo sirve para tapar
      const s = statSync(f)
      if (s.isDirectory()) return
      if (!s.isFile() || s.size > 1_000_000) return void (ciego = true)
      const anotar = (v: string) => v.length >= 8 && !COMUN.test(v) && r.add(v).add(junto(v))
      const texto = readFileSync(f, 'utf8')
      // alrededor del «=» solo espacios del mismo renglón: con \s, un `VACIA=` se comería la clave de abajo
      const comillas = /^[^\S\r\n]*(?:export[^\S\r\n]+)?[\w.-]+[^\S\r\n]*[=:][^\S\r\n]*(?:"((?:[^"\\]|\\[\s\S])*)"|'([^']*)')/gm
      // entre comillas puede ocupar varios renglones
      for (const m of texto.matchAll(comillas)) {
        const v = (m[1] ?? m[2] ?? '').trim()
        anotar(v)
        for (const l of v.split(PARTES)) anotar(l.trim())
      }
      // y renglón por renglón, por si unas comillas sin cerrar se tragaron los de abajo. Al final puede venir un comentario
      for (const m of texto.matchAll(/^[^\S\r\n]*(?:export[^\S\r\n]+)?[\w.-]+[^\S\r\n]*[=:][^\S\r\n]*(\S.*)$/gm)) {
        for (const v of [m[1]!, m[1]!.replace(/\s+#.*$/, '')]) {
          const x = v.trim().replace(/^["']|["']$/g, '')
          anotar(x)
          for (const l of x.split(PARTES)) anotar(l.trim())
        }
      }
    } catch (e) {
      // un enlace roto no guarda nada; cualquier otra falla deja a ciegas
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') ciego = true
    }
  }
  // por niveles, y los .env de una carpeta antes que sus carpetas
  const faltan = [dir]
  const vistas = new Set<string>()
  let raiz = dir
  try {
    raiz = realpathSync(dir)
    vistas.add(raiz)
  } catch {}
  /** Una carpeta, o un enlace a una: se sigue una sola vez y sin salir de la app. */
  const sumar = (d: string) => {
    try {
      if (!statSync(d).isDirectory()) return
      const real = realpathSync(d)
      // lo de afuera no se recorre, así que no se sabe qué guarda
      if (!real.startsWith(raiz + sep) && real !== raiz) return void (ciego = true)
      if (!vistas.has(real)) (vistas.add(real), faltan.push(real))
    } catch (e) {
      // solo un enlace roto es seguro: ahí no hay nada
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') ciego = true
    }
  }
  for (let i = 0; i < faltan.length; i++) {
    if (i >= tope) {
      ciego = true
      break
    }
    let es: Dirent[] = []
    try {
      es = readdirSync(faltan[i]!, { withFileTypes: true })
    } catch (e) {
      // la borraron recién: ahí no hay nada. Cualquier otra falla deja a ciegas, pero se sigue con las demás
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') ciego = true
    }
    for (const e of es) {
      if (esEnv(e.name) && !DE_EJEMPLO.test(e.name)) leerEnv(join(faltan[i]!, e.name))
      if ((e.isDirectory() || e.isSymbolicLink()) && !FUERA.has(e.name)) sumar(join(faltan[i]!, e.name))
    }
  }
  return { claves: r, ciego }
}

/** Un texto acortado puede terminar a la mitad de una clave: si lo que hay antes de «…» es el comienzo de una, se tapa. */
function taparCortado(s: string, claves: string[]): string {
  return s.replace(/([^…]*)…/g, (todo, antes: string) => {
    for (const c of claves)
      for (let n = Math.min(c.length - 1, antes.length); n >= 3; n--) if (antes.endsWith(c.slice(0, n))) return `${antes.slice(0, -n)}[oculto]…`
    return todo
  })
}

/** El limpiador de una app. Lee los .env al crearse; `vistos` junta los de antes, por si la IA los borra o los cambia. */
export function limpiador(dir: string, vistos = new Set<string>()) {
  const real = (() => {
    try {
      return realpathSync(dir)
    } catch {
      return dir
    }
  })()
  const env = valoresEnv(real, vistos)
  const corta = (s: string) => [real, dir].reduce((x, d) => x.replaceAll(d, CARPETA), s.replaceAll('\r\n', '\n'))
  /** Lo primero de todo: una letra invisible en medio de una clave haría que no se reconozca. */
  const limpia = (s: string) => corta(s).replaceAll('\r', '\n').replace(INVISIBLES, '')
  // también como queda después de limpiar: puede traer la ruta de la app adentro
  const claves = [...new Set([...env.claves].flatMap((c) => [c, limpia(c)]))].sort((a, b) => b.length - a.length)
  // se tapa antes de acortar: al revés, un corte a media clave la dejaría a la vista
  const tapa = (s: string) => {
    let x = limpia(s)
    for (const c of claves) x = x.replaceAll(c, '[oculto]')
    return sinSecretos(taparCortado(x, claves).slice(0, TOPE_TEXTO))
  }
  return {
    /** no se pudieron mirar todos los .env: no sale nada que haya escrito la IA ni de la app */
    ciego: env.ciego,
    /** Para lo que dice la IA. */
    texto: (s: string) => (env.ciego ? '[…]' : tapa(s)),
    /** Para código y archivos: además tapa los valores que tienen nombre de clave. */
    codigo: (s: string) => (env.ciego ? null : tapa(sinClaves(limpia(s)))),
    /** Para lo que se aprueba: tal cual, o null si habría que esconder o cambiar algo. Lo que no se ve entero no se aprueba. */
    exacto(s: string): string | null {
      if (env.ciego || !s.trim() || s.includes(CARPETA)) return null
      const x = corta(s)
      return x.search(INVISIBLES) < 0 && sinClaves(x) === x && sinSecretos(x, claves) === x ? x : null
    },
    /**
     * ¿Se puede ofrecer «Permitir» en el celular? Un comando, solo si es de la lista (comandos.ts). Un cambio de archivos,
     * si se sabe cuáles son. En los dos casos, sin tocar nada delicado. Todo lo demás se permite solo en Puzel.
     */
    permitible(e: { detalle: string; rutas?: string[]; comando?: string; incierto?: boolean }): boolean {
      if (env.ciego || e.incierto) return false
      const rutas = e.comando === undefined ? e.rutas : comandoConocido(e.comando)
      if (!rutas || rutas.some((r) => reservadoDe(real, r))) return false
      return e.comando !== undefined || (rutas.length > 0 && !nombraReservado(corta(e.detalle).replaceAll(`${CARPETA}/`, '')))
    },
  }
}
export type Limpiador = ReturnType<typeof limpiador>

/** Además de los ocultos (delicados.ts): claves, bases de datos, planillas y registros. */
const RESERVADO = /(^|\/)(datos|node_modules)\/|\.(pem|key|crt|p12|pfx|jks|keystore|ppk|kdbx|sqlite3?|db|sql|dump|bak|log|csv|xlsx?|tfstate|tfvars)(\.|$)|(^|[\/._-])(secrets?|credentials?|passwords?|claves?|service-?account|id_(rsa|ed25519|ecdsa))([\/._-]|$)/i
export const reservado = (rel: string) => rel.split('/').some(esEnv) || delicado(rel) || RESERVADO.test(rel)

const reservadoDe = (dir: string, r: string) => {
  const rel = isAbsolute(r) ? relative(dir, r) : normalize(r)
  const r2 = rel.split(sep).join('/')
  // también como carpeta: «datos» es «datos/»
  if (rel.startsWith('..') || isAbsolute(rel) || reservado(r2) || reservado(`${r2}/`)) return true
  try {
    // con otro nombre puede ser un .env: ni enlaces en el camino, ni un segundo nombre del mismo archivo
    const f = safeTarget(dir, rel)
    return existsSync(f) && statSync(f).isFile() && statSync(f).nlink > 1
  } catch {
    return true
  }
}
/** `process.env.X`, `import.meta.env`, `c.env.DB`…: así se leen las variables en el código, no es un archivo. */
const VARIABLE = /^[\w$.?!]*\b(process|meta|Deno|Bun|globalThis|window|this|c|ctx|context|platform)[?!]?\.env([?!]?\.\w+)*[?!]?$/
const envDeEjemplo = (t: string) => ((n) => esEnv(n) && DE_EJEMPLO.test(n))(t.split('/').pop()!)
/** El contenido de un cambio nombra un archivo delicado: con «/» o entre comillas (`lista.map` o `.titulo {` no son rutas). */
function nombraReservado(x: string): boolean {
  const trozos = x.split(/[\s"'`()<>|;&=,{}[\]:@#]+/)
  // los .env, en cualquier parte: en un compose o un script van sin comillas
  if (trozos.map((t) => t.replace(/^[+\-!$*]+|[.,]+$/g, '')).some((t) => !VARIABLE.test(t) && t.split(/[\\/]/).some((p) => esEnv(p) && !DE_EJEMPLO.test(p)))) return true
  const entreComillas = [...x.matchAll(/(["'`])([^"'`\s]+)\1/g)].map((m) => m[2]!)
  return [...trozos.filter((t) => t.includes('/')), ...entreComillas].map((t) => t.replace(/^(\.{0,2}\/)+/, '')).some((t) => !!t && !VARIABLE.test(t) && reservado(t) && !envDeEjemplo(t))
}

export type NoSale = 'no_esta' | 'reservado' | 'no_es_texto' | 'muy_grande' | 'ciego'
/** Un archivo que la persona pidió, ya limpio. La ruta se comprueba después de resolverla, y no sigue enlaces. */
export function archivoLimpio(dir: string, ruta: string, vistos?: Set<string>): { rel: string; texto: string } | NoSale {
  let f: string
  try {
    f = safeTarget(dir, ruta)
    if (!lstatSync(f).isFile()) return 'no_esta'
  } catch {
    return 'no_esta'
  }
  const rel = relative(realpathSync(dir), f).split(sep).join('/')
  if (reservado(rel)) return 'reservado'
  // un segundo nombre del mismo archivo (enlace duro) podría ser un .env con otro nombre
  if (lstatSync(f).nlink > 1) return 'reservado'
  if (lstatSync(f).size > TOPE_TEXTO) return 'muy_grande'
  const b = readFileSync(f)
  if (b.includes(0)) return 'no_es_texto'
  try {
    const texto = limpiador(dir, vistos).codigo(new TextDecoder('utf-8', { fatal: true }).decode(b))
    return texto === null ? 'ciego' : { rel, texto }
  } catch {
    return 'no_es_texto'
  }
}
