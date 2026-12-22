/**
 * Paso opcional de «Código limpio». Tres modos (ajuste guardado): «apagado», «avisar» (por defecto, gratis, sin IA) y
 * «arreglar» (otra IA, distinta de la que construyó, arregla lo encontrado; si alguna prueba de comportamiento que
 * pasaba deja de pasar, se vuelve a la versión de antes).
 *
 * Cómo conectarlo (taller/servidor):
 *   - GET /apps/:id/limpio → `await revisarLimpio(carpetaDeLaApp, { inventario })` (ResultadoLimpio). Tarda segundos;
 *     la primera vez baja las herramientas (~130 MB en ~/.cache/puzel/herramientas). Conviene guardar el último
 *     resultado en .puzel/limpio.json y devolverlo, y repetir con POST /apps/:id/limpio.
 *   - Modo «arreglar»: `arreglarLimpio(ficha, iasDisponibles, piezas)`; las piezas son guardarVersion/volverA de
 *     versiones.ts, la corrida de reglas de comportamiento del taller y una función que manda el pedido a una IA.
 *     El pedido sale de `pedidoLimpieza(problemas)`.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { sinEnlaces } from '../comprobar/codigo'
import { t as tr } from '../idioma'
import { problemasDeCirculos } from './ciclos'
import { archivosDe, bibliotecasDe, extension, lenguajeDe, motivoEnPalabras, originalDe, type Motivo } from './cuales'
import { correr, prepararHerramientas, type Herramientas } from './herramientas'
import { archivosGrandes, leerCopias, leerEslint, leerLizard, leerRuff, leerSinUsar, REGLAS_RUFF, sinRepetir } from './medir'
import { reglasLimpias, type ReglaLimpia } from './reglas'
import type { Hallazgo, Problema, ReglaResultado, ResultadoLimpio } from './tipos'

export type { Problema, ResultadoLimpio, ReglaResultado } from './tipos'
export { reglasLimpias } from './reglas'

export type ModoLimpio = 'apagado' | 'avisar' | 'arreglar'
export const MODO_POR_DEFECTO: ModoLimpio = 'avisar'
export const MODOS: { id: ModoLimpio; nombre: string; detalle: string }[] = [
  { id: 'apagado', get nombre() { return tr('partir-limpio.limpio.modo.apagado.nombre') }, get detalle() { return tr('partir-limpio.limpio.modo.apagado.detalle') } },
  { id: 'avisar', get nombre() { return tr('partir-limpio.limpio.modo.avisar.nombre') }, get detalle() { return tr('partir-limpio.limpio.modo.avisar.detalle') } },
  { id: 'arreglar', get nombre() { return tr('partir-limpio.limpio.modo.arreglar.nombre') }, get detalle() { return tr('partir-limpio.limpio.modo.arreglar.detalle') } },
]
export const leerModo = (x: unknown): ModoLimpio => (x === 'apagado' || x === 'avisar' || x === 'arreglar' ? x : MODO_POR_DEFECTO)

const LIZARD = new Set(['c', 'h', 'cc', 'cpp', 'hpp', 'java', 'cs', 'js', 'jsx', 'mjs', 'cjs', 'ts', 'tsx', 'mts', 'cts', 'py', 'rb', 'php', 'swift', 'scala', 'go', 'lua', 'rs', 'kt', 'kts', 'dart', 'vue', 'svelte'])
const JSTS = (a: string) => ['javascript', 'typescript'].includes(lenguajeDe(a) ?? '')
const TOPE_ARCHIVOS = 5000
const ENTRADAS = ['package.json', 'index.html', 'vite.config.ts', 'vite.config.js', 'vite.config.mjs', 'pyproject.toml']

export interface OpcionesLimpio {
  /** inventario.json de la app original (por defecto .puzel/inventario.json de la app). */
  inventario?: string
  /** Para pruebas: herramientas ya preparadas. */
  herramientas?: Herramientas
  reglas?: ReglaLimpia[]
}

type Fuente = 'lizard' | 'copias' | 'sinUsar' | 'eslint' | 'ruff' | 'puzel'
/** Qué fuentes miden cada regla. Basta con que una haya corrido para que la regla cuente. */
const MIDE: Record<string, Fuente[]> = {
  'funciones-cortas': ['lizard'], 'pocos-caminos': ['lizard'], 'pocos-datos-de-entrada': ['lizard'],
  'archivos-medianos': ['puzel'], 'sin-copiar-pegar': ['copias'], 'sin-codigo-sin-usar': ['sinUsar', 'eslint', 'ruff'],
  'sin-circulos': ['puzel'], 'poca-sangria': ['eslint', 'ruff'], 'comparar-exacto': ['eslint', 'ruff'],
  'no-esconder-errores': ['eslint', 'ruff'], 'tipos-concretos': ['eslint'], 'sin-valores-compartidos': ['ruff'],
}

/** Junta lo encontrado con las reglas: estado de cada una, puntaje y enlace de cada problema. Puro. */
export function resumir(hallazgos: Hallazgo[], reglas: ReglaLimpia[], lenguajes: Set<string>, corrio: Set<Fuente>, porQueNo: Partial<Record<Fuente, string>> = {}): Pick<ResultadoLimpio, 'puntaje' | 'reglas' | 'problemas'> {
  const enlace = (id: string) => reglas.find((r) => r.id === id)?.fuentes[0]?.url ?? ''
  const problemas: Problema[] = sinRepetir(hallazgos).map((h) => ({ ...h, enlace: enlace(h.regla) }))
  const filas: ReglaResultado[] = []
  for (const r of reglas) {
    if (r.capa === 'principio') continue
    if (r.lenguajes && !r.lenguajes.some((l) => lenguajes.has(l))) continue
    if (r.id === 'sin-circulos' && !['javascript', 'typescript', 'python'].some((l) => lenguajes.has(l))) continue
    const fuentes = MIDE[r.id] ?? []
    const n = problemas.filter((p) => p.regla === r.id).length
    const medida = fuentes.some((f) => corrio.has(f))
    const nota = medida ? undefined : fuentes.map((f) => porQueNo[f]).find(Boolean) ?? tr('partir-limpio.limpio.sin_medir')
    filas.push({ id: r.id, regla: r.regla, tema: r.tema, capa: r.capa, estado: !medida ? 'sin-medir' : n ? 'falta' : 'cumple', problemas: n, nota, enlace: enlace(r.id) })
  }
  const medidas = filas.filter((f) => f.estado !== 'sin-medir')
  return { puntaje: { cumple: medidas.filter((f) => f.estado === 'cumple').length, total: medidas.length }, reglas: filas, problemas }
}

/** Revisa cómo está escrito el código de una app. No usa IA. */
export async function revisarLimpio(dirPedida: string, opc: OpcionesLimpio = {}): Promise<ResultadoLimpio> {
  const t0 = Date.now()
  const tiempos: Record<string, number> = {}
  const dir = realpathSync(dirPedida)
  sinEnlaces(dir)
  const reglas = opc.reglas ?? reglasLimpias()
  const lim = (id: string, d: number) => reglas.find((r) => r.id === id)?.limite ?? d
  const ctx = { bibliotecas: bibliotecasDe(dir), original: originalDe(opc.inventario ?? join(dir, '.puzel', 'inventario.json')) }
  const arch = archivosDe(dir, ctx)
  const avisos: string[] = []
  if (arch.revisar.length > TOPE_ARCHIVOS) {
    avisos.push(tr('partir-limpio.limpio.aviso.tope_archivos', { n: arch.revisar.length, tope: TOPE_ARCHIVOS }))
    arch.revisar = arch.revisar.slice(0, TOPE_ARCHIVOS)
  }
  const revisar = new Set(arch.revisar)
  const lenguajes = new Set(arch.revisar.map((a) => lenguajeDe(a)!))
  const fuera = (Object.entries(arch.saltados) as [Motivo, number][]).map(([m, cuantos]) => ({ motivo: motivoEnPalabras(m), cuantos }))
  tiempos.archivos = Date.now() - t0
  const base = { cuando: new Date().toISOString(), revisados: arch.revisar.length, fuera, lenguajes: [...lenguajes].sort(), tiempos }
  if (!arch.revisar.length) return { ...base, ...resumir([], reglas, lenguajes, new Set()), avisos: [tr('partir-limpio.limpio.aviso.sin_codigo')] }

  const textos = new Map(arch.todos.map((a) => [a, readFileSync(join(dir, a), 'utf8')]))
  const hallazgos: Hallazgo[] = []
  const corrio = new Set<Fuente>(['puzel'])
  const porQueNo: Partial<Record<Fuente, string>> = {}
  /** Las que partieron y no terminaron bien: se avisan (que falte la herramienta ya se dice aparte). */
  const fallaron = new Set<Fuente>()
  let t = Date.now()
  hallazgos.push(...archivosGrandes(arch.revisar.map((a) => ({ archivo: a, texto: textos.get(a) ?? '' })), lim('archivos-medianos', 500)))
  hallazgos.push(...problemasDeCirculos(textos, revisar))
  tiempos.puzel = Date.now() - t

  t = Date.now()
  const h = opc.herramientas ?? (await prepararHerramientas())
  tiempos.preparar = Date.now() - t
  avisos.push(...h.avisos)
  const rel = (xs: string[]) => xs.map((a) => `./${a}`)
  const salida = mkdtempSync(join(h.casa, 'corrida-'))
  const pasos: Promise<void>[] = []
  const paso = (f: Fuente, nombre: string, hacer: () => Promise<Hallazgo[] | string>) =>
    pasos.push(
      (async () => {
        const t1 = Date.now()
        try {
          const r = await hacer()
          if (typeof r === 'string') porQueNo[f] = r, fallaron.add(f)
          else hallazgos.push(...r), corrio.add(f)
        } catch {
          porQueNo[f] = tr('motor-barrido.limpio.no_lei', { nombre })
          fallaron.add(f)
        }
        tiempos[f] = Date.now() - t1
      })(),
    )
  const vencido = (que: 'funciones' | 'copias' | 'sin_usar' | 'javascript' | 'python') => tr(`motor-barrido.limpio.vencido.${que}`)
  const paraLizard = arch.revisar.filter((a) => LIZARD.has(extension(a)))
  if (h.python && paraLizard.length)
    paso('lizard', 'Lizard', async () => {
      const r = await correr(h.python!, ['-I', '-m', 'lizard', '--csv', ...rel(paraLizard)], { cwd: dir, timeout: 180_000, casa: h.casa })
      if (r.vencido) return vencido('funciones')
      return leerLizard(r.salida, dir, revisar, { largo: lim('funciones-cortas', 60), largoPantallas: reglas.find((x) => x.id === 'funciones-cortas')?.limitePantallas ?? 100, caminos: lim('pocos-caminos', 15), datos: lim('pocos-datos-de-entrada', 5) })
    })
  else porQueNo.lizard = h.python ? tr('partir-limpio.limpio.razon.no_lenguaje') : tr('partir-limpio.limpio.razon.falta_python')
  if (h.jscpd) {
    paso('copias', 'jscpd', async () => {
      const o = join(salida, 'copias')
      const r = await correr(h.node, [h.jscpd!, '-c', h.jscpdConfig!, '-k', '70', '-l', String(lim('sin-copiar-pegar', 8)), '-r', 'json', '-o', o, '--no-tips', '-s', '-a', ...rel(arch.revisar)], { cwd: dir, timeout: 180_000, casa: h.casa })
      if (r.vencido) return vencido('copias')
      return leerCopias(leerJsonDe(o), dir, revisar)
    })
    const conGrafo = arch.todos.filter((a) => ['javascript', 'typescript', 'python'].includes(lenguajeDe(a) ?? ''))
    if (conGrafo.some((a) => revisar.has(a)))
      paso('sinUsar', 'jscpd', async () => {
        const o = join(salida, 'sin-usar')
        const entradas = ENTRADAS.filter((e) => existsSync(join(dir, e)))
        const r = await correr(h.node, [h.jscpd!, '-c', h.jscpdConfig!, '--dead-code', '-r', 'json', '-o', o, '--no-tips', '-s', '-a', ...rel([...conGrafo, ...entradas])], { cwd: dir, timeout: 180_000, casa: h.casa })
        if (r.vencido) return vencido('sin_usar')
        return leerSinUsar(leerJsonDe(o), dir, revisar)
      })
  } else porQueNo.copias = porQueNo.sinUsar = tr('partir-limpio.limpio.razon.no_herramienta')
  const js = arch.revisar.filter(JSTS)
  if (h.eslint && js.length)
    paso('eslint', 'ESLint', async () => {
      const r = await correr(h.node, [h.eslint!, '-c', h.eslintConfig!, '--no-inline-config', '--no-warn-ignored', '--no-error-on-unmatched-pattern', '-f', 'json', ...rel(js)], { cwd: dir, timeout: 240_000, casa: h.casa })
      if (r.vencido) return vencido('javascript')
      if (r.codigo !== 0 && r.codigo !== 1) return tr('motor-barrido.limpio.fallo_js')
      return leerEslint(r.salida, dir, revisar)
    })
  else if (js.length) porQueNo.eslint = tr('partir-limpio.limpio.razon.no_herramienta')
  const py = arch.revisar.filter((a) => a.endsWith('.py'))
  if (h.ruff && py.length)
    paso('ruff', 'Ruff', async () => {
      const r = await correr(h.ruff!, ['check', '--isolated', '--preview', '--no-cache', '--exit-zero', '--select', REGLAS_RUFF.join(','), '--config', 'lint.pylint.max-nested-blocks=4', '--output-format', 'json', ...rel(py)], { cwd: dir, timeout: 120_000, casa: h.casa })
      if (r.vencido) return vencido('python')
      if (r.codigo !== 0) return tr('motor-barrido.limpio.fallo_py')
      return leerRuff(r.salida, dir, revisar)
    })
  else if (py.length) porQueNo.ruff = h.python ? tr('partir-limpio.limpio.razon.no_herramienta') : tr('partir-limpio.limpio.razon.falta_python')
  try {
    await Promise.all(pasos)
  } finally {
    rmSync(salida, { recursive: true, force: true })
  }
  for (const f of fallaron) avisos.push(porQueNo[f]!)
  tiempos.total = Date.now() - t0
  return { ...base, ...resumir(hallazgos, reglas, lenguajes, corrio, porQueNo), avisos: [...new Set(avisos)] }
}
/** El único .json que dejó jscpd en su carpeta de salida. */
function leerJsonDe(carpeta: string): string {
  const f = readdirSync(carpeta).find((x) => x.endsWith('.json'))
  if (!f) throw new Error('sin informe')
  return readFileSync(join(carpeta, f), 'utf8')
}

// ---------------------------------------------------------------- arreglar con otra IA

/**
 * El pedido para la IA que arregla. Va en español; lista lo encontrado por regla, con lo que la regla pide, y pone las
 * reglas de juego: no cambiar lo que hace la app, no tocar lo que no es de ella, no apagar las revisiones.
 */
export function pedidoLimpieza(problemas: Problema[], opc: { reglas?: ReglaLimpia[]; tope?: number } = {}): string {
  const reglas = opc.reglas ?? reglasLimpias()
  const tope = opc.tope ?? 40
  // primero lo que más ayuda y menos riesgo tiene: lo que sobra, después lo largo
  const orden = ['sin-codigo-sin-usar', 'no-esconder-errores', 'comparar-exacto', 'sin-valores-compartidos', 'tipos-concretos', 'sin-copiar-pegar', 'poca-sangria', 'pocos-caminos', 'funciones-cortas', 'pocos-datos-de-entrada', 'sin-circulos', 'archivos-medianos']
  const pos = (id: string) => (orden.indexOf(id) + 1 || orden.length + 1)
  const elegidos = [...problemas].sort((a, b) => pos(a.regla) - pos(b.regla)).slice(0, tope)
  const grupos = new Map<string, Problema[]>()
  for (const p of elegidos) grupos.set(p.regla, [...(grupos.get(p.regla) ?? []), p])
  const partes = [
    'Mejora cómo está escrito el código de esta app, sin cambiar lo que hace. Otra revisión encontró estos puntos:',
    '',
    ...[...grupos].flatMap(([id, ps]) => {
      const r = reglas.find((x) => x.id === id)
      return [`## ${r?.regla ?? id}`, r ? `Qué pide: ${r.paraLaIA}` : '', ...ps.map((p) => `- ${p.archivo}:${p.linea} — ${p.explicacion}`), '']
    }),
    problemas.length > elegidos.length ? `(Hay ${problemas.length - elegidos.length} puntos más; arregla estos primero.)\n` : '',
    'Reglas de juego:',
    '- Lo que ve y hace la persona tiene que quedar igual: mismas pantallas, mismos textos, mismas respuestas del servidor.',
    '- Cambios chicos y seguros. Si un punto es arriesgado o no tiene sentido, déjalo como está.',
    '- No toques src/components/<biblioteca>/ (piezas), src/base, src/puente ni servidor/base: no son de esta app.',
    '- No instales paquetes nuevos.',
    '- No apagues las revisiones: nada de eslint-disable, noqa, @ts-ignore ni «any» nuevos.',
    '- No agregues patrones ni capas «por si acaso»: solo lo que resuelve un punto de la lista.',
    '- Al terminar, revisa que compile (npm run build, si existe).',
    '',
    'Guía general:',
    ...reglas.filter((r) => r.capa === 'principio').map((r) => `- ${r.regla}: ${r.paraLaIA}`),
  ]
  return partes.filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n').trim() + '\n'
}

export interface IA { agente: string; modelo: string }
/** Una IA distinta de la que construyó la app: otro modelo, y si se puede, otro agente. */
export function otraIA(ficha: Partial<IA>, disponibles: IA[]): IA | null {
  const distintas = disponibles.filter((d) => d.modelo !== ficha.modelo)
  return distintas.find((d) => d.agente !== ficha.agente) ?? distintas[0] ?? null
}

export interface EstadoPrueba { n: number; estado: string }
/** Pruebas de comportamiento que pasaban antes y ya no: si hay alguna, se deshace. */
export function pruebasPerdidas(antes: EstadoPrueba[], despues: EstadoPrueba[]): number[] {
  const ahora = new Map(despues.map((p) => [p.n, p.estado]))
  return antes.filter((p) => p.estado === 'cumple' && ahora.get(p.n) !== 'cumple').map((p) => p.n)
}

export interface PiezasArreglo {
  revisar: () => Promise<ResultadoLimpio>
  /** Corre las reglas de comportamiento (levantando la app) y dice el estado de cada una. */
  probarReglas: () => Promise<EstadoPrueba[]>
  /** guardarVersion de versiones.ts; devuelve el id. */
  guardarVersion: (texto: string) => string
  /** volverA de versiones.ts. */
  volverA: (version: string) => void
  /** Manda el pedido a esa IA y espera a que termine. */
  pedirA: (ia: IA, pedido: string) => Promise<void>
}
export type FinArreglo = 'nada' | 'sin-otra-ia' | 'arreglado' | 'deshecho'
export interface ResultadoArreglo { fin: FinArreglo; antes: ResultadoLimpio; despues?: ResultadoLimpio; ia?: IA; perdidas: number[]; texto: string }

/** Modo «arreglar», de punta a punta. Las piezas con efectos llegan de afuera, para poder probarlo sin IA. */
export async function arreglarLimpio(ficha: Partial<IA>, disponibles: IA[], p: PiezasArreglo): Promise<ResultadoArreglo> {
  const antes = await p.revisar()
  if (!antes.problemas.length) return { fin: 'nada', antes, perdidas: [], texto: tr('partir-limpio.limpio.arreglo.ya_cumple') }
  const ia = otraIA(ficha, disponibles)
  if (!ia) return { fin: 'sin-otra-ia', antes, perdidas: [], texto: tr('partir-limpio.limpio.arreglo.sin_otra_ia') }
  const pruebasAntes = await p.probarReglas()
  const version = p.guardarVersion('Antes de ordenar el código')
  await p.pedirA(ia, pedidoLimpieza(antes.problemas))
  const perdidas = pruebasPerdidas(pruebasAntes, await p.probarReglas())
  if (perdidas.length) {
    p.volverA(version)
    return { fin: 'deshecho', antes, ia, perdidas, texto: tr('partir-limpio.limpio.arreglo.deshecho_pruebas', { n: perdidas.length }) }
  }
  const despues = await p.revisar()
  if (despues.puntaje.cumple < antes.puntaje.cumple || despues.problemas.length > antes.problemas.length) {
    p.volverA(version)
    return { fin: 'deshecho', antes, despues, ia, perdidas, texto: tr('partir-limpio.limpio.arreglo.peor') }
  }
  return { fin: 'arreglado', antes, despues, ia, perdidas, texto: tr('partir-limpio.limpio.arreglo.arreglado', { antes: antes.problemas.length, despues: despues.problemas.length }) }
}
