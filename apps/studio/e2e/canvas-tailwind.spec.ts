/**
 * E2E: clases de Tailwind escritas a mano en un bloque JSX personalizado se aplican dentro del iframe
 * del canvas (las genera @tailwindcss/browser; no existen en el CSS compilado del Studio).
 */
import { Buffer } from 'node:buffer'
import { expect, test } from '@playwright/test'

// color y padding al azar: la clase no puede existir en ningún archivo que el plugin de Tailwind escanee
const rgb = [0, 0, 0].map(() => 16 + Math.floor(Math.random() * 224))
const HEX = rgb.map((n) => n.toString(16).padStart(2, '0')).join('')
const PAD = 11 + Math.floor(Math.random() * 20)
const CODE = `export default function Prueba() {
  return (
    <div data-testid="tw-runtime" className="bg-[#${HEX}] p-[${PAD}px]">
      Clases arbitrarias
    </div>
  )
}
`

test('el canvas aplica clases arbitrarias de un bloque JSX personalizado', async ({ page }) => {
  await page.goto('/canvas')
  await expect(page.getByRole('button', { name: /Plantillas/ })).toBeVisible({ timeout: 60_000 })

  // importar un proyecto con un bloque CustomJSX (el import pide confirmar que se ejecutará código)
  page.once('dialog', (d) => void d.accept())
  const project = { name: 'Tailwind en vivo', data: { root: { props: {} }, content: [{ type: 'CustomJSX', props: { id: 'tw1', componentName: 'Prueba', code: CODE } }] } }
  await page.locator('input[type="file"][accept*="json"]').setInputFiles({ name: 'tw.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)) })
  await expect(page.getByRole('status', { name: 'Notificaciones' })).toContainText('Importado como proyecto nuevo')

  const frame = page.locator('iframe').first().contentFrame()
  const block = frame.getByTestId('tw-runtime')
  await expect(block).toBeVisible({ timeout: 30_000 })
  // solo coinciden si Tailwind generó las clases en el iframe
  await expect.poll(async () => block.evaluate((el) => getComputedStyle(el).backgroundColor), { timeout: 30_000 }).toBe(`rgb(${rgb.join(', ')})`)
  await expect.poll(async () => block.evaluate((el) => getComputedStyle(el).paddingTop)).toBe(`${PAD}px`)
})
