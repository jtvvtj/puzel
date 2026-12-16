import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { wantedCategories } from '../src/base'
import { formatInfra, loadInfraData, mcpSetup, projectInfra, recommend, writeMcp, type InfraData } from '../src/infra'

const dirs: string[] = []
function project(pkg: Record<string, unknown>, files: Record<string, string> = {}) {
  const d = mkdtempSync(join(tmpdir(), 'puzel-infra-'))
  dirs.push(d)
  writeFileSync(join(d, 'package.json'), JSON.stringify(pkg))
  for (const [f, c] of Object.entries(files)) writeFileSync(join(d, f), c)
  return d
}
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

const real = loadInfraData()
// arquetipos de prueba: no dependen de lo que traiga el catálogo hoy
const arq = (host: string, familia: string, servicios: string[], apps = 50) => ({ id: `${host}-${familia}-${servicios.join('-')}`, nombre: `${familia} en ${host}`, host, familia, servicios, frecuentes: [], apps, ejemplos: [{ repo: 'a/b', estrellas: 1, licencia: 'MIT' }], precio: {} as never })
const data: InfraData = {
  ...real,
  arquetipos: [
    arq('cloudflare', 'js-static', []),
    arq('vercel', 'nextjs', ['svc:postgres']),
    arq('vps', 'node-api', ['svc:postgres', 'svc:redis', 'svc:realtime']),
    arq('vps', 'otro', [], 500),
    arq('netlify', 'js-static', []),
  ] as never,
}
const hosts = (d: string) => recommend(d, data).picks.map((p) => p.arquetipo.host)

describe('puzel infra (arquetipos)', () => {
  it('lee los servicios del proyecto: .env.example, docker-compose y dependencias, con su origen', () => {
    const d = project({ dependencies: { express: '5', ioredis: '5' } }, { '.env.example': 'DATABASE_URL=postgres://u:p@localhost/db\nSTRIPE_SECRET_KEY=\n', 'docker-compose.yml': 'services:\n  db:\n    image: postgres:16\n  search:\n    image: getmeili/meilisearch:v1\n' })
    const p = projectInfra(d)
    expect(p.features).toEqual(expect.arrayContaining(['svc:postgres', 'svc:redis', 'svc:search']))
    // el compose solo levanta dependencias (no construye la app): sirve para programar, no dice dónde se publica
    expect(p.features).not.toContain('host:vps')
    // STRIPE_SECRET_KEY está en la plantilla pero ningún código la usa
    expect(p.sinUsar['svc:payments']).toEqual(['STRIPE_SECRET_KEY'])
    expect(p.evidence['svc:postgres']).toMatch(/DATABASE_URL|postgres/)
  })
  it('.env.example es una plantilla: lo que el código no usa no se cuenta (ni el código archivado)', () => {
    const d = project({ dependencies: { express: '5' } }, { '.env.example': '# Donaciones (opcional)\nSTRIPE_SECRET_KEY=\nMERCADOPAGO_ACCESS_TOKEN=\nSENTRY_DSN=\nRESEND_API_KEY=\n' })
    const { mkdirSync } = require('node:fs') as typeof import('node:fs')
    mkdirSync(join(d, 'src'), { recursive: true })
    mkdirSync(join(d, '_apartado'), { recursive: true })
    writeFileSync(join(d, 'src/pagos.ts'), 'const t = process.env.MERCADOPAGO_ACCESS_TOKEN\nconst r = process.env.RESEND_API_KEY\n')
    writeFileSync(join(d, '_apartado/viejo.ts'), 'process.env.SENTRY_DSN')
    const p = projectInfra(d)
    expect(p.features).toEqual(expect.arrayContaining(['svc:payments', 'svc:email']))
    expect(p.features).not.toContain('svc:observability')
    expect(p.sinUsar['svc:observability']).toEqual(['SENTRY_DSN'])
    expect(p.evidence['svc:payments']).toMatch(/MERCADOPAGO_ACCESS_TOKEN/)
  })
  it('una SPA de Vite: Cloudflare primero, nunca un VPS primero', () => {
    const d = project({ dependencies: { react: '19' }, devDependencies: { vite: '8' } })
    expect(hosts(d)[0]).toBe('cloudflare')
  })
  it('Next.js con Postgres: Vercel + Postgres, con precio de lo que la app usa', () => {
    const d = project({ dependencies: { next: '16', react: '19', pg: '8' } })
    const pick = recommend(d, data).picks[0]!
    expect(pick.arquetipo.host).toBe('vercel')
    expect(pick.precio.administrada.lineas.map((l) => l.pieza).join(' ')).toMatch(/Postgres/)
    expect(pick.mcp).toEqual(expect.arrayContaining(['vercel', 'supabase']))
  })
  it('lo que el arquetipo no trae igual se cobra (tiempo real en serverless)', () => {
    const d = project({ dependencies: { next: '16', react: '19', pg: '8', 'socket.io': '4' } })
    const v = recommend(d, data).picks.find((p) => p.arquetipo.host === 'vercel')!
    expect(v.faltan).toContain('svc:realtime')
    expect(v.precio.administrada.lineas.map((l) => l.pieza).join(' ')).toMatch(/Tiempo real/)
  })
  it('respuesta corta con precio, MCP y fecha', () => {
    const d = project({ dependencies: { next: '16', react: '19', pg: '8' } })
    const txt = formatInfra(d, data, recommend(d, data))
    expect(txt).toMatch(/Administrada: US\$ \d+ \/ \d+ \/ \d+/)
    expect(txt).toMatch(/MCP: .*Vercel/)
    expect(txt).toContain(real.revisado)
    expect(txt.length).toBeLessThan(6000)
  })
  it('MCP: comandos por agente y config sin secretos', () => {
    const s = mcpSetup(['vercel', 'render', 'heroku'], real, 'claude')
    expect(s.lines.join('\n')).toContain('claude mcp add --transport http vercel https://mcp.vercel.com')
    expect(s.lines.join('\n')).toContain('-e HEROKU_API_KEY=$HEROKU_API_KEY')
    const d = project({})
    writeFileSync(join(d, '.mcp.json'), JSON.stringify({ mcpServers: { propio: { command: 'x' } } }))
    expect(writeMcp(d, 'claude', s)).toBe('.mcp.json')
    const cfg = JSON.parse(readFileSync(join(d, '.mcp.json'), 'utf8'))
    expect(Object.keys(cfg.mcpServers).sort()).toEqual(['heroku', 'propio', 'render', 'vercel'])
    expect(JSON.stringify(cfg)).toContain('${RENDER_API_KEY}')
    expect(writeMcp(d, 'codex', s)).toBeNull()
    expect(existsSync(join(d, 'opencode.json'))).toBe(false)
    expect(mcpSetup(['vercel'], real, 'codex').lines.join('\n')).toContain('[mcp_servers.vercel]')
  })
  it('la receta de contenido: solo para contenido con API y archivos, nunca para un sitio sin backend ni para tiempo real', () => {
    const estatico = project({ dependencies: { react: '19' }, devDependencies: { vite: '8' } })
    const r1 = recommend(estatico, data)
    expect(r1.probadas.map((p) => p.receta.id)).not.toContain('contenido-cloudflare-render-supabase')
    expect(r1.picks.flatMap((p) => p.consejos).join(' ')).not.toMatch(/Render/)
    const contenido = project({ dependencies: { react: '19', express: '5', pg: '8', '@aws-sdk/client-s3': '3' }, devDependencies: { vite: '8' } })
    expect(recommend(contenido, data).probadas.map((p) => p.receta.id)).toContain('contenido-cloudflare-render-supabase')
    const realtime = project({ dependencies: { react: '19', express: '5', pg: '8', '@aws-sdk/client-s3': '3', 'socket.io': '4' }, devDependencies: { vite: '8' } })
    expect(recommend(realtime, data).probadas.map((p) => p.receta.id)).not.toContain('contenido-cloudflare-render-supabase')
  })
  it('los MCP sin confirmar se avisan como tales', () => {
    expect(mcpSetup(['sentry'], real, 'claude').lines.join('\n')).toMatch(/SIN VERIFICAR/)
  })
})

describe('bases', () => {
  it('el pedido marca la categoría que busca', () => {
    expect(wantedCategories('un blog con artículos')).toEqual(['blog-cms'])
    expect(wantedCategories('tienda con carrito y panel admin')).toEqual(['ecommerce', 'dashboard'])
  })
})
