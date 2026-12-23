/** «Archivos»: mirar y cambiar el código de una app, carpeta por carpeta. Solo lo de la propia app; nunca claves, datos ni lo de afuera. */
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { safeTarget } from './add'
import { t as tr } from './idioma'

const TOPE = 400_000
const BOM = Buffer.from([0xef, 0xbb, 0xbf])
const huella = (t: string | Buffer) => createHash('sha256').update(t).digest('hex').slice(0, 24)

// ---------------------------------------------------------------- el explorador: carpetas reales, una por una
/** Nunca se muestran ni se abren: claves, datos de la gente y lo que es solo de Puzel o de la IA. */
const ESCONDIDO = /(^|\/)(\.puzel|\.opencode|\.claude|\.git-credentials|\.netrc|\.npmrc)(\/|$)|^\.git\/config$|^datos(\/|$)|(^|\/)\.env(?!\.(ejemplo|example)$)[^/]*$|\.(db|sqlite3?|pem|key|p12|pfx)(-\w+)?$/i
/** Se ven cerradas y se abren a pedido, pero son solo para mirar: las arma un programa, no la persona. */
const PESADA = /(^|\/)(node_modules|\.git|dist|\.next|\.turbo|\.vite)(\/|$)/
const IMAGEN: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', ico: 'image/x-icon', avif: 'image/avif' }
const TOPE_IMAGEN = 2_000_000
/** Documentos: van enteros y los muestra la pantalla, solo para mirar. Los .xls y .doc de antes no se saben leer. */
const DOCUMENTO = /^(pdf|xlsx|xlsm|docx)$/
const ANTIGUO = /^(xls|doc)$/
const DATOS = /^(csv|tsv)$/
const TOPE_DOCUMENTO = 20_000_000
const PORTADAS = ['src/app/page.tsx', 'app/page.tsx', 'src/page.tsx', 'src/pages/index.tsx', 'pages/index.tsx', 'src/routes/index.tsx', 'src/App.tsx', 'src/App.jsx', 'src/App.vue', 'src/main.tsx', 'index.html']

export interface Entrada { nombre: string; ruta: string; carpeta: boolean; soloLectura: boolean }
export interface Leido { texto: string; huella: string; soloLectura: boolean; binario?: boolean; imagen?: string; /** el documento entero, en base64 */ documento?: string }

/** La ruta de verdad dentro de la app (sin «..», enlaces ni mayúsculas que engañen), o un error. */
function adentro(dir: string, ruta: string): { f: string; r: string } {
  if (ruta.length > 400 || ruta.includes('\0')) throw new Error(tr('motor-barrido.archivo.no_se_abre'))
  const raiz = realpathSync(dir)
  const f = ruta ? safeTarget(dir, ruta) : raiz
  const r = relative(raiz, f).split(sep).join('/')
  if (ESCONDIDO.test(r)) throw new Error(tr('motor-barrido.archivo.no_se_abre'))
  return { f, r }
}
const orden = (a: Entrada, b: Entrada) => Number(b.carpeta) - Number(a.carpeta) || a.nombre.localeCompare(b.nombre, 'es', { numeric: true, sensitivity: 'base' })

/** Lo que hay en una carpeta de la app («» es la de arriba). Sin enlaces ni lo escondido. */
export function listar(dir: string, carpeta: string): { entradas: Entrada[]; mas: number } {
  const { f, r } = adentro(dir, carpeta)
  if (!existsSync(f) || !lstatSync(f).isDirectory()) throw new Error(tr('motor-barrido.archivo.carpeta_no_esta'))
  const entradas: Entrada[] = []
  let mas = 0
  for (const e of readdirSync(f, { withFileTypes: true })) {
    const ruta = r ? `${r}/${e.name}` : e.name
    if (e.isSymbolicLink() || ESCONDIDO.test(ruta) || !(e.isDirectory() || e.isFile())) continue
    if (entradas.length >= 2000) mas++
    else entradas.push({ nombre: e.name, ruta, carpeta: e.isDirectory(), soloLectura: PESADA.test(ruta) })
  }
  return { entradas: entradas.sort(orden), mas }
}

/** Busca por nombre en toda la app, sin entrar a lo que arma un programa. */
export function buscar(dir: string, q: string, max = 200): Entrada[] {
  const n = q.trim().toLowerCase().slice(0, 100)
  if (!n) return []
  const raiz = realpathSync(dir)
  const out: Entrada[] = []
  const pila = ['']
  let vistos = 0
  while (pila.length && out.length < max && vistos < 60_000) {
    const rel = pila.pop()!
    for (const e of readdirSync(rel ? join(raiz, rel) : raiz, { withFileTypes: true })) {
      vistos++
      const ruta = rel ? `${rel}/${e.name}` : e.name
      if (e.isSymbolicLink() || ESCONDIDO.test(ruta) || PESADA.test(ruta)) continue
      if (e.isDirectory()) pila.push(ruta)
      if ((n.includes('/') ? ruta : e.name).toLowerCase().includes(n) && (e.isFile() || e.isDirectory())) out.push({ nombre: e.name, ruta, carpeta: e.isDirectory(), soloLectura: false })
      if (out.length >= max) break
    }
  }
  const empieza = (x: Entrada) => Number(!x.nombre.toLowerCase().startsWith(n))
  return out.sort((a, b) => Number(a.carpeta) - Number(b.carpeta) || empieza(a) - empieza(b) || a.ruta.split('/').length - b.ruta.split('/').length || a.ruta.localeCompare(b.ruta, 'es'))
}

/** El archivo que se abre primero: la página de inicio, si la app tiene una. */
export function portada(dir: string): string | null {
  for (const r of PORTADAS) {
    try {
      const { f } = adentro(dir, r)
      if (existsSync(f) && lstatSync(f).isFile()) return r
    } catch {
      // un enlace o algo raro: se sigue con la siguiente
    }
  }
  return null
}

function donde(dir: string, ruta: string): { f: string; r: string; tam: number } {
  if (!ruta) throw new Error(tr('motor-barrido.archivo.no_se_abre'))
  const { f, r } = adentro(dir, ruta)
  if (!existsSync(f) || !lstatSync(f).isFile()) throw new Error(tr('motor-barrido.archivo.no_esta'))
  const tam = statSync(f).size
  const e = ext(r)
  if (tam > (IMAGEN[e] ? TOPE_IMAGEN : DOCUMENTO.test(e) || ANTIGUO.test(e) || DATOS.test(e) ? TOPE_DOCUMENTO : TOPE)) throw new Error(tr('motor-barrido.archivo.muy_grande'))
  return { f, r, tam }
}
const ext = (r: string) => r.split('/').pop()!.split('.').slice(1).pop()?.toLowerCase() ?? ''
/** Si tiene ceros o no es texto de verdad, es un archivo de programa (una foto, una fuente…). */
function comoTexto(b: Buffer): string | null {
  if (b.subarray(0, 8000).includes(0)) return null
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b)
  } catch {
    return null
  }
}
export function leer(dir: string, ruta: string): Leido {
  const { f, r } = donde(dir, ruta)
  const b = readFileSync(f)
  const soloLectura = PESADA.test(r)
  const tipo = IMAGEN[ext(r)]
  if (tipo) return { texto: '', huella: huella(b), soloLectura: true, binario: true, imagen: `data:${tipo};base64,${b.toString('base64')}` }
  // un PDF puede ser puro texto por dentro: igual va como documento. Una planilla de texto muy larga, o que no está en UTF-8, se mira como tabla pero no se edita
  const texto = DOCUMENTO.test(ext(r)) || (DATOS.test(ext(r)) && b.length > TOPE) ? null : comoTexto(b)
  if (texto === null && (DOCUMENTO.test(ext(r)) || DATOS.test(ext(r)))) return { texto: '', huella: huella(b), soloLectura: true, binario: true, documento: b.toString('base64') }
  if (texto === null) return { texto: '', huella: huella(b), soloLectura: true, binario: true }
  return { texto, huella: huella(b), soloLectura }
}
/** Solo la huella: para saber, cada tanto, si alguien lo cambió. */
export const huellaDe = (dir: string, ruta: string) => huella(readFileSync(donde(dir, ruta).f))

/** Si alguien (la IA, por ejemplo) lo cambió mientras estaba abierto, no se pisa. Devuelve la huella nueva. */
export function escribir(dir: string, ruta: string, texto: string, eraHuella: string): string {
  const { f, r } = donde(dir, ruta)
  if (PESADA.test(r) || DOCUMENTO.test(ext(r))) throw new Error(tr('motor-barrido.archivo.solo_mirar'))
  if (texto.length > TOPE) throw new Error(tr('motor-barrido.archivo.texto_largo'))
  const b = readFileSync(f)
  // una planilla larga se mira, pero su texto nunca llegó a la pantalla: guardarla sería borrarla
  if (b.length > TOPE) throw new Error(tr('motor-barrido.archivo.muy_grande'))
  if (comoTexto(b) === null) throw new Error(tr('motor-barrido.archivo.no_se_cambia'))
  if (huella(b) !== eraHuella) throw new Error(tr('motor-barrido.archivo.cambio'))
  // la marca del comienzo (BOM) no llega al editor: sin ella, Excel muestra mal las tildes de un CSV
  const entero = b.subarray(0, 3).equals(BOM) && !texto.startsWith('\uFEFF') ? `\uFEFF${texto}` : texto
  writeFileSync(f, entero)
  return huella(entero)
}
