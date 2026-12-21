/**
 * Accesibilidad (axe-core) de las rutas del Studio, en claro y oscuro.
 * Falla con violaciones `serious` o `critical`. Se excluyen los iframes de preview (contenido de terceros:
 * cada componente del libro trae su propio markup) y el lienzo del canvas.
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

type Ruta = [string, string, (p: import('@playwright/test').Page) => Promise<void>]
const ROUTES: Ruta[] = [
  ['libro', '/book', async (p) => void (await p.getByText(/\d[\d.]* resultados/).waitFor({ timeout: 60_000 }))],
  ['ficha', '/book/shadcn/button', async (p) => void (await p.getByRole('tab', { name: /Vista previa/ }).waitFor({ timeout: 60_000 }))],
  ['canvas', '/canvas', async (p) => void (await p.getByRole('button', { name: /Plantillas/ }).waitFor({ timeout: 60_000 }))],
  ['apps', '/apps', async (p) => void (await p.getByRole('heading', { level: 1 }).waitFor({ timeout: 60_000 }))],
  ['recursos', '/resources', async (p) => void (await p.getByRole('heading', { level: 1 }).waitFor({ timeout: 60_000 }))],
  // con apps o sin ellas (el taller de quien corre la prueba): las dos formas tienen que leerse bien
  ...['/', '/crear?tipo=tienda', '/mi', '/mi/terminar', '/mi/terminar?pestana=opcional', '/mi/terminar?pestana=internet', '/mi/revisar', '/mi/revisar?pestana=reglas', '/mi/revisar?pestana=limpio', '/mi/revisar?pestana=fuentes', '/mi/mapa', '/mi/mapa-app', '/hechas', '/conectar', '/computador', '/ajustes'].map((r): Ruta => [r, r, async (p) => {
    await p.getByRole('heading', { level: 1 }).waitFor({ timeout: 60_000 })
    await expect(p.locator('#marco [role=status]').filter({ hasText: /…$/ })).toHaveCount(0, { timeout: 60_000 })
  }]),
]

for (const scheme of ['light', 'dark'] as const)
  for (const [name, path, ready] of ROUTES)
    test(`a11y ${name} (${scheme === 'light' ? 'claro' : 'oscuro'})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto(path)
      await ready(page)
      await page.waitForTimeout(1500)
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('iframe').analyze()
      const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      const resumen = bad.map((v) => `${v.impact} ${v.id} (${v.nodes.length}): ${v.help} → ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.html.slice(0, 140)}`).join(' | ')}`)
      expect(resumen, resumen.join('\n')).toEqual([])
    })
