/**
 * «Aprende construyendo»: los tutoriales de codecrafters-io/build-your-own-x (CC0) para hacer desde cero tu propia
 * base de datos, Git, Docker, un lenguaje… Puzel solo guarda la lista (tema, título, lenguaje y enlace): cada guía es
 * de su autor, así que se enlaza y no se copia. Al elegir una, crea una carpeta vacía en ~/Puzel-abiertas/<tema>, la
 * abre como cualquier carpeta tuya y deja escrito en el chat un primer mensaje para que la IA te guíe paso a paso.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { TGH_ROOT } from './paths'

export interface Tutorial { tema: string; titulo: string; lenguajes: string[]; enlace: string; video: boolean }
export interface Tema { id: string; tema: string; nombre: string; tutoriales: number; lenguajes: string[] }
export interface AprendeArchivo { fuente: string; licencia: string; generado: string; tutoriales: Tutorial[] }

export const APRENDE_PATH = join(TGH_ROOT, 'data', 'aprende.json')
export const FUENTE = 'https://github.com/codecrafters-io/build-your-own-x'

/** Los temas en español simple. Si sale uno nuevo en la lista, se muestra con su nombre original. */
export const NOMBRES: Record<string, string> = {
  '3D Renderer': 'Un dibujador en 3D',
  'AI Model': 'Un modelo de IA',
  'Augmented Reality': 'Realidad aumentada',
  'BitTorrent Client': 'Un programa para compartir archivos (BitTorrent)',
  'Blockchain / Cryptocurrency': 'Una cadena de bloques (blockchain)',
  Bot: 'Un bot',
  'Command-Line Tool': 'Un programa para la terminal',
  Database: 'Tu propia base de datos',
  'Distributed Systems': 'Un sistema repartido en varios computadores',
  Docker: 'Tu propio Docker (contenedores)',
  'Emulator / Virtual Machine': 'Un emulador o máquina virtual',
  'Front-end Framework / Library': 'Tu propio React (biblioteca para páginas)',
  Game: 'Un juego',
  Git: 'Tu propio Git (guardar versiones)',
  'Memory Allocator': 'Un administrador de memoria',
  'Network Stack': 'La red por dentro (TCP/IP)',
  'Neural Network': 'Una red neuronal',
  'Operating System': 'Un sistema operativo',
  'Physics Engine': 'Un motor de física',
  Processor: 'Un procesador',
  'Programming Language': 'Tu propio lenguaje de programación',
  'Regex Engine': 'Un buscador de patrones (regex)',
  'Search Engine': 'Un buscador',
  Shell: 'Tu propia terminal (shell)',
  'Template Engine': 'Un motor de plantillas',
  'Text Editor': 'Un editor de texto',
  'Visual Recognition System': 'Un sistema que reconoce imágenes',
  'Voxel Engine': 'Un mundo de cubos (voxeles)',
  'Web Browser': 'Un navegador web',
  'Web Server': 'Un servidor web',
  Uncategorized: 'Otras cosas',
}

const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'tema'
export const temaId = slug

/** Lee el README de build-your-own-x: «#### Build your own `Tema`» y debajo «* [**Lenguaje**: _Título_](enlace)». */
export function leerTutoriales(md: string): Tutorial[] {
  const out: Tutorial[] = []
  let tema = ''
  let dentro = false
  for (const linea of md.split('\n')) {
    if (/^##\s+Tutorials\s*$/.test(linea)) dentro = true
    else if (/^##\s+\S/.test(linea)) dentro = false
    if (!dentro) continue
    const h = /^####\s+(?:Build your own\s+`([^`]+)`|(Uncategorized))\s*$/.exec(linea)
    if (h) {
      tema = (h[1] ?? h[2]!).trim()
      continue
    }
    if (!tema) continue
    const t = /^\*\s+\[\*\*([^*]+)\*\*:\s*(.+?)\]\((https?:\/\/[^\s)]+)\)\s*(\[video\])?/.exec(linea)
    if (!t) continue
    const enlace = t[3]!
    // solo enlaces web normales (nada de javascript:, ni direcciones sin https/http)
    try {
      const u = new URL(enlace)
      if (u.protocol !== 'https:' && u.protocol !== 'http:') continue
    } catch {
      continue
    }
    const lenguajes = t[1]!.split('/').map((x) => x.trim()).filter(Boolean).map((x) => (x === '(any)' ? 'Cualquiera' : x))
    const titulo = t[2]!.trim().replace(/^_+|_+$/g, '').replace(/\s+/g, ' ').trim()
    out.push({ tema, titulo, lenguajes, enlace, video: !!t[4] })
  }
  return out
}

let cache: AprendeArchivo | undefined
export function cargarAprende(path = APRENDE_PATH): AprendeArchivo {
  if (cache && path === APRENDE_PATH) return cache
  const x = existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as AprendeArchivo) : { fuente: FUENTE, licencia: 'CC0-1.0', generado: '', tutoriales: [] }
  if (path === APRENDE_PATH) cache = x
  return x
}

export function temas(a = cargarAprende()): Tema[] {
  const m = new Map<string, Tema>()
  for (const t of a.tutoriales) {
    const id = temaId(t.tema)
    const x = m.get(id) ?? { id, tema: t.tema, nombre: NOMBRES[t.tema] ?? t.tema, tutoriales: 0, lenguajes: [] }
    x.tutoriales++
    for (const l of t.lenguajes) if (!x.lenguajes.includes(l)) x.lenguajes.push(l)
    m.set(id, x)
  }
  return [...m.values()].map((x) => ({ ...x, lenguajes: x.lenguajes.sort((a, b) => a.localeCompare(b)) }))
}

export function tutorialesDe(id: string, lenguaje = '', a = cargarAprende()): (Tutorial & { n: number })[] {
  return a.tutoriales.map((t, n) => ({ ...t, n })).filter((t) => temaId(t.tema) === id && (!lenguaje || t.lenguajes.includes(lenguaje)))
}

/** El primer mensaje para la IA: que guíe paso a paso y no lo haga todo. La persona lo lee y lo envía si quiere. */
export function primerMensaje(t: Tutorial, lenguaje: string): string {
  const leng = lenguaje && lenguaje !== 'Cualquiera' ? lenguaje : t.lenguajes.find((l) => l !== 'Cualquiera') ?? 'el lenguaje que te parezca más simple'
  return [
    `Quiero aprender construyendo: ${NOMBRES[t.tema] ?? t.tema}, en ${leng}.`,
    `Voy a seguir esta guía: «${t.titulo}» (${t.enlace}). Está abierta al lado; es de su autor, así que no copies su texto: explícamelo con tus palabras.`,
    'Guíame paso a paso y no me escribas todo el programa. Háblame de tú, en palabras simples:',
    '1. Antes de cada paso, explícame en simple qué vamos a hacer y por qué.',
    '2. Déjame intentarlo a mí. Si me trabo, dame una pista; el código completo solo si te lo pido.',
    '3. Cuando te diga «listo», revisa lo que hice en esta carpeta, dime qué está bien y qué arreglar, y recién ahí pasamos al siguiente paso.',
    'Empecemos por el paso 1: qué necesito instalar (si hace falta) y qué archivo creo primero.',
  ].join('\n')
}

const CASA_ABIERTAS = () => join(homedir(), 'Puzel-abiertas')

/** Crea la carpeta vacía del tema (otra con número si ya existe y tiene algo) y le deja un LEEME con el enlace. */
export function carpetaParaAprender(t: Tutorial, lenguaje: string, base = CASA_ABIERTAS()): string {
  mkdirSync(base, { recursive: true })
  const nombre = slug(`${t.tema}${lenguaje && lenguaje !== 'Cualquiera' ? `-${lenguaje.replace(/\+/g, 'p').replace(/#/g, 'sharp')}` : ''}`)
  let dir = join(base, nombre)
  for (let i = 2; existsSync(dir) && readdirSync(dir).length; i++) dir = join(base, `${nombre}-${i}`)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'LEEME.md'), `# ${NOMBRES[t.tema] ?? t.tema}\n\nAprendiendo con la guía «${t.titulo}»: ${t.enlace}\n\nLa guía es de su autor (la lista de guías es build-your-own-x, de dominio público: ${FUENTE}).\n`)
  return dir
}
