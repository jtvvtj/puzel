/** Base con servidor (plantillas/servidor): cuentas, base de datos, cola, errores y barreras ya resueltos y probados. */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { safeTarget } from './add'

const PLANTILLAS = join(dirname(fileURLToPath(import.meta.url)), '..', 'plantillas')
const PLANTILLA = join(PLANTILLAS, 'servidor')
export const GUIA_SERVIDOR = () => readFileSync(join(PLANTILLA, 'GUIA.md'), 'utf8').trim()
const DEPS = { '@hono/node-server': '^2.1.13', hono: '^5.0.3', zod: '^4.6.7' }
const DEV = { '@types/node': '^24.0.0' }

/** Copia servidor/ al proyecto nuevo y agrega sus dependencias y comandos. No pisa un servidor que ya exista. */
export function ponerServidor(dir: string): string[] {
  const destino = safeTarget(dir, 'servidor')
  if (existsSync(destino)) return []
  cpSync(PLANTILLA, destino, { recursive: true, filter: (f) => !f.endsWith('GUIA.md') })
  const pj = safeTarget(dir, 'package.json')
  const pkg = JSON.parse(readFileSync(pj, 'utf8')) as { scripts?: Record<string, string>; dependencies?: Record<string, string>; devDependencies?: Record<string, string>; engines?: object }
  pkg.scripts = { ...pkg.scripts, start: 'node servidor/index.ts', servidor: 'node --watch servidor/index.ts', build: `tsc -p servidor && tsc --noEmit && ${pkg.scripts?.build ?? 'vite build'}`, medir: 'node servidor/base/medir.ts', respaldar: 'node servidor/base/respaldo.ts', restaurar: 'node servidor/base/respaldo.ts restaurar' }
  pkg.dependencies = { ...pkg.dependencies, ...DEPS }
  pkg.devDependencies = { ...pkg.devDependencies, ...DEV }
  pkg.engines = { node: '>=24' }
  writeFileSync(pj, `${JSON.stringify(pkg, null, 2)}\n`)
  // en desarrollo, las páginas (Vite) le piden los datos al servidor
  const vite = ['vite.config.ts', 'vite.config.js'].map((f) => join(dir, f)).find(existsSync)
  if (vite) {
    const t = readFileSync(vite, 'utf8')
    if (!t.includes('proxy')) writeFileSync(vite, t.replace(/defineConfig\(\{/, "defineConfig({\n  server: { proxy: { '/api': 'http://localhost:3000' } },"))
  }
  writeFileSync(safeTarget(dir, '.env.ejemplo'), 'PORT=3000\nAPP_URL=http://localhost:3000\nAPP_SECRETO=\nDB_PATH=datos/app.db\nADMIN_EMAIL=\nADMIN_CLAVE=\n# Detrás de un intermediario (Render, Fly, Railway, Nginx, Cloudflare): 1\nPROXY_CONFIABLE=\n# Correos de verdad con Resend (ver OPERACION.md)\nRESEND_API_KEY=\nCORREO_DESDE=\n# Pagos de verdad con Mercado Pago (ver OPERACION.md)\nMP_ACCESS_TOKEN=\nMP_WEBHOOK_SECRETO=\n# Servicios de prueba (los usa puzel reglas --comprobar)\nCORREO_URL=\nPAGO_URL=\nPAGO_SECRETO=\n')
  // páginas de cuentas, formularios y estados ya hechos; revisión automática, Dockerfile y guía de operación
  for (const parte of ['paginas', 'raiz']) cpSync(join(PLANTILLAS, parte), safeTarget(dir, '.'), { recursive: true })
  const main = join(dir, 'src', 'main.tsx')
  if (existsSync(main)) {
    const t = readFileSync(main, 'utf8')
    if (t.includes('<Page />') && !t.includes('ProveedorSesion')) writeFileSync(main, t.replace('import Page from "./page"', 'import { ProveedorSesion } from "./base/cuentas"\nimport Page from "./page"').replace('<Page />', '<ProveedorSesion><Page /></ProveedorSesion>'))
  }
  const html = join(dir, 'index.html')
  if (existsSync(html)) {
    const t = readFileSync(html, 'utf8')
    if (!/name="description"/.test(t)) writeFileSync(html, t.replace('</title>', '</title>\n    <meta name="description" content="Escribe aquí en una frase qué hace tu app." />'))
  }
  if (!existsSync(join(dir, '.gitignore'))) writeFileSync(safeTarget(dir, '.gitignore'), 'node_modules\ndist\ndatos\n.env\n.puzel/tmp\n')
  return readdirSync(destino, { recursive: true }).map((f) => `servidor/${f}`).filter((f) => f.endsWith('.ts'))
}

/**
 * ¿La carpeta es solo una plantilla recién creada (create-vite y parecidas), sin nada escrito encima? Algunos modelos la
 * crean antes de llamar a Puzel y se quedaban sin la base.
 */
export function plantillaSinTocar(dir: string): boolean {
  const app = ['src/App.tsx', 'src/App.jsx'].map((f) => join(dir, f)).find(existsSync)
  if (!app || ['servidor', 'server', 'api', 'prisma', 'supabase'].some((d) => existsSync(join(dir, d)))) return false
  const t = readFileSync(app, 'utf8')
  const propios = readdirSync(join(dir, 'src'), { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && /\.(tsx?|jsx?)$/.test(e.name) && !/^(main|App|vite-env\.d)\./.test(e.name))
  return /(vite|react)\.svg|viteLogo|reactLogo/.test(t) && !propios.length
}
/** Aparta la plantilla en .puzel/antes (no borra nada) para partir desde la base de Puzel. */
export function apartarPlantilla(dir: string): void {
  let antes = safeTarget(dir, '.puzel/antes')
  for (let i = 2; existsSync(antes); i++) antes = safeTarget(dir, `.puzel/antes-${i}`)
  mkdirSync(antes, { recursive: true })
  for (const f of readdirSync(dir)) if (!/^(\.git|\.puzel|\.env.*|\.claude|\.codex|\.opencode|\.mcp\.json|opencode\.json|puzel\.json|AGENTS\.md|CLAUDE\.md)$/.test(f)) renameSync(join(dir, f), join(antes, f))
}
