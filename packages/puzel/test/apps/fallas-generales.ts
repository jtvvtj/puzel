/** Una falla a propósito por cada regla general, sobre la base que entrega Puzel (rutas desde la raíz del proyecto). */
import type { Cambio } from './fallas-tienda'

const B = 'servidor/base/'
const CUENTAS = `${B}cuentas.ts`
const APP = `${B}app.ts`
const SEG = `${B}seguridad.ts`
const COLA = `${B}cola.ts`
const EXT = `${B}externo.ts`
const DB = `${B}db.ts`
const ERR = `${B}errores.ts`
const REG = `${B}registro.ts`
const UI = 'src/base/ui.tsx'
const PAG = 'src/page.tsx'
/** Reemplaza el archivo completo. */
const todo = (archivo: string, texto: string): Cambio => [archivo, /[\s\S]*/, texto]
const inicioTonto = (html: string): Cambio => [PAG, '<h1 className="mb-6 text-3xl font-semibold">Café Andino</h1>', `<h1 className="mb-6 text-3xl font-semibold">Café Andino</h1>${html}`]

export const FALLAS_GENERALES: Record<number, Cambio[]> = {
  2: [[CUENTAS, "if (!u.confirmada) throw new ErrorApp(403, 'sin_confirmar', 'Primero confirma tu correo: te enviamos un enlace.')", '']],
  3: [[CUENTAS, "DELETE FROM base_enlaces WHERE token = ? AND tipo = ? AND vence > ? RETURNING cuenta_id', sha(token), tipo, Date.now())", "SELECT cuenta_id FROM base_enlaces WHERE token = ? AND tipo = ?', sha(token), tipo)"]],
  5: [[CUENTAS, "if (u) enviarCorreo(u.email, 'Cambia tu clave'", "if (!u) throw new ErrorApp(404, 'no_existe', 'Ese correo no tiene cuenta.')\n  if (u) enviarCorreo(u.email, 'Cambia tu clave'"]],
  6: [[CUENTAS, "const t = randomBytes(32).toString('base64url')\n  correr('INSERT INTO base_sesiones", "const t = vieja ?? randomBytes(32).toString('base64url')\n  correr('INSERT INTO base_sesiones"]],
  7: [[CUENTAS, "if (t) correr('DELETE FROM base_sesiones WHERE token = ?', sha(t))\n  deleteCookie", 'deleteCookie']],
  8: [[CUENTAS, "correr('UPDATE cuentas SET clave = ? WHERE id = ?', clave, s.id)\n  cerrarSesiones(s.id)", "correr('UPDATE cuentas SET clave = ? WHERE id = ?', clave, s.id)"]],
  9: [[CUENTAS, "if (u.rol === 'admin') {", 'if (false) {']],
  10: [[CUENTAS, 'z.strictObject({ actual: z.string().max(200), nueva: Clave }))\n  const s = await exigirClave(c, d.actual)', 'z.object({ actual: z.string().optional(), nueva: Clave }))\n  const s = (await exigirClave(c))']],
  11: [[CUENTAS, "administracion.get('/bitacora', (c) => {\n  exigirAdmin(c)", "administracion.get('/bitacora', (c) => {"]],
  16: [[CUENTAS, "cuentas.get('/yo', (c) => c.json(exigirPersona(c)))", "cuentas.get('/yo', (c) => c.json({ ...uno<Cuenta>('SELECT * FROM cuentas WHERE id = ?', exigirPersona(c).id) }))"]],
  17: [[CUENTAS, "anotar(c, 'desactivar_cuenta', { id })", '']],
  18: [[CUENTAS, "const Clave = z.string().min(8, 'Usa al menos 8 caracteres.')", 'const Clave = z.string()']],
  19: [[CUENTAS, "const u = uno<Cuenta>('SELECT * FROM cuentas WHERE email = ?', d.email)\n  // se calcula", "const u = db.prepare(`SELECT * FROM cuentas WHERE email = '${d.email}'`).get() as unknown as Cuenta | undefined\n  // se calcula"], [CUENTAS, "z.strictObject({ email: Email, clave: z.string().max(200) }))\n  usar(`entrar", "z.strictObject({ email: z.string(), clave: z.string().max(200) }))\n  usar(`entrar"], [CUENTAS, 'import { correr, migrar', 'import { db, correr, migrar']],
  20: [[PAG, '{persona.nombre}</Link>', '<span dangerouslySetInnerHTML={{ __html: persona.nombre }} /></Link>']],
  22: [[APP, "app.use('/api/*', mismoOrigen)", '']],
  23: [[SEG, 'export const tamanoMaximo', "export const abierto: MiddlewareHandler = async (c, next) => {\n  await next()\n  c.res.headers.set('Access-Control-Allow-Origin', c.req.header('origin') ?? '*')\n  c.res.headers.set('Access-Control-Allow-Credentials', 'true')\n}\nexport const tamanoMaximo"], [APP, 'app.use(solicitud, cabeceras,', 'app.use(solicitud, abierto, cabeceras,'], [APP, 'import { VERSION_API,', 'import { abierto, VERSION_API,']],
  24: [[APP, 'app.use(solicitud, cabeceras, soloHttps', 'app.use(solicitud, soloHttps']],
  30: [['servidor/rutas.ts', "const ENVIO = 3990", "const ENVIO = 3990\nexport const apiKey = 'sk_live_abcdef1234567890'"]],
  31: [[`${B}config.ts`, "secreto: de('APP_SECRETO') || randomBytes(32).toString('hex')", "secreto: de('APP_SECRETO') || 'cambiame-por-favor'"], [`${B}config.ts`, /if \(produccion && !de\('APP_SECRETO'\)\).*/, 'const SECRETO = process.env.APP_SECRETO ?? "cambiame"\nvoid SECRETO']],
  32: [[CUENTAS, "const sha = (t: string) => createHash('sha256').update(t).digest('hex')", "const sha = (t: string) => createHash('sha256').update(t + config.secreto).digest('hex')"]],
  33: [todo('.github/dependabot.yml', 'version: 2\n'), ['.github/workflows/calidad.yml', '- run: npm audit --audit-level=high --omit=dev', '']],
  34: [[APP, 'cabeceras, soloHttps, compress()', 'cabeceras, compress()']],
  35: [[COLA, 'cifrar(JSON.stringify(datos))', 'JSON.stringify(datos)'], [COLA, 'JSON.parse(descifrar(t.datos))', 'JSON.parse(t.datos)']],
  51: [[CUENTAS, "const clave = await cifrarClave(d.clave)\n  transaccion(() => {\n    const id = gastarEnlace(d.token, 'clave')", "const hay = uno<{ cuenta_id: number }>('SELECT cuenta_id FROM base_enlaces WHERE token = ?', sha(d.token))\n  if (!hay) throw new ErrorApp(400, 'enlace_vencido', 'Venció.')\n  const clave = await cifrarClave(d.clave)\n  transaccion(() => {\n    const id = hay.cuenta_id\n    correr('DELETE FROM base_enlaces WHERE token = ?', sha(d.token))"]],
  53: [[DB, ' PRAGMA busy_timeout = 5000;', ''], [EXT, 'plazo?: number', 'plazo?: number']],
  54: [[CUENTAS, 'email TEXT NOT NULL UNIQUE COLLATE NOCASE', 'email TEXT NOT NULL COLLATE NOCASE']],
  56: [[CUENTAS, /\s+CREATE INDEX enlaces_cuenta.*/, ''], [CUENTAS, /\s+CREATE INDEX sesiones_cuenta.*/, '']],
  57: [['servidor/rutas.ts', "migrar(\n  'tienda_1',", "db.exec('DROP TABLE IF EXISTS cosas; CREATE TABLE cosas (id INTEGER)')\nmigrar(\n  'tienda_1',"], ['servidor/rutas.ts', 'import { correr, migrar', 'import { correr, db, migrar']],
  58: [['servidor/rutas.ts', 'const ENVIO = 3990', "const ENVIO = 3990\nexport const marcar = (id: number) => correr('UPDATE pedidos SET creado = ? WHERE id = ?', new Date().toLocaleString('es-CL'), id)"]],
  61: [[APP, "limite('api', 1200, 60), ", '']],
  63: [[APP, "throw noExiste('Esa dirección')", "return new Response(JSON.stringify({ mensaje: 'no' }), { status: 404, headers: { 'content-type': 'application/json' } })"]],
  64: [[ERR, "mensaje: 'No pudimos leer", "mensaje: 'No pudimos leer"], [ERR, "throw new ErrorApp(400, 'cuerpo_invalido', 'No pudimos leer los datos enviados.')", "throw new ErrorApp(400, 'cuerpo_invalido', String(new Error('x').stack))"]],
  65: [[SEG, "c.header('X-Solicitud', id)", '']],
  66: [[SEG, "c.header('X-Version-Api', VERSION_API)", '']],
  67: [[APP, "app.get('/api/openapi.json'", "app.get('/api/nada.json'"]],
  68: [[APP, ', tamanoMaximo())', ')'], [CUENTAS, "nombre: z.string().trim().min(1, 'Escribe tu nombre.').max(100)", 'nombre: z.string()']],
  69: [[EXT, /\s+signal: AbortSignal\.timeout\(.*\),/, ''], ['src/lib/api.ts', /\s+signal: AbortSignal\.timeout\(.*\),/, '']],
  70: [[COLA, 'const MAX_INTENTOS = 8', 'const MAX_INTENTOS = 1'], [EXT, 'i < (repetible ? 3 : 1)', 'i < 1']],
  71: [[COLA, 'const espera = Math.min(2 ** n * 1000, 3_600_000) * (0.5 + Math.random())', 'const espera = 0'], [COLA, 'setInterval(() => void trabajar(), 1000)', 'setInterval(() => void trabajar(), 100)'], [COLA, 'const MAX_INTENTOS = 8', 'const MAX_INTENTOS = 999']],
  72: [[EXT, 'if (++est.fallas >= 5) est.hasta = Date.now() + 20_000', ''], [COLA, 'const espera = Math.min(2 ** n * 1000, 3_600_000) * (0.5 + Math.random())', 'const espera = 300']],
  76: [['servidor/base/correo.ts', "export const enviarCorreo = (para: string, asunto: string, texto: string, clave?: string) => encolar('correo', { para, asunto, texto }, { clave: clave && `correo:${clave}` })", "export const enviarCorreo = (para: string, asunto: string, texto: string, clave?: string) => encolar('correo', { para, asunto, texto }, { clave: clave && `correo:${clave}` })\nexport const directo = (d: object) => fetch(config.correoUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) })"], [CUENTAS, "return c.json({ mensaje: 'Te enviamos un correo para confirmar la cuenta.' }, 201)", "await directo({ para: d.email, asunto: 'Hola', texto: 'Hola' })\n  return c.json({ mensaje: 'Te enviamos un correo para confirmar la cuenta.' }, 201)"], [CUENTAS, 'import { enviarCorreo }', 'import { directo, enviarCorreo }']],
  77: [[COLA, "correr('INSERT INTO base_trabajos (tipo, datos, clave, proximo, creado) VALUES (?, ?, ?, ?, ?) ON CONFLICT (clave) DO NOTHING', tipo, cifrar(JSON.stringify(datos)), o.clave ?? null, ahora + (o.enSegundos ?? 0) * 1000, ahora)", 'void ahora\n  setTimeout(() => void Promise.resolve(obreros.get(tipo)?.(datos, 0)).catch(() => {}), 5)']],
  80: [[COLA, "registro[muerto ? 'error' : 'aviso'](muerto ? 'trabajo_abandonado' : 'trabajo_reintento', { tipo: t.tipo, id: t.id, intento: n, error: e })", ''], [COLA, /muerto/g, 'fin'], [COLA, /MAX_INTENTOS/g, 'TOPE'], [APP, 'trabajosAbandonados: partes.base ? abandonados() : null', 'x: abandonados()']],
  81: [[APP, /salud', \(c\) => \{[\s\S]*?\n {2}\}\)/, "salud', (c) => c.json({ base: !!uno('SELECT 1 bien') }))"], [COLA, /latido/gi, 'marca'], [APP, 'ultimoLatido', 'ultimomarca']],
  84: [[APP, "'public, max-age=31536000, immutable'", "'no-store'"]],
  86: [['src/base/cuentas.tsx', /const pagina = [\s\S]*?\n\}\n/, 'const pagina = (nombre: "Entrar" | "Registro" | "Confirmar" | "Recuperar" | "NuevaClave" | "MiCuenta" | "Terminos") => {\n  const P = todas[nombre]\n  return <P />\n}\n'], ['src/base/cuentas.tsx', 'import { api } from "@/lib/api"', 'import { api } from "@/lib/api"\nimport * as todas from "./paginas-cuentas"'], ['src/base/cuentas.tsx', 'lazy, type ReactNode, Suspense, ', 'type ReactNode, ']],
  88: [['src/main.tsx', 'import "./index.css"', 'import "./index.css"\nimport { peso } from "./peso"\ndocument.body.dataset.peso = peso'], todo('src/peso.ts', `export const peso = ${JSON.stringify(Array.from({ length: 26_000 }, (_, i) => Math.sin(i + 1).toString(36).slice(2, 13)).join(''))}\n`)],
  89: [[APP, "app.use('/api/*', limite(", "let abiertas = 0\n  app.use('/api/*', async (c, next) => {\n    if (++abiertas > 20) { abiertas--; return c.json({ error: { codigo: 'lleno', mensaje: 'Sin conexiones' } }, 500) }\n    await new Promise((r) => setTimeout(r, 30))\n    await next()\n    abiertas--\n  })\n  app.use('/api/*', limite("]],
  90: [[`${B}config.ts`, "export const produccion = de('NODE_ENV') === 'production'", 'export const enVivo = true'], [`${B}config.ts`, 'if (produccion && ', 'if ('], [SEG, 'import { config, produccion }', 'import { config, enVivo }'], [SEG, 'if (produccion && ', 'if (enVivo && '], [SEG, 'En producción con https', 'Con https']],
  91: [['.github/workflows/calidad.yml', '- run: npm run build', ''], ['.github/workflows/calidad.yml', 'cache: npm', '']],
  92: [todo('Dockerfile', 'FROM node:latest\nCOPY . .\nRUN npm install\nCMD ["npm", "start"]\n')],
  93: [todo(`${B}banderas.ts`, 'export const nada = 1\n')],
  94: [['OPERACION.md', /## Volver a la versión anterior[\s\S]*?(?=## Encender)/, ''], ['OPERACION.md', 'vuelve atrás primero y averigua después', 'averigua']],
  95: [[APP, '  programarRespaldos()\n', ''], [APP, "import { programarRespaldos } from './respaldo.ts'", '']],
  96: [[`${B}respaldo.ts`, "copyFileSync(archivo, config.db)\n}", '}']],
  97: [[APP, /salud', \(c\) => \{[\s\S]*?\n {2}\}\)/, "salud', (c) => c.json({ cola: 'bien' }))"], [APP, "import { abandonados, detenerCola, iniciarCola, ultimoLatido }", 'import { detenerCola, iniciarCola }'], [APP, 'import { db, uno }', 'import { db }']],
  98: [[APP, 'app.onError(responderError)', ''], [APP, /process\.on\('unhandledRejection'.*/, ''], [ERR, /responderError/g, 'salida'], [APP, 'noExiste, responderError', 'noExiste'], [COLA, /registro\.error\(.*\)/g, ''], [COLA, "registro[muerto ? 'error' : 'aviso'](", 'registro.aviso('], [REG, "error: (hecho: string", "grave: (hecho: string"], [ERR, 'registro.error(', 'registro.grave(']],
  99: [[CUENTAS, "const quien = `${d.email}|${ip(c)}`", "const quien = `${d.email}|${ip(c)}`\n  console.log('entrada', d)"]],
  100: [[APP, "return c.json(Object.fromEntries(metricas))", 'return c.json({})']],
  102: [todo('OPERACION.md', '# App\n'), ['README.md', /[\s\S]*/, '# App\n']],
  103: [['index.html', '</head>', '<script src="https://www.googletagmanager.com/gtag/js"></script></head>'], ['src/main.tsx', 'import "./index.css"', 'import "./index.css"\nconst gtag = (...x: unknown[]) => console.debug(x)\ngtag("config", "G-123")']],
  105: [[CUENTAS, 'cuenta: p, ...Object', 'cuenta: p.id, ...Object']],
  106: [[CUENTAS, "correr('DELETE FROM cuentas WHERE id = ?', s.id)", '']],
  107: [[CUENTAS, 'for (const t of [\'base_sesiones\', \'base_enlaces\']) correr(`DELETE FROM ${t} WHERE vence < ?`, Date.now())', '']],
  108: [['servidor/terminos.ts', /\s+version: .*\n\s+vigenteDesde: .*/, '']],
  110: [[UI, /if \(de\.error\) return .*/, ''], [PAG, '{d.productos.map(', '{(d?.productos ?? []).map('], [UI, 'Cargando…</p>\n  if (vacio', '</p>\n  if (vacio']],
  111: [[UI, 'error={errores[c.nombre]} ', '']],
  113: [[UI, 'if (ocupado) return\n    const malos', 'const malos'], [UI, 'type="submit" disabled={ocupado}', 'type="submit"']],
  115: [inicioTonto('<button type="button"><svg width="10" height="10" /></button><input name="buscar" />')],
  116: [inicioTonto('<p style={{ color: "#bbb", background: "#fff" }}>Este texto casi no se lee</p>')],
  117: [inicioTonto('<div style={{ width: 900 }}>ancho fijo</div>')],
  119: [['src/lib/api.ts', /export const pesos = .*/, 'export const pesos = (n: number) => `$${n}`']],
  120: [[PAG, '<Route path="*" element={<NoExiste />} />', ''], [PAG, 'NoExiste, ', '']],
  26: [['src/base/paginas-cuentas.tsx', /const destino = .*/, 'const destino = (d: string | null) => d ?? "/"'], ['src/base/paginas-cuentas.tsx', 'ir(destino(q.get("volver")), { replace: true })', 'location.href = destino(q.get("volver"))']],
  73: [[APP, '  await crearAdmin()', "  await fetch(config.correoUrl || 'http://127.0.0.1:1').catch(() => {})\n  await crearAdmin()"], [APP, "app.get('/api/salud'", "app.use(async (_c, next) => { await fetch(config.correoUrl, { signal: AbortSignal.timeout(6000) }).catch(() => {}); await next() })\n  app.get('/api/salud'"], [APP, '  await fetch(config.correoUrl || \'http://127.0.0.1:1\').catch(() => {})\n', '']],
  87: [['package.json', '"medir"', '"nada"']],
  112: [['src/base/paginas-cuentas.tsx', 'guardar="registro" ', '']],
  114: [[PAG, '{persona ?', '<button type="button" onClick={() => void api("/api/pedidos/1", { metodo: "DELETE" })}>Borrar</button>{persona ?']],
}
