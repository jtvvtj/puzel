/**
 * El código de la app visto desde afuera, también el de una carpeta de la persona: sin paquetes, sin lo compilado, sin
 * datos ni claves, sin seguir enlaces y con topes. Si algo quedó sin leer se dice: con eso no se afirma «no aparece».
 */
import { createHash } from 'node:crypto'
import { closeSync, constants, fstatSync, lstatSync, openSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { join, sep } from 'node:path'

const MAX_ARCHIVOS = 20_000
const MAX_ARCHIVO = 2_000_000
const MAX_TOTAL = 80_000_000
const NUNCA = /^(node_modules|__pycache__|\..*)$/i
/** Lo compilado, lo de otros y los datos. Solo al lado del archivo del proyecto: más adentro, `src/datos` o `src/build` son código. */
const DEL_PROYECTO = /^(dist|build|out|target|coverage|vendor|venv|datos)$/i
const PROYECTO = /^(package\.json|composer\.json|pyproject\.toml|requirements\.txt|Cargo\.toml|go\.mod|Gemfile|pom\.xml|build\.gradle(\.kts)?|pubspec\.yaml)$/i
export const CODIGO = /\.([cm]?[jt]sx?|vue|svelte|astro|html?|css|s[ac]ss|less|sql|json|ya?ml|toml|xml|mdx?|txt|py|rb|php|go|java|kt|swift|dart|rs|cs|ejs|erb|hbs|handlebars|pug|liquid|twig|njk|mustache|j2|graphql|gql|prisma|sh|exs?|heex|cshtml|razor|jsp|c|cc|cpp|h|hpp|ino|lua|scala|clj)$/i
/** Lo que no es texto, o cambia solo al usarse la app. */
const NO_TEXTO = /\.(png|jpe?g|gif|webp|avif|ico|bmp|tiff?|heic|psd|woff2?|ttf|otf|eot|mp[34]|m4[av]|mov|webm|ogg|wav|flac|pdf|docx?|xlsx?|pptx?|zip|gz|tgz|br|bz2|xz|7z|rar|jar|wasm|exe|dll|so|dylib|bin|dat|db(-\w+)?|sqlite3?(-\w+)?|pyc|class|o|a|map|log|tsbuildinfo|apk|aab|ipa|dmg|glb|gltf|obj|fbx)$/i
const SECRETO = /(^|[._-])(secrets?|credentials?|credenciales|service[._-]?account|firebase-adminsdk|passwords?|claves)([._-].*)?\.(json|ya?ml|toml|txt|xml)$|\.(pem|key|p12|pfx|jks|keystore|ppk)$|^id_(rsa|dsa|ecdsa|ed25519)/i
const CANDADO = /(^|[.-])lock\.(json|ya?ml)$/i

export interface Archivo { ruta: string; tam: number; cambiado: number }
export interface Lista { archivos: Archivo[]; /** todo lo que había se pudo ver */ completa: boolean }

export function listar(dir: string): Lista {
  const archivos: Archivo[] = []
  let completa = true
  const ver = (rel: string) => {
    if (archivos.length >= MAX_ARCHIVOS) return void (completa = false)
    let es
    try {
      es = readdirSync(join(dir, rel), { withFileTypes: true })
    } catch {
      return void (completa = false)
    }
    const enProyecto = !rel || es.some((e) => PROYECTO.test(e.name))
    const fuera = (n: string) => NUNCA.test(n) || (enProyecto && DEL_PROYECTO.test(n))
    for (const e of es) {
      const r = rel ? `${rel}/${e.name}` : e.name
      if (e.isDirectory()) {
        if (!fuera(e.name)) ver(r)
      } else if (e.isSymbolicLink()) {
        // no se sigue, y lo que haya detrás queda sin leer
        if (!fuera(e.name)) completa = false
      } else if (e.isFile() && SECRETO.test(e.name)) {
        // no se abre, y lo que diga queda sin leer
        completa = false
      } else if (e.isFile() && !e.name.startsWith('.') && !NO_TEXTO.test(e.name) && !CANDADO.test(e.name)) {
        if (archivos.length >= MAX_ARCHIVOS) return void (completa = false)
        try {
          const s = lstatSync(join(dir, r))
          archivos.push({ ruta: r, tam: s.size, cambiado: s.ctimeMs })
        } catch {
          completa = false
        }
      }
    }
  }
  ver('')
  return { archivos: archivos.sort((a, b) => (a.ruta < b.ruta ? -1 : 1)), completa }
}

/** Cómo está la app ahora, sin leerla entera: el tamaño y la hora de cambio que pone el sistema (un programa no la elige). */
export const version = (dir: string, l: Lista = listar(dir)): string => createHash('sha256').update(l.archivos.map((a) => `${a.ruta}\0${a.tam}\0${a.cambiado}`).join('\n')).digest('hex').slice(0, 24)

/** Lee uno por uno. `f` devuelve true para terminar. Devuelve cuántos se leyeron y si faltó alguno. */
export function leer(dir: string, l: Lista, f: (ruta: string, texto: string) => boolean | void): { leidos: number; completa: boolean } {
  const base = realpathSync(dir)
  let { completa } = l
  let leidos = 0
  let total = 0
  for (const a of l.archivos) {
    let fd: number | null = null
    let texto: string
    try {
      const p = join(base, a.ruta)
      // una carpeta del camino pudo cambiarse por un enlace desde que se hizo la lista
      if (!realpathSync(p).startsWith(base + sep)) throw new Error('afuera')
      fd = openSync(p, constants.O_RDONLY | constants.O_NOFOLLOW)
      const s = fstatSync(fd)
      if (!s.isFile() || s.size > MAX_ARCHIVO || total + s.size > MAX_TOTAL) throw new Error('no se lee')
      total += s.size
      texto = readFileSync(fd, 'utf8')
    } catch {
      completa = false
      continue
    } finally {
      if (fd !== null) closeSync(fd)
    }
    // sin una extensión conocida y con ceros adentro: no es texto
    if (!CODIGO.test(a.ruta) && texto.includes('\0')) continue
    leidos++
    if (f(a.ruta, texto)) break
  }
  return { leidos, completa }
}
