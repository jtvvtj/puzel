import { describe, expect, it } from 'vitest'
import type { ManifestEntry, ManifestLike } from '@puzel/exporter'
import { creditsMd, originHeader, pieceOfPath, withOrigin } from '../src/credits'

const item = (id: string, licenseKind: 'permissive' | 'restricted' = 'permissive') =>
  ({
    id,
    library: id.split('/')[0]!,
    name: id.split('/')[1]!,
    title: id.split('/')[1]!.replace(/^./, (c) => c.toUpperCase()),
    source: { url: `https://ejemplo.dev/${id}`, repo: 'https://github.com/ejemplo/ui', license: licenseKind === 'restricted' ? 'MIT+Commons-Clause' : 'MIT', licenseKind, author: 'Ana Autora' },
  }) as unknown as ManifestEntry

const manifest = {
  items: [item('acme/button'), item('acme/card'), item('fx/aurora', 'restricted')],
  libraries: [
    { library: 'acme', title: 'Acme UI', url: 'https://acme.dev', repo: 'https://github.com/acme/ui', license: 'MIT', licenseKind: 'permissive', items: [] },
    { library: 'fx', title: 'FX', url: 'https://fx.dev', license: 'MIT+Commons-Clause', licenseKind: 'restricted', items: [] },
  ],
} as unknown as ManifestLike

describe('créditos', () => {
  it('cabecera de origen según el tipo de archivo', () => {
    const h = originHeader('a.tsx', item('acme/button'), manifest.libraries[0])!
    expect(h).toMatch(/^\/\*\n \* Origen: Acme UI — Button · Ana Autora/)
    expect(h).toContain('Licencia: MIT')
    expect(h).toContain('Fuente: https://ejemplo.dev/acme/button')
    expect(originHeader('a.css', item('acme/button'), undefined)).toMatch(/^\/\*/)
    expect(originHeader('a.json', item('acme/button'), undefined)).toBeNull()
  })
  it('no duplica la cabecera y respeta "use client"', () => {
    const once = withOrigin('b.tsx', '"use client"\nexport const B = 1\n', item('acme/button'), undefined)
    expect(once.startsWith('"use client"\n/*')).toBe(true)
    expect(withOrigin('b.tsx', once, item('acme/button'), undefined)).toBe(once)
  })
  it('ubica la pieza por la ruta', () => {
    expect(pieceOfPath('src/components/acme/button/button.tsx')).toBe('acme/button')
    expect(pieceOfPath('components/acme/card/x/y.ts')).toBe('acme/card')
    expect(pieceOfPath('src/lib/utils.ts')).toBeNull()
  })
  it('CREDITS.md agrupa por librería, con fecha, licencia y aviso de restringidas', () => {
    const md = creditsMd(
      [
        { id: 'acme/card', addedAt: '2026-12-14' },
        { id: 'acme/button', addedAt: '2026-12-13' },
        { id: 'fx/aurora', addedAt: '2026-12-14' },
        { id: 'no/existe', addedAt: '2026-12-14' },
      ],
      manifest,
      (lib) => (lib === 'acme' ? 'MIT License\nCopyright (c) Acme' : null),
    )
    expect(md).toContain('## Acme UI')
    expect(md).toContain('- Repositorio: https://github.com/acme/ui')
    expect(md.indexOf('`acme/button`')).toBeLessThan(md.indexOf('`acme/card`'))
    expect(md).toContain('| Ana Autora | MIT | https://ejemplo.dev/acme/button | 2026-12-13 |')
    expect(md).toContain('Copyright (c) Acme')
    expect(md).toMatch(/Licencia restringida[\s\S]*`fx\/aurora`/)
    expect(md).toContain('_No se encontró el texto de la licencia')
    expect(md).not.toContain('no/existe')
  })
})
