import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { demoWithFields, transformFields } from '../scripts/importers/fields-from-fixed'

const wrap = (body: string, props = '  /** Título */\n  title?: string\n') => `export interface CProps {
${props}  /** Clase CSS */
  className?: string
}

export function C({ title = "T", className }: CProps) {
  return (
    <div className={className}>
${body}
    </div>
  )
}
`

describe('campos desde contenido fijo', () => {
  it('tarjeta de blog real (hyperui/blog-cards-7, copia del repo antes del cambio)', () => {
    const src = readFileSync(join(import.meta.dirname, 'fixtures/blog-cards-7.tsx'), 'utf8')
    const out = transformFields(src, 'BlogCards7', ['title', 'description'])!
    expect(out.added.map((a) => a.name)).toEqual(['image', 'date', 'href'])
    expect(out.code).toContain('src={image}')
    expect(out.code).toContain('>{date}</time>')
    expect(out.code).toContain('<a href={href}>')
    expect(out.code).toContain('date = "10th Oct 2022", href = "#", className }')
    expect(out.code).toMatch(/\/\*\* Fecha \*\/\n {2}date\?: string\n/)
  })
  it('autor «by X», tiempo de lectura, chip e imagen de fondo', () => {
    const out = transformFields(
      wrap(`<div style={{ backgroundImage: "url('https://x.dev/a.jpg')", backgroundSize: "cover" }} />
<span className="px-2 rounded-full">Label</span>
<span className="text-sm">by Leroy Jenkins</span>
<span className="text-xs">3 min read</span>`),
      'C',
      ['title'],
    )!
    expect(Object.fromEntries(out.added.map((a) => [a.name, a.default]))).toEqual({ image: 'https://x.dev/a.jpg', label: 'Label', author: 'Leroy Jenkins', readTime: '3 min read' })
    expect(out.code).toContain("backgroundImage: `url('${image}')`")
    expect(out.code).toContain('>{author}</span>')
  })
  it('testimonio: avatar, nombre y cargo', () => {
    const out = transformFields(
      wrap(`<img src="https://x.dev/p.jpg" className="size-10 rounded-full" />
<p className="font-medium">Dana Whitfield</p>
<p className="text-sm">Head of Support, Loopline</p>`),
      'C',
      ['title'],
    )!
    expect(out.added.map((a) => a.name)).toEqual(['avatar', 'author', 'role'])
  })
  it('un campo repetido (3 planes, 4 personas) no se convierte', () => {
    const out = transformFields(wrap(`<span>$19</span><span>$49</span><span>$99</span><a href="#">Ver</a>`), 'C', ['title'])!
    expect(out.added.map((a) => a.name)).toEqual(['href'])
    expect(out.code).toContain('<span>$19</span>')
  })
  it('varias personas (equipo, testimonios) no dan autor ni cargo; «UI DEVELOPER» es cargo, no nombre', () => {
    const two = `<img src="https://x.dev/a.jpg" className="size-10 rounded-full" />
<span className="font-medium">Holden Caulfield</span><span className="text-sm">UI DEVELOPER</span>
<img src="https://x.dev/b.jpg" className="size-10 rounded-full" />
<span className="font-medium">Alper Kamu</span><span className="text-sm">DESIGNER</span>`
    expect(transformFields(wrap(two), 'C', ['title'])).toBeNull()
  })
  it('un cargo no es un email ni una hora; un chip no es un botón ni «Most popular»', () => {
    const out = transformFields(
      wrap(`<img src="https://x.dev/p.jpg" className="size-8 rounded-full" />
<span className="font-medium">Eric Frusciante</span><span>eric@x.com</span>
<span className="rounded-full">Order Now</span><span className="rounded-full">Most popular</span>`),
      'C',
      ['title'],
    )!
    expect(out.added.map((a) => a.name)).toEqual(['avatar', 'author'])
  })
  it('no repite props existentes ni toca archivos con otra forma', () => {
    expect(transformFields(wrap('<a href="#">x</a>'), 'C', ['href'])).toBeNull()
    expect(transformFields('export const C = () => <img src="https://x.dev/a.jpg" />', 'C', [])).toBeNull()
  })
  it('la demo recibe los valores en español', () => {
    expect(demoWithFields('return <C description="x" />', 'C', [{ name: 'date', default: 'a' }, { name: 'image', default: 'b' }])).toBe('return <C description="x" date="12 de marzo de 2026" />')
  })
})
