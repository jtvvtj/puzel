/**
 * Lo que el motor manda a la pantalla en inglés y en chino no puede llevar textos en español. Que las claves estén
 * traducidas lo revisa apps/studio/src/lib/sin-traducir.test.ts; aquí se mira lo que sale de cada parte.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, afterEach, describe, expect, it } from 'vitest'
import { arquitectura } from '../src/arquitectura/index'
import { frase, pregunta } from '../src/chat'
import { nombreAtacante, PERFILES } from '../src/ciber/perfiles'
import { resumenReglas } from '../src/ciber/resumen-reglas'
import { comparar, formatComparacion, paginaComparacion } from '../src/comparar'
import { correrSonda } from '../src/comprobar/arnes'
import { ponerIdioma, t, type Idioma } from '../src/idioma'
import { tituloDe } from '../src/modelos'
import { mapaDe } from '../src/pantallas'
import { tituloDeSeccion } from '../src/perfiles/tipos'
import { aplicables, formatComprobacion, listaReglas, rasgosDe, reglas } from '../src/reglas'
import { claveIdea, textoIdea, textoPrueba, textoRegla } from '../src/textos-reglas'

const TILDES = /[áéíóúñ¿¡]/i
const OTROS: Idioma[] = ['en', 'zh']
const tmp: string[] = []
function app(archivos: Record<string, string>): string {
  const d = mkdtempSync(join(tmpdir(), 'puzel-sin-traducir-'))
  tmp.push(d)
  for (const [r, x] of Object.entries(archivos)) {
    mkdirSync(dirname(join(d, r)), { recursive: true })
    writeFileSync(join(d, r), x)
  }
  return d
}
afterAll(() => { for (const d of tmp) rmSync(d, { recursive: true, force: true }) })
afterEach(() => ponerIdioma('es'))

const PEDIDO = 'Tienda con carrito, servidor, cuentas y pagos'
const tienda = () => app({ 'package.json': '{"name":"x","type":"module"}', 'servidor/rutas.ts': "app.post('/api/admin/cupones')", '.puzel/estado.json': JSON.stringify({ version: 1, pedidos: [PEDIDO], ranuras: [], archivos: {}, reglas: { 37: { estado: 'falta', detalle: 'x', version: '', cumplio: false } } }) })

describe('las reglas', () => {
  it('cada una se muestra en el idioma elegido, y los números y los datos no cambian', () => {
    expect(reglas().map((r) => r.n).sort((a, b) => a - b)).toEqual(Array.from({ length: 273 }, (_, i) => i + 1))
    for (const r of reglas()) {
      expect([textoRegla(r), textoPrueba(r)]).toEqual([r.regla, r.prueba])
      for (const i of OTROS) for (const x of [textoRegla(r, i), textoPrueba(r, i)]) expect(x === r.regla || x === r.prueba || TILDES.test(x), `${i} ${r.n}: ${x}`).toBe(false)
    }
  })
  it('Ciberseguridad y la comparación con las grandes', async () => {
    for (const i of OTROS) {
      ponerIdioma(i)
      const d = tienda()
      const r = await resumenReglas(d, { aparte: null })
      expect(r.propias.length).toBeGreaterThan(0)
      expect(r.propias.flatMap((p) => [p.regla, p.prueba]).filter((x) => TILDES.test(x))).toEqual([])
      const c = await comparar(d)
      // lo que se compara y se le pide a la IA sigue en español
      expect(c.faltan).toContain('Buscador de productos')
      expect(formatComparacion(c)).toContain(textoIdea('Buscador de productos', i))
      expect(formatComparacion(c)).toContain(textoRegla(reglas().find((x) => x.n === 37)!, i))
      const html = paginaComparacion(c).replace(/<style>[\s\S]*?<\/style>|<a [\s\S]*?<\/a>/g, '')
      expect(html).toContain(i === 'zh' ? 'lang="zh-Hans"' : 'lang="en"')
      expect(TILDES.test(html), html.match(/.{30}[áéíóúñ¿¡].{30}/i)?.[0]).toBe(false)
    }
  })
  it('lo que lee la IA queda en español', async () => {
    ponerIdioma('en')
    const r = aplicables(rasgosDe(PEDIDO)).find((x) => x.n === 1)!
    expect(await listaReglas(PEDIDO, false)).toContain(r.regla)
    expect(formatComprobacion({ resultados: [{ regla: 1, estado: 'falta', detalle: 'x', ms: 1 }], rasgos: [], tipo: null })).toContain(r.regla)
  })
  it('las ideas del mapa se ven traducidas y guardan su nombre para el pedido', async () => {
    ponerIdioma('en')
    const d = tienda()
    const ideas = (await mapaDe(d, PEDIDO)).filter((p) => p.tipo === 'falta')
    expect(ideas.length).toBeGreaterThan(3)
    expect(ideas.filter((p) => TILDES.test(p.nombre) || !p.original)).toEqual([])
    expect(ideas.find((p) => p.original === 'Filtros')).toMatchObject({ id: 'idea:filtros', nombre: 'Filters' })
    expect(claveIdea('Reseñas y puntaje')).toBe('resenas_y_puntaje')
  })
})

it('los atacantes: el nombre que se guarda es el de siempre y el que se ve va traducido', () => {
  expect(PERFILES.map((p) => nombreAtacante(p.nombre))).toEqual(PERFILES.map((p) => p.nombre))
  for (const i of OTROS) {
    ponerIdioma(i)
    expect(PERFILES.filter((p) => nombreAtacante(p.nombre) === p.nombre)).toEqual([])
  }
  expect(nombreAtacante('Uno de antes')).toBe('Uno de antes')
})

it('la arquitectura: nombres, tecnologías y notas de los componentes', () => {
  const d = app({
    'package.json': JSON.stringify({ dependencies: { express: '4.0.0', 'node-cache': '5.0.0', bullmq: '5.0.0', 'node-cron': '3.0.0', winston: '3.0.0', multer: '1.0.0', 'express-session': '1.0.0', react: '19.0.0', vite: '8.0.0' } }),
    'index.html': '<script type="module" src="/src/main.tsx"></script>',
    'src/main.tsx': "import { createRoot } from 'react-dom/client'\nfetch('/api/admin/pedidos')\n",
    'server.js': "import express from 'express'\nimport session from 'express-session'\nimport NodeCache from 'node-cache'\nimport cron from 'node-cron'\nimport multer from 'multer'\nimport { Queue, Worker } from 'bullmq'\nconst app = express()\nconst cache = new NodeCache()\nconst cola = new Queue('correos')\nnew Worker('correos', async () => {})\napp.use(session({ secret: process.env.SECRETO }))\nconst subir = multer({ dest: 'uploads/' })\napp.post('/api/fotos', subir.single('foto'), (req, res) => res.json({}))\napp.get('/api/admin/pedidos', async (req, res) => { await cola.add('x', {}); res.json(cache.get('a')) })\ncron.schedule('0 3 * * *', () => {})\napp.listen(3000)\n",
    'fly.toml': 'app = "x"\nprimary_region = "scl"\n',
  })
  const ver = () => {
    const a = arquitectura(d, { id: 'x', fresco: true })
    return { ids: a.componentes.map((c) => c.id), textos: [...a.componentes.flatMap((c) => [c.nombre, c.tecnologia ?? '']), ...a.interacciones.map((i) => i.nota ?? ''), ...(a.despliegue.declarado ?? []).map((x) => x.resumen)] }
  }
  const es = ver()
  expect(es.textos).toEqual(expect.arrayContaining(['Navegador', 'Caché en memoria', 'Tareas programadas', 'Cola de trabajos']))
  for (const i of OTROS) {
    ponerIdioma(i)
    const x = ver()
    expect(x.ids).toEqual(es.ids)
    expect(x.textos.filter((s) => TILDES.test(s) || ['Navegador', 'Tareas programadas', 'Cola de trabajos', 'Registros', 'Disco del servidor', 'archivos subidos'].includes(s))).toEqual([])
  }
})

it('los avisos del arnés que salen en Mis reglas, los pasos del chat, los modelos y las secciones de Revisar', async () => {
  const d = app({ 'package.json': '{"name":"x","scripts":{"start":"node nada.js"}}' })
  for (const [i, espera] of [['es', 'la app no arrancó con «npm start»'], ['en', "the app didn't start with «npm start»"], ['zh', '应用无法用「npm start」启动']] as const) {
    ponerIdioma(i)
    expect((await correrSonda(1, async () => { throw new Error('zzz') }, d)).detalle).toBe(t('motor-barrido.arnes.error', { error: 'zzz' }))
    expect(t('motor-barrido.arnes.no_arranco')).toContain(espera)
  }
  ponerIdioma('en')
  expect([frase('Read', { file_path: 'src/a.ts' }, '/x'), pregunta('Edit', { file_path: 'src/a.ts' }, '/x'), tituloDe('opencode/hy4-flash-free'), tituloDeSeccion('empresa')]).toEqual(['Read src/a.ts', 'Can I change src/a.ts?', 'Hy4 Flash, free', 'Business system'])
})
