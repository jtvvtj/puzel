/**
 * Pruebas de aceptación de una tarea sobre el proyecto que dejó el agente: compila, levanta `vite preview` y revisa
 * cada página con Chromium (Playwright), corre pruebas ocultas de Vitest o busca texto en el código.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { chromium, type Page } from '@playwright/test'
import type { Check, Expect, Step } from './tasks'

export interface CheckResult {
  name: string
  ok: boolean
  detail?: string
}

const run = (cmd: string, cwd: string, timeoutMs: number) => {
  const r = spawnSync('bash', ['-lc', cmd], { cwd, encoding: 'utf8', timeout: timeoutMs, env: { ...process.env, CI: '1' } })
  return { ok: r.status === 0, out: `${r.stdout ?? ''}${r.stderr ?? ''}`.slice(-2000) }
}

export async function waitPort(port: number, ms: number) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/`)
      if (r.status < 500) return true
    } catch {}
    await new Promise((r) => setTimeout(r, 400))
  }
  return false
}

const rx = (s: string) => new RegExp(s, 'i')

async function doStep(page: Page, s: Step) {
  if ('press' in s) await page.keyboard.press(s.press)
  else if ('nav' in s)
    await page.evaluate((path) => {
      history.pushState({}, '', path)
      dispatchEvent(new PopStateEvent('popstate'))
    }, s.nav)
  else if ('click' in s) await page.getByRole(s.click.role, { name: rx(s.click.name) }).first().click({ timeout: 4000 })
  else if ('fill' in s) await page.getByLabel(rx(s.fill.label)).first().fill(s.fill.value)
  else await page.waitForTimeout(s.wait)
}

async function check(page: Page, e: Expect): Promise<string | null> {
  if ('anyOf' in e) {
    const fails = await Promise.all(e.anyOf.map((x) => check(page, x)))
    return fails.some((f) => f === null) ? null : `ninguna de: ${fails.join(' / ')}`
  }
  if ('text' in e) return (await page.getByText(rx(e.text)).count()) ? null : `no aparece el texto /${e.text}/`
  if ('selector' in e) {
    const n = await page.locator(e.selector).count()
    return n >= (e.min ?? 1) ? null : `«${e.selector}»: ${n} (se esperaban ≥ ${e.min ?? 1})`
  }
  const byRole = (role: string) => page.getByRole(role as Parameters<Page['getByRole']>[0], e.name ? { name: rx(e.name) } : undefined).count()
  // un buscador (input type="search") tiene rol searchbox: para «hay un campo de texto» cuenta igual
  const n = (await byRole(e.role)) + (e.role === 'textbox' ? await byRole('searchbox') : 0)
  return n >= (e.min ?? 1) ? null : `rol ${e.role}${e.name ? ` «${e.name}»` : ''}: ${n} (se esperaban ≥ ${e.min ?? 1})`
}

function globFiles(dir: string, ext: RegExp, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    if (e === 'node_modules' || e.startsWith('.')) continue
    const p = join(dir, e)
    if (statSync(p).isDirectory()) globFiles(p, ext, out)
    else if (ext.test(e)) out.push(p)
  }
  return out
}

/** Todos los archivos (también en carpetas ocultas como .puzel), sin node_modules ni .git. */
function allFiles(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    if (e === 'node_modules' || e === '.git' || e === 'dist') continue
    const p = join(dir, e)
    const st = statSync(p)
    if (st.isDirectory()) allFiles(p, out)
    else if (st.size < 2_000_000) out.push(p)
  }
  return out
}

/** El mensaje final del agente nombra lo pedido (se evalúa en el runner, que tiene el mensaje). */
export function finalChecks(checks: Check[], final: string): CheckResult[] {
  return checks
    .filter((c): c is Extract<Check, { kind: 'final' }> => c.kind === 'final')
    .map((c) => {
      const miss = c.patterns.filter((p) => !new RegExp(p, 'i').test(final))
      return { name: c.name, ok: !miss.length, detail: miss.length ? `el mensaje final no menciona ${miss.map((p) => `/${p}/`).join(', ')}` : undefined }
    })
}

/** `shotsDir`: guarda una captura (JPEG, página completa) de cada página revisada, para comparar después. */
export async function acceptance(dir: string, checks: Check[], port: number, shotsDir?: string): Promise<CheckResult[]> {
  const results: CheckResult[] = []
  if (!existsSync(join(dir, 'package.json'))) return [{ name: 'proyecto', ok: false, detail: 'no hay package.json' }]
  // dependencias solo si alguna prueba compila, corre tests o abre páginas
  const needsDeps = checks.some((c) => c.kind === 'build' || c.kind === 'page' || c.kind === 'vitest')
  if (needsDeps && !existsSync(join(dir, 'node_modules'))) run('npm install --no-audit --no-fund', dir, 10 * 60_000)

  let built = false
  for (const c of checks.filter((x) => x.kind === 'build')) {
    const r = run(c.command ?? 'npm run build', dir, 6 * 60_000)
    built = r.ok
    results.push({ name: 'compila', ok: r.ok, detail: r.ok ? undefined : r.out.slice(-600) })
  }

  for (const c of checks) {
    if (c.kind === 'grep') {
      const ext = /\.(tsx?|jsx?)$/
      const hit = globFiles(dir, ext).some((f) => new RegExp(c.pattern).test(readFileSync(f, 'utf8')))
      results.push({ name: c.name, ok: hit, detail: hit ? undefined : `ningún archivo contiene /${c.pattern}/` })
    }
    if (c.kind === 'file') {
      const re = new RegExp(c.path)
      const files = allFiles(dir).filter((f) => re.test(relative(dir, f)))
      // cada texto pedido tiene que estar en alguno de esos archivos (una guía por servicio también vale)
      const texts = files.map((f) => readFileSync(f, 'utf8'))
      const miss = c.patterns.filter((p) => !texts.some((t) => new RegExp(p, 'i').test(t)))
      results.push({ name: c.name, ok: files.length > 0 && !miss.length, detail: !files.length ? `no hay archivos /${c.path}/` : miss.length ? `ningún archivo /${c.path}/ contiene ${miss.map((p) => `/${p}/`).join(' ni ')}` : undefined })
    }
    if (c.kind === 'vitest') {
      const f = join(dir, c.file)
      mkdirSync(dirname(f), { recursive: true })
      writeFileSync(f, c.content)
      const r = run(`npx vitest run ${c.file}`, dir, 3 * 60_000)
      results.push({ name: c.name, ok: r.ok, detail: r.ok ? undefined : r.out.slice(-600) })
    }
  }

  const pages = checks.filter((c): c is Extract<Check, { kind: 'page' }> => c.kind === 'page')
  if (pages.length) {
    if (!built) {
      for (const p of pages) results.push({ name: p.name, ok: false, detail: 'no compila' })
      return results
    }
    const server = spawn('bash', ['-lc', `npx vite preview --port ${port} --strictPort --host 127.0.0.1`], { cwd: dir, stdio: 'ignore', detached: true })
    try {
      if (!(await waitPort(port, 30_000))) {
        for (const p of pages) results.push({ name: p.name, ok: false, detail: 'vite preview no respondió' })
        return results
      }
      const browser = await chromium.launch()
      try {
        for (const p of pages) {
          const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
          const errors: string[] = []
          page.on('pageerror', (e) => errors.push(e.message))
          try {
            await page.goto(`http://127.0.0.1:${port}${p.path}`, { waitUntil: 'networkidle', timeout: 20_000 })
            for (const s of p.steps ?? []) await doStep(page, s)
            const fails = (await Promise.all(p.expect.map((e) => check(page, e)))).filter((x): x is string => !!x)
            if (errors.length) fails.push(`errores en la página: ${errors.slice(0, 2).join(' | ')}`)
            if (shotsDir) {
              mkdirSync(shotsDir, { recursive: true })
              await page.screenshot({ path: join(shotsDir, `${p.name.replace(/[^\w-]+/g, '-')}.jpg`), fullPage: true, type: 'jpeg', quality: 70 }).catch(() => {})
            }
            results.push({ name: p.name, ok: !fails.length, detail: fails.join('; ') || undefined })
          } catch (e) {
            results.push({ name: p.name, ok: false, detail: (e as Error).message.split('\n')[0] })
          } finally {
            await page.close()
          }
        }
      } finally {
        await browser.close()
      }
    } finally {
      try {
        process.kill(-server.pid!, 'SIGTERM')
      } catch {}
    }
  }
  return results
}
