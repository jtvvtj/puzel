/**
 * Con Puzel en inglés o en chino no puede quedar un texto en español. idioma.test.ts revisa que las claves estén en los
 * tres; aquí se revisa que estén traducidas de verdad, que cada regla, idea y categoría tenga su clave, y que la pantalla
 * no vuelva a llevar textos en español escritos en el código.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { afterEach, describe, expect, it } from 'vitest'
import { CATEGORIES } from '@puzel/registry/schema'
import { LICENSE_INFO } from '@/components/LicenseBadge'
import { nombreAtacante } from '@/routes/mi/ciber/opciones'
import { ACTIVITY_LABELS, LICENSE_FAMILIES, nombreCategoria, relativeDate, SORT_LABELS, TIER_INFO } from '@/routes/apps/catalog'
import { CATEGORIES as TEMAS, RESOURCES } from '@/routes/resources/data'
import { bookHeadHtml, BOOK_HEAD_GATE } from './book-head'
import { categoryLabel } from './category-labels'
import { notaBiblioteca } from './notas-bibliotecas'
import { t, TEXTOS, useIdioma } from './idioma'
import { claveIdea, temaLimpio, textoIdea, textoLimpio, textoRegla } from './textos-reglas'
import { dichoVersion, esDeAntes } from './texto-version'

const raiz = join(__dirname, '../../../..')
const json = <T>(f: string) => JSON.parse(readFileSync(join(raiz, f), 'utf8')) as T
const TILDES = /[áéíóúñ¿¡]/i
const HAN = /\p{Script=Han}/u
/** Lo que se escribe igual en los tres idiomas: marcas, licencias, y palabras que el inglés comparte con el español. */
const IGUALES = new Set(['3D', 'App', 'Boilerplate', 'Color', 'Copyleft (GPL)', 'Dashboard', 'Figma', 'Forks', 'Freemium', 'Horizontal', 'Layout', 'No', 'OpenSSF Scorecard', 'Ranking', 'Releases', 'Tablet', 'Template', 'Vertical', 'Vertical → horizontal (≥ tablet)', 'Web', 'Webhooks', '{zoom}% (auto)'])

afterEach(() => useIdioma.getState().poner('es'))
const en = <T>(idioma: 'es' | 'en' | 'zh', hacer: () => T): T => {
  useIdioma.getState().poner(idioma)
  return hacer()
}

describe('las secciones nuevas están traducidas, no copiadas del español', () => {
  const SECCIONES = ['reglas-apps', 'piezas-categorias', 'pantalla-barrido', 'motor-barrido', 'motor-arquitectura', 'motor-empresa', 'chat-pasos', 'recursos', 'recursos-tema', 'lienzo-editor', 'lienzo-bloques', 'lienzo-ayuda', 'revision-aws']
  const SECCIONES = ['reglas-apps', 'piezas-categorias', 'pantalla-barrido', 'motor-barrido', 'motor-arquitectura', 'motor-empresa', 'chat-pasos', 'recursos', 'recursos-tema', 'lienzo-editor', 'lienzo-bloques', 'lienzo-ayuda', 'pantalla-equipo', 'equipo']
  for (const s of SECCIONES)
    it(s, () => {
      const [e, i, z] = (['es', 'en', 'zh'] as const).map((x) => json<Record<string, string>>(`data/idiomas/${x}/${s}.json`))
      expect(Object.keys(e!).length).toBeGreaterThan(0)
      const malas: string[] = []
      for (const [k, original] of Object.entries(e!)) {
        // una ciudad puede llamarse igual en inglés («Bogotá»), y una licencia o una marca, en los tres
        const ciudad = k.includes('.ciudad.')
        if (!ciudad && (TILDES.test(i![k]!) || (i![k] === original && !IGUALES.has(original)))) malas.push(`en ${k}: ${i![k]}`)
        if (!HAN.test(z![k]!) && !IGUALES.has(original)) malas.push(`zh ${k}: ${z![k]}`)
      }
      expect(malas).toEqual([])
    })
})

describe('las bibliotecas de piezas y las categorías del catálogo', () => {
  const items = join(raiz, 'packages/registry/items')
  const conNota = readdirSync(items)
    .filter((l) => existsSync(join(items, l, 'library.json')))
    .map((l) => json<{ library: string; notes?: string }>(`packages/registry/items/${l}/library.json`))
    .filter((l) => l.notes)

  it('la nota de cada biblioteca dice en español lo mismo que su library.json, y está en inglés y en chino', () => {
    expect(conNota.length).toBeGreaterThan(0)
    for (const l of conNota) {
      expect([l.library, en('es', () => notaBiblioteca(l))]).toEqual([l.library, l.notes])
      expect([l.library, en('en', () => notaBiblioteca(l))]).not.toEqual([l.library, l.notes])
      expect(en('zh', () => notaBiblioteca(l))).toMatch(HAN)
    }
  })
  it('una nota sin traducir se ve como está, y una biblioteca sin nota no muestra nada', () => {
    expect(en('en', () => notaBiblioteca({ library: 'nueva', notes: 'Recién agregada.' }))).toBe('Recién agregada.')
    expect(notaBiblioteca({ library: 'nueva' })).toBeUndefined()
  })
  it('cada categoría tiene un nombre propio en cada idioma, y una desconocida se ve tal cual', () => {
    const claves = Object.keys(TEXTOS.es).filter((k) => k.startsWith('catalogo-inicio.categoria.')).map((k) => k.slice('catalogo-inicio.categoria.'.length))
    for (const i of ['es', 'en', 'zh'] as const) expect(new Set(claves.map((c) => en(i, () => nombreCategoria(c)))).size).toBe(claves.length)
    expect(en('en', () => nombreCategoria('por-revisar'))).toBe('To review')
    expect(nombreCategoria('otra-cosa')).toBe('otra-cosa')
  })
})

describe('las reglas y las ideas', () => {
  const reglas = json<{ n: number; regla: string; prueba: string }[]>('data/reglas/reglas.json')
  const ideas = [...new Set(Object.values(json<Record<string, { funciones: [string, string][] }>>('data/reglas/referencias.json')).flatMap((x) => x.funciones.map(([n]) => n)))]
  const limpio = json<{ reglas: { id: string; capa: string; regla: string; tema: string }[] }>('data/limpio/reglas.json').reglas.filter((r) => r.capa !== 'principio')

  it('en español dicen lo mismo que los datos: quien cambie una regla tiene que cambiar su texto', () => {
    for (const r of reglas) expect([r.n, TEXTOS.es[`reglas-apps.regla.${r.n}.que`], TEXTOS.es[`reglas-apps.regla.${r.n}.prueba`]]).toEqual([r.n, r.regla, r.prueba])
    for (const x of ideas) expect(TEXTOS.es[`reglas-apps.idea.${claveIdea(x)}`]).toBe(x)
    for (const r of limpio) expect([textoLimpio(t, r), temaLimpio(t, r)]).toEqual([r.regla, r.tema])
  })
  it('cada una tiene su texto en inglés y en chino', () => {
    for (const i of ['en', 'zh'] as const) {
      const mal = en(i, () => [
        ...reglas.filter((r) => textoRegla(t, r) === r.regla).map((r) => `regla ${r.n}`),
        ...ideas.filter((x) => !(`reglas-apps.idea.${claveIdea(x)}` in TEXTOS[i])),
        ...limpio.filter((r) => textoLimpio(t, r) === r.regla || temaLimpio(t, r) === r.tema).map((r) => r.id),
      ])
      expect(mal).toEqual([])
    }
    expect(en('en', () => textoRegla(t, reglas.find((r) => r.n === 30)!))).toBe('Secret keys stay out of the code')
    expect(en('en', () => textoIdea(t, 'Reseñas y puntaje'))).toBe('Reviews and ratings')
  })
  it('una regla o una idea que no se conoce se ve como llegó', () => {
    expect(en('en', () => [textoRegla(t, { n: 9999, regla: 'Algo nuevo' }), textoIdea(t, 'Otra cosa')])).toEqual(['Algo nuevo', 'Otra cosa'])
  })
})

describe('los nombres fijos siguen al idioma', () => {
  it('todas las categorías de piezas tienen nombre en los tres', () => {
    for (const c of CATEGORIES) for (const i of ['es', 'en', 'zh'] as const) expect(TEXTOS[i][`piezas-categorias.${c}`], `${i} ${c}`).toBeTruthy()
    expect([categoryLabel('button', 'es'), categoryLabel('button', 'en'), categoryLabel('button', 'zh'), categoryLabel('rara', 'en')]).toEqual(['Botones', 'Buttons', '按钮', 'rara'])
  })
  it('licencias, órdenes, niveles y recursos', () => {
    const ver = () => [LICENSE_INFO.permissive.label, SORT_LABELS.stars, TIER_INFO.T2.label, ACTIVITY_LABELS.stale, LICENSE_FAMILIES.weak.label, relativeDate('2026-12-12', Date.parse('2026-12-22')), TEMAS[0]!.title, t('pantalla-barrido.orden.relevance'), t('pantalla-barrido.ia.falta')]
    expect(en('es', ver)).toEqual(['Libre', 'Más estrellas', 'Verificado', 'Sin actividad reciente', 'Copyleft débil', 'hace 10 días', 'Íconos y emojis', 'Relevancia', 'Falta instalar una IA'])
    expect(en('en', ver)).toEqual(['Free', 'Most stars', 'Verified', 'No recent activity', 'Weak copyleft', '10 days ago', 'Icons and emojis', 'Relevance', 'You need to install an AI'])
    const es = en('es', () => RESOURCES.map((r) => r.description))
    expect(en('en', () => RESOURCES.filter((r, i) => r.description === es[i] || TILDES.test(`${r.name}${r.description}${r.note ?? ''}${r.license}`)).map((r) => r.id))).toEqual([])
  })
  it('los atacantes: el nombre guardado no cambia, el que se ve sí, también en informes viejos', () => {
    const guardados = ['Inyección', 'Cuentas', 'Permisos', 'Pagos', 'Caché', 'Copia masiva', 'Archivos y red', 'Secretos y cifrado']
    expect(guardados.map((x) => nombreAtacante(t, x))).toEqual(guardados)
    for (const i of ['en', 'zh'] as const) expect(en(i, () => guardados.filter((x) => nombreAtacante(t, x) === x))).toEqual([])
    expect(en('en', () => nombreAtacante(t, 'Uno de antes'))).toBe('Uno de antes')
  })
  it('las versiones con nombre fijo, y las de «antes de» en cualquier idioma', () => {
    expect(en('en', () => [dichoVersion('Así empezó'), dichoVersion('Volví a: Así empezó'), dichoVersion('Puse el logo')])).toEqual(['How it started', 'Went back to: How it started', 'Puse el logo'])
    const claves = Object.keys(TEXTOS.es).filter((k) => /^(taller\.version\.antes|git-scm\.punto\.antes|motor-linea-tiempo\.antes)/.test(k))
    expect(claves.length).toBeGreaterThan(8)
    for (const i of ['es', 'en', 'zh'] as const) expect(claves.filter((k) => !esDeAntes(TEXTOS[i][k]!)), i).toEqual([])
    expect(['Quedó lista', 'It is ready', '已完成'].some(esDeAntes)).toBe(false)
  })
  it('las primeras tarjetas del libro, que van en el HTML, traen los tres idiomas', () => {
    const html = bookHeadHtml({ items: [{ library: 'x', name: 'a', title: 'A', status: 'ok', categories: ['button', 'card'] }], libraries: [{ library: 'x', title: 'X' }] })
    expect(html).toContain('data-en="X · Buttons, Cards" data-zh="X · 按钮, 卡片">X · Botones, Tarjetas</p>')
    // el script en línea corre antes que React: se le da una página de mentira
    const abrir = (guardado: string | null, idiomas: string[]) => {
      const p = { textContent: 'es', getAttribute: (k: string) => k }
      const h = { hidden: true, querySelector: () => null, querySelectorAll: () => [p] }
      const nada = { getItem: (k: string) => (k === 'puzel-idioma' ? guardado : null) }
      new Function('location', 'localStorage', 'sessionStorage', 'navigator', 'document', BOOK_HEAD_GATE)({ pathname: '/book', search: '' }, nada, nada, { languages: idiomas }, { getElementById: () => h })
      return [h.hidden, p.textContent]
    }
    expect([abrir('en', ['es']), abrir(null, ['zh-CN']), abrir(null, ['fr', 'en-US']), abrir('es', ['en']), abrir(null, ['fr'])]).toEqual([[false, 'data-en'], [false, 'data-zh'], [false, 'data-en'], [false, 'es'], [false, 'es']])
  })
})

/**
 * Textos en español que sí van en el código: pedidos a la IA (se le habla en español), nombres con que el motor guarda algo,
 * y palabras que solo sirven para buscar. Si agregas uno aquí, que no lo vea la persona.
 */
const PERMITIDOS: [archivo: RegExp, texto?: RegExp][] = [
  [/arquitectura\/(fixtures|infra-ejemplos)\.ts$/],
  // el contenido de una plantilla es de la página de la persona
  [/routes\/canvas\/templates\.ts$/],
  // el original en español: una prueba de arriba revisa que se muestre traducido
  [/routes\/resources\/data\.ts$/],
  [/infra-regiones\.ts$/],
  [/lib\/texto-version\.ts$/],
  [/CommandPalette\.tsx$/, /^(Colección|Apps catálogo|Más letras)/],
  [/linea-tiempo\.ts$/, /^Tú$/],
  [/Historial\.tsx$/, /^Tú$/],
  [/lib\/chat\.ts$/, /^Conversación nueva$/],
  [/lib\/idioma\.ts$/, /^Español$/],
  [/ciber\/opciones\.ts$/, /^(Inyección|Caché)$/],
  [/IconoConexion\.tsx$/, /^vía$/],
  [/(ajustes\.ts|paginas\.tsx)$/, /^ñ$/i],
  [/help\/timeline\.ts$/, /^Tu negocio, en una sola página$/],
  // avisos técnicos (consola)
  [/registry-detail\.ts$|iconify\.tsx$|canvas\/registry-node\.tsx$/],
  [/lib\/notas\.ts$|revisar\/(arbol|mis-reglas)\.ts$|MapaPiezas\.tsx$|mi\/paginas\.tsx$|escritorio\/Probar\.tsx$|mi\/Terminar\.tsx$|book\/ItemPage\.tsx$/, /Es sobre|Esto decían|renglón|Arregla esto|Dónde:|Ordena |Junta los colores|Agrega (esto )?a mi app|En la parte de|Pon (el ícono|la pieza)|Completa los textos|Puedes partir/],
]
it('la pantalla no lleva textos en español escritos en el código', { timeout: 60_000 }, () => {
  const src = join(__dirname, '..')
  const malos: string[] = []
  const mirar = (f: string) => {
    const corto = f.slice(src.length + 1)
    const texto = readFileSync(f, 'utf8')
    if (!TILDES.test(texto)) return
    const sf = ts.createSourceFile(f, texto, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    const ver = (n: ts.Node) => {
      const x = ts.isStringLiteralLike(n) || ts.isJsxText(n) ? n.text : ts.isTemplateExpression(n) ? [n.head.text, ...n.templateSpans.map((s) => s.literal.text)].join('…') : ''
      if (TILDES.test(x) && !PERMITIDOS.some(([a, t]) => a.test(corto) && (!t || t.test(x.trim())))) malos.push(`${corto}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}: ${x.trim().slice(0, 80)}`)
      ts.forEachChild(n, ver)
    }
    ver(sf)
  }
  const recorrer = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const r = join(d, e.name)
      if (e.isDirectory()) recorrer(r)
      else if (/\.tsx?$/.test(e.name) && !/\.test\.tsx?$|\.gen\.ts$/.test(e.name)) mirar(r)
    }
  }
  recorrer(src)
  expect(malos).toEqual([])
})
