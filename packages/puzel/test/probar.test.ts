import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { conversacionDe, conversacionesDe } from '../src/abiertas'
import { ponerLetra } from '../src/pintar'
import { Taller } from '../src/taller'

const antes = process.env.PATH
afterAll(() => void (process.env.PATH = antes))
const tmp = mkdtempSync(join(tmpdir(), 'puzel-probar-'))

it('prueba un cambio en una copia: la app no cambia hasta que se acepta, y la copia no queda', async () => {
  const bin = join(tmp, 'bin')
  mkdirSync(bin)
  writeFileSync(join(bin, 'opencode'), `#!/bin/sh
if [ -f package.json ]; then echo nuevo > src/page.tsx; rm -f src/viejo.txt; else mkdir -p src; echo original > src/page.tsx; echo v > src/viejo.txt; echo '{"scripts":{"build":"mkdir -p dist"}}' > package.json; fi
echo '{"type":"step_finish","part":{"cost":0.01,"tokens":{"input":1,"output":1}}}'
`)
  chmodSync(join(bin, 'opencode'), 0o755)
  process.env.PATH = `${bin}:${antes}`
  const raiz = join(tmp, 'apps')
  const t = new Taller(raiz, ['node'])
  const lista = async (f: () => string) => {
    for (let i = 0; i < 150 && ['trabajando', 'probando'].includes(f()); i++) await new Promise((ok) => setTimeout(ok, 100))
    return f()
  }
  const { id } = t.crear({ tipo: 'pagina', nombre: 'Velas', descripcion: 'x', estilo: 'alegre', funciones: [], agente: 'opencode', modelo: 'opencode/muse-ember-1.1-free' })
  await lista(() => t.ver(id).fase)
  mkdirSync(join(raiz, id, 'datos'))
  writeFileSync(join(raiz, id, 'datos', 'pedidos.db'), 'de verdad')
  const pagina = () => readFileSync(join(raiz, id, 'src', 'page.tsx'), 'utf8').trim()

  await t.probar(id, { texto: 'Cambia la portada' })
  await lista(() => t.verPrueba(id).prueba!.fase)
  expect(pagina()).toBe('original')
  expect(t.lista().map((p) => p.id)).toEqual([id])
  writeFileSync(join(raiz, `${id}-prueba`, 'datos', 'pedidos.db'), 'de la copia')
  await t.dejarPrueba(id)
  expect([pagina(), existsSync(join(raiz, `${id}-prueba`)), t.verPrueba(id).prueba]).toEqual(['original', false, null])

  await t.probar(id, { texto: 'Cambia la portada' })
  await lista(() => t.verPrueba(id).prueba!.fase)
  writeFileSync(join(raiz, `${id}-prueba`, 'datos', 'pedidos.db'), 'de la copia')
  const v = await t.usarPrueba(id)
  expect([pagina(), existsSync(join(raiz, id, 'src', 'viejo.txt')), readFileSync(join(raiz, id, 'datos', 'pedidos.db'), 'utf8')]).toEqual(['nuevo', false, 'de verdad'])
  expect(v.versiones.some((x) => x.texto === 'Cambia la portada')).toBe(true)
  expect(v.costo).toBeCloseTo(0.03)
  expect(existsSync(join(raiz, `${id}-prueba`))).toBe(false)
}, 60_000)

it('si la app no logra abrir lo dice, y no se queda esperando', async () => {
  const raiz = join(tmp, 'rota')
  const t = new Taller(raiz, ['node'])
  const d = join(raiz, 'mala')
  mkdirSync(join(d, '.puzel'), { recursive: true })
  mkdirSync(join(d, 'dist'))
  writeFileSync(join(d, 'package.json'), '{"scripts":{"start":"node -e \\"process.exit(1)\\""}}')
  writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify({ nombre: 'Mala', tipo: 'tienda', fase: 'lista', hecha: true, creado: new Date().toISOString() }))
  await expect(t.abrir('mala')).rejects.toThrow('no abrió')
  await t.cerrarTodo()
}, 15_000)
it('pone una letra, la cambia por otra sin repetir, y no acepta cualquier archivo', () => {
  const d = join(tmp, 'letra')
  mkdirSync(join(d, 'src'), { recursive: true })
  writeFileSync(join(d, 'src', 'index.css'), '@import "tailwindcss";\n')
  const woff2 = Buffer.from('wOF2datos')
  ponerLetra(d, { nombre: 'Caveat', woff2, licencia: 'OFL' })
  ponerLetra(d, { nombre: 'Space Grotesk', woff2, licencia: 'OFL' })
  const css = readFileSync(join(d, 'src', 'index.css'), 'utf8')
  expect([css.match(/@font-face/g)!.length, css.includes('Caveat'), css.includes('/letras/space-grotesk.woff2')]).toEqual([1, false, true])
  expect(() => ponerLetra(d, { nombre: 'X"; }', woff2, licencia: '' })).toThrow()
  expect(() => ponerLetra(d, { nombre: 'Lora', woff2: Buffer.from('<script>'), licencia: '' })).toThrow()
})

it('reintentar repite la app que se eligió: la IA no parte con una carpeta vacía, ni inventa', async () => {
  const bin = join(tmp, 'bin2')
  mkdirSync(bin)
  const marca = join(tmp, 'llamaron')
  writeFileSync(join(bin, 'opencode'), `#!/bin/sh\necho si >> ${marca}\necho '{}' > package.json\n`)
  chmodSync(join(bin, 'opencode'), 0o755)
  process.env.PATH = `${bin}:${antes}`
  const falla = join(tmp, 'falla.mjs')
  writeFileSync(falla, `import { appendFileSync } from 'node:fs'\nappendFileSync('${join(tmp, 'copias')}', process.argv.slice(2, 4).join(' ') + '\\n')\nconsole.log(JSON.stringify({ error: 'no está hecha con React.' }))`)
  const t = new Taller(join(tmp, 'elegidas'), ['node', falla, 'mcp'])
  const espera = async (id: string) => {
    for (let i = 0; i < 100 && t.ver(id).fase === 'trabajando'; i++) await new Promise((ok) => setTimeout(ok, 50))
    return t.ver(id)
  }
  const { id } = t.crear({ base: 'a/b', nombre: 'Mía', agente: 'opencode', modelo: 'opencode/muse-ember-1.1-free' })
  expect(await espera(id)).toMatchObject({ fase: 'fallo', origen: { repo: 'a/b', idioma: 'suyo' }, error: 'no está hecha con React.' })
  t.continuar(id)
  expect((await espera(id)).fase).toBe('fallo')
  expect([readFileSync(join(tmp, 'copias'), 'utf8').trim().split('\n'), existsSync(marca)]).toEqual([['partir a/b', 'partir a/b'], false])
  // una de antes, que no anotó qué se quería: se pregunta, no se adivina
  const f = join(t.raiz, '.puzel', `${id}.json`)
  const { origen: _o, ...vieja } = JSON.parse(readFileSync(f, 'utf8'))
  writeFileSync(f, JSON.stringify(vieja))
  expect(() => t.continuar(id)).toThrow('inventaría')
  await expect(t.borrar(id, {})).rejects.toThrow('confirmación')
  // lo conversado se va con ella, también lo de una IA de este computador; lo de otra app de nombre parecido, no
  const suyas = conversacionesDe(t.raiz, id)
  expect(suyas).toContain(join(t.raiz, '.puzel', 'conversaciones', `${id}-opencode-local`))
  const ajena = conversacionDe(t.raiz, `${id}-2`, 'opencode', true)
  for (const d of [...suyas, ajena]) mkdirSync(d, { recursive: true })
  expect(await t.borrar(id, { confirmo: 'Mía' })).toEqual([])
  expect([existsSync(join(t.raiz, id)), existsSync(f)]).toEqual([false, false])
  expect([suyas.filter((d) => existsSync(d)), existsSync(ajena)]).toEqual([[], true])
})

it('entiende qué app quiere la persona con sus palabras, o dice que no le quedó claro', async () => {
  const { entender } = await import('../src/taller')
  expect(entender('Quiero vender velas de soya, la tienda se llama Velas del Sur')).toEqual({ tipo: 'tienda', nombre: 'Velas del Sur' })
  expect(entender('una página para mostrar mi peluquería «Rizos»')).toEqual({ tipo: 'pagina', nombre: 'Rizos' })
  expect(entender('que mis clientes reserven hora para cortarse el pelo').tipo).toBe('reservas')
  expect(entender('un blog de recetas').tipo).toBe('contenido')
  expect(entender('algo bonito').tipo).toBeNull()
})
