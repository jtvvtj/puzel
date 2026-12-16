import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { transformData } from '../scripts/importers/fields-from-data'

describe('datos en array → prop', () => {
  it('pieza real sin props (uitripled/blog-block, copia antes del cambio)', () => {
    const src = readFileSync(join(import.meta.dirname, 'fixtures/blog-block.tsx'), 'utf8')
    const out = transformData(src, 'BlogBlock')!
    expect(out.prop).toBe('blogPosts')
    expect(out.keys).toEqual(['title', 'excerpt', 'date', 'readTime', 'category', 'image'])
    expect(out.code).toContain('const defaultBlogPosts = [')
    expect(out.code).toContain('export function BlogBlock({ blogPosts = defaultBlogPosts }: { blogPosts?: Array<(typeof defaultBlogPosts)[number]> } = {})')
    expect(out.code).toContain('{blogPosts.map(')
  })
  it('lista con tipo y nombre en MAYÚSCULAS, componente con props en línea', () => {
    const src = `type Row = { name: string; role: string; avatar: string }
const MEMBERS: Row[] = [{ name: "A", role: "x", avatar: "a" }, { name: "B", role: "y", avatar: "b" }]
export function T({ dense = false }: { dense?: boolean }) {
  return <ul>{MEMBERS.map((m) => <li key={m.name}>{m.name}</li>)}</ul>
}`
    const out = transformData(src, 'T')!
    expect(out.prop).toBe('members')
    expect(out.code).toContain('const defaultMembers: Row[] = [')
    expect(out.code).toContain('{ members = defaultMembers, dense = false }: { members?: Row[]; dense?: boolean }')
    expect(out.code).toContain('{members.map(')
  })
  it('la agrega a la interfaz de props del archivo', () => {
    const src = `interface CProps { title?: string }
const posts = [{ title: "a", image: "x" }, { title: "b", image: "y" }]
export function C({ title }: CProps) { return <div>{posts.map((p) => p.title)}</div> }`
    const out = transformData(src, 'C')!
    expect(out.code).toMatch(/interface CProps \{\n {2}posts\?: Array<\(typeof defaultPosts\)\[number\]>/)
    expect(out.code).toContain('{ posts = defaultPosts, title }')
  })
  it('no toca listas usadas fuera del componente, exportadas o sin contenido', () => {
    const shared = `const posts = [{ title: "a", image: "x" }, { title: "b", image: "y" }]
function Other() { return posts.length }
export function C() { return <div>{posts.map((p) => p.title)}</div> }`
    expect(transformData(shared, 'C')).toBeNull()
    expect(transformData(`export const posts = [{ title: "a", image: "x" }, { title: "b", image: "y" }]\nexport function C() { return <div>{posts.length}</div> }`, 'C')).toBeNull()
    expect(transformData(`const v = [{ opacity: 0, y: 1 }, { opacity: 1, y: 0 }]\nexport function C() { return <div>{v.length}</div> }`, 'C')).toBeNull()
  })
})
