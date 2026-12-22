/**
 * E2E: la ayuda del canvas. El video avanza y se puede saltar de capítulo, el tour recorre todas sus paradas
 * sobre la pantalla real (sin quedar ninguna fuera de la vista) y los menús del header no quedan recortados.
 */
import { expect, test } from '@playwright/test'

test('ayuda del canvas: video, tour y menús del header', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/canvas')
  const help = page.getByTestId('canvas-help')
  await expect(help).toBeVisible({ timeout: 60_000 })

  // menú de plantillas: se ve completo (la cabecera no lo recorta)
  await page.getByRole('button', { name: /Plantillas/ }).click()
  const landing = page.getByRole('menuitem', { name: /Landing/ }).or(page.getByRole('button', { name: /Landing/ }))
  await expect(landing.first()).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')

  // video: corre solo y la lista de capítulos permite saltar
  await help.click()
  const slider = page.getByRole('slider', { name: 'Línea de tiempo' })
  await expect(slider).toBeVisible()
  const t0 = Number(await slider.getAttribute('aria-valuenow'))
  await page.waitForTimeout(2200)
  expect(Number(await slider.getAttribute('aria-valuenow'))).toBeGreaterThan(t0)
  await page.getByRole('navigation', { name: 'Capítulos' }).getByRole('button', { name: /Llévala a código/ }).click()
  await expect(page.getByRole('navigation', { name: 'Capítulos' }).getByRole('button', { name: /Llévala a código/ })).toHaveAttribute('aria-current', 'step')

  // tour: todas las paradas encuentran su zona en pantalla
  await page.getByRole('tab', { name: /Tour en tu pantalla/ }).click()
  await page.getByRole('button', { name: /Empezar el tour/ }).click()
  // las paradas dependen del modo abierto (libre por defecto): se recorren hasta que el tour termina
  const title = page.locator('#puzel-tour-title')
  // el tour se monta tras la animación de salida del centro de ayuda: esperar a la primera parada
  await expect(title).toBeVisible()
  let steps = 0
  while ((await title.count()) && steps < 20) {
    await expect(page.getByText('no está visible ahora')).toHaveCount(0)
    await page.keyboard.press('ArrowRight')
    steps++
  }
  expect(steps).toBeGreaterThanOrEqual(6)
  await expect(title).toHaveCount(0)
})
