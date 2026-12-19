import { esWeb } from '../src/plan'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { addPieces, importCss } from '../src/add'
import { formatAdd } from '../src/format'
import { Puzel } from '../src/index'
import { detectManager, installArgs, installDeps, validSpec } from '../src/install'
import { scan } from '../src/scan'

const dirs: string[] = []
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-scaffold-'))
  dirs.push(d)
  return d
}
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

describe('install', () => {
  it('rechaza especificadores que parecen opciones o comandos', () => {
    expect(validSpec('clsx@^2.1.1')).toBe(true)
    expect(validSpec('@radix-ui/react-slot@^1.2.0')).toBe(true)
    expect(validSpec('--registry=http://x')).toBe(false)
    expect(validSpec('a;rm -rf /')).toBe(false)
  })
  it('elige el gestor por el lockfile y no imprime de más', () => {
    const d = tmp()
    expect(detectManager(d)).toBe('npm')
    writeFileSync(join(d, 'pnpm-lock.yaml'), '')
    expect(detectManager(d)).toBe('pnpm')
    expect(installArgs('npm', ['a@1'])).toEqual(['install', '--no-audit', '--no-fund', '--loglevel=error', 'a@1'])
    expect(installArgs('pnpm', null)).toEqual(['install', '--reporter=silent'])
  })
  it('resume el resultado en una línea o en el final del error', () => {
    const d = tmp()
    expect(installDeps(d, ['a@1', 'b'], () => ({ status: 0, output: 'mucho texto\n'.repeat(500) })).summary).toBe('Instaladas 2 dependencias con npm.')
    const bad = installDeps(d, null, () => ({ status: 1, output: Array.from({ length: 50 }, (_, i) => `línea ${i}`).join('\n') }))
    expect(bad.ok).toBe(false)
    expect(bad.summary.split('\n')).toHaveLength(7)
    expect(bad.summary).toContain('línea 49')
    expect(installDeps(d, ['--evil'], () => ({ status: 0, output: '' })).ok).toBe(false)
  })
  it('un 404 de npm se reintenta una vez con --prefer-online; otro error no', () => {
    const d = tmp()
    const calls: string[][] = []
    const r = installDeps(d, ['a@1'], (_c, args) => {
      calls.push(args)
      return calls.length === 1 ? { status: 1, output: 'npm error 404 Not Found - GET https://registry.npmjs.org/x.tgz' } : { status: 0, output: '' }
    })
    expect(r.ok).toBe(true)
    expect(calls[1]).toContain('--prefer-online')
    const once: string[][] = []
    installDeps(d, ['a@1'], (_c, args) => (once.push(args), { status: 1, output: 'error TS2304: otra cosa' }))
    expect(once).toHaveLength(1)
  })
  it('un conflicto de peerDependencies (ERESOLVE, típico de Expo) se reintenta con --legacy-peer-deps', () => {
    const d = tmp()
    const calls: string[][] = []
    const r = installDeps(d, ['react-native-web@^0.21.4'], (_c, args) => {
      calls.push(args)
      return calls.length === 1 ? { status: 1, output: 'npm error code ERESOLVE\nnpm error ERESOLVE unable to resolve dependency tree' } : { status: 0, output: '' }
    })
    expect(r.ok).toBe(true)
    expect(calls).toHaveLength(2)
    expect(calls[1]).toContain('--legacy-peer-deps')
    expect(r.summary).toContain('--legacy-peer-deps')
  })
})

describe('importCss', () => {
  it('importa después de tailwindcss y una sola vez', () => {
    const d = tmp()
    mkdirSync(join(d, 'src'))
    writeFileSync(join(d, 'src/index.css'), '@import "tailwindcss";\nbody { margin: 0 }\n')
    expect(importCss(d, 'src', 'src/puzel.css')).toBe('src/index.css')
    expect(importCss(d, 'src', 'src/puzel.css')).toBe('src/index.css')
    expect(readFileSync(join(d, 'src/index.css'), 'utf8')).toBe('@import "tailwindcss";\n@import "./puzel.css";\nbody { margin: 0 }\n')
  })
  it('sin CSS principal no toca nada', () => {
    expect(importCss(tmp(), 'src', 'src/puzel.css')).toBeNull()
  })
})

describe('scaffold', () => {
  it('crea el proyecto completo en una carpeta vacía, sin pisar lo que haya', async () => {
    const d = join(tmp(), 'app')
    mkdirSync(d)
    writeFileSync(join(d, 'README.md'), 'mío\n')
    const r = await addPieces(['shadcn/button', 'shadcn/card'], scan(d), { scaffold: true })
    expect(r.scaffolded).toBe(true)
    for (const f of ['package.json', 'vite.config.ts', 'tsconfig.json', 'index.html', 'src/main.tsx', 'src/page.tsx', 'src/index.css', 'src/vite-env.d.ts', 'CREDITS.md'])
      expect(existsSync(join(d, f)), f).toBe(true)
    expect(existsSync(join(d, 'THIRD_PARTY_NOTICES.md'))).toBe(false)
    expect(readFileSync(join(d, 'README.md'), 'utf8')).toBe('mío\n')
    expect(JSON.parse(readFileSync(join(d, 'tsconfig.json'), 'utf8')).compilerOptions.paths['@/*']).toEqual(['./src/*'])
    expect(readFileSync(join(d, 'src/page.tsx'), 'utf8')).toContain('@/components/shadcn/button/')
    // todo en package.json: no hay comando de instalación aparte
    expect(r.install).toBeNull()
    expect(r.usage[0]).toMatch(/props: /)
  })

  it('sobre la plantilla de Vite sin tocar, pone la base igual y no borra nada; si ya hay código propio, no toca nada', async () => {
    const pz = new Puzel()
    const pedido = 'Tienda con carrito, cuentas, servidor y base de datos'
    const o = { installer: () => ({ ok: true, summary: 'ok' }) }
    const nuevo = () => {
      const d = mkdtempSync(join(tmpdir(), 'puzel-vite-'))
      mkdirSync(join(d, 'src'))
      writeFileSync(join(d, 'package.json'), JSON.stringify({ name: 'x', dependencies: { react: '^19.0.0' }, devDependencies: { vite: '^8.0.0' } }))
      writeFileSync(join(d, 'src', 'App.tsx'), "import viteLogo from '/vite.svg'\nexport default () => <img src={viteLogo} />")
      writeFileSync(join(d, '.env'), 'X=1')
      return d
    }
    const d = nuevo()
    const t = await pz.planAndAddText(pedido, d, o)
    expect(t).toContain('.puzel/antes')
    expect(existsSync(join(d, 'servidor', 'base', 'cuentas.ts'))).toBe(true)
    expect(existsSync(join(d, '.puzel', 'antes', 'src', 'App.tsx'))).toBe(true)
    expect(readFileSync(join(d, '.env'), 'utf8')).toBe('X=1')
    const e = nuevo()
    writeFileSync(join(e, 'src', 'Carrito.tsx'), 'export const Carrito = () => null')
    await pz.planAndAddText(pedido, e, o)
    expect(existsSync(join(e, 'src', 'Carrito.tsx'))).toBe(true)
    expect(existsSync(join(e, 'servidor'))).toBe(false)
  }, 60_000)
  it('una página web que nombra el teléfono o el celular sigue siendo web', () => {
    for (const p of ['Página web de presentación. Si falta un dato (teléfono, precio) no inventarlo', 'Landing para una florería, que se vea bien en el celular', 'Sitio con teléfono y horario']) expect([p, esWeb(p)]).toEqual([p, true])
    for (const p of ['App para el celular con notas', 'App en Expo con página de inicio', 'App móvil de hábitos', 'App web y app para celular con React Native', 'Notas en el teléfono']) expect([p, esWeb(p)]).toEqual([p, false])
  })
  it('todo pedido con servidor parte de la base, aunque nombre el celular', async () => {
    const { CONTRATOS, pedidoDe } = await import('../src/contratos')
    const pz = new Puzel()
    for (const tipo of Object.keys(CONTRATOS) as (keyof typeof CONTRATOS)[]) {
      const d = tmp()
      const t = await pz.planAndAddText(pedidoDe(tipo), d, { installer: () => ({ ok: true, summary: 'ok' }) })
      expect([tipo, existsSync(join(d, 'servidor', 'base', 'cuentas.ts'))]).toEqual([tipo, true])
      expect([tipo, /rn-|react-native/.test(t)]).toEqual([tipo, false])
    }
  }, 120_000)
  it('plan con add instala y compila dentro de Puzel, y responde corto', async () => {
    const pz = new Puzel()
    const d = join(tmp(), 'nueva')
    const calls: (string[] | null)[] = []
    const out = await pz.planAndAddText('landing con hero y precios', d, {
      installer: (_dir, pkgs) => {
        calls.push(pkgs)
        return { ok: true, summary: 'Dependencias instaladas con npm.' }
      },
    })
    expect(calls).toEqual([null])
    expect(out).toContain('Proyecto creado')
    expect(out).toContain('Dependencias instaladas con npm.')
    expect(out).not.toContain('Instala:')
    expect(out).not.toContain('src/components/')
    expect(existsSync(join(d, 'package.json'))).toBe(true)
    // una sola página: sin router
    expect(readFileSync(join(d, 'package.json'), 'utf8')).not.toContain('react-router-dom')
    // la base sola: las piezas se encajan después con puzel_add, solo las que el agente vaya a usar
    expect(JSON.parse(readFileSync(join(d, 'puzel.json'), 'utf8')).pieces).toEqual([])
    expect(existsSync(join(d, 'src/components'))).toBe(false)
    expect(out).toContain('puzel_add con sus ids')
    expect(out).toMatch(/uso: </)
  })
  it('app con varias páginas: la base trae React Router listo', async () => {
    const pz = new Puzel()
    const d = join(tmp(), 'blog')
    const out = await pz.planAndAddText('blog con portada en / y el artículo en /articulo/:slug', d, { installer: () => ({ ok: true, summary: 'ok' }) })
    expect(out).toContain('React Router instalado')
    expect(JSON.parse(readFileSync(join(d, 'package.json'), 'utf8')).dependencies['react-router-dom']).toBeTruthy()
    const main = readFileSync(join(d, 'src/main.tsx'), 'utf8')
    expect(main).toContain('import { BrowserRouter } from "react-router-dom"')
    expect(main).toMatch(/<BrowserRouter>\s*<Page \/>\s*<\/BrowserRouter>/)
  })
})

describe('formatAdd', () => {
  it('no lista rutas: solo cuántos archivos', () => {
    const txt = formatAdd(
      { added: ['a/b'], transitive: [], skipped: [], written: Array.from({ length: 30 }, (_, i) => `src/components/a/b/f${i}.tsx`), existing: [], install: null, installPkgs: [], scaffolded: false, router: false, css: { file: 'src/puzel.css', hint: 'x', imported: 'src/index.css' }, usage: ['<B />'], warnings: [] },
      true,
    )
    expect(txt).toContain('Archivos escritos: 30')
    expect(txt).not.toContain('f12.tsx')
    expect(txt).toContain('importado en src/index.css')
  })
})
