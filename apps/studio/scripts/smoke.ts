/**
 * Smoke test del registry: monta cada componente en preview.html con Chromium headless,
 * detecta errores (consola/excepciones/boundary), captura thumbnail y actualiza item.json → status ok|broken.
 *
 *   pnpm smoke                       # todos (levanta vite dev en :5199)
 *   pnpm smoke -- --lib magicui      # solo una librería (se puede repetir --lib)
 *   pnpm smoke -- --only untested    # solo los no probados
 *   pnpm smoke -- --id magicui/x     # uno
 *   pnpm smoke -- --url http://localhost:5173   # usar un servidor ya levantado
 *   --no-write  no modifica item.json · --concurrency 6
 */
import { chromium, type Browser } from '@playwright/test'
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const studio = join(here, '..')
const reg = join(studio, '..', '..', 'packages', 'registry')
const argv = process.argv.slice(2)
const all = (k: string) => argv.flatMap((a, i) => (a === k && argv[i + 1] ? [argv[i + 1]!] : []))
const one = (k: string) => all(k)[0]
const write = !argv.includes('--no-write')
const concurrency = Number(one('--concurrency') ?? 6)

type Entry = { id: string; dir: string; status: string; library: string; preview: { height: number } }
const manifest = JSON.parse(readFileSync(join(reg, 'dist', 'manifest.json'), 'utf8')) as { items: Entry[] }
let list = manifest.items
const libs = all('--lib')
if (libs.length) list = list.filter((i) => libs.includes(i.library))
const ids = all('--id')
if (ids.length) list = list.filter((i) => ids.includes(i.id))
const only = one('--only')
if (only) list = list.filter((i) => i.status === only)

// errores de consola que no indican un componente roto
const IGNORE = [/Download the React DevTools/, /\[vite\]/, /favicon/, /THREE\.WebGLRenderer: A WebGL context could not be created/, /WebGL/i, /GPU stall/, /ResizeObserver loop/]

async function startServer(): Promise<{ url: string; proc?: ChildProcess }> {
  const given = one('--url')
  if (given) return { url: given.replace(/\/$/, '') }
  const port = 5199
  const proc = spawn('npx', ['vite', '--port', String(port), '--strictPort'], { cwd: studio, stdio: 'pipe', env: { ...process.env } })
  await new Promise<void>((res, rej) => {
    const t = setTimeout(() => rej(new Error('vite no levantó en 60s')), 60000)
    proc.stdout!.on('data', (d) => /Local:/.test(String(d)) && (clearTimeout(t), res()))
    proc.on('exit', (c) => rej(new Error('vite salió ' + c)))
  })
  return { url: `http://localhost:${port}`, proc }
}

async function test(browser: Browser, url: string, item: Entry) {
  const ctx = await browser.newContext({ viewport: { width: 640, height: Math.min(Math.max(item.preview.height, 320), 640) }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && !IGNORE.some((r) => r.test(m.text())) && errors.push(m.text().slice(0, 300)))
  page.on('pageerror', (e) => !IGNORE.some((r) => r.test(e.message)) && errors.push(e.message.slice(0, 300)))
  try {
    await page.addInitScript(() => {
      ;(window as unknown as { __tgh: string[] }).__tgh = []
      const orig = window.parent.postMessage.bind(window.parent)
      // en top-level parent === window, así que interceptamos los mensajes que el runtime emitiría
      window.addEventListener('message', (e) => (window as unknown as { __tgh: unknown[] }).__tgh.push(e.data))
      void orig
    })
    await page.goto(`${url}/preview.html?id=${encodeURIComponent(item.id)}&mode=demo&theme=light`, { waitUntil: 'load', timeout: 45000 })
    // listo cuando desaparece "cargando…" o aparece el boundary de error
    await page.waitForFunction(() => !document.body.innerText.includes('cargando…'), null, { timeout: 30000 })
    await page.waitForTimeout(1200) // dejar correr animaciones
    const boundary = await page.locator('text=Error al renderizar').count()
    const notFound = await page.locator('text=Componente no encontrado').count()
    if (boundary) errors.push('ErrorBoundary: ' + (await page.locator('pre').first().innerText()).slice(0, 300))
    if (notFound) errors.push('no está en el manifest')
    const out = join(studio, 'public', 'thumbs', item.library)
    mkdirSync(out, { recursive: true })
    await page.screenshot({ path: join(out, `${item.id.split('/')[1]}.png`), type: 'png' })
  } catch (e) {
    errors.push(String((e as Error).message).split('\n')[0]!.slice(0, 300))
  } finally {
    await ctx.close()
  }
  return errors
}

const { url, proc } = await startServer()
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const results: { id: string; errors: string[] }[] = []
let idx = 0
async function worker() {
  while (idx < list.length) {
    const item = list[idx++]!
    const errors = await test(browser, url, item)
    results.push({ id: item.id, errors })
    process.stdout.write(errors.length ? `✖ ${item.id}: ${errors[0]}\n` : `✔ ${item.id}\n`)
    if (write) {
      const p = join(reg, item.dir, 'item.json')
      const json = JSON.parse(readFileSync(p, 'utf8'))
      json.status = errors.length ? 'broken' : 'ok'
      if (errors.length) json.smokeError = errors[0]
      else delete json.smokeError
      writeFileSync(p, JSON.stringify(json, null, 2) + '\n')
    }
  }
}
await Promise.all(Array.from({ length: Math.min(concurrency, list.length) }, worker))
await browser.close()
proc?.kill()
const broken = results.filter((r) => r.errors.length)
console.log(`\n${results.length - broken.length}/${results.length} OK · ${broken.length} rotos`)
writeFileSync(join(studio, 'smoke-report.json'), JSON.stringify(broken, null, 2))
process.exit(0)
