// @vitest-environment happy-dom
import JSZip from 'jszip'
import { afterEach, describe, expect, it } from 'vitest'
import { useIdioma } from '@/lib/idioma'
import { leerCsv } from './csv'
import { ConClave, leerExcel } from './excel'
import { MuyGrande } from './zip'

// happy-dom no entiende el comodín '*' de getElementsByTagNameNS (los navegadores sí): se le agrega solo aquí
const xml = new DOMParser().parseFromString('<a/>', 'application/xml')
for (let P of [xml, xml.documentElement] as (Document | Element)[]) {
  while (!Object.hasOwn(P, 'getElementsByTagNameNS')) P = Object.getPrototypeOf(P)
  P.getElementsByTagNameNS = function (this: Element, _: string, n: string) {
    return Array.from(this.getElementsByTagName('*')).filter((e) => e.localName === n)
  } as never
}

const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
const TIPO = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const rel = (id: string, tipo: string, a: string) => `<Relationship Id="${id}" Type="${TIPO}/${tipo}" Target="${a}"/>`
const rels = (...r: string[]) => `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${r.join('')}</Relationships>`
const hoja = (filas: string) => `<worksheet ${NS}><cols><col min="1" max="2"/></cols><sheetData>${filas}</sheetData></worksheet>`
/** Los estilos: la celda con s="n" usa el formato n de la lista. Un número es incluido; un texto, personalizado. */
const estilos = (fs: (number | string)[]) =>
  `<styleSheet ${NS}><numFmts>${fs.map((f, i) => (typeof f === 'string' ? `<numFmt numFmtId="${164 + i}" formatCode="${f.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"/>` : '')).join('')}</numFmts><cellStyleXfs><xf numFmtId="14"/></cellStyleXfs><cellXfs>${fs.map((f, i) => `<xf numFmtId="${typeof f === 'string' ? 164 + i : f}"/>`).join('')}</cellXfs></styleSheet>`

async function libro(partes: Record<string, string>) {
  const zip = new JSZip()
  const todo: Record<string, string> = {
    '_rels/.rels': rels(rel('rId1', 'officeDocument', 'xl/workbook.xml')),
    'xl/workbook.xml': `<workbook ${NS}><sheets><sheet name="Uno" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': rels(rel('rId1', 'worksheet', 'worksheets/sheet1.xml'), rel('rId8', 'sharedStrings', 'sharedStrings.xml'), rel('rId9', 'styles', '/xl/styles.xml')),
    ...partes,
  }
  for (const [r, t] of Object.entries(todo)) zip.file(r, t)
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}
const una = async (filas: string, mas: Record<string, string> = {}) => (await leerExcel(await libro({ 'xl/worksheets/sheet1.xml': hoja(filas), ...mas })))[0]!
/** Un número con cada formato, en una fila. */
const conFormato = async (...xs: [number, number | string][]) =>
  (await una(`<row r="1">${xs.map(([n], i) => `<c s="${i}"><v>${n}</v></c>`).join('')}</row>`, { 'xl/styles.xml': estilos(xs.map(([, f]) => f)) })).filas[0]

afterEach(() => useIdioma.setState({ idioma: 'es' }))

describe('leerExcel', () => {
  it('lee cada tipo de celda', async () => {
    const h = await una(
      '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="inlineStr"><is><t>en la celda</t></is></c><c r="D1" t="str"><f>A1</f><v>fórmula</v></c><c r="E1" t="b"><v>1</v></c><c r="F1" t="b"><v>0</v></c><c r="G1" t="e"><v>#DIV/0!</v></c><c r="H1"><v>0.30000000000000004</v></c><c r="I1"><v>1234567.5</v></c><c r="J1" t="d"><v>2026-03-05</v></c></row>',
      { 'xl/sharedStrings.xml': `<sst ${NS}><si><t>hola &amp; chao</t></si><si><r><t xml:space="preserve">con </t></r><r><rPr><b/></rPr><t>negrita</t></r><rPh sb="0" eb="1"><t>guía</t></rPh></si></sst>` },
    )
    expect(h.filas).toEqual([['hola & chao', 'con negrita', 'en la celda', 'fórmula', 'TRUE', 'FALSE', '#DIV/0!', '0,3', '1234567,5', '46086']])
  })

  it('números, porcentajes y miles según su formato', async () => {
    expect(await conFormato([0.125, 9], [0.125, 10], [1234.5, 4], [1234.5, '"$"#,##0'], [7, '00000'], [0.5, 12], [1500, '0.0E+00'], [-3, '#,##0;[Red]-#,##0'])).toEqual(['13\u00a0%', '12,50\u00a0%', '1.234,50', '1.235', '00007', '0,5', '1,5E3', '-3'])
  })

  it('fechas y horas, incluidas y personalizadas', async () => {
    expect(await conFormato([46086, 14], [46086.75, 22], [0.5, 20], [46086, 'yyyy\\-mm\\-dd'], [46086, '[$-340A]d "de" mmmm "de" yyyy;@'], [1.5, '[h]:mm'], [1, 14], [46086, '0 "días"'])).toEqual(['05/03/2026', '05/03/2026, 18:00', '12:00', '05/03/2026', '05/03/2026', '36:00', '01/01/1900', '46086'])
    useIdioma.setState({ idioma: 'en' })
    expect(await conFormato([46086, 14], [1234.5, 4])).toEqual(['03/05/2026', '1,234.50'])
  })

  it('fechas de un libro que cuenta desde 1904', async () => {
    const h = await una('<row><c s="0"><v>44624</v></c></row>', {
      'xl/styles.xml': estilos([14]),
      'xl/workbook.xml': `<workbook ${NS}><workbookPr date1904="1"/><sheets><sheet name="Uno" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    })
    expect(h.filas).toEqual([['05/03/2026']])
  })

  it('hojas en el orden del libro, sin las ocultas ni las de gráfico, con prefijos y rutas de los dos tipos', async () => {
    const x = (t: string) => `<x:worksheet xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><x:sheetData><x:row><x:c t="inlineStr"><x:is><x:t>${t}</x:t></x:is></x:c></x:row></x:sheetData></x:worksheet>`
    const hojas = await leerExcel(
      await libro({
        'xl/workbook.xml': `<workbook ${NS}><sheets><sheet name="B" sheetId="2" r:id="b"/><sheet name="Oculta" sheetId="3" state="hidden" r:id="c"/><sheet name="Muy" sheetId="4" state="veryHidden" r:id="c"/><sheet name="Gráfico" sheetId="5" r:id="g"/><sheet name="A" sheetId="1" r:id="a"/></sheets></workbook>`,
        'xl/_rels/workbook.xml.rels': rels(rel('a', 'worksheet', '/xl/worksheets/a.xml'), rel('b', 'worksheet', '../otra/b.xml'), rel('c', 'worksheet', 'worksheets/c.xml'), rel('g', 'chartsheet', 'chartsheets/g.xml')),
        'xl/worksheets/a.xml': x('soy a'),
        'otra/b.xml': x('soy b'),
      }),
    )
    expect(hojas.map((h) => [h.nombre, h.filas])).toEqual([['B', [['soy b']]], ['A', [['soy a']]]])
  })

  it('las celdas y filas salteadas quedan en su lugar', async () => {
    expect((await una('<row r="2"><c r="C2"><v>1</v></c><c><v>2</v></c></row><row r="4"><c r="A4"><v>3</v></c><c r="B4" s="1"/></row>')).filas).toEqual([[], ['', '', '1', '2'], [], ['3']])
  })

  it('una referencia absurda no reserva lugar', async () => {
    expect(await una('<row r="1"><c r="A1"><v>1</v></c><c r="XFD1"><v>9</v></c></row><row r="1048576"><c r="XFD1048576"><v>9</v></c></row>')).toEqual({ nombre: 'Uno', filas: [['1']], masFilas: true, masColumnas: true })
  })

  it('recorta filas y columnas, y solo avisa si afuera hay algo', async () => {
    const fila = (n: number, dentro = '<v>1</v>') => `<row>${`<c>${dentro}</c>`.repeat(n)}</row>`
    const grande = await una(fila(100).repeat(3) + fila(101) + fila(1).repeat(2000))
    expect([grande.filas.length, grande.filas[3]!.length, grande.masFilas, grande.masColumnas]).toEqual([2000, 100, true, true])
    const justo = await una(`<row>${'<c><v>1</v></c>'.repeat(100)}<c s="1"/></row>` + fila(1).repeat(1999) + '<row><c s="1"/></row>')
    expect([justo.filas.length, justo.masFilas, justo.masColumnas]).toEqual([2000, false, false])
    const ultima = await una(fila(1).repeat(1999) + fila(150))
    expect([ultima.filas.at(-1)!.length, ultima.masFilas, ultima.masColumnas]).toEqual([100, false, true])
  })

  it('un texto enorme repetido en muchas celdas se corta', async () => {
    const h = await una('<row><c t="s"><v>0</v></c><c t="s"><v>0</v></c></row>', { 'xl/sharedStrings.xml': `<sst ${NS}><si><t>${'a'.repeat(100_000)}</t></si></sst>` })
    expect(h.filas[0]!.map((x) => x.length)).toEqual([2000, 2000])
  })

  it('textos metidos unos dentro de otros no se repiten', async () => {
    const h = await una('<row><c t="s"><v>0</v></c><c t="s"><v>1</v></c></row>', { 'xl/sharedStrings.xml': `<sst ${NS}><si><t>a</t><si><t>b</t></si></si></sst>` })
    expect(h.filas).toEqual([['ab']])
  })

  it('dañado, con contraseña y bomba dan errores distintos', async () => {
    const bueno = await libro({ 'xl/worksheets/sheet1.xml': hoja(`<row><c t="str"><v>${'a'.repeat(200_000)}</v></c></row>`) })
    await expect(leerExcel(new TextEncoder().encode('no soy un zip'))).rejects.toThrow()
    await expect(leerExcel(bueno.slice(0, bueno.length / 2))).rejects.toThrow()
    await expect(leerExcel(await libro({}))).rejects.toThrow('Falta una hoja')
    await expect(una('', { 'xl/workbook.xml': `<!DOCTYPE x [<!ENTITY a "b">]><workbook ${NS}/>` })).rejects.toThrow('xml')
    await expect(leerExcel(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1]))).rejects.toBeInstanceOf(ConClave)
    await expect(leerExcel(bueno, 50_000)).rejects.toBeInstanceOf(MuyGrande)
    expect((await leerExcel(bueno))[0]!.filas[0]![0]).toHaveLength(2000)
  })
})

describe('leerCsv', () => {
  const filas = (x: string) => leerCsv(x)[0]!.filas
  it('comillas, comillas dobles, saltos adentro, CRLF y BOM', () => {
    expect(filas('\ufeffa,b\r\n"x, ""y""\r\nz",2\r\n,\r\n')).toEqual([['a', 'b'], ['x, "y"\r\nz', '2'], ['', '']])
    expect(filas('tubo 5",1\n"sin cerrar,2')).toEqual([['tubo 5"', '1'], ['sin cerrar,2']])
  })
  it('reconoce el separador', () => {
    expect(filas('nombre;precio\nPan;1,5')).toEqual([['nombre', 'precio'], ['Pan', '1,5']])
    expect(filas('1,5;2,5\n3,5;4,5')).toEqual([['1,5', '2,5'], ['3,5', '4,5']])
    expect(filas('a\tb\n1,2\t3')).toEqual([['a', 'b'], ['1,2', '3']])
    expect(filas('a|b\n1|2')).toEqual([['a', 'b'], ['1', '2']])
    expect(filas('"a;b;c",d\n1,2')).toEqual([['a;b;c', 'd'], ['1', '2']])
    expect(filas('sep=;\r\na,1;b')).toEqual([['a,1', 'b']])
  })
  it('recorta y no recorre de más', () => {
    const [h] = leerCsv(`${'1,'.repeat(150)}1\n`.repeat(2001))
    expect([h!.filas.length, h!.filas[0]!.length, h!.masFilas, h!.masColumnas]).toEqual([2000, 100, true, true])
    expect(leerCsv('1\n'.repeat(2000) + '\n\n')[0]).toMatchObject({ masFilas: false, masColumnas: false })
    expect(leerCsv('')[0]!.filas).toEqual([])
  })
})
