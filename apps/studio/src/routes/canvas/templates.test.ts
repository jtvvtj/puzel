import { describe, expect, it } from 'vitest'
import { generatePage, PRIMITIVES_BY_NAME, safeIconName, safeUrl, type PuckData } from '@puzel/exporter'
import { TEMPLATES, type TemplateNode } from './templates'

const walk = (nodes: TemplateNode[], fn: (n: TemplateNode) => void) => {
  for (const n of nodes) {
    fn(n)
    const def = PRIMITIVES_BY_NAME.get(n.type)!
    for (const [k, f] of Object.entries(def.fields)) if (f.type === 'slot') walk((n.props[k] as TemplateNode[]) ?? [], fn)
  }
}

describe('plantillas del canvas', () => {
  it('hay landing, dashboard, login y perfil móvil', () => {
    expect(TEMPLATES.map((t) => t.id)).toEqual(['landing', 'dashboard', 'login', 'mobile-profile'])
  })

  for (const t of TEMPLATES) {
    describe(t.name, () => {
      it('solo usa primitivas con props válidas', () => {
        walk(t.build().content, (n) => {
          const def = PRIMITIVES_BY_NAME.get(n.type)
          expect(def, n.type).toBeDefined()
          for (const [k, f] of Object.entries(def!.fields)) {
            const v = n.props[k]
            expect([n.type, k, k in n.props]).toEqual([n.type, k, true])
            if (f.type === 'select' || f.type === 'radio') expect([n.type, k, f.options.some((o) => o.value === v)]).toEqual([n.type, k, true])
            if (f.type === 'icon' && v) expect(safeIconName(v, '')).toBe(v)
          }
          if (n.type === 'Image') expect(safeUrl(n.props.src, 'src')).toBe(n.props.src)
        })
      })

      it('ids únicos y distintos en cada build', () => {
        const ids = (nodes: TemplateNode[]) => {
          const out: string[] = []
          walk(nodes, (n) => out.push(String(n.props.id)))
          return out
        }
        const a = ids(t.build().content)
        const b = ids(t.build().content)
        expect(new Set(a).size).toBe(a.length)
        expect(a.some((id) => b.includes(id))).toBe(false)
      })

      it('genera page.tsx sin avisos', async () => {
        const r = await generatePage(t.build() as unknown as PuckData, { items: [], libraries: [] })
        expect(r.warnings).toEqual([])
        expect(r.code).toContain('export default function Page()')
      })
    })
  }
})
