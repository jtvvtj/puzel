/**
 * E2E: canvas libre (modo por defecto). Agregar textos, imagen subida, botón y un componente del libro; mover;
 * «Ordenar»; «Convertir en página» → modo estructura con el código de las primitivas libres; y volver al modo libre.
 */
import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const IMG = fileURLToPath(new URL('../public/thumbs/tailark/dusk-hero-section-9.webp', import.meta.url))

test('canvas libre: armar, ordenar y convertir en página', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await page.goto('/canvas')
  await expect(page.locator('[data-free-editor]')).toBeVisible({ timeout: 60_000 })

  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Subir una imagen' }).click()])
  await chooser.setFiles(IMG)
  await expect(page.locator('[data-el][data-type="image"] img')).toBeVisible()
  await page.getByRole('button', { name: 'Título', exact: true }).click()
  await page.getByRole('button', { name: 'Botón', exact: true }).click()
  await page.getByLabel('Buscar componentes del libro').fill('shadcn button')
  await page.getByRole('button', { name: /^Agregar / }).first().click()
  await expect(page.locator('[data-el]')).toHaveCount(4)

  // mover el botón con el mouse
  const btn = page.locator('[data-el][data-type="button"]')
  const before = await btn.boundingBox()
  // se arrastra desde el centro del botón (donde lo toma hover) 80 px a la derecha y 60 hacia arriba
  const cx = before!.x + before!.width / 2
  const cy = before!.y + before!.height / 2
  await page.mouse.move(cx, cy)
  await page.mouse.down()
  await page.mouse.move(cx + 80, cy - 60, { steps: 6 })
  await page.mouse.up()
  expect((await btn.boundingBox())!.x).toBeGreaterThan(before!.x + 40)

  // deshacer y rehacer con teclado
  await page.keyboard.press('Control+z')
  await expect.poll(async () => Math.round((await btn.boundingBox())!.x)).toBe(Math.round(before!.x))
  await page.keyboard.press('Control+Shift+z')

  await page.getByTestId('free-tidy').click()
  await page.getByTestId('free-convert').click()
  await page.getByTestId('free-convert-ok').click()
  await expect(page.locator('[data-mode="structure"]')).toBeVisible()
  await expect(page.getByRole('status', { name: 'Notificaciones' })).toContainText('quedó como página')

  await page.getByRole('button', { name: /Código/ }).first().click()
  const code = page.locator('dialog[open]')
  await expect(code).toContainText('fontSize: "48px"')
  await expect(code).toContainText('data:image/webp')
  await page.keyboard.press('Escape')

  await page.getByTestId('to-free').click()
  await expect(page.locator('[data-free-editor]')).toBeVisible()
  await expect(page.locator('[data-el]')).toHaveCount(4)
})
