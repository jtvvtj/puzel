/** «Archivos»: mirar y cambiar a mano el código de una app. Solo texto de la propia app; nunca claves, datos ni lo de afuera. */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { safeTarget } from './add'

export interface Archivo { ruta: string; nombre: string; grupo: string; nuevo: boolean }
const NO = /(^|\/)(node_modules|dist|datos|\.git|\.puzel|\.opencode|\.claude|package-lock\.json|bun\.lock|pnpm-lock\.yaml)(\/|$)|(^|\/)\.env(?!\.(ejemplo|example)$)|\.(db|sqlite3?|pem|key)(-\w+)?$/
const TEXTO = /\.(tsx?|jsx?|mjs|cjs|css|html|json|md|mdx|ya?ml|txt|svg|sql|sh|toml)$|(^|\/)(Dockerfile|\.gitignore|\.dockerignore|\.env\.ejemplo)$/
const TOPE = 400_000
/** En qué cajón va cada archivo, con nombres que entiende cualquiera. */
const GRUPO: [RegExp, string][] = [[/^servidor\/base\/|^src\/(base|puente)\//, 'Lo que pone Puzel'], [/^servidor\//, 'Datos y cuentas'], [/^src\/(paginas|pages|routes)\/|^src\/page\.tsx$|^src\/app\/.*page\.\w+$/, 'Páginas'], [/\.css$/, 'Colores y estilo'], [/^src\//, 'Partes'], [/^public\//, 'Fotos y archivos']]
const ORDEN = ['Páginas', 'Partes', 'Colores y estilo', 'Datos y cuentas', 'Fotos y archivos', 'Lo que pone Puzel', 'Configuración']

/** «src/app/(user)/orders/[id]/page.tsx» dice más por su dirección que por su nombre: «orders › una». */
function nombrePagina(r: string): string {
  if (r === 'src/page.tsx') return 'La portada'
  const s = r.replace(/^src\/(app|paginas|pages|routes)\//, '').replace(/(^|\/)(page|index)\.\w+$/, '').replace(/\.\w+$/, '').split('/').filter((x) => x && !/^[(@_]/.test(x))
  return s.map((x) => (/^\[/.test(x) ? 'una' : x.replace(/[-_]/g, ' '))).join(' › ') || 'La portada'
}
export function arbol(dir: string, nuevos: Set<string>): Archivo[] {
  const out: Archivo[] = []
  const ver = (rel: string) => {
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name
      if (out.length >= 3000 || NO.test(r) || e.isSymbolicLink()) continue
      if (e.isDirectory()) ver(r)
      else if (TEXTO.test(r)) {
        const grupo = GRUPO.find(([re]) => re.test(r))?.[1] ?? 'Configuración'
        const n = r.split('/').pop()!
        out.push({ ruta: r, nombre: grupo === 'Páginas' ? nombrePagina(r) : n, grupo, nuevo: nuevos.has(r) })
      }
    }
  }
  ver('')
  // en una app que parte de otra, src/page.tsx solo reparte las direcciones: la portada es la de adentro
  const reparte = out.find((a) => a.ruta === 'src/page.tsx')
  if (reparte && out.filter((a) => a.nombre === 'La portada').length > 1) Object.assign(reparte, { nombre: 'Todas las direcciones', grupo: 'Configuración' })
  return out.sort((a, b) => ORDEN.indexOf(a.grupo) - ORDEN.indexOf(b.grupo) || Number(b.nombre === 'La portada') - Number(a.nombre === 'La portada') || a.nombre.localeCompare(b.nombre, 'es'))
}
const huella = (t: string) => createHash('sha256').update(t).digest('hex').slice(0, 24)
function donde(dir: string, ruta: string): string {
  if (!ruta || ruta.length > 400 || NO.test(ruta) || !TEXTO.test(ruta)) throw new Error('Ese archivo no se puede abrir aquí.')
  const f = safeTarget(dir, ruta)
  if (!existsSync(f) || !statSync(f).isFile()) throw new Error('Ese archivo ya no está.')
  if (statSync(f).size > TOPE) throw new Error('Ese archivo es demasiado grande para verlo aquí.')
  return f
}
export function leer(dir: string, ruta: string): { texto: string; huella: string } {
  const texto = readFileSync(donde(dir, ruta), 'utf8')
  return { texto, huella: huella(texto) }
}
/** Si alguien (la IA, por ejemplo) lo cambió mientras estaba abierto, no se pisa. */
export function escribir(dir: string, ruta: string, texto: string, eraHuella: string) {
  const f = donde(dir, ruta)
  if (texto.length > TOPE) throw new Error('El texto es demasiado largo.')
  if (huella(readFileSync(f, 'utf8')) !== eraHuella) throw new Error('Este archivo cambió mientras lo tenías abierto. Ábrelo de nuevo para no perder lo otro.')
  writeFileSync(f, texto)
}
