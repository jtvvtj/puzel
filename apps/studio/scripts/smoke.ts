/**
 * Smoke test del registry: monta cada componente en preview.html con Chromium headless,
 * detecta errores (consola/excepciones/boundary), captura thumbnail y actualiza item.json → status ok|broken.
 *
 *   pnpm smoke                       # todos (levanta vite dev en :5199)
 *   pnpm smoke -- --lib magicui      # solo una librería (se puede repetir --lib)
 *   pnpm smoke -- --only untested    # solo los no probados
 *   pnpm smoke -- --id magicui/x     # uno
 *   pnpm smoke -- --url http://localhost:5173   # usar un servidor ya levantado
 *   pnpm smoke -- --ids-file lista.txt   # ids (lib/nombre), uno por línea
 *   --no-write  no modifica item.json · --concurrency 6
 * Si la miniatura sale en blanco (componente que aparece con animación, al pasar el cursor o al hacer scroll),
 * se espera más, se pasa el cursor por el centro y se vuelve a capturar.
 */
import { chromium, type Browser } from '@playwright/test'
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, statfsSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const studio = join(here, '..')
const reg = join(studio, '..', '..', 'packages', 'registry')
const argv = process.argv.slice(2)
const all = (k: string) => argv.flatMap((a, i) => (a === k && argv[i + 1] ? [argv[i + 1]!] : []))
const one = (k: string) => all(k)[0]
const write = !argv.includes('--no-write')
const concurrency = Number(one('--concurrency') ?? 3)

// Guardia de disco: en WSL el disco virtual vive en C: y crece con cada escritura.
// Si C: (o / fuera de WSL) tiene menos de PUZEL_MIN_FREE_GB libres, no corremos.
const MIN_FREE_GB = Number(process.env.PUZEL_MIN_FREE_GB ?? process.env.TGH_MIN_FREE_GB ?? 6)
for (const mount of ['/mnt/c', '/']) {
  try {
    const s = statfsSync(mount)
    const freeGb = (s.bavail * s.bsize) / 1024 ** 3
    if (freeGb < MIN_FREE_GB) {
      console.error(`✖ Disco casi lleno en ${mount}: ${freeGb.toFixed(1)} GB libres (< ${MIN_FREE_GB} GB). Smoke cancelado.`)
      process.exit(2)
    }
    break
  } catch {
    // ese punto de montaje no existe: probar el siguiente
  }
}

type Entry = { id: string; dir: string; status: string; library: string; preview: { height: number } }
const manifest = JSON.parse(readFileSync(join(reg, 'dist', 'manifest.json'), 'utf8')) as { items: Entry[] }
let list = manifest.items
const libs = all('--lib')
if (libs.length) list = list.filter((i) => libs.includes(i.library))
const idsFile = one('--ids-file')
const ids = [...all('--id'), ...(idsFile ? readFileSync(idsFile, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean) : [])]
if (ids.length) list = list.filter((i) => ids.includes(i.id))
const only = one('--only')
if (only) list = list.filter((i) => i.status === only)

// errores de consola que no indican un componente roto
// Avisos de React en desarrollo y recursos externos (imágenes/fuentes de CDNs): no impiden el render.
// Siguen siendo "rotos" las excepciones, el ErrorBoundary y los fallos al cargar el módulo.
const NON_FATAL = [
  /cannot be a descendant of|cannot contain a nested|cannot appear as a child of|cannot be a child of/,
  /An empty string \(""\) was passed to the %s attribute/,
  /Invalid DOM property/,
  /Encountered two children with the same key/,
  /Each child in a list should have a unique "key"/,
  /React does not recognize the .* prop/,
  /for a non-boolean attribute/,
  /Unknown event handler property/,
  /Failed to load resource: net::ERR_(NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|CONNECTION|BLOCKED|CERT)/,
  /Failed to load resource: the server responded with a status of (403|404)/,
]
const IGNORE = [...NON_FATAL, /Download the React DevTools/, /\[vite\]/, /favicon/, /THREE\.WebGLRenderer: A WebGL context could not be created/, /WebGL/i, /GPU stall/, /ResizeObserver loop/]

const TRANSIENT = /Invalid hook call|Outdated Optimize Dep|Failed to fetch dynamically imported module|error loading dynamically imported module/

async function startServer(): Promise<{ url: string; proc?: ChildProcess }> {
  const given = one('--url')
  if (given) return { url: given.replace(/\/$/, '') }
  // puerto libre aleatorio (varios agentes pueden correr smoke en paralelo)
  const port = 5200 + Math.floor(Math.random() * 700)
  const proc = spawn('npx', ['vite', '--port', String(port)], { cwd: studio, stdio: 'pipe', env: { ...process.env } })
  const url = await new Promise<string>((res, rej) => {
    const t = setTimeout(() => rej(new Error('vite no levantó en 90s')), 90000)
    let buf = ''
    proc.stdout!.on('data', (d) => {
      buf += String(d).replace(/\x1b\[[0-9;]*m/g, '')
      const m = buf.match(/Local:\s+(http:\/\/localhost:\d+)/)
      if (m) clearTimeout(t), res(m[1]!)
    })
    proc.on('exit', (c) => rej(new Error('vite salió ' + c)))
  })
  return { url, proc }
}

/** Piezas que no muestran nada en la foto: se listan para mirarlas; no es un error por sí solo. */
const blancas: string[] = []
async function test(browser: Browser, url: string, item: Entry) {
  const ctx = await browser.newContext({ viewport: { width: 640, height: Math.min(Math.max(item.preview.height, 320), 640) }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const errors: string[] = []
  // console.error('%o', err): reemplaza los %s/%o con los argumentos reales para ver el error de verdad
  const pending: Promise<void>[] = []
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    pending.push(
      (async () => {
        let text = m.text()
        if (/%[sodif]/.test(text)) {
          const args = await Promise.all(m.args().slice(1).map((a) => a.evaluate((v: unknown) => (v instanceof Error ? `${v.name}: ${v.message}` : typeof v === 'object' ? JSON.stringify(v)?.slice(0, 200) : String(v))).catch(() => '?')))
          let i = 0
          text = text.replace(/%[sodif]/g, () => String(args[i++] ?? ''))
        }
        if (!IGNORE.some((r) => r.test(text)) && !IGNORE.some((r) => r.test(m.text()))) errors.push(text.slice(0, 300))
      })(),
    )
  })
  page.on('pageerror', (e) => !IGNORE.some((r) => r.test(e.message)) && errors.push(e.message.slice(0, 300)))
  try {
    await page.addInitScript(() => {
      ;(window as unknown as { __puzel: string[] }).__puzel = []
      const orig = window.parent.postMessage.bind(window.parent)
      // en top-level parent === window, así que interceptamos los mensajes que el runtime emitiría
      window.addEventListener('message', (e) => (window as unknown as { __puzel: unknown[] }).__puzel.push(e.data))
      void orig
    })
    await page.goto(`${url}/preview.html?id=${encodeURIComponent(item.id)}&mode=demo&theme=light`, { waitUntil: 'load', timeout: 45000 })
    // listo cuando desaparece "cargando…" o aparece el boundary de error
    await page.waitForFunction(() => !document.body.innerText.includes('cargando…'), null, { timeout: 30000 })
    await page.waitForTimeout(1200) // dejar correr animaciones
    const seCayo = async () => {
      if (!(await page.getByText('Error al renderizar').count())) return
      const que = await page.locator('pre').first().innerText({ timeout: 2000 }).catch(() => '')
      if (!errors.some((e) => e.startsWith('ErrorBoundary'))) errors.push(`ErrorBoundary: ${que}`.slice(0, 300))
    }
    await seCayo()
    const notFound = await page.locator('text=Componente no encontrado').count()
    if (notFound) errors.push('no está en el manifest')
    const out = join(studio, 'public', 'thumbs', item.library)
    mkdirSync(out, { recursive: true })
    // miniatura en WebP (~30 % de un PNG): se codifica con el propio Chromium, sin dependencias nativas
    const name = item.id.split('/')[1]
    // miniatura: si sale en blanco, más tiempo y el cursor encima (hover/whileInView), hasta 3 intentos
    let webp = ''
    let blanca = false
    for (let attempt = 0; attempt < 3; attempt++) {
      const png = await page.screenshot({ type: 'png' })
      const shot = await page.evaluate(async (b64) => {
        const img = new Image()
        img.src = `data:image/png;base64,${b64}`
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.naturalWidth
        c.height = img.naturalHeight
        const g = c.getContext('2d', { willReadFrequently: true })!
        g.drawImage(img, 0, 0)
        // en blanco = sin variación visible (todos los píxeles casi del mismo tono)
        const px = g.getImageData(0, 0, c.width, c.height).data
        let lo = 255
        let hi = 0
        for (let i = 0; i < px.length; i += 4 * 7) {
          const l = (px[i]! * 299 + px[i + 1]! * 587 + px[i + 2]! * 114) / 1000
          if (l < lo) lo = l
          if (l > hi) hi = l
        }
        return { webp: c.toDataURL('image/webp', 0.82).split(',')[1]!, blank: hi - lo < 8 }
      }, png.toString('base64'))
      webp = shot.webp
      blanca = shot.blank
      if (!shot.blank) break
      const vp = page.viewportSize()
      if (vp) await page.mouse.move(vp.width / 2, vp.height / 2, { steps: 4 })
      await page.mouse.wheel(0, 200).catch(() => {})
      await page.mouse.wheel(0, -200).catch(() => {})
      await page.waitForTimeout(attempt === 0 ? 2000 : 3500)
    }
    // hay piezas que se caen un rato después de aparecer: la foto quedaba con el recuadro de error y la pieza, como buena
    await seCayo()
    // piezas base sin ejemplo (un acordeón vacío): una foto blanca parece un error, así que no se guarda
    if (blanca) (blancas.push(item.id), rmSync(join(out, `${name}.webp`), { force: true }))
    else writeFileSync(join(out, `${name}.webp`), Buffer.from(webp, 'base64'))
    rmSync(join(out, `${name}.png`), { force: true })
  } catch (e) {
    errors.push(String((e as Error).message).split('\n')[0]!.slice(0, 300))
  } finally {
    await ctx.close()
  }
  await Promise.all(pending)
  return errors
}

// semáforo global: máx 3 smoke simultáneos en la máquina (varios agentes en paralelo, RAM limitada)
const SLOTS = 3
const slotDir = (i: number) => join(tmpdir(), `puzel-smoke-slot-${i}`)
async function acquire(): Promise<number> {
  for (;;) {
    for (let i = 0; i < SLOTS; i++) {
      try {
        mkdirSync(slotDir(i))
        writeFileSync(join(slotDir(i), 'pid'), String(process.pid))
        return i
      } catch {
        // slot ocupado: liberar si el proceso dueño murió
        try {
          const pid = Number(readFileSync(join(slotDir(i), 'pid'), 'utf8'))
          process.kill(pid, 0)
        } catch {
          rmSync(slotDir(i), { recursive: true, force: true })
        }
      }
    }
    process.stdout.write('… esperando slot de smoke\n')
    await new Promise((r) => setTimeout(r, 5000))
  }
}
const slot = await acquire()
const release = () => rmSync(slotDir(slot), { recursive: true, force: true })
process.on('exit', release)
process.on('SIGINT', () => process.exit(130))
process.on('SIGTERM', () => process.exit(143))

const { url, proc } = await startServer()
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const results: { id: string; errors: string[] }[] = []
let idx = 0
async function worker() {
  while (idx < list.length) {
    const item = list[idx++]!
    let errors = await test(browser, url, item)
    // Vite dev re-optimiza dependencias la primera vez que las ve y la página carga una 2ª copia de React:
    // esos fallos son transitorios, así que reintentamos una vez con la caché ya caliente.
    if (errors.some((e) => TRANSIENT.test(e))) {
      await new Promise((r) => setTimeout(r, 3000))
      errors = await test(browser, url, item)
    }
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
console.log(`\n${results.length - broken.length}/${results.length} OK · ${broken.length} rotos${blancas.length ? ` · ${blancas.length} con la foto en blanco` : ''}`)
const SIN_FOTO = join(studio, 'src', 'lib', 'sin-foto.json')
const probadas = new Set(results.map((r) => r.id))
writeFileSync(SIN_FOTO, `${JSON.stringify([...new Set([...(JSON.parse(readFileSync(SIN_FOTO, 'utf8')) as string[]).filter((i) => !probadas.has(i)), ...blancas])].sort(), null, 0).replaceAll(',', ',\n')}\n`)
writeFileSync(join(studio, 'smoke-report.json'), JSON.stringify(broken, null, 2))
process.exit(0)
