/** Lee los valores de un Excel (.xlsx): por dentro es un zip con XML. Ni gráficos ni fórmulas, solo lo que se ve en cada celda. */
import { locale } from '@/lib/idioma'
import { abrirZip, pocasEtiquetas } from './zip'

export const FILAS = 2000
export const COLUMNAS = 100
/** De una celda se muestra el comienzo: un texto enorme repetido en miles de celdas congelaría la pantalla. */
export const LETRAS = 2000
/** `filas` trae solo las primeras; `masFilas` y `masColumnas` dicen si quedó algo afuera. */
export interface Hoja { nombre: string; filas: string[][]; masFilas: boolean; masColumnas: boolean }
/** Con contraseña, Excel no guarda un zip: guarda un contenedor OLE. */
export class ConClave extends Error {}

const todos = (de: Document | Element, nombre: string) => Array.from(de.getElementsByTagNameNS('*', nombre))
const padre = (e: Element) => (e.parentNode as Element | null)?.localName
const si = (x: string | null) => x === '1' || x === 'true'

function leerXml(texto: string | null) {
  // un XML de Office nunca trae DOCTYPE: si lo trae, es para hacer daño
  if (texto === null || texto.includes('<!DOCTYPE')) throw new Error('xml')
  const doc = new DOMParser().parseFromString(pocasEtiquetas(texto, 2_000_000), 'application/xml')
  if (!doc.documentElement || todos(doc, 'parsererror').length) throw new Error('xml')
  return doc
}

/** Los textos de una celda, sin las guías de pronunciación (rPh) del japonés y el chino. */
function textoDe(e: Element): string {
  let s = ''
  for (const t of todos(e, 't')) {
    if (padre(t) !== 'rPh') s += (t.textContent ?? '').slice(0, LETRAS)
    // no sigue juntando: unas dentro de otras repetirían el mismo texto miles de veces
    if (s.length >= LETRAS) break
  }
  return s.replace(/_x([0-9A-F]{4})_/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)))
}

export async function leerExcel(datos: Uint8Array, tope?: number): Promise<Hoja[]> {
  if (datos[0] === 0xd0 && datos[1] === 0xcf && datos[2] === 0x11 && datos[3] === 0xe0) throw new ConClave()
  const zip = await abrirZip(datos, tope)
  /** A qué archivo lleva cada enlace de una parte. Las rutas pueden ser desde la raíz o desde su carpeta. */
  const enlaces = async (parte: string) => {
    const corte = parte.lastIndexOf('/') + 1
    const xml = await zip.texto(`${parte.slice(0, corte)}_rels/${parte.slice(corte)}.rels`)
    return (xml === null ? [] : todos(leerXml(xml), 'Relationship')).map((r) => ({
      id: r.getAttribute('Id'),
      tipo: (r.getAttribute('Type') ?? '').split('/').pop(),
      ruta: decodeURIComponent(new URL(r.getAttribute('Target') ?? '', `http://x/${parte}`).pathname.slice(1)),
    }))
  }
  const ruta = (await enlaces('')).find((e) => e.tipo === 'officeDocument')?.ruta ?? 'xl/workbook.xml'
  const libro = leerXml(await zip.texto(ruta))
  const partes = await enlaces(ruta)
  const opcional = async (tipo: string) => {
    const xml = await zip.texto(partes.find((p) => p.tipo === tipo)?.ruta ?? '')
    return xml === null ? null : leerXml(xml)
  }
  const textos = await opcional('sharedStrings')
  const compartidos = textos ? Array.from(textos.documentElement.children).filter((e) => e.localName === 'si').map(textoDe) : []
  const estilos = formatos(await opcional('styles'), todos(libro, 'workbookPr').some((p) => si(p.getAttribute('date1904'))))

  const hojas: Hoja[] = []
  for (const s of todos(libro, 'sheet')) {
    if (/hidden/i.test(s.getAttribute('state') ?? '')) continue
    const id = Array.from(s.attributes).find((a) => /:id$/.test(a.name))?.value
    const parte = partes.find((p) => p.id === id)
    if (!parte) throw new Error('Falta una hoja')
    if (parte.tipo !== 'worksheet') continue // una hoja que es solo un gráfico
    const xml = await zip.texto(parte.ruta)
    if (xml === null) throw new Error('Falta una hoja')
    hojas.push({ nombre: s.getAttribute('name') ?? '', ...leerHoja(xml, compartidos, estilos) })
  }
  return hojas
}

const conValor = (xml: string) => /<(?:[\w.-]+:)?(?:v|is)[\s>]/.test(xml)

/** Quita del XML lo que no se va a mostrar antes de abrirlo: una hoja de medio millón de celdas congelaría la pantalla. */
function recortar(xml: string) {
  const fin = xml.search(/<\/(?:[\w.-]+:)?sheetData\s*>/)
  const r = { xml, masFilas: false, masColumnas: false }
  if (fin < 0) return r
  let salida = ''
  let desde = 0
  let corte = -1
  let filas = 0
  let celdas = 0
  const cerrarFila = (hasta: number) => {
    if (corte < 0) return
    const cierre = xml.lastIndexOf('</', hasta - 1)
    r.masColumnas ||= conValor(xml.slice(corte, cierre))
    salida += xml.slice(desde, corte)
    desde = cierre
    corte = -1
  }
  const re = /<(?:[\w.-]+:)?(row|c)[\s/>]/g
  for (let m = re.exec(xml); m && m.index < fin; m = re.exec(xml)) {
    if (m[1] === 'c') {
      if (++celdas === COLUMNAS + 1) corte = m.index
      continue
    }
    cerrarFila(m.index)
    celdas = 0
    if (++filas > FILAS) {
      r.masFilas = conValor(xml.slice(m.index, fin))
      return { ...r, xml: salida + xml.slice(desde, m.index) + xml.slice(fin) }
    }
  }
  cerrarFila(fin)
  return { ...r, xml: salida + xml.slice(desde) }
}

function leerHoja(texto: string, compartidos: string[], estilos: (n: number) => Formato) {
  const { xml, ...mas } = recortar(texto)
  const filas: string[][] = []
  let f = 0
  for (const fila of todos(leerXml(xml), 'row')) {
    f = Number(fila.getAttribute('r')) || f + 1
    let c = 0
    for (const celda of Array.from(fila.children)) {
      if (celda.localName !== 'c') continue
      c = columna(celda.getAttribute('r')) || c + 1
      const v = valor(celda, compartidos, estilos).slice(0, LETRAS)
      if (!v) continue
      // lo que cae lejos solo se anota: no se reserva lugar para llegar hasta allá
      if (f > FILAS) mas.masFilas = true
      if (c > COLUMNAS) mas.masColumnas = true
      if (f > FILAS || c > COLUMNAS) continue
      while (filas.length < f) filas.push([])
      const destino = filas[f - 1]!
      while (destino.length < c) destino.push('')
      destino[c - 1] = v
    }
  }
  return { filas, ...mas }
}

/** «AB12» → 28. */
const columna = (r: string | null) => Array.from(/^[A-Z]{1,3}/.exec(r ?? '')?.[0] ?? '').reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0)

function valor(celda: Element, compartidos: string[], estilos: (n: number) => Formato): string {
  const tipo = celda.getAttribute('t') ?? 'n'
  if (tipo === 'inlineStr') return textoDe(celda)
  const v = Array.from(celda.children).find((x) => x.localName === 'v')?.textContent ?? ''
  if (!v) return ''
  if (tipo === 's') return compartidos[Number(v)] ?? ''
  if (tipo === 'b') return si(v) ? 'TRUE' : 'FALSE'
  if (tipo !== 'n' && tipo !== 'd') return v // resultado de fórmula o error, tal cual
  // las fechas ISO se pasan al número de día de Excel para mostrarlas igual que las demás
  const n = tipo === 'd' ? Date.parse(/T/.test(v) ? v.replace(/Z?$/, 'Z') : v) / DIA + DESDE_1970 : Number(v)
  return Number.isFinite(n) ? estilos(Number(celda.getAttribute('s')))(n, tipo === 'd') : v
}

type Formato = (n: number, iso?: boolean) => string
const DIA = 86_400_000
const DESDE_1970 = 25_569
/** Los formatos que Excel no escribe en el archivo porque «ya se saben». 27–36 y 50–58 son fechas en chino, japonés y coreano. */
const INCLUIDOS: Record<number, string> = {
  1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 5: '#,##0', 6: '#,##0', 7: '#,##0.00', 8: '#,##0.00', 9: '0%', 10: '0.00%', 11: '0.00E+00',
  14: 'd/m/y', 15: 'd/m/y', 16: 'd/m/y', 17: 'm/y', 18: 'h:m', 19: 'h:m:s', 20: 'h:m', 21: 'h:m:s', 22: 'd/m/y h:m',
  27: 'd/m/y', 28: 'd/m/y', 29: 'd/m/y', 30: 'd/m/y', 31: 'd/m/y', 32: 'h:m', 33: 'h:m:s', 34: 'h:m', 35: 'h:m:s', 36: 'd/m/y',
  37: '#,##0', 38: '#,##0', 39: '#,##0.00', 40: '#,##0.00', 41: '#,##0', 42: '#,##0', 43: '#,##0.00', 44: '#,##0.00', 45: 'm:s', 46: '[h]:m:s', 47: 'm:s', 48: '##0.0E+0',
  50: 'd/m/y', 51: 'd/m/y', 52: 'd/m/y', 53: 'd/m/y', 54: 'd/m/y', 55: 'h:m', 56: 'h:m:s', 57: 'd/m/y', 58: 'd/m/y',
}

/** Del número de estilo de una celda a cómo se muestra. Cada formato se arma una vez. */
function formatos(doc: Document | null, desde1904: boolean): (n: number) => Formato {
  const propios = new Map((doc ? todos(doc, 'numFmt') : []).filter((e) => padre(e) === 'numFmts').map((e) => [Number(e.getAttribute('numFmtId')), e.getAttribute('formatCode') ?? '']))
  const ids = (doc ? todos(doc, 'xf') : []).filter((e) => padre(e) === 'cellXfs').map((e) => Number(e.getAttribute('numFmtId')))
  const hechos = new Map<number, Formato>()
  return (estilo) => {
    const id = ids[estilo] ?? 0
    let f = hechos.get(id)
    if (!f) hechos.set(id, (f = formato(propios.get(id) ?? INCLUIDOS[id] ?? '', desde1904)))
    return f
  }
}

function formato(codigo: string, desde1904: boolean): Formato {
  const idioma = locale()
  const numero = (o: Intl.NumberFormatOptions) => new Intl.NumberFormat(idioma, { useGrouping: false, signDisplay: 'negative', ...o })
  // 15 cifras, como Excel: así 0.30000000000000004 se ve 0,3
  const normal = numero({ maximumSignificantDigits: 15 })
  const enorme = numero({ maximumSignificantDigits: 15, notation: 'scientific' })
  const general: Formato = (n) => (n && (Math.abs(n) >= 1e21 || Math.abs(n) < 1e-9) ? enorme : normal).format(n)

  // Excel no deja pasar de 255 letras
  const limpio = codigo.slice(0, 255).replace(/"[^"]*"|[\\_*]./g, '')
  if (/\[[hms]+\]/i.test(limpio)) return duracion(/s/i.test(limpio))
  const c = limpio.replace(/\[[^\]]*\]/g, '').split(';')[0]!
  if (/[dmyhs]/i.test(c)) return fecha(c, idioma, desde1904, general)
  if (!/[0#?]/.test(c) || c.includes('/')) return general
  const [entero = '', decimal = ''] = c.split(/E[+-]/i)[0]!.split('.')
  const f = numero({
    minimumIntegerDigits: Math.min(21, Math.max(1, entero.replace(/[^0]/g, '').length)),
    minimumFractionDigits: Math.min(20, decimal.replace(/[^0]/g, '').length),
    maximumFractionDigits: Math.min(20, decimal.replace(/[^0#?]/g, '').length),
    useGrouping: /[0#?],[0#?]/.test(entero) ? 'always' : false,
    notation: /E[+-]/i.test(c) ? 'scientific' : 'standard',
    style: c.includes('%') ? 'percent' : 'decimal',
  })
  return (n) => f.format(n)
}

/** [h]:mm — horas que pasan de 24. */
const duracion = (segundos: boolean): Formato => (n) => {
  const s = Math.round(Math.abs(n) * 86_400)
  const dos = (x: number) => String(Math.floor(x)).padStart(2, '0')
  return `${n < 0 ? '-' : ''}${Math.floor(s / 3600)}:${dos((s / 60) % 60)}${segundos ? `:${dos(s % 60)}` : ''}`
}

function fecha(c: string, idioma: string, desde1904: boolean, general: Formato): Formato {
  const hora = /[hs]/i.test(c)
  const dia = /[dy]/i.test(c) || !hora
  const f = new Intl.DateTimeFormat(idioma, {
    timeZone: 'UTC',
    ...(dia && (/d/i.test(c) ? { year: 'numeric', month: '2-digit', day: '2-digit' } : { year: 'numeric', month: 'short' })),
    ...(hora && { hour: '2-digit', minute: '2-digit', ...(/s/i.test(c) && { second: '2-digit' }) }),
  })
  return (n, iso) => {
    let d = desde1904 && !iso ? n + 1462 : n
    // Excel cree que 1900 fue bisiesto: antes de marzo de ese año va corrido un día
    if (d < 60 && !iso) d += 1
    if (n < 0 || d > 2_958_466) return general(n)
    return f.format(Math.round((d - DESDE_1970) * 86_400) * 1000)
  }
}
