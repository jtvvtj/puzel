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
    expect(f.features).toEqual(expect.arrayContaining(['host:vps', 'host:cloudflare', 'svc:redis', 'svc:s3', 'svc:worker', 'svc:mysql', 'svc:email', 'cf:d1', 'cf:r2', 'svc:queue']))
    // el compose trae Postgres pero DATABASE_URL dice MySQL: la app usa MySQL
    expect(f.features).not.toContain('svc:postgres')
    expect(f.evidence['svc:redis']).toMatch(/redis:7/)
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
    // primero los ejemplos que son exactamente así (a/101 tiene además Redis: se fundió por parecido)
    expect(a[0]!.ejemplos[0]!.repo).toBe('a/5')
    expect(a[0]!.exactas).toBe(6)
    expect(a[0]!.precio.administrada.total[0]).toBe(0)
  })
  it('precio: el VPS crece con los servicios pesados', () => {
    const p = loadPrecios()
    expect(priceOf('vps', ['svc:postgres'], p).vps.tamano[0]).toBe('chico')
    expect(priceOf('vps', ['svc:postgres', 'svc:redis', 'svc:search'], p).vps.tamano[0]).toBe('grande')
    expect(priceOf('cloudflare', ['cf:d1', 'svc:cron'], p).administrada.lineas).toHaveLength(1)
  })
})

describe('ruido de infra (casos reales)', () => {
  it('Zed: Procfile de desarrollo y compose solo con MinIO → ni Heroku ni VPS (MinIO sí cuenta)', () => {
    const f = extractFeatures({
      rootFiles: ['Procfile', 'compose.yml'],
      files: { Procfile: 'collab: RUST_LOG=info cargo run --package=collab serve all\nlivekit: livekit-server --dev\n', 'compose.yml': 'services:\n  blob_store:\n    image: quay.io/minio/minio\n' },
    })
    expect(f.features).toEqual(['svc:s3'])
    expect(Object.keys(f.descartes).sort()).toEqual(['docker', 'heroku'])
  })
  it('compose de dependencias + Dockerfile → sí se publica en contenedor', () => {
    const f = extractFeatures({ rootFiles: ['docker-compose.yml', 'Dockerfile'], files: { 'docker-compose.yml': 'services:\n  db:\n    image: postgres:16\n' } })
    expect(f.features).toEqual(['host:vps', 'svc:postgres'])
  })
  it('Beekeeper: matriz de pruebas con muchas bases → nada', () => {
    const compose = ['postgres:15', 'mongo', 'mysql:8', 'clickhouse/clickhouse-server', 'gvenzl/oracle-xe:18', 'redis'].map((i, k) => `  s${k}:\n    image: ${i}\n`).join('')
    expect(extractFeatures({ rootFiles: ['docker-compose.yml'], files: { 'docker-compose.yml': `services:\n${compose}` } }).features).toEqual([])
  })
  it('netlify.toml que publica docs → no es el hosting de la app', () => {
    const f = extractFeatures({ rootFiles: ['netlify.toml'], files: { 'netlify.toml': '[build]\n  base = "docs"\n  publish = "build"\n' } })
    expect(f.features).toEqual([])
    expect(extractFeatures({ rootFiles: ['netlify.toml'], files: { 'netlify.toml': '[[redirects]]\n  from = "/*"\n' } }).features).toEqual(['host:netlify'])
  })
  it('bloque «# Optional» del .env.example: no cuenta en el catálogo, salvo la base de datos', () => {
    const env = '# Required\nDATABASE_URL=postgres://x\n\n# Optional: payments\nSTRIPE_SECRET_KEY=\n'
    expect(extractFeatures({ files: { '.env.example': env } }, { skipOptionalEnv: true }).features).toEqual(['svc:postgres'])
    expect(extractFeatures({ files: { '.env.example': env } }).features).toEqual(['svc:payments', 'svc:postgres'])
    expect(extractFeatures({ files: { '.env.example': '# optional\nDATABASE_URL=postgres://x\n' } }, { skipOptionalEnv: true }).features).toEqual(['svc:postgres'])
  })
  it('varias bases: se queda la de DATABASE_URL', () => {
    const f = extractFeatures({ files: { 'docker-compose.yml': 'services:\n  a:\n    build: .\n  p:\n    image: postgres\n  m:\n    image: mysql\n', '.env.example': 'DATABASE_URL=mysql://x\n' } })
    expect(f.features.filter((x) => /postgres|mysql/.test(x))).toEqual(['svc:mysql'])
  })
  it('apps que no son web ni servidor, y repos solo de infraestructura, no forman arquetipos', () => {
    expect(appInfra({ id: 'a', r: 'a/cli', st: 1, l: 'MIT', p: ['cli'] }, ['host:vps'])).toBeNull()
    expect(appInfra({ id: 'b', r: 'b/charts', st: 1, l: 'MIT', p: ['web'] }, ['host:k8s'])).toBeNull()
    expect(appInfra({ id: 'c', r: 'c/react-charts', st: 1, l: 'MIT', p: ['web'] }, ['host:vercel'])).not.toBeNull()
    expect(appInfra({ id: 'd', r: 'd/app', st: 1, l: 'MIT', p: ['web'] }, ['host:k8s', 'host:vps'])!.host).toBe('vps')
    // configuración de servidores caseros (GitOps) no es una app; una app «para tu homelab» sí
    expect(appInfra({ id: 'e', r: 'e/home-ops', st: 1, l: 'MIT', p: ['web'] }, ['host:k8s'])).toBeNull()
    expect(appInfra({ id: 'f', r: 'f/nixos-k3s', st: 1, l: 'MIT', p: ['web'], d: 'My single node K3S cluster using gitops (flux)' }, ['host:k8s'])).toBeNull()
    expect(appInfra({ id: 'g', r: 'g/flame', st: 1, l: 'MIT', p: ['web'], d: 'Self-hosted startpage for your homelab' }, ['host:k8s'])).not.toBeNull()
  })
  it('una fusión nunca cambia el hosting ni el lenguaje', () => {
    const row = (i: number) => ({ id: `x__${i}`, r: `x/${i}`, st: i, l: 'MIT', p: ['web'] })
    const apps = [
      ...Array.from({ length: 6 }, (_, i) => appInfra(row(i), ['host:cloudflare', 'fw:nuxt'])!),
      ...Array.from({ length: 2 }, (_, i) => appInfra(row(50 + i), ['host:gcp', 'fw:nuxt'])!),
      ...Array.from({ length: 6 }, (_, i) => appInfra(row(100 + i), ['host:vps', 'fw:express', 'svc:mongodb'])!),
      ...Array.from({ length: 2 }, (_, i) => appInfra(row(150 + i), ['host:vps', 'fw:go', 'svc:mongodb'])!),
    ]
    const g = cluster(apps)
    for (const [k, members] of g) for (const m of members) expect(k.split('|')[0]).toBe(m.host)
    // ninguna app con infra real queda afuera: Go con MongoDB entra al grupo de VPS + MongoDB (mismo hosting),
    // y las de Google Cloud, sin grupo de su hosting, forman el suyo aunque sean 2
    expect(g.sueltas).toEqual([])
    expect(g.get('vps|node-api|svc:mongodb')!.map((a) => a.id)).toEqual(expect.arrayContaining(['x__150', 'x__151']))
    expect(g.get('gcp|js-ssr|')!.length).toBe(2)
  })
})
