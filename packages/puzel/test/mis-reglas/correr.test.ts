import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { puedeEncerrar } from '../../src/comprobar/arnes'
import { comprobarMias, probarTexto, verMias } from '../../src/mis-reglas/correr'
import * as D from '../../src/mis-reglas/datos'
import type { FormaPrueba } from '../../src/mis-reglas/tipos'
import { carpeta, ponerApp, ponerServidor } from './app'

const raiz = carpeta('correr')
afterAll(() => rmSync(raiz, { recursive: true, force: true }))
let n = 0
const poner = (id: string, que: FormaPrueba, aprobar = true) => {
  const q = D.quienEs(raiz, id)
  const r = D.crear(raiz, q, { texto: `regla ${++n}`, modo: 'comprueba', alcance: 'app' })
  D.proponerPrueba(raiz, q, r.id, r.texto, que)
  if (aprobar) D.aprobar(raiz, q, r.id, D.unaRegla(raiz, q, r.id).prueba!.huella)
  return r.id
}

describe('texto', () => {
  const d = ponerApp(raiz, 'texto')
  mkdirSync(join(d, 'src'))
  writeFileSync(join(d, 'src', 'a.tsx'), 'uno\n<p>Lo más Barato</p>\n')
  it('cumple y falla, con el lugar y sin copiar el código', () => {
    const r = probarTexto(d, { forma: 'texto', busca: 'barato', debe: 'no_aparecer' })
    expect(r.estado).toBe('falla')
    expect(r.detalle).toContain('src/a.tsx:2')
    expect(r.detalle).not.toContain('Lo más')
    expect(probarTexto(d, { forma: 'texto', busca: 'ganga', debe: 'no_aparecer' }).estado).toBe('cumple')
    expect(probarTexto(d, { forma: 'texto', busca: 'Barato', debe: 'aparecer' }).estado).toBe('cumple')
    expect(probarTexto(d, { forma: 'texto', busca: 'barato', debe: 'aparecer' }).estado).toBe('falla')
    // literal, no una expresión
    expect(probarTexto(d, { forma: 'texto', busca: 'bar.to', debe: 'no_aparecer' }).estado).toBe('cumple')
  })
  it('no mira paquetes, compilados, datos ni claves', () => {
    for (const f of ['node_modules/x/a.js', 'dist/a.js', '.puzel/a.json', 'datos/a.json', '.env', 'credentials.json', 'config/secrets.yml']) {
      mkdirSync(join(d, f, '..'), { recursive: true })
      writeFileSync(join(d, f), 'PALABRA-UNICA')
    }
    // con archivos de claves que no se abren, no se afirma que no aparece
    expect(probarTexto(d, { forma: 'texto', busca: 'palabra-unica', debe: 'no_aparecer' }).estado).toBe('persona')
    for (const f of ['credentials.json', 'config/secrets.yml']) rmSync(join(d, f))
    expect(probarTexto(d, { forma: 'texto', busca: 'palabra-unica', debe: 'no_aparecer' }).estado).toBe('cumple')
  })
  it('más adentro, «datos», «build» o una plantilla también son código', () => {
    for (const f of ['src/datos/a.ts', 'src/build/a.ts', 'servidor/vendor/a.ts', 'plantillas/a.ejs', 'plantillas/b.rara']) {
      const x = ponerApp(raiz, `adentro-${f.replace(/\W/g, '-')}`)
      writeFileSync(join(x, 'package.json'), '{}')
      mkdirSync(join(x, f, '..'), { recursive: true })
      writeFileSync(join(x, f), 'google-analytics')
      expect([f, probarTexto(x, { forma: 'texto', busca: 'google-analytics', debe: 'no_aparecer' }).estado]).toEqual([f, 'falla'])
    }
  })
  it('sin leer nada, o con algo sin leer, no se aprueba', () => {
    const vacia = ponerApp(raiz, 'vacia')
    for (const debe of ['aparecer', 'no_aparecer'] as const) expect(probarTexto(vacia, { forma: 'texto', busca: 'ganga', debe }).estado).toBe('persona')
    const g = ponerApp(raiz, 'grande')
    writeFileSync(join(g, 'a.ts'), 'hola')
    writeFileSync(join(g, 'b.ts'), `${'x'.repeat(2_000_001)}ganga`)
    expect(probarTexto(g, { forma: 'texto', busca: 'ganga', debe: 'no_aparecer' }).estado).toBe('persona')
    expect(probarTexto(g, { forma: 'texto', busca: 'ganga', debe: 'aparecer' }).estado).toBe('persona')
  })
  it('un enlace hacia afuera no se sigue', () => {
    const e = ponerApp(raiz, 'enlaces')
    const afuera = join(raiz, 'afuera')
    mkdirSync(afuera)
    writeFileSync(join(afuera, 'x.ts'), 'privado-de-la-persona')
    writeFileSync(join(e, 'a.ts'), 'hola')
    symlinkSync(afuera, join(e, 'lib'))
    symlinkSync(join(afuera, 'x.ts'), join(e, 'y.ts'))
    expect(probarTexto(e, { forma: 'texto', busca: 'privado-de-la-persona', debe: 'aparecer' }).estado).toBe('persona')
  })
})

describe('estados y resultados', () => {
  it('sin prueba, sin aprobar, apagada o solo de la IA: nunca cumple', async () => {
    const d = ponerApp(raiz, 'estados')
    writeFileSync(join(d, 'a.ts'), 'hola')
    const q = D.quienEs(raiz, 'estados')
    const T: FormaPrueba = { forma: 'texto', busca: 'ganga', debe: 'no_aparecer' }
    const sin = D.crear(raiz, q, { texto: 'sin prueba', modo: 'comprueba', alcance: 'app' }).id
    const porAprobar = poner('estados', T, false)
    const bien = poner('estados', T)
    const ia = poner('estados', T)
    D.editar(raiz, q, { regla: ia, modo: 'ia' })
    const apagada = poner('estados', T)
    D.editar(raiz, q, { regla: apagada, activa: false })
    expect(verMias(raiz, 'estados', d, false).resumen).toEqual({ cumple: 0, falla: 0, persona: 4, apagadas: 1 })
    const r = await comprobarMias(raiz, 'estados', d, false)
    const de = Object.fromEntries(r.reglas.map((x) => [x.id, x.resultado]))
    expect([sin, porAprobar, bien, ia, apagada].map((x) => de[x]!.estado)).toEqual(['persona', 'persona', 'cumple', 'persona', 'persona'])
    expect(de[bien]!.cuando).toBeTruthy()
    expect(de[bien]!.vieja).toBeUndefined()
    expect(r).toMatchObject({ app: 'estados', tipo: 'tienda', comprobando: false, resumen: { cumple: 1, falla: 0, persona: 3, apagadas: 1 } })
    // la app cambió: el «cumple» de antes ya no se cuenta
    writeFileSync(join(d, 'a.ts'), 'una ganga')
    const v = verMias(raiz, 'estados', d, false)
    expect(v.reglas.find((x) => x.id === bien)!.resultado).toMatchObject({ estado: 'cumple', vieja: true })
    expect(v.resumen.cumple).toBe(0)
    // otra prueba aprobada: el resultado de la anterior no vale
    D.proponerPrueba(raiz, q, bien, D.unaRegla(raiz, q, bien).texto, { ...T, busca: 'otra' })
    D.aprobar(raiz, q, bien, D.unaRegla(raiz, q, bien).prueba!.huella)
    expect(verMias(raiz, 'estados', d, false).reglas.find((x) => x.id === bien)!.resultado).toMatchObject({ estado: 'persona', cuando: null })
  })
  it('una carpeta tuya: solo texto', async () => {
    const d = ponerApp(raiz, 'tuya', 'otra')
    writeFileSync(join(d, 'a.ts'), 'hola')
    writeFileSync(join(d, 'package.json'), JSON.stringify({ scripts: { build: 'touch NO-DEBE', start: 'touch NO-DEBE' } }))
    poner('tuya', { forma: 'texto', busca: 'hola', debe: 'aparecer' })
    poner('tuya', { forma: 'pantalla', ruta: '/', sesion: 'sin', seVe: 'Hola' })
    poner('tuya', { forma: 'pedido', metodo: 'GET', ruta: '/', sesion: 'sin', espera: { estados: [200] } })
    const r = await comprobarMias(raiz, 'tuya', d, true)
    expect(r.reglas.map((x) => x.resultado.estado)).toEqual(['cumple', 'persona', 'persona'])
    expect(existsSync(join(d, 'NO-DEBE'))).toBe(false)
  })
  it('no corre dos veces a la vez', async () => {
    const d = ponerApp(raiz, 'doble')
    writeFileSync(join(d, 'a.ts'), 'hola')
    writeFileSync(join(raiz, '.puzel', 'mis-reglas-doble.lock'), `${process.pid} ${readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim()}`)
    expect(verMias(raiz, 'doble', d, false).comprobando).toBe(true)
    await expect(comprobarMias(raiz, 'doble', d, false)).rejects.toThrow('Ya estoy')
    // quedó de antes de una caída del computador
    writeFileSync(join(raiz, '.puzel', 'mis-reglas-doble.lock'), `${process.pid} otro-encendido`)
    expect((await comprobarMias(raiz, 'doble', d, false)).comprobando).toBe(false)
  })
  it('sin poder encerrar la app: la revisa una persona', async () => {
    vi.resetModules()
    vi.stubEnv('PUZEL_SIN_ENCIERRO', '1')
    try {
      const { comprobarMias: correr } = await import('../../src/mis-reglas/correr')
      const d = ponerApp(raiz, 'suelta')
      ponerServidor(d, { build: 'touch NO-DEBE' })
      poner('suelta', { forma: 'pedido', metodo: 'GET', ruta: '/api/productos', sesion: 'sin', espera: { estados: [200] } })
      poner('suelta', { forma: 'pantalla', ruta: '/', sesion: 'sin', seVe: 'Café' })
      const r = await correr(raiz, 'suelta', d, false)
      expect(r.reglas.map((x) => x.resultado.estado)).toEqual(['persona', 'persona'])
      expect(r.reglas[0]!.resultado.detalle).toContain('encerrada')
      expect(existsSync(join(d, 'NO-DEBE'))).toBe(false)
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
})

describe.skipIf(!puedeEncerrar())('contra una app de verdad, encerrada', () => {
  const ped = (ruta: string, espera: { estados: number[]; contiene?: string; noContiene?: string }, sesion: 'sin' | 'persona' | 'admin' = 'sin', mas: object = {}) => ({ forma: 'pedido', metodo: 'GET', ruta, sesion, espera, ...mas }) as FormaPrueba
  const pan = (ruta: string, x: { seVe?: string; noSeVe?: string }, sesion: 'sin' | 'persona' | 'admin' = 'sin') => ({ forma: 'pantalla', ruta, sesion, ...x }) as FormaPrueba
  const correr = async (id: string, casos: [string, FormaPrueba][]) => {
    const d = ponerApp(raiz, id)
    ponerServidor(d)
    for (const [, q] of casos) poner(id, q)
    const r = await comprobarMias(raiz, id, d, false)
    expect(r.reglas.map((x, i) => [i, x.resultado.estado, x.resultado.detalle])).toEqual(casos.map(([e], i) => [i, e, expect.any(String)]))
    return r
  }
  it('pedido', async () => {
    const r = await correr('pedidos', [
      ['cumple', ped('/api/productos', { estados: [200], contiene: 'Café Andino', noContiene: 'clave' })],
      ['falla', ped('/api/productos', { estados: [200], noContiene: 'café andino' })],
      ['falla', ped('/api/productos', { estados: [200], contiene: 'Té verde' })],
      ['cumple', ped('/api/ventas', { estados: [401] })],
      ['cumple', ped('/api/ventas', { estados: [403] }, 'persona')],
      ['cumple', ped('/api/ventas', { estados: [200], contiene: 'total' }, 'admin')],
      ['falla', ped('/api/productos', { estados: [401, 403] })],
      ['cumple', ped('/api/productos', { estados: [400, 422] }, 'admin', { metodo: 'POST', cuerpo: { precio: -1 } })],
      ['falla', ped('/api/productos', { estados: [400, 422] }, 'sin', { metodo: 'POST', cuerpo: { precio: 5 } })],
      // aprobaciones en falso
      ['persona', ped('/api/roto', { estados: [200], noContiene: 'clave' })],
      ['persona', ped('/api/no-esta', { estados: [200], noContiene: 'clave' })],
      ['persona', ped('/api/no-esta', { estados: [403, 404] })],
      ['persona', ped('/api/vacio', { estados: [200], noContiene: 'clave' })],
      ['persona', ped('/', { estados: [200], noContiene: 'clave' })],
      ['persona', ped('/api/roto', { estados: [403] }, 'admin')],
    ])
    expect(r.reglas[1]!.resultado.detalle).toContain('/api/productos')
  }, 240_000)
  it('pantalla', async () => {
    await correr('pantallas', [
      ['cumple', pan('/', { seVe: 'café andino', noSeVe: 'ganga' })],
      ['falla', pan('/', { noSeVe: 'andino' })],
      ['falla', pan('/', { noSeVe: 'barato' })],
      ['falla', pan('/', { seVe: 'secreto escondido' })],
      ['cumple', pan('/cuenta', { seVe: 'Hola de nuevo' }, 'persona')],
      // aprobaciones en falso
      ['persona', pan('/blanco', { noSeVe: 'ganga' })],
      ['persona', pan('/roto', { noSeVe: 'ganga' })],
      ['persona', pan('/no-esta', { noSeVe: 'ganga' })],
      ['persona', pan('/con-error', { noSeVe: 'ganga' })],
      ['persona', pan('/cuenta', { noSeVe: 'ganga' })],
    ])
  }, 240_000)
  it('no se pudo entrar, no compila o no arranca: persona', async () => {
    const d = ponerApp(raiz, 'sin-cuentas')
    ponerServidor(d)
    writeFileSync(join(d, 'servidor', 'index.js'), `import { createServer } from 'node:http'; createServer((q, r) => r.writeHead(q.url === '/api/salud' ? 200 : 403).end('{}')).listen(process.env.PORT, '127.0.0.1')`)
    poner('sin-cuentas', ped('/api/x', { estados: [403] }, 'persona'))
    poner('sin-cuentas', ped('/api/x', { estados: [403] }))
    expect((await comprobarMias(raiz, 'sin-cuentas', d, false)).reglas.map((x) => x.resultado.estado)).toEqual(['persona', 'persona'])
    ponerServidor(d, { build: 'exit 1' })
    expect((await comprobarMias(raiz, 'sin-cuentas', d, false)).reglas[0]!.resultado).toMatchObject({ estado: 'persona', detalle: expect.stringContaining('no compila') })
    ponerServidor(d, { start: 'exit 1' })
    expect((await comprobarMias(raiz, 'sin-cuentas', d, false)).reglas[0]!.resultado).toMatchObject({ estado: 'persona', detalle: expect.stringContaining('no arrancó') })
  }, 120_000)
  it('una página sin servidor se arma con el código de ahora antes de mirarla', async () => {
    const d = ponerApp(raiz, 'pagina', 'pagina')
    writeFileSync(join(d, 'package.json'), JSON.stringify({ scripts: { build: 'mkdir -p dist && cp portada.html dist/index.html' } }))
    writeFileSync(join(d, 'portada.html'), '<!doctype html><body><h1>Pan fresco</h1>')
    poner('pagina', pan('/', { seVe: 'Pan fresco' }))
    expect((await comprobarMias(raiz, 'pagina', d, false)).reglas[0]!.resultado).toMatchObject({ estado: 'cumple' })
    writeFileSync(join(d, 'portada.html'), '<!doctype html><body><h1>Pan duro</h1>')
    const r = (await comprobarMias(raiz, 'pagina', d, false)).reglas[0]!.resultado
    expect(r.estado).toBe('falla')
    expect(r.vieja).toBeUndefined()
  }, 60_000)
  it('lo compilado no puede traer un enlace a un archivo de afuera', async () => {
    const d = ponerApp(raiz, 'enlazada', 'pagina')
    const afuera = join(raiz, 'privado.html')
    writeFileSync(afuera, '<!doctype html><body><h1>Dato privado</h1>')
    for (const build of [`mkdir -p dist && ln -sf ${afuera} dist/index.html`, `mkdir -p dist && rm -f dist/index.html && echo '<h1>Hola</h1>' > dist/index.html && ln -sf ${afuera} dist/otra.html`]) {
      writeFileSync(join(d, 'package.json'), JSON.stringify({ scripts: { build } }))
      poner('enlazada', pan('/otra.html', { seVe: 'Dato privado' }))
      const r = await comprobarMias(raiz, 'enlazada', d, false)
      for (const x of r.reglas) expect(x.resultado).toMatchObject({ estado: 'persona', detalle: expect.stringContaining('enlace') })
      rmSync(join(d, 'dist'), { recursive: true, force: true })
    }
  }, 60_000)
  it('una dirección que contesta igual que cualquiera, o algo dentro de un marco, no se da por bueno', async () => {
    const d = ponerApp(raiz, 'portada')
    ponerServidor(d)
    writeFileSync(join(d, 'servidor', 'index.js'), `import { createServer } from 'node:http'
createServer((q, r) => q.url === '/api/salud' ? r.writeHead(200).end('{}') : /panel|puzel-/.test(q.url) && !/marco/.test(q.url) ? r.writeHead(302, { location: '/' }).end() : r.writeHead(200, { 'content-type': 'text/html' }).end(q.url === '/marco' ? '<p>precio viejo 999</p>' : '<!doctype html><h1>Hola</h1><iframe src="/marco"></iframe>')).listen(process.env.PORT, '127.0.0.1')`)
    poner('portada', ped('/no-existe', { estados: [200] }))
    poner('portada', pan('/', { noSeVe: 'precio viejo 999' }))
    poner('portada', ped('/panel-que-no-existe', { estados: [302] }))
    expect((await comprobarMias(raiz, 'portada', d, false)).reglas.map((x) => x.resultado.estado)).toEqual(['cumple', 'falla', 'persona'])
  }, 60_000)
  it('una app que contesta su portada a todo: no se sabe si la dirección existe', async () => {
    const d = ponerApp(raiz, 'a-todo')
    ponerServidor(d)
    writeFileSync(join(d, 'servidor', 'index.js'), `import { createServer } from 'node:http'
createServer((q, r) => q.url === '/api/salud' ? r.writeHead(200).end('{}') : r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><h1>Hola</h1>')).listen(process.env.PORT, '127.0.0.1')`)
    poner('a-todo', ped('/contacto', { estados: [200] }))
    poner('a-todo', ped('/', { estados: [200] }))
    expect((await comprobarMias(raiz, 'a-todo', d, false)).reglas.map((x) => x.resultado.estado)).toEqual(['persona', 'cumple'])
  }, 60_000)
  it('la app no sale a internet ni escribe en su carpeta', async () => {
    const d = ponerApp(raiz, 'encerrada')
    ponerServidor(d)
    writeFileSync(join(d, 'servidor', 'index.js'), `import { createServer } from 'node:http'; import { writeFileSync } from 'node:fs'
createServer(async (q, r) => { let red = 'no', escribe = 'no'; try { await fetch('http://1.1.1.1', { signal: AbortSignal.timeout(1500) }); red = 'si' } catch {} try { writeFileSync('x.ts', 'x'); escribe = 'si' } catch {}
r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ dice: 'red:' + red + ' escribe:' + escribe })) }).listen(process.env.PORT, '127.0.0.1')`)
    poner('encerrada', ped('/api/x', { estados: [200], contiene: 'red:no escribe:no' }))
    expect((await comprobarMias(raiz, 'encerrada', d, false)).reglas[0]!.resultado).toMatchObject({ estado: 'cumple' })
  }, 60_000)
})
