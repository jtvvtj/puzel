import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { importsDe, recursosDe } from '../src/mapa-piezas'
import { mapaDe } from '../src/pantallas'

const carpetas: string[] = []
afterAll(() => carpetas.forEach((d) => rmSync(d, { recursive: true, force: true })))
function app(archivos: Record<string, string>) {
  const d = mkdtempSync(join(tmpdir(), 'puzel-mapa-piezas-'))
  carpetas.push(d)
  for (const [f, x] of Object.entries(archivos)) {
    mkdirSync(dirname(join(d, f)), { recursive: true })
    writeFileSync(join(d, f), x)
  }
  return d
}

describe('importsDe', () => {
  it('resuelve imports relativos, «@/» y con extensión .js', () => {
    const m = importsDe([
      { archivo: 'src/page.tsx', texto: `import { a } from '@/base/cuentas'\nimport b from './lib/api.js'\nconst c = import('./x')` },
      { archivo: 'src/base/cuentas.tsx', texto: '' },
      { archivo: 'src/lib/api.ts', texto: `import 'react'` },
      { archivo: 'src/x/index.ts', texto: '' },
    ])
    expect([...m.get('src/page.tsx')!].sort()).toEqual(['src/base/cuentas.tsx', 'src/lib/api.ts', 'src/x/index.ts'])
    expect([...m.get('src/lib/api.ts')!]).toEqual([])
  })
  it('recursosDe: cada /api/<recurso> propio que no es una pieza conocida', () => {
    const fs = [{ archivo: 'servidor/rutas.ts', texto: `app.get('/api/tareas', h); app.get('/api/productos', h); app.get("/api/salud", h)` }, { archivo: 'servidor/base/x.ts', texto: `'/api/otra'` }]
    expect(recursosDe(fs, [/\/api\/productos/])).toEqual(['tareas'])
  })
})

describe('mapaDe', () => {
  const d = app({
    'puzel.json': JSON.stringify({ pieces: ['daisyui/hero-centered-hero'] }),
    '.env': 'RESEND_API_KEY=\n',
    'servidor/index.ts': `import { rutas } from './rutas.ts'`,
    'servidor/base/db.ts': 'export const db = 1',
    'servidor/base/seguridad.ts': 'export const usar = 1',
    'servidor/base/correo.ts': `import { db } from './db.ts'\nconst k = process.env.RESEND_API_KEY`,
    'servidor/base/cuentas.ts': `import { enviarCorreo } from './correo.ts'\nimport { db } from './db.ts'\nimport { usar } from './seguridad.ts'\nexport function exigirPersona() {}`,
    'servidor/base/respaldo.ts': `import { db } from './db.ts'`,
    'servidor/rutas.ts': `import { exigirPersona } from './base/cuentas.ts'\nimport { db } from './base/db.ts'\nexport const rutas = (app) => { app.get('/api/tareas', (c) => (exigirPersona(c), c.json([]))) }`,
    'src/page.tsx': `import { Hero } from '@/components/daisyui/hero-centered-hero/hero-centered-hero'\nimport { useSesion } from '@/base/cuentas'\nfetch('/api/tareas')`,
    'src/base/cuentas.tsx': 'export const useSesion = 1',
    'src/components/daisyui/hero-centered-hero/hero-centered-hero.tsx': 'export const Hero = 1',
  })
  it('cada pieza trae sus archivos, su proveedor, sus vecinos y su origen', async () => {
    const ps = await mapaDe(d, '')
    const p = (id: string) => ps.find((x) => x.id === id)!
    expect(ps.map((x) => x.id)).toEqual(['cuentas', 'permisos', 'correos', 'respaldos', 'recurso:tareas', 'portada'])
    expect(new Set(ps.map((x) => x.id)).size).toBe(ps.length)
    // archivos reales
    expect(p('cuentas').archivos).toEqual(['servidor/base/cuentas.ts', 'src/base/cuentas.tsx'])
    expect(p('recurso:tareas').archivos).toEqual(['servidor/rutas.ts', 'src/page.tsx'])
    expect(p('recurso:tareas').nombre).toBe('Tareas')
    expect(p('portada').archivos).toContain('src/components/daisyui/hero-centered-hero/hero-centered-hero.tsx')
    // proveedor visto en el código; la clave está vacía en .env → todavía no está lista
    expect(p('correos').proveedores).toEqual([{ id: 'resend', nombre: 'Resend', conexion: 'correo-resend', listo: false }])
    expect(p('respaldos').proveedores).toEqual([])
    // vecinos y por qué
    const vs = (id: string) => Object.fromEntries(p(id).vecinos.map((v) => [v.id, v.por]))
    expect(vs('cuentas')).toMatchObject({ correos: 'usa', permisos: 'usa', 'recurso:tareas': 'la_usa' })
    expect(vs('permisos')).toMatchObject({ 'recurso:tareas': 'la_usa' })
    expect(vs('portada')).toMatchObject({ 'recurso:tareas': 'llama', cuentas: 'usa' })
    expect(vs('respaldos')).toMatchObject({ cuentas: 'datos', correos: 'datos', 'recurso:tareas': 'datos' })
    // simétrico: si A se conecta con B, B se conecta con A
    for (const a of ps) for (const v of a.vecinos) expect(p(v.id).vecinos.some((w) => w.id === a.id)).toBe(true)
    // origen
    expect(p('cuentas').origen).toEqual({ tipo: 'base' })
    expect(p('portada').origen).toEqual({ tipo: 'pieza', piezas: ['daisyui/hero-centered-hero'] })
    expect(p('recurso:tareas').origen).toEqual({ tipo: 'app' })
  })
  it('las ideas no inventan archivos y sus proveedores van como sugerencia', async () => {
    const { completarPiezas } = await import('../src/mapa-piezas')
    const [idea] = completarPiezas(d, [], [{ id: 'idea:pagos', nombre: 'Pagos con tarjeta', tipo: 'falta', icono: 'idea', detalle: '', origen: { tipo: 'idea' } }])
    expect(idea!.archivos).toEqual([])
    expect(idea!.proveedores.map((x) => x.id)).toEqual(['transbank-webpay', 'mercado-pago', 'stripe'])
    expect(idea!.proveedores.every((x) => x.sugerido)).toBe(true)
  })
})
