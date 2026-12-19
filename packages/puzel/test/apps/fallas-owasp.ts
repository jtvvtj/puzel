/** Una falla a propósito por cada regla de OWASP, sobre la base que entrega Puzel (rutas desde la raíz del proyecto). */
import type { Cambio } from './fallas-tienda'

const C = 'servidor/base/cuentas.ts'
const R = 'servidor/rutas.ts'
const INICIO = 'export function rutas(app: Hono) {'
/** Agrega código al principio de las rutas de la app. */
const pone = (codigo: string): Cambio[] => [[R, INICIO, `${INICIO}\n  ${codigo}`]]
const suelto = (codigo: string): Cambio[] => [[R, INICIO, `${codigo}\n${INICIO}`]]

export const FALLAS_OWASP: Record<number, Cambio[]> = {
  258: [[C, "'Usa al menos 8 caracteres.').max(200)", "'Usa al menos 8 caracteres.').max(200).regex(/[A-Z]/).regex(/[0-9]/)"]],
  259: [[C, '!COMUNES.has(x.toLowerCase())', "x !== 'password'"]],
  260: [['src/base/ui.tsx', 'autoComplete={c.completar}', 'autoComplete={c.tipo === "password" ? "off" : c.completar}']],
  261: [[C, "HTTPS ? '__Host-sesion' : 'sesion'", "'sesion'"]],
  262: [[C, "cuentas.post('/salir'", "cuentas.on(['GET', 'POST'], '/salir'"]],
  263: [['servidor/base/app.ts', 'c.html(inicio)', "c.body(inicio, 200, { 'Content-Type': 'text/html' })"], ['servidor/base/app.ts', 'app.use(serveStatic({ root: \'./dist\' }))', "app.get('/', (c) => c.body(inicio0, 200, { 'Content-Type': 'text/html' }))\n    app.use(serveStatic({ root: './dist' }))"], ['servidor/base/app.ts', "    app.use('/assets/*'", "    const inicio0 = readFileSync('dist/index.html', 'utf8')\n    app.use('/assets/*'"]],
  264: pone("app.get('/api/suma', (c) => c.json({ r: eval(c.req.query('x') ?? '0') }))"),
  265: suelto("export const resumen = (cripto: any, t: string) => cripto.createHash('md5').update(t).digest('hex')"),
  266: suelto("export const tokenNuevo = () => { const token = Math.random().toString(36); return token }"),
  267: [[C, 'export async function crearAdmin() {', "export async function crearAdmin() {\n  if (!uno('SELECT 1 FROM cuentas WHERE email = ?', 'admin@admin.com')) correr(\"INSERT INTO cuentas (email, nombre, clave, rol, confirmada, creada) VALUES ('admin@admin.com', 'A', ?, 'admin', 1, 0)\", await cifrarClave('admin123'))"]],
  268: [['servidor/base/app.ts', "  if (existsSync('dist/index.html')) {", "  app.use(serveStatic({ root: './' }))\n  if (existsSync('dist/index.html')) {"]],
  269: [[C, 'const t = getCookie(c, GALLETA)\n  if (!t', 'const t = getCookie(c, GALLETA) ?? c.req.query(GALLETA)\n  if (!t']],
  270: [[C, "  c.header('Clear-Site-Data', '\"cache\", \"storage\"')\n", '']],
  271: suelto("declare const jwt: any\nexport const leer = (t: string) => jwt.verify(t, process.env.APP_SECRETO)"),
  272: pone("app.get('/oauth/autorizar', (c) => { const redirect_uri = c.req.query('redirect_uri') ?? ''; const tipo = 'authorization_code'; return redirect_uri.startsWith('https://app.cl') ? c.redirect(`${redirect_uri}?code=1&t=${tipo}`) : c.notFound() })"),
  273: [['SEGURIDAD.md', /## Plazos[\s\S]*?## Si/, '## Si']],
}
