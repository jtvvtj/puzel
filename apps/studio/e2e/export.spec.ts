/**
 * E2E: libro → ⌘K → canvas → plantilla → agregar un componente del libro → viewport móvil → exportar ZIP.
 * Valida el ZIP con JSZip: carpeta raíz `<nombre>/` con package.json, src/main.tsx y src/page.tsx
 * (nombres reales que genera packages/exporter/src/project.ts) y que page.tsx importa el componente agregado.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import JSZip from 'jszip'

test('exportar un proyecto del canvas a ZIP', async ({ page }) => {
  /* 1. libro */
  await page.goto('/book')
  await expect(page).toHaveURL(/\/book/)
  // esperar a que el libro termine de montar (el atajo global se registra en un efecto)
  await expect(page.getByText(/\d[\d.]* resultados/)).toBeVisible({ timeout: 60_000 })

  /* 2. ⌘K: buscar un componente y abrir su ficha */
  await page.keyboard.press('ControlOrMeta+k')
  const search = page.getByRole('combobox', { name: 'Buscar piezas y comandos' })
  await expect(search).toBeVisible()
  await search.fill('shadcn button')
  const results = page.getByRole('listbox', { name: 'Resultados' })
  // un componente web (los de React Native, como gluestack, no se pueden agregar al canvas)
  const option = results.getByRole('option').filter({ hasText: /button/i }).filter({ hasText: /shadcn/i }).first()
  await expect(option).toBeVisible()
  await option.click()
  await expect(page).toHaveURL(/\/book\/[^/?#]+\/[^/?#]+/)
  const itemUrl = new URL(page.url())
  const [, , lib, name] = itemUrl.pathname.split('/')
  expect(lib && name).toBeTruthy()

  /* 3. canvas + plantilla (se abre como proyecto nuevo y queda como actual) */
  await page.goto('/canvas')
  const templates = page.getByRole('button', { name: /Plantillas/ })
  await expect(templates).toBeVisible({ timeout: 30_000 })
  await templates.click()
  await page.getByRole('menu', { name: 'Plantillas' }).getByRole('menuitem', { name: /Landing/ }).click()
  await expect(page.getByRole('status', { name: 'Notificaciones' })).toContainText('Plantilla "Landing" abierta como proyecto nuevo')

  /* 4. agregar el componente del libro al proyecto actual ("Abrir en canvas" → /canvas?add=<id>) */
  await page.goto(itemUrl.pathname)
  await page.getByRole('link', { name: /Abrir en canvas/ }).click()
  await expect(page).toHaveURL(/\/canvas/)
  await expect(page.getByRole('status', { name: 'Notificaciones' })).toContainText('1 componente(s) agregado(s) a "Landing"')

  /* 5. viewport móvil (botón de Puck traducido: "Cambiar a {label}") */
  await page.getByTitle('Cambiar a iPhone 15 (390)').click()
  await expect(page.locator('.puzel-canvas')).toHaveAttribute('data-device', 'phone')

  /* 6. exportar ZIP */
  await page.getByTestId('canvas-export').click()
  const dialog = page.getByRole('dialog', { name: 'Exportar', exact: true })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel('Excluir componentes con licencia restringida')).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await dialog.getByTestId('export-download-zip').click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/\.zip$/)
  const path = await download.path()
  const bytes = await readFile(path)
  expect(bytes.byteLength).toBeGreaterThan(0)
  // opcional: guardar el ZIP para compilarlo fuera del test (pnpm i && pnpm build)
  const zipOut = process.env.PUZEL_E2E_ZIP_OUT || process.env.TGH_E2E_ZIP_OUT
  if (zipOut) await writeFile(zipOut, bytes)

  /* 7. contenido del ZIP */
  const zip = await JSZip.loadAsync(bytes)
  const files = Object.keys(zip.files).filter((f) => !zip.files[f]!.dir)
  const root = download.suggestedFilename().replace(/\.zip$/, '')
  expect(files).toContain(`${root}/package.json`)
  expect(files).toContain(`${root}/src/main.tsx`)
  expect(files).toContain(`${root}/src/page.tsx`)
  expect(files).toContain(`${root}/THIRD_PARTY_NOTICES.md`)

  const pkg = JSON.parse(await zip.file(`${root}/package.json`)!.async('string')) as { scripts: Record<string, string>; dependencies: Record<string, string> }
  expect(pkg.scripts.build).toBe('vite build')
  expect(pkg.dependencies.react).toBeTruthy()

  const pageTsx = await zip.file(`${root}/src/page.tsx`)!.async('string')
  expect(pageTsx).toContain('export default function Page()')
  expect(pageTsx).toContain(`@/components/${lib}/${name}/`)
  expect(files.some((f) => f.startsWith(`${root}/src/components/${lib}/${name}/`))).toBe(true)
})
