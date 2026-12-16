import { describe, expect, it } from 'vitest'
import { appInfra, buildArquetipos, cluster } from '../src/infra-cluster'
import { dbFromUrl, extractFeatures } from '../src/infra-features'
import { loadPrecios, priceOf } from '../src/infra-price'

describe('rasgos de infra', () => {
  it('docker-compose, .env.example, wrangler y dependencias', () => {
    const f = extractFeatures({
      rootFiles: ['docker-compose.yml', '.env.example', 'wrangler.toml'],
      deps: ['bullmq'],
      files: {
        'docker-compose.yml': 'services:\n  app:\n    build: .\n  worker:\n    build: .\n  db:\n    image: postgres:16\n  cache:\n    image: redis:7\n  s3:\n    image: minio/minio\n',
        '.env.example': 'DATABASE_URL="mysql://x"\nRESEND_API_KEY=\n',
        'wrangler.toml': '[[d1_databases]]\nbinding="DB"\n[[r2_buckets]]\n',
      },
    })
    expect(f.features).toEqual(expect.arrayContaining(['host:vps', 'host:cloudflare', 'svc:postgres', 'svc:redis', 'svc:s3', 'svc:worker', 'svc:mysql', 'svc:email', 'cf:d1', 'cf:r2', 'svc:queue']))
    expect(f.evidence['svc:postgres']).toMatch(/postgres:16/)
  })
  it('drivers de varias bases (para elegir) no son «necesita todas»', () => {
    expect(extractFeatures({ deps: ['pg', 'mysql2', 'mongodb'] }).features).toEqual([])
    expect(extractFeatures({ deps: ['pg'] }).features).toEqual(['svc:postgres'])
  })
  it('el app.json de Expo no es Heroku', () => {
    expect(extractFeatures({ rootFiles: ['app.json'], files: { 'app.json': '{"expo":{}}' } }).features).toEqual([])
    expect(extractFeatures({ rootFiles: ['app.json'], files: { 'app.json': '{"addons":["heroku-postgresql"]}' } }).features).toEqual(['host:heroku', 'svc:postgres'])
  })
  it('motor por URL', () => {
    expect(dbFromUrl('postgresql+asyncpg://x')).toBe('postgres')
    expect(dbFromUrl('file:./dev.db')).toBe('sqlite')
    expect(dbFromUrl('mongodb+srv://x')).toBe('mongodb')
  })
})

describe('arquetipos', () => {
  const row = (i: number, l = 'MIT') => ({ id: `a__${i}`, r: `a/${i}`, st: i, l })
  const apps = [
    ...Array.from({ length: 6 }, (_, i) => appInfra(row(i), ['host:vercel', 'fw:nextjs', 'svc:postgres'])!),
    ...Array.from({ length: 2 }, (_, i) => appInfra(row(100 + i), ['host:vercel', 'fw:nextjs', 'svc:postgres', 'svc:redis'])!),
    ...Array.from({ length: 5 }, (_, i) => appInfra(row(200 + i), ['host:vps', 'svc:postgres', 'svc:redis'])!),
  ]
  it('funde los grupos chicos con el más parecido del mismo hosting; ninguno queda con menos de 5', () => {
    const g = cluster(apps, 5)
    expect([...g.values()].every((v) => v.length >= 5)).toBe(true)
    expect(g.get('vercel|nextjs|svc:postgres')!.length).toBe(8)
  })
  it('es determinista y cada arquetipo trae nombre, ejemplos y precio', () => {
    const p = loadPrecios()
    const a = buildArquetipos(apps, p)
    expect(buildArquetipos([...apps].reverse(), p).map((x) => x.id)).toEqual(a.map((x) => x.id))
    expect(a[0]!.nombre).toBe('Next.js en Vercel + Postgres')
    expect(a[0]!.ejemplos[0]!.repo).toBe('a/101')
    expect(a[0]!.precio.administrada.total[0]).toBe(0)
  })
  it('precio: el VPS crece con los servicios pesados', () => {
    const p = loadPrecios()
    expect(priceOf('vps', ['svc:postgres'], p).vps.tamano[0]).toBe('chico')
    expect(priceOf('vps', ['svc:postgres', 'svc:redis', 'svc:search'], p).vps.tamano[0]).toBe('grande')
    expect(priceOf('cloudflare', ['cf:d1', 'svc:cron'], p).administrada.lineas).toHaveLength(1)
  })
})
