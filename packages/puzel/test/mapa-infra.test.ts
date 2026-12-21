import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { deflateRawSync } from 'node:zlib'
import { afterAll, expect, it } from 'vitest'
import { grupoDe, mapaInfra, rutasDe, sacarDelZip } from '../src/mapa-infra'

const casa = mkdtempSync(join(tmpdir(), 'puzel-mapa-'))
afterAll(() => rmSync(casa, { recursive: true, force: true }))
const escribir = (d: string, fs: Record<string, string>) => {
  for (const [f, t] of Object.entries(fs)) {
    mkdirSync(dirname(join(d, f)), { recursive: true })
    writeFileSync(join(d, f), t)
  }
}
const sinAws = async () => null

it('agrupa los caminos por la palabra que dice de qué se tratan', () => {
  expect(grupoDe('/api/tienda/pedidos')).toBe('pedidos')
  expect(grupoDe('/api/pedidos/:id/cancelar')).toBe('pedidos')
  expect(grupoDe('/api/admin/productos')).toBe('admin')
  expect(grupoDe('/api/v1/:id')).toBe('v1')
  expect(rutasDe("app.get('/api/x', h)\nrouter.post(\"/api/y\", h)\napp.route('/api/z').put(h)", 'a.ts').map((c) => `${c.metodo} ${c.ruta}`)).toEqual(['GET /api/x', 'POST /api/y', 'PUT /api/z'])
})

it('una app de Puzel falsa: caminos, tablas, servicios de prueba y sin AWS', async () => {
  const d = join(casa, 'tienda')
  escribir(d, {
    'package.json': JSON.stringify({ dependencies: { hono: '1', react: '19' } }),
    'puzel.json': '{}',
    'index.html': '<div id="root"></div>',
    'src/App.tsx': 'export const App = () => null',
    'src/admin/Panel.tsx': 'export const Panel = () => null',
    'servidor/index.ts': "import './rutas'",
    'servidor/rutas.ts': [
      "db.exec(`CREATE TABLE productos (id INTEGER); CREATE TABLE pedidos (id INTEGER)`)",
      "app.get('/api/productos', h); app.post('/api/admin/productos', h)",
      "app.get('/api/tienda/pedidos', h); app.post('/api/pedidos', h); app.get('/api/pedidos/:id', h)",
      "app.get('/api/archivos/:nombre', h)",
      'const url = process.env.PAGO_URL + "/cobros"',
    ].join('\n'),
    'servidor/base/cuentas.ts': 'db.exec(`CREATE TABLE cuentas (id TEXT); CREATE TABLE base_sesiones (id TEXT)`)',
    'servidor/base/correo.ts': 'export const mandar = 1',
    'servidor/base/mercadopago.ts': 'export const cobrar = 1',
    '.env': 'RESEND_API_KEY=\nMP_ACCESS_TOKEN=\n',
  })
  const m = await mapaInfra(d, { nombre: 'Tienda', iconoAws: sinAws })
  const ids = m.piezas.map((p) => p.id)
  expect(ids).toEqual(expect.arrayContaining(['usuarios', 'pagina', 'entrada', 'camino:pedidos', 'camino:productos', 'camino:admin', 'camino:archivos', 'base', 'fotos', 'cuentas', 'correos', 'pagos', 'tu']))
  const pedidos = m.piezas.find((p) => p.id === 'camino:pedidos')!
  expect(pedidos.caminos!.length).toBe(3)
  expect(pedidos.enServidor).toBe(true)
  expect(m.piezas.find((p) => p.id === 'base')!.tablas).toEqual(['productos', 'pedidos'])
  const pagos = m.piezas.find((p) => p.id === 'pagos')!
  expect(pagos.estado).toBe('prueba')
  expect(pagos.conectar).toBe('pagos')
  expect(m.piezas.find((p) => p.id === 'correos')!.estado).toBe('prueba')
  expect(m.piezas.some((p) => p.aws)).toBe(false)
  expect(m.lugares.find((l) => l.id === 'app')!.nombre).toBe('Tu computador')
  expect(m.pedido).toEqual(['usuarios', 'pagina', 'entrada', 'camino:pedidos', 'pagos', 'base'])
  expect(m.lineas).toContainEqual({ de: 'entrada', a: 'grupo:servidor' })
  // con las claves puestas pasan a conectados (sin que el valor salga en el mapa)
  writeFileSync(join(d, '.env'), 'RESEND_API_KEY=re_secreta123\nMP_ACCESS_TOKEN=APP_USR-secreta\n')
  const m2 = await mapaInfra(d, { iconoAws: sinAws })
  expect(m2.piezas.find((p) => p.id === 'pagos')!.estado).toBe('funciona')
  expect(JSON.stringify(m2)).not.toMatch(/secreta/)
})

it('una carpeta abierta: Next, Prisma, docker-compose, .env.example y lo que no entiende', async () => {
  const d = join(casa, 'next')
  escribir(d, {
    'package.json': JSON.stringify({ dependencies: { next: '15', stripe: '1', openai: '4', '@prisma/client': '5' } }),
    'app/page.tsx': 'export default function P() { return null }',
    'app/api/checkout/route.ts': "import Stripe from 'stripe'\nexport async function POST() {}",
    'app/api/chat/route.ts': "import OpenAI from 'openai'\nexport async function POST() {}\nexport async function GET() {}",
    'app/api/users/[id]/route.ts': 'export const GET = () => 1',
    'prisma/schema.prisma': 'model User {\n id Int @id\n}\nmodel Order {\n id Int @id\n}',
    'docker-compose.yml': 'services:\n  db:\n    image: postgres:16\n  cosa:\n    image: miempresa/rara:1\n  web:\n    build: .\n',
    '.env.example': 'STRIPE_SECRET_KEY=sk_test_xxx\nOPENAI_API_KEY=\n',
    '.env': 'STRIPE_SECRET_KEY=sk_live_secreta\n',
    'vercel.json': '{}',
    'scripts/limpiar.py': 'print(1)',
  })
  symlinkSync('/etc', join(d, 'enlace'))
  const m = await mapaInfra(d, { abierta: true, iconoAws: sinAws })
  const ids = m.piezas.map((p) => p.id)
  expect(ids).toEqual(expect.arrayContaining(['pagina', 'entrada', 'camino:checkout', 'camino:chat', 'camino:users', 'base', 'pagos', 'ia']))
  expect(m.piezas.find((p) => p.id === 'camino:chat')!.caminos!.map((c) => c.metodo).sort()).toEqual(['GET', 'POST'])
  expect(m.piezas.find((p) => p.id === 'camino:users')!.caminos![0]!.ruta).toBe('/api/users/:id')
  expect(m.piezas.find((p) => p.id === 'base')!.tablas).toEqual(['User', 'Order'])
  expect(m.piezas.find((p) => p.id === 'base')!.donde).toBe('docker')
  expect(m.piezas.find((p) => p.id === 'pagos')!.estado).toBe('funciona')
  const ia = m.piezas.find((p) => p.id === 'ia')!
  expect(ia.estado).toBe('falta')
  expect(ia.falta).toMatch(/OPENAI_API_KEY/)
  expect(m.lineas).toContainEqual({ de: 'grupo:servidor', a: 'ia', falta: true })
  expect(m.lugares.find((l) => l.id === 'app')!.nombre).toBe('Vercel')
  expect(m.noSupe.join('\n')).toMatch(/cosa/)
  expect(m.noSupe.join('\n')).toMatch(/Python/)
  expect(m.noSupe.join('\n')).toMatch(/enlace/)
  expect(JSON.stringify(m)).not.toMatch(/sk_live|secreta/)
  expect(m.piezas.some((p) => p.aws)).toBe(false)
})

it('AWS solo aparece si la app usa ese servicio de verdad (SDK, CDK o Terraform)', async () => {
  const d = join(casa, 'aws')
  escribir(d, {
    'package.json': JSON.stringify({ dependencies: { '@aws-sdk/client-s3': '3', 'aws-cdk-lib': '2' } }),
    'src/fotos.ts': "import { S3Client } from '@aws-sdk/client-s3'\nexport const s3 = new S3Client({})",
    'infra/pila.ts': "import * as lambda from 'aws-cdk-lib/aws-lambda'\nimport * as iam from 'aws-cdk-lib/aws-iam'\nnew lambda.Function(this, 'F', {})",
    'terraform/main.tf': 'resource "aws_dynamodb_table" "t" {}\nresource "aws_iam_role" "r" {}\nresource "aws_glue_job" "g" {}\n',
  })
  const pedidos: string[] = []
  const m = await mapaInfra(d, { abierta: true, iconoAws: async (f) => (pedidos.push(f), `data:image/svg+xml;base64,${Buffer.from('<svg/>').toString('base64')}`) })
  const conAws = m.piezas.filter((p) => p.aws).map((p) => p.aws!.servicio).sort()
  expect(conAws).toEqual(['AWS Lambda', 'Amazon DynamoDB', 'Amazon S3'])
  expect(pedidos.every((f) => /^Arch_[\w-]+\/64\/Arch_.*_64\.svg$/.test(f))).toBe(true)
  expect(m.piezas.find((p) => p.aws?.servicio === 'Amazon S3')!.archivos).toContain('src/fotos.ts')
  expect(m.lugares.some((l) => l.id === 'aws')).toBe(true)
  expect(m.noSupe.join('\n')).toMatch(/aws_glue_job/)
  expect(m.noSupe.join('\n')).not.toMatch(/aws_iam_role/)
  // sin AWS: ni una pieza de AWS, aunque la palabra aparezca en un comentario
  const d2 = join(casa, 'sin-aws')
  escribir(d2, { 'package.json': '{}', 'src/a.ts': '// algún día usar aws lambda y s3' })
  expect((await mapaInfra(d2, { iconoAws: async () => 'x' })).piezas.some((p) => p.aws)).toBe(false)
})

it('si no se puede bajar el ícono oficial, queda la pieza propia con el nombre del servicio', async () => {
  const d = join(casa, 'aws2')
  escribir(d, { 'package.json': JSON.stringify({ dependencies: { '@aws-sdk/client-lambda': '3' } }), 'src/x.ts': "import { LambdaClient } from '@aws-sdk/client-lambda'" })
  const m = await mapaInfra(d, { iconoAws: async () => null })
  const p = m.piezas.find((x) => x.aws)!
  expect(p.aws!.icono).toBeNull()
  expect(p.nombre).toBe('Lambda')
  expect(p.tipo).toBe('funcion')
})

it('saca archivos de un .zip sin paquetes', () => {
  const nombre = 'Architecture-Service-Icons_X/Arch_Compute/64/Arch_AWS-Lambda_64.svg'
  const datos = Buffer.from('<svg>hola</svg>')
  const comp = deflateRawSync(datos)
  const n = Buffer.from(nombre)
  const local = Buffer.alloc(30)
  local.writeUInt32LE(0x04034b50, 0)
  local.writeUInt16LE(8, 8)
  local.writeUInt32LE(comp.length, 18)
  local.writeUInt32LE(datos.length, 22)
  local.writeUInt16LE(n.length, 26)
  const central = Buffer.alloc(46)
  central.writeUInt32LE(0x02014b50, 0)
  central.writeUInt16LE(8, 10)
  central.writeUInt32LE(comp.length, 20)
  central.writeUInt32LE(datos.length, 24)
  central.writeUInt16LE(n.length, 28)
  central.writeUInt32LE(0, 42)
  const inicioCentral = 30 + n.length + comp.length
  const fin = Buffer.alloc(22)
  fin.writeUInt32LE(0x06054b50, 0)
  fin.writeUInt16LE(1, 8)
  fin.writeUInt16LE(1, 10)
  fin.writeUInt32LE(46 + n.length, 12)
  fin.writeUInt32LE(inicioCentral, 16)
  const zip = Buffer.concat([local, n, comp, central, n, fin])
  expect(sacarDelZip(zip, (x) => x.endsWith('.svg')).get(nombre)!.toString()).toBe('<svg>hola</svg>')
})

const raiz = join(process.env.HOME ?? '', '.cache', 'puzel-escritorio', 'apps', 'raiz')
it.skipIf(!existsSync(join(raiz, 'servidor', 'rutas.ts')))('la tienda de prueba de verdad: todos sus caminos y tablas', async () => {
  const m = await mapaInfra(raiz, { iconoAws: sinAws })
  const texto = readFileSync(join(raiz, 'servidor', 'rutas.ts'), 'utf8')
  const enCodigo = [...texto.matchAll(/app\.(get|post|put|patch|delete)\(\s*'(\/api[^']*)'/g)].length
  const leidos = m.piezas.filter((p) => p.tipo === 'camino').reduce((n, p) => n + p.caminos!.length, 0)
  expect(enCodigo).toBeGreaterThan(20)
  expect(leidos).toBe(enCodigo)
  const tablas = [...texto.matchAll(/CREATE TABLE (\w+)/g)].map((x) => x[1])
  expect(m.piezas.find((p) => p.id === 'base')!.tablas).toEqual(expect.arrayContaining(tablas))
  expect(m.piezas.some((p) => p.aws)).toBe(false)
  for (const p of m.piezas) for (const f of p.archivos) expect(existsSync(join(raiz, f)), f).toBe(true)
})

it('una app de verdad en SvelteKit (como wishlist): pantallas .svelte, caminos +server, Prisma con migraciones y Docker propio', async () => {
  const d = join(casa, 'svelte')
  escribir(d, {
    'package.json': JSON.stringify({ name: 'wishlist', dependencies: { '@sveltejs/kit': '2', nodemailer: '7', '@prisma/client': '6' } }),
    'src/routes/+page.svelte': '<h1>Hola</h1>',
    'src/routes/lists/[id]/+page.svelte': '<p>Lista</p>',
    'src/lib/components/Tarjeta.svelte': '<div></div>',
    'src/routes/api/items/+server.ts': 'export const GET: RequestHandler = async () => {}\nexport const DELETE: RequestHandler = async () => {}',
    'src/routes/api/items/[itemId]/+server.ts': 'export async function PATCH() {}',
    'src/routes/(app)/logout/+server.ts': 'export const POST = async () => {}',
    'src/routes/login/+page.server.ts': 'export const actions: Actions = { default: async () => {} }',
    'src/lib/server/email.ts': "import nodemailer from 'nodemailer'\nconst t = nodemailer.createTransport({ host: config.smtp.host })",
    'src/lib/server/config.ts': "import { env } from '$env/dynamic/private'\nimport { ORIGIN } from '$env/static/private'\nexport enum Ajuste { SMTP_HOST = 'smtp.host' }",
    'prisma/schema.prisma': 'datasource db {\n  provider = "sqlite"\n}\nmodel User {\n id Int @id\n}\nmodel Item {\n id Int @id\n}',
    'prisma/migrations/1_init/migration.sql': 'CREATE TABLE "User" (id INTEGER);\nCREATE TABLE "Item" (id INTEGER);',
    'prisma/migrations/2_cambio/migration.sql': 'CREATE TABLE "new_Item" (id INTEGER);\nDROP TABLE "Item";\nALTER TABLE "new_Item" RENAME TO "Item";',
    'docker-compose.yaml': 'services:\n  app:\n    image: ghcr.io/cmintey/wishlist\n',
    '.env.example': 'ORIGIN=\n',
  })
  const m = await mapaInfra(d, { abierta: true, iconoAws: sinAws })
  const pagina = m.piezas.find((p) => p.id === 'pagina')!
  expect(pagina.archivos).toEqual(expect.arrayContaining(['src/routes/+page.svelte', 'src/lib/components/Tarjeta.svelte']))
  expect(pagina.archivos).not.toContain('index.html')
  const items = m.piezas.find((p) => p.id === 'camino:items')!
  expect(items.caminos!.map((c) => `${c.metodo} ${c.ruta}`).sort()).toEqual(['DELETE /api/items', 'GET /api/items', 'PATCH /api/items/:itemId'])
  expect(m.piezas.find((p) => p.id === 'camino:logout')!.caminos![0]!.ruta).toBe('/logout')
  expect(m.piezas.find((p) => p.id === 'camino:login')!.caminos![0]).toMatchObject({ metodo: 'POST', ruta: '/login' })
  const base = m.piezas.find((p) => p.id === 'base')!
  expect(base.tablas!.sort()).toEqual(['Item', 'User'])
  expect(base.nota).toMatch(/SQLite/)
  expect(base.archivos[0]).toBe('prisma/schema.prisma')
  // el correo se configura dentro de la app, no en .env: no se le pide una clave que la app nunca lee
  const correos = m.piezas.find((p) => p.id === 'correos')!
  expect(correos.falta).not.toMatch(/SMTP_HOST/)
  expect(correos.falta).toMatch(/dentro de la app/)
  expect(correos.conectar).toBeUndefined()
  // el servicio de docker-compose es la app misma
  expect(m.noSupe.join('\n')).not.toMatch(/app/)
  expect(m.lugares.find((l) => l.id === 'app')!.detalle).toMatch(/Docker/)
})

it('react-email arma los correos pero no los manda: el que manda es nodemailer', async () => {
  const d = join(casa, 'saas')
  escribir(d, {
    'package.json': JSON.stringify({ dependencies: { '@react-email/components': '1', nodemailer: '7', next: '15', 'next-auth': '4' } }),
    'lib/email.ts': "import nodemailer from 'nodemailer'\nconst t = nodemailer.createTransport({ host: process.env.SMTP_HOST })",
    'components/Correo.tsx': "import { Html } from '@react-email/components'",
    '.env.example': 'SMTP_HOST=\nNEXTAUTH_SECRET=\n',
  })
  const m = await mapaInfra(d, { abierta: true, iconoAws: sinAws })
  // la clave que nombra es la que la app usa (NEXTAUTH_SECRET), no otra de la lista
  expect(m.piezas.find((p) => p.id === 'cuentas')!.falta).toMatch(/NEXTAUTH_SECRET/)
  expect(m.piezas.find((p) => p.id === 'cuentas')!.donde).toBe('app')
  const c = m.piezas.find((p) => p.id === 'correos')!
  expect(c.marca).toBe('Correo (SMTP)')
  expect(c.estado).toBe('falta')
  expect(c.falta).toMatch(/SMTP_HOST/)
  expect(c.archivos).toContain('lib/email.ts')
})

it('Sentry y el inicio de sesión de empresas (SAML con Jackson) salen en el mapa, aparte de las cuentas normales', async () => {
  const d = join(casa, 'saas-saml')
  escribir(d, {
    'package.json': JSON.stringify({ dependencies: { next: '15', 'next-auth': '4', '@sentry/nextjs': '8', '@boxyhq/saml-jackson': '1' } }),
    'sentry.client.config.ts': "import * as Sentry from '@sentry/nextjs'\nSentry.init({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN })",
    'lib/jackson.ts': "import jackson from '@boxyhq/saml-jackson'",
    '.env.example': 'NEXTAUTH_SECRET=\nNEXT_PUBLIC_SENTRY_DSN=\n',
  })
  const m = await mapaInfra(d, { abierta: true, iconoAws: sinAws })
  const s = m.piezas.find((p) => p.id === 'errores')!
  expect(s).toMatchObject({ tipo: 'errores', marca: 'Sentry', estado: 'falta' })
  expect(s.falta).toMatch(/NEXT_PUBLIC_SENTRY_DSN/)
  expect(s.archivos).toContain('sentry.client.config.ts')
  const saml = m.piezas.find((p) => p.id === 'cuentas:saml')!
  expect(saml).toMatchObject({ tipo: 'cuentas', estado: 'funciona' })
  expect(saml.nombre).toMatch(/empresa/i)
  expect(saml.archivos).toContain('lib/jackson.ts')
  // las cuentas normales siguen siendo Auth.js
  expect(m.piezas.find((p) => p.id === 'cuentas')!.marca).toBe('Auth.js')
})

it('«assets» cuenta como fotos y archivos solo si el código guarda o entrega archivos subidos', async () => {
  const d = join(casa, 'assets-si')
  escribir(d, {
    'package.json': JSON.stringify({ dependencies: { '@sveltejs/kit': '2' } }),
    'src/routes/api/assets/[...path]/+server.ts': "import { readFile } from 'fs/promises'\nexport const GET = async ({ params }) => new Response(await readFile(`uploads/${params.path}`))",
  })
  const si = await mapaInfra(d, { abierta: true, iconoAws: sinAws })
  expect(si.piezas.find((p) => p.id === 'fotos')?.archivos).toEqual(['src/routes/api/assets/[...path]/+server.ts'])
  const e = join(casa, 'assets-no')
  escribir(e, {
    'package.json': JSON.stringify({ dependencies: { '@sveltejs/kit': '2' } }),
    'src/routes/api/assets/+server.ts': "export const GET = async () => Response.json({ version: '1.0' })",
  })
  const no = await mapaInfra(e, { abierta: true, iconoAws: sinAws })
  expect(no.piezas.find((p) => p.id === 'fotos')).toBeUndefined()
})
