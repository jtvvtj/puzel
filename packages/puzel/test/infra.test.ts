import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { wantedCategories } from '../src/base'
import { formatInfra, loadRecetas, recommend, traitsOf } from '../src/infra'

const dirs: string[] = []
function project(pkg: Record<string, unknown>, files: string[] = []) {
  const d = mkdtempSync(join(tmpdir(), 'puzel-infra-'))
  dirs.push(d)
  writeFileSync(join(d, 'package.json'), JSON.stringify(pkg))
  for (const f of files) f.endsWith('/') ? mkdirSync(join(d, f), { recursive: true }) : writeFileSync(join(d, f), '')
  return d
}
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))
const recetas = loadRecetas()
const none = new Map()
const ids = (d: string) => recommend(d, recetas, { similar: none }).picks.map((p) => p.receta.id)

describe('puzel infra', () => {
  it('las recetas traen precio en 3 escalas, fuentes y fecha', () => {
    expect(recetas.revisado).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    for (const r of recetas.recetas) {
      expect(r.fuentes.length).toBeGreaterThan(0)
      expect(Object.keys(r.precio).sort()).toEqual(['alto', 'medio', 'prototipo'])
      for (const t of r.trampas ?? []) expect(typeof t).toBe('string')
    }
  })
  it('una SPA de Vite sin backend: Cloudflare Pages primero', () => {
    const d = project({ dependencies: { react: '19' }, devDependencies: { vite: '8' } })
    expect(traitsOf(d).traits.has('estatica')).toBe(true)
    expect(ids(d)[0]).toBe('pages-estatico')
  })
  it('la receta de contenido nunca para tiempo real', () => {
    const d = project({ dependencies: { react: '19', express: '5', pg: '8', 'socket.io': '4' }, devDependencies: { vite: '8' } })
    expect(ids(d)).not.toContain('contenido-cloudflare-render-supabase')
  })
  it('Next.js con Supabase: Vercel + Supabase; con docker-compose: VPS', () => {
    expect(ids(project({ dependencies: { next: '16', react: '19', '@supabase/supabase-js': '2' } }))).toContain('nextjs-vercel-supabase')
    expect(ids(project({ dependencies: { express: '5', pg: '8' } }, ['docker-compose.yml']))[0]).toBe('docker-vps')
  })
  it('respuesta corta, con precio, fecha y aviso', () => {
    const d = project({ dependencies: { react: '19' }, devDependencies: { vite: '8' } })
    const txt = formatInfra(d, recetas, recommend(d, recetas, { similar: none }))
    expect(txt).toMatch(/US\$ 0 \/ 0 \/ 0 al mes/)
    expect(txt).toContain(recetas.revisado)
    expect(txt).not.toContain('[object Object]')
    expect(txt.length).toBeLessThan(6000)
  })
})

describe('bases', () => {
  it('el pedido marca la categoría que busca', () => {
    expect(wantedCategories('un blog con artículos')).toEqual(['blog-cms'])
    expect(wantedCategories('tienda con carrito y panel admin')).toEqual(['ecommerce', 'dashboard'])
  })
})
