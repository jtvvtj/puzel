/**
 * E2E: invitación «Más librerías para descargar». El servidor local se simula (sin red ni descargas reales):
 * con piezas por bajar aparece la franja en el libro, el diálogo muestra cada librería con su licencia y, al
 * descargar, el progreso del trabajo del servidor hasta el «Listo».
 */
import { expect, test } from '@playwright/test'

const lib = (library: string, title: string, missing: number) => ({
  library,
  title,
  url: `https://${library}.example`,
  license: 'MIT + Commons Clause',
  tagline: `Efectos de ${title}`,
  highlights: ['Fondos animados', 'Texto animado'],
  showcase: 'about:blank',
  total: 10,
  missing,
})

test('invitación a descargar librerías: franja, diálogo y progreso', async ({ page }) => {
  let missing = 3
  let job: unknown = null
  await page.route('**/__puzel/libs', (r) => r.fulfill({ json: [lib('fx', 'FX UI', missing), lib('motionx', 'Motion X', 0)] }))
  await page.route('**/__puzel/libs/job', (r) => r.fulfill({ json: job }))
  await page.route('**/__puzel/libs/fx/fetch?thumbs=1', async (r) => {
    expect(r.request().method()).toBe('POST')
    expect(r.request().headers()['x-puzel-action']).toBe('fetch-lib')
    job = { lib: 'fx', running: true, ok: null, events: [{ phase: 'fetch', type: 'start', message: 'FX UI: descargando 3 piezas…', total: 3 }] }
    setTimeout(() => {
      missing = 0
      job = { lib: 'fx', running: false, ok: true, events: [{ phase: 'end', type: 'done', message: 'Listo.', fetched: 3, ids: [] }] }
    }, 1500)
    await r.fulfill({ status: 202, json: job })
  })

  await page.goto('/book')
  const banner = page.getByTestId('more-libraries')
  await expect(banner).toBeVisible({ timeout: 60_000 })
  await expect(banner).toContainText('FX UI: 3 piezas')
  await banner.getByRole('button', { name: 'Ver y descargar' }).click()

  const dialog = page.getByRole('dialog', { name: 'Más librerías para descargar' })
  const fx = dialog.locator('[data-lib-card="fx"]')
  await expect(fx).toContainText('Licencia MIT + Commons Clause')
  await expect(dialog.locator('[data-lib-card="motionx"]')).toContainText('descargada')
  await fx.getByRole('button', { name: 'Descargar librería (3)' }).click()
  await expect(fx.getByRole('status')).toContainText('descargando')
  await expect(fx.getByRole('status')).toContainText('Listo: 3 piezas nuevas', { timeout: 15_000 })
  await expect(fx).toContainText('descargada')
})
