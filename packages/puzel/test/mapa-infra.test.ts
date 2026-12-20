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
