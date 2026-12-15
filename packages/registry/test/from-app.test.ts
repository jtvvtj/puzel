import { describe, expect, it } from 'vitest'
import { categorize, importsOf, judge } from '../scripts/importers/from-app'

const installed = new Set(['lucide-react', 'motion', 'clsx'])
const shadcn = new Set(['button', 'card'])
const j = (code: string) => judge(code, 'src/components/x.tsx', installed, shadcn)

describe('piezas desde apps', () => {
  it('portable: React, npm instalados, cn y primitivas de shadcn (reescritas a @reg)', () => {
    const v = j(`import { cn } from "@/lib/utils"\nimport { Button } from "@/components/ui/button"\nimport { X } from "lucide-react"\nexport function A() { return <Button /> }`)
    expect(v.ok).toBe(true)
    expect(v.deps).toEqual(['lucide-react'])
    expect(v.registryDeps).toEqual(['shadcn/button'])
    expect(v.code).toContain('"@reg/lib/utils"')
    expect(v.code).toContain('"@reg/shadcn/button/button"')
  })
  it('no portable: código de la app, Next.js, traducciones, red, paquetes que no están', () => {
    expect(j(`import { useStore } from "@/store"\nexport function A() {}`).reason).toMatch(/código de la app/)
    expect(j(`import Link from "next/link"\nexport function A() {}`).reason).toMatch(/Next\.js/)
    expect(j(`export function A() { const { t } = useTranslation() }`).reason).toMatch(/traducciones/)
    expect(j(`export function A() { fetch("/api") }`).reason).toMatch(/red/)
    expect(j(`import x from "lodash"\nexport function A() {}`).reason).toMatch(/no instalado/)
    expect(j(`import { Dialog } from "@/components/ui/dialog"\nexport function A() {}`).reason).toMatch(/primitiva/)
  })
  it('no confunde texto de JSX o comentarios con imports', () => {
    expect(importsOf(`<p>import "algo raro" desde acá</p>`)).toEqual([])
    expect(j(`/** separa "x" from "the read failed" */\nexport function A() {}`).ok).toBe(false)
  })
  it('categoriza por ruta y nombre', () => {
    expect(categorize('src/components/pricing/PlanCard.tsx')).toBe('pricing')
    expect(categorize('src/components/auth/LoginForm.tsx')).toBe('auth')
    expect(categorize('src/components/Foo.tsx')).toBe('misc')
  })
})

describe('seguridad del importer', async () => {
  const { mkdtempSync, writeFileSync, symlinkSync, mkdirSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { componentFiles, isRegularInside } = await import('../scripts/importers/from-app')
  it('no sigue enlaces simbólicos (LICENSE ni componentes que apunten fuera del repo)', () => {
    const root = mkdtempSync(join(tmpdir(), 'from-app-'))
    const fuera = mkdtempSync(join(tmpdir(), 'secreto-'))
    writeFileSync(join(fuera, 'clave'), 'secreto')
    symlinkSync(join(fuera, 'clave'), join(root, 'LICENSE'))
    mkdirSync(join(root, 'src/components'), { recursive: true })
    writeFileSync(join(root, 'src/components/Ok.tsx'), 'export function Ok() {}')
    symlinkSync(join(fuera, 'clave'), join(root, 'src/components/Malo.tsx'))
    expect(isRegularInside(join(root, 'LICENSE'), root)).toBe(false)
    expect(isRegularInside(join(root, 'src/components/Ok.tsx'), root)).toBe(true)
    expect(componentFiles(root)).toEqual(['src/components/Ok.tsx'])
  })
})
