import { describe, expect, it } from 'vitest'
import { agrupar, avances, elegidoDePestana, filas, hallazgos, lugarDe, nodoDe, tecla, urgenciaDe, type Datos } from './arbol'

const t = (k: string, v?: Record<string, string | number>) => (v ? `${k}${JSON.stringify(v)}` : k)
const grupo = (g: string) => `G:${g}`

const datos = (x: Partial<Datos> = {}): Datos => ({
  deCarpeta: false,
  pagina: false,
  rev: { partes: 12, colores: [{ archivo: 'src/a.css', nombre: 'a', colores: 4 }], huecos: [], problemas: [{ nombre: 'Menu', archivo: 'src/Menu.tsx', que: ['Está repetida'] }], conServidor: true, reglas: null, pagina: false },
  pru: { reglas: { cumple: 3, total: 5 }, grupos: [{ grupo: 'pagos', lista: [{ n: 7, regla: 'Cobra bien', estado: 'falta', detalle: 'Cobró dos veces', ejemplo: { repo: 'org/tienda', url: 'https://example.org/tienda' } }, { n: 8, regla: 'Devuelve', estado: 'cumple', detalle: '' }] }, { grupo: 'velocidad', lista: [{ n: 9, regla: 'Rápida', estado: 'falta', detalle: 'Lenta' }] }] },
  per: {
    arranque: { lenguaje: 'ts', instalar: [], compilar: [], probar: [], encender: [], programa: null, puerto: null, desde: [], confirmada: false, notas: [] },
    resultado: {
      cuando: '2026-12-22T00:00:00Z', perfil: { lenguajes: [], manifiestos: [], terminal: false, motivo: '', web: true }, arranque: { lenguaje: 'ts', instalar: [], compilar: [], probar: [], encender: [], programa: null, puerto: null, desde: [], confirmada: false, notas: [] }, avisos: [], tiempos: {},
      secciones: [{ id: 'universal', titulo: 'Para todo', puntaje: { cumple: 15, total: 24 }, reglas: [
        { id: 'UNI-03', regla: 'No hay claves en el código', porque: 'Se roban', estado: 'falta', detalle: 'Hay una clave', donde: ['src/api.ts:12', 'src/api.ts:30', 'texto suelto'], enlace: 'https://owasp.org/x' },
        { id: 'UNI-09', regla: 'Tiene licencia', porque: 'Uso legal', estado: 'falta', detalle: 'Falta LICENSE', enlace: 'https://choosealicense.com/' },
        { id: 'UNI-10', regla: 'Tiene README', porque: '', estado: 'cumple', detalle: '', enlace: '' },
      ] }],
    },
  },
  lim: { modo: 'avisar', resultado: { cuando: '', puntaje: { cumple: 10, total: 11 }, revisados: 3, fuera: [], lenguajes: [], avisos: [], tiempos: {}, reglas: [{ id: 'largo', regla: 'Funciones cortas', tema: 'tamaño', capa: 'medida', estado: 'falta', problemas: 2, enlace: 'https://x.dev' }], problemas: [{ regla: 'largo', archivo: 'src/api.ts', linea: 40, explicacion: 'Muy larga', enlace: '' }, { regla: 'largo', archivo: 'src/b.ts', linea: 2, explicacion: 'Larga', enlace: '' }] } },
  ...x,
})

describe('los hallazgos de Revisar', () => {
  it('junta lo de las cuatro revisiones, de lo más urgente a lo menos', () => {
    const h = hallazgos(datos(), t, grupo)
    expect(h.map((x) => x.clave)).toEqual(['p7', 'runiversalUNI-03', 'p9', 'runiversalUNI-09', 'llargo', 'osrc/Menu.tsx', 'colores'])
    expect(h.map((x) => x.peso)).toEqual([130, 120, 100, 90, 52, 40, 30])
    const clave = h.find((x) => x.regla === 'UNI-03')!
    expect(clave.lugares).toEqual([{ ruta: 'src/api.ts', linea: 12 }, { ruta: 'src/api.ts', linea: 30 }])
    expect(clave.fuente).toEqual({ url: 'https://owasp.org/x' })
    expect(clave.pedido).toContain('Dónde: src/api.ts:12, src/api.ts:30, texto suelto.')
    expect(h[0]).toMatchObject({ tipo: 'pruebas', tema: 'G:pagos', ejemplo: { repo: 'org/tienda' }, regla: 'pagos 7' })
    expect(h.find((x) => x.clave === 'llargo')!.lugares).toEqual([{ ruta: 'src/api.ts', linea: 40, nota: 'Muy larga' }, { ruta: 'src/b.ts', linea: 2, nota: 'Larga' }])
  })
  it('lo que todavía no se revisó también queda por ver, con su acción', () => {
    const h = hallazgos(datos({ pru: { reglas: null, grupos: [] }, per: { arranque: datos().per!.arranque, resultado: null }, lim: { modo: 'avisar', resultado: null } }), t, grupo)
    expect(h.filter((x) => x.accion).map((x) => [x.tipo, x.accion])).toEqual([['pruebas', 'probar'], ['reglas', 'perfil'], ['limpio', 'limpio']])
    // una página no necesita pruebas de uso; con el código limpio apagado no se pide revisarlo
    const p = hallazgos(datos({ pagina: true, pru: { reglas: null, grupos: [] }, lim: { modo: 'apagado', resultado: null } }), t, grupo)
    expect(p.some((x) => x.accion)).toBe(false)
  })
  it('en una carpeta tuya solo hay reglas generales y código limpio', () => {
    const h = hallazgos(datos({ deCarpeta: true }), t, grupo)
    expect(new Set(h.map((x) => x.tipo))).toEqual(new Set(['reglas', 'limpio']))
    expect(agrupar(h, 'tipo', true).map((g) => g.tipo)).toEqual(['reglas', 'limpio'])
  })
  it('lee rutas con renglón y descarta lo que no es una ruta', () => {
    expect(lugarDe('src/a.ts:3')).toEqual({ ruta: 'src/a.ts', linea: 3 })
    expect(lugarDe('src/a.ts:3:9')).toEqual({ ruta: 'src/a.ts', linea: 3 })
    expect(lugarDe('README.md')).toEqual({ ruta: 'README.md' })
    for (const x of ['algo suelto', '../fuera.ts', '/etc/passwd', 'https://x.dev/a', 'LICENSE']) expect(lugarDe(x)).toBeNull()
  })
  it('cuenta cuánto cumple cada tipo', () => {
    expect(avances(datos())).toEqual({ estructura: { cumple: 11, total: 12 }, pruebas: { cumple: 3, total: 5 }, reglas: { cumple: 15, total: 24 }, limpio: { cumple: 10, total: 11 } })
    expect(avances(datos({ deCarpeta: true, per: null, lim: null }))).toEqual({ estructura: null, pruebas: null, reglas: null, limpio: null })
  })
})

describe('agrupar', () => {
  const h = hallazgos(datos(), t, grupo)
  it('por tipo: siempre los cuatro, en el orden del diseño', () => {
    const g = agrupar(h, 'tipo')
    expect(g.map((x) => [x.tipo, x.items.length])).toEqual([['reglas', 2], ['estructura', 2], ['pruebas', 2], ['limpio', 1]])
    expect(agrupar([], 'tipo').every((x) => x.items.length === 0)).toBe(true)
  })
  it('por archivo: cada hallazgo en cada archivo que toca, sin repetir, y «toda la app» al final', () => {
    const g = agrupar(h, 'archivo')
    expect(g.map((x) => x.ruta)).toEqual(['src/api.ts', 'src/b.ts', 'src/Menu.tsx', 'src/a.css', ''])
    expect(g[0]!.items.map((x) => x.clave)).toEqual(['runiversalUNI-03', 'llargo'])
    expect(g.at(-1)!.items.map((x) => x.clave)).toEqual(['p7', 'p9', 'runiversalUNI-09'])
    // todos los hallazgos están en algún archivo
    expect(new Set(g.flatMap((x) => x.items.map((i) => i.clave)))).toEqual(new Set(h.map((x) => x.clave)))
  })
  it('por urgencia: urgente, importante y puede esperar, sin grupos vacíos', () => {
    const g = agrupar(h, 'urgencia')
    expect(g.map((x) => [x.urgencia, x.items.map((i) => i.clave)])).toEqual([['alta', ['p7', 'runiversalUNI-03']], ['media', ['p9', 'runiversalUNI-09']], ['baja', ['llargo', 'osrc/Menu.tsx', 'colores']]])
    expect([urgenciaDe({ peso: 120 }), urgenciaDe({ peso: 119 }), urgenciaDe({ peso: 90 }), urgenciaDe({ peso: 89 })]).toEqual(['alta', 'media', 'media', 'baja'])
  })
})

describe('el árbol', () => {
  const g = agrupar(hallazgos(datos(), t, grupo), 'tipo')
  it('muestra los grupos abiertos (los vacíos y los cerrados, sin hijos)', () => {
    const f = filas(g, new Set(['t:estructura']))
    expect(f.map((x) => x.nodo)).toEqual(['t:reglas', 't:reglas|runiversalUNI-03', 't:reglas|runiversalUNI-09', 't:estructura', 't:pruebas', 't:pruebas|p7', 't:pruebas|p9', 't:limpio', 't:limpio|llargo'])
    expect(filas(agrupar([], 'tipo'), new Set()).every((x) => x.nivel === 1 && !x.abierto)).toBe(true)
  })
  it('se recorre con el teclado como un árbol', () => {
    const cerrados = new Set(['t:estructura'])
    const f = filas(g, cerrados)
    expect(tecla(f, 't:reglas', 'ArrowDown')).toEqual({ foco: 't:reglas|runiversalUNI-03' })
    expect(tecla(f, 't:reglas', 'ArrowUp')).toEqual({ foco: 't:reglas' })
    expect(tecla(f, 't:limpio|llargo', 'ArrowDown')).toEqual({ foco: 't:limpio|llargo' })
    expect(tecla(f, 't:pruebas|p9', 'Home')).toEqual({ foco: 't:reglas' })
    expect(tecla(f, 't:reglas', 'End')).toEqual({ foco: 't:limpio|llargo' })
    expect(tecla(f, 't:estructura', 'ArrowRight')).toEqual({ foco: 't:estructura', abrir: 't:estructura' })
    expect(tecla(f, 't:pruebas', 'ArrowRight')).toEqual({ foco: 't:pruebas|p7' })
    expect(tecla(f, 't:pruebas', 'ArrowLeft')).toEqual({ foco: 't:pruebas', cerrar: 't:pruebas' })
    expect(tecla(f, 't:pruebas|p9', 'ArrowLeft')).toEqual({ foco: 't:pruebas' })
    expect(tecla(f, 't:reglas', 'a')).toBeNull()
    expect(nodoDe(g[0]!, g[0]!.items[0])).toBe('t:reglas|runiversalUNI-03')
  })
  it('las direcciones de antes eligen su revisión', () => {
    expect([elegidoDePestana('como'), elegidoDePestana('pruebas'), elegidoDePestana('fuentes'), elegidoDePestana('urgente'), elegidoDePestana(undefined)]).toEqual([{ grupo: 'estructura' }, { grupo: 'pruebas' }, 'fuentes', null, null])
  })
})
