import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { ladoAbierta } from '../src/lado-abierta'
import { marcoDe, servidorDe } from '../src/servidor-de-prueba'
import { Taller } from '../src/taller'

// mini proyectos como los que dejan las plantillas oficiales, con su node_modules de mentira (sin bajar nada)
const base = mkdtempSync(join(tmpdir(), 'puzel-marcos-'))
const antes = process.env.HOME
beforeAll(() => void (process.env.HOME = base))
afterAll(() => {
  process.env.HOME = antes
  rmSync(base, { recursive: true, force: true })
})
const proyecto = (n: string, pkg: object, archivos: Record<string, string> = {}) => {
  const d = join(base, 'proyectos', n)
  for (const [r, t] of Object.entries({ 'package.json': JSON.stringify(pkg), ...archivos })) {
    mkdirSync(join(d, r, '..'), { recursive: true })
    writeFileSync(join(d, r), t)
  }
  return d
}
const paquete = (nombre: string, bin: unknown, programa: string, codigo = '') => ({
  [`node_modules/${nombre}/package.json`]: JSON.stringify({ name: nombre, bin }),
  [`node_modules/${nombre}/${programa}`]: codigo || '// el de verdad\n',
})
const vite = paquete('vite', { vite: 'bin/vite.js' }, 'bin/vite.js')

const casos = [
  // create-vue
  { n: 'vue-vite', pkg: { scripts: { dev: 'vite' }, dependencies: { vue: '^3.5' }, devDependencies: { vite: '^7', '@vitejs/plugin-vue': '^6' } }, mods: vite, marco: 'vite', nombre: 'Vue con Vite', cmd: ['node', 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4321', '--strictPort'] },
  // npm create vite -- --template svelte
  { n: 'svelte-vite', pkg: { devDependencies: { svelte: '^5', vite: '^7', '@sveltejs/vite-plugin-svelte': '^6' } }, mods: vite, marco: 'vite', nombre: 'Svelte con Vite', cmd: ['node', 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4321', '--strictPort'] },
  // sv create (SvelteKit mínima)
  { n: 'sveltekit', pkg: { scripts: { dev: 'vite dev' }, devDependencies: { '@sveltejs/kit': '^2', '@sveltejs/adapter-auto': '^6', svelte: '^5', vite: '^7' } }, mods: vite, marco: 'sveltekit', nombre: 'SvelteKit', cmd: ['node', 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4321', '--strictPort'] },
  // npm create nuxt
  { n: 'nuxt', pkg: { scripts: { dev: 'nuxt dev' }, dependencies: { nuxt: '^4', vue: '^3.5' } }, mods: paquete('nuxt', { nuxi: './bin/nuxt.mjs', nuxt: './bin/nuxt.mjs' }, 'bin/nuxt.mjs'), marco: 'nuxt', nombre: 'Nuxt (Vue)', cmd: ['node', 'node_modules/nuxt/bin/nuxt.mjs', 'dev', '--host', '127.0.0.1', '--port', '4321'] },
  // npm create astro -- --template minimal
  { n: 'astro', pkg: { scripts: { dev: 'astro dev' }, dependencies: { astro: '^5' } }, mods: paquete('astro', { astro: 'astro.js' }, 'astro.js'), marco: 'astro', nombre: 'Astro', cmd: ['node', 'node_modules/astro/astro.js', 'dev', '--host', '127.0.0.1', '--port', '4321'] },
  // Astro con Vue adentro: manda Astro, no Vite
  { n: 'astro-vue', pkg: { dependencies: { astro: '^5', '@astrojs/vue': '^5', vue: '^3', vite: '^7' } }, mods: { ...vite, ...paquete('astro', { astro: 'astro.js' }, 'astro.js') }, marco: 'astro', nombre: 'Astro', cmd: ['node', 'node_modules/astro/astro.js', 'dev', '--host', '127.0.0.1', '--port', '4321'] },
  { n: 'next', pkg: { dependencies: { next: '^16', react: '^19' } }, mods: paquete('next', { next: './dist/bin/next' }, 'dist/bin/next'), marco: 'next', nombre: 'Next (React)', cmd: ['node', 'node_modules/next/dist/bin/next', 'dev', '-H', '127.0.0.1', '-p', '4321'] },
  { n: 'react-vite', pkg: { dependencies: { react: '^19' }, devDependencies: { vite: '^7' } }, mods: vite, marco: 'vite', nombre: 'React con Vite', cmd: ['node', 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4321', '--strictPort'] },
] as const

for (const c of casos)
  it(`${c.n}: sabe qué es, con qué comando y en qué puerto se enciende`, () => {
    const d = proyecto(c.n, c.pkg, c.mods)
    expect(marcoDe(d)).toEqual({ marco: c.marco, nombre: c.nombre })
    const s = servidorDe(d, 4321)!
    expect(s.cmd).toEqual(c.cmd)
    // nunca abre el servidor a la red de la casa
    expect(s.cmd!.join(' ')).toContain('127.0.0.1')
    const l = ladoAbierta(join(base, 'Puzel'), c.n, d, new Date().toISOString())
    expect(l.tipo).toBe('web')
    expect(l.marco).toBe(c.nombre)
  })

it('sin instalar sus paquetes: sabe qué es pero no tiene comando', () => {
  const d = proyecto('astro-sin-paquetes', { dependencies: { astro: '^5' } })
  expect(servidorDe(d, 4000)).toMatchObject({ marco: 'astro', cmd: null })
  expect(ladoAbierta(join(base, 'Puzel'), 'x', d, new Date().toISOString()).tipo).toBe('web')
})

it('el programa que anuncia el paquete no puede salir de su carpeta; si lo intenta usa el de siempre', () => {
  const d = proyecto('astro-tramposo', { dependencies: { astro: '^5' } }, { ...paquete('astro', { astro: '../../../malo.js' }, 'astro.js'), 'malo.js': 'x' })
  expect(servidorDe(d, 4000)!.cmd![1]).toBe('node_modules/astro/astro.js')
  const e = proyecto('astro-absoluto', { dependencies: { astro: '^5' } }, { 'node_modules/astro/package.json': JSON.stringify({ bin: '/etc/passwd' }) })
  expect(servidorDe(e, 4000)!.cmd).toBeNull()
})

it('lo que no es web, o un package.json roto, no se enciende', () => {
  expect(servidorDe(proyecto('libreria', { dependencies: { lodash: '^4' } }), 4000)).toBeNull()
  const roto = join(base, 'proyectos', 'roto')
  mkdirSync(roto, { recursive: true })
  writeFileSync(join(roto, 'package.json'), '[1,2')
  expect(marcoDe(roto)).toBeNull()
  expect(marcoDe(proyecto('arreglo', [] as unknown as object))).toBeNull()
})

it('una carpeta tuya hecha con Astro se enciende de verdad y responde en su puerto', async () => {
  // un «astro» de mentira que hace lo mismo que el de verdad: escucha en el --host y --port que se le piden
  const astro = `import { createServer } from 'node:http'
const a = process.argv.slice(2), host = a[a.indexOf('--host') + 1], port = Number(a[a.indexOf('--port') + 1])
if (a[0] !== 'dev' || process.env.ASTRO_TELEMETRY_DISABLED !== '1') process.exit(3)
createServer((q, r) => r.end('<h1>Hola desde Astro</h1>')).listen(port, host)
`
  const d = proyecto('mi-astro', { dependencies: { astro: '^5' } }, paquete('astro', { astro: 'astro.js' }, 'astro.js', astro))
  const raiz = join(base, 'Puzel')
  mkdirSync(raiz, { recursive: true })
  const t = new Taller(raiz, ['node'])
  const v = t.abrirCarpeta({ ruta: d })
  try {
    const a = await t.abrir(v.id)
    expect(a.vista?.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
    expect(await fetch(a.vista!.url).then((r) => r.text())).toContain('Hola desde Astro')
  } finally {
    await t.cerrarTodo()
  }
}, 60_000)

it('una carpeta tuya sin sus paquetes instalados: dice qué falta en palabras simples', async () => {
  const d = proyecto('mi-sveltekit', { devDependencies: { '@sveltejs/kit': '^2', vite: '^7' } })
  const t = new Taller(join(base, 'Puzel'), ['node'])
  const v = t.abrirCarpeta({ ruta: d })
  await expect(t.abrir(v.id)).rejects.toThrow(/SvelteKit.*npm install/)
})
