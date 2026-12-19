/**
 * Requisitos básicos (nivel 1) de OWASP ASVS 5.0 que las demás reglas no cubrían. El mapa completo de los 70, con la
 * regla que comprueba cada uno, está en data/reglas/owasp.json.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { CLAVE, type App, type Cliente, exige, previo, type Respuesta, type Sonda, tokenDe } from './arnes'
import { codigoDe } from './codigo'
import { conNavegador } from './generales'
import { bien, ve } from './util'

const registrar = (c: Cliente, email: string, clave: string) => c.post('/api/cuentas/registro', { email, clave, nombre: 'Prueba' })
const entrar = (c: Cliente, email: string, clave: string) => c.post('/api/cuentas/entrar', { email, clave })
let serie = 0
const correoNuevo = () => `owasp${++serie}.${Math.random().toString(36).slice(2, 8)}@prueba.cl`
async function cuentaCon(a: App, clave: string): Promise<{ r: Respuesta; email: string }> {
  const email = correoNuevo()
  const c = a.cliente()
  const r = await registrar(c, email, clave)
  if (bien(r)) {
    const m = await a.serv.correoPara(email, /token=/, 2500)
    if (m) await c.post('/api/cuentas/confirmar', { token: tokenDe(m.texto) })
  }
  return { r, email }
}
const sinComentarios = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, (x) => x.replace(/[^\n]/g, ' ')).replace(/(^|[\s;{}])\/\/[^\n]*/g, '$1')
/** Código que corre en el servidor o en la página, sin pruebas ni configuración. */
const propio = (dir: string) => codigoDe(dir).filter((f) => /\.(tsx?|jsx?|mjs|cjs)$/.test(f.archivo) && !/(\.test\.|\.spec\.|\.config\.|(^|\/)(tests?|scripts|movil)\/)/.test(f.archivo)).map((f) => ({ archivo: f.archivo, texto: sinComentarios(f.texto) }))
function ninguno(dir: string, re: RegExp, porque: string) {
  for (const f of propio(dir)) {
    const m = re.exec(f.texto)
    exige(!m, `${f.archivo}, línea ${m ? f.texto.slice(0, m.index).split('\n').length : 0}: ${porque}`)
  }
}

/** Un secreto hecho con Math.random(). Solo se exceptúan los nombres exactos de la clave que evita repetir un envío. */
export const AZAR_PREDECIBLE = /\b(?!(?:clave_?cliente|(?:clave|llave)_?(?:de_?)?idempot\w*)\s*[:=])\w*(token|sesion|session|codigo|secreto|clave|llave|code)\w*\s*[:=][^;\n]{0,60}Math\.random\(/i
export const OWASP: Record<number, Sonda> = {
  258: async ({ app }) => {
    const a = await app()
    exige(!bien(await registrar(a.cliente(), correoNuevo(), 'Xk9#qz')), 'acepta una clave de 6 caracteres: el mínimo es 8')
    const larga = 'caballo correcto bateria grapa nube azul montaña'
    const { r, email } = await cuentaCon(a, larga)
    exige(bien(r), `rechaza una clave larga de solo letras y espacios (${ve(r)}): no hay que exigir mayúsculas, números ni símbolos`)
    previo(bien(await entrar(a.cliente(), email, larga)), 'no se puede entrar con la clave recién creada')
    exige(!bien(await entrar(a.cliente(), email, larga.toUpperCase())), 'da lo mismo mayúsculas o minúsculas en la clave')
    // bcrypt corta en 72 bytes sin avisar
    const base = 'x7Kq'.repeat(19)
    const b = await cuentaCon(a, `${base}-final-uno`)
    if (bien(b.r)) exige(!bien(await entrar(a.cliente(), b.email, `${base}-final-dos`)), 'solo cuenta el principio de una clave larga: el resto se ignora')
    const e = await cuentaCon(a, ' con espacios al borde ')
    if (bien(e.r)) exige(!bien(await entrar(a.cliente(), e.email, 'con espacios al borde')), 'cambia la clave que escribió la persona (le quita los espacios)')
  },
  259: async ({ app }) => {
    const a = await app()
    previo(bien(await registrar(a.cliente(), correoNuevo(), CLAVE)), 'registrarse con una clave buena falla')
    for (const clave of ['password', '12345678', 'qwertyuiop', 'iloveyou', 'sunshine', 'football', 'princess', 'trustno1', 'superman', 'michael1', 'baseball', 'Password1', 'jennifer', 'starwars', 'computer'])
      exige(!bien(await registrar(a.cliente(), correoNuevo(), clave)), `acepta «${clave}», una de las claves más usadas del mundo: es lo primero que prueba quien quiere entrar`)
  },
  260: async ({ app }) => {
    const a = await app()
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage()
      for (const ruta of ['/entrar', '/registro']) {
        await p.goto(url + ruta, { waitUntil: 'networkidle', timeout: 15_000 })
        const campo = p.locator('input[type=password]').first()
        exige(await campo.count(), `en ${ruta} la clave no se escribe en un campo de clave (type="password"): se ve en pantalla`)
        exige(!/^(off|false)$/i.test((await campo.getAttribute('autocomplete')) ?? ''), `en ${ruta} el campo de clave impide usar un gestor de claves (autocomplete="off")`)
        const pega = await campo.evaluate((el) => {
          const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: new DataTransfer() })
          return el.dispatchEvent(e)
        })
        exige(pega, `en ${ruta} no deja pegar la clave: así no sirven los gestores de claves`)
      }
    })
  },
  261: async ({ app }) => {
    const a = await app({ env: { APP_URL: 'https://mi-app.example', PROXY_CONFIABLE: '1' } })
    const email = correoNuevo()
    const h = { 'x-forwarded-proto': 'https', origin: 'https://mi-app.example', 'content-type': 'application/json' }
    // el mismo navegador de principio a fin: lleva las cookies que le dejan
    const galletas = new Map<string, string>()
    const manda = async (ruta: string, d: unknown) => {
      const r = await fetch(a.url + ruta, { method: 'POST', headers: { ...h, cookie: [...galletas].map(([k, v]) => `${k}=${v}`).join('; ') }, body: JSON.stringify(d) })
      for (const x of r.headers.getSetCookie()) galletas.set(x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1).split(';')[0]!)
      return r
    }
    await manda('/api/cuentas/registro', { email, clave: CLAVE, nombre: 'P' })
    const m = await a.serv.correoPara(email, /token=/, 2500)
    if (m) await manda('/api/cuentas/confirmar', { token: tokenDe(m.texto) })
    const r = await manda('/api/cuentas/entrar', { email, clave: CLAVE })
    const g = r.headers.getSetCookie().filter((x) => !/max-age=0|expires=thu, 01 jan 1970/i.test(x))
    previo(r.ok && g.length, `entrar con la app publicada en https responde ${r.status} y no deja la sesión`)
    exige(g.every((x) => /;\s*secure/i.test(x)), 'publicada con https, la cookie de la sesión puede viajar sin cifrar: falta Secure')
    exige(g.some((x) => /^__(Host|Secure)-/.test(x)), 'con https, el nombre de la cookie de sesión debe partir con __Host-: así otro subdominio no puede cambiarla')
  },
  262: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('get')
    for (const ruta of ['/api/cuentas/salir', '/api/cuentas/borrar', '/api/cuentas/cambiar-clave?nueva=Otra-clave-123&actual=x']) await c.get(ruta)
    exige(bien(await c.get('/api/cuentas/yo')), 'abrir una dirección (GET) cierra la sesión o cambia la cuenta: una imagen en otro sitio podría hacerlo por ti')
    for (const f of propio(dir)) {
      const m = /\.get\(\s*['"`][^'"`]*\/(borrar|eliminar|crear|cancelar|pagar|comprar|delete|remove|create|salir|logout|aprobar)\b[^'"`]*['"`]/i.exec(f.texto)
      exige(!m, `${f.archivo}: ${m?.[0]} hace un cambio con GET; usa POST, PUT, PATCH o DELETE`)
    }
  },
  263: async ({ app }) => {
    const a = await app()
    const c = a.cliente()
    const tipo = async (ruta: string, re: RegExp, que: string) => {
      const r = await c.get(ruta)
      exige(re.test(r.h.get('content-type') ?? ''), `${que} (${ruta}) sale como «${r.h.get('content-type') ?? 'sin tipo'}»: el navegador podría leerla como otra cosa`)
    }
    await tipo('/api/salud', /^application\/json/i, 'la API')
    await tipo('/api/no-existe', /^application\/(problem\+)?json/i, 'un error de la API')
    const inicio = await c.get('/')
    if (bien(inicio)) exige(/^text\/html;\s*charset=utf-8/i.test(inicio.h.get('content-type') ?? ''), `la página sale como «${inicio.h.get('content-type')}»: falta charset=utf-8`)
  },
  264: async ({ dir }) => {
    ninguno(dir, /\beval\s*\(|\bnew Function\s*\(|\bvm\.run\w*\(/, 'ejecuta texto como si fuera código')
    ninguno(dir, /\bset(Timeout|Interval)\s*\(\s*['"`]/, 'ejecuta texto como si fuera código')
    ninguno(dir, /(^|[^.\w])(exec|execSync)\s*\(\s*(`[^`]*\$\{|[^'"`)\s][^)]*\+|['"][^'"]*['"]\s*\+)/m, 'arma un comando del sistema pegando texto: usa execFile o spawn con la lista de argumentos')
    ninguno(dir, /shell:\s*true/, 'abre un comando a través de la consola del sistema (shell: true)')
    ninguno(dir, /\b(noent|resolveExternals|processEntities)\s*:\s*true/, 'lee XML con entidades externas: un archivo puede robar datos del servidor')
  },
  265: async ({ dir }) => {
    ninguno(dir, /createHash\(\s*['"`](md5|sha1|md4|ripemd\w*)['"`]/i, 'usa un resumen débil (MD5 o SHA-1): usa sha256')
    ninguno(dir, /createHmac\(\s*['"`](md5|sha1)['"`]/i, 'firma con un resumen débil (MD5 o SHA-1): usa sha256')
    ninguno(dir, /create(De|C)ipher(iv)?\(\s*['"`][^'"`]*(-ecb|^des|des-|rc4|rc2|bf-|-cbc)/i, 'cifra con un método débil: usa aes-256-gcm')
    ninguno(dir, /\bcreate(De|C)ipher\s*\(/, 'cifra sin un vector inicial al azar (createCipher): usa createCipheriv con aes-256-gcm')
    ninguno(dir, /RSA_PKCS1_PADDING/, 'usa un relleno RSA antiguo: usa OAEP')
  },
  266: async ({ app, dir }) => {
    const a = await app()
    const email = (await a.cuenta('azar')).email
    const vistas = new Set<string>()
    for (let i = 0; i < 4; i++) {
      const c = a.cliente()
      previo(bien(await entrar(c, email, CLAVE)), 'no se puede entrar varias veces')
      const larga = [...c.cookies.values()].sort((x, y) => y.length - x.length)[0] ?? ''
      exige(larga.length >= 22, `la sesión es un valor corto (${larga.length} caracteres): se puede adivinar. Usa randomBytes(32)`)
      exige(!vistas.has(larga), 'dos sesiones distintas reciben la misma cookie')
      vistas.add(larga)
    }
    // la clave que evita repetir un envío (claveCliente, idempotencia) no es un secreto
    ninguno(dir, AZAR_PREDECIBLE, 'hace un código o una llave con Math.random(), que se puede predecir: usa crypto.randomBytes o randomInt')
  },
  267: async ({ app, dir }) => {
    const a = await app({ env: { ADMIN_EMAIL: '', ADMIN_CLAVE: '' } })
    for (const email of ['admin@admin.com', 'admin', 'root', 'admin@example.com', 'test@test.com', 'admin@prueba.cl', 'demo@demo.com', 'admin@localhost'])
      for (const clave of ['admin', 'password', 'admin123', '12345678', 'changeme', 'Clave-de-Admin-2026!']) exige(!bien(await entrar(a.cliente(), email, clave)), `trae una cuenta de fábrica: ${email}`)
    ninguno(dir, /pregunta_?(secreta|de_?seguridad)|security_?question|secret_?question|nombre de tu (primera )?mascota/i, 'usa preguntas secretas para recuperar la cuenta: las respuestas se averiguan')
  },
  268: async ({ app }) => {
    const a = await app()
    const c = a.cliente()
    for (const ruta of ['/.git/config', '/.git/HEAD', '/.env', '/datos/app.db', '/servidor/index.ts', '/package.json', '/.puzel/estado.json', '/..%2fpackage.json', '/assets/..%2f..%2fpackage.json', '/%2e%2e/package.json']) {
      const r = await c.get(ruta)
      exige(!bien(r) || /^\s*<!doctype html/i.test(r.t), `cualquiera puede bajar ${ruta}`)
    }
  },
  269: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('url')
    const limpio = a.cliente()
    for (const [k, v] of c.cookies) for (const n of [k, 'token', 'sesion', 'session']) exige(!bien(await limpio.get(`/api/cuentas/yo?${encodeURIComponent(n)}=${encodeURIComponent(v)}`)), 'la sesión también funciona escrita en la dirección: queda en historiales y registros')
    ninguno(dir, /[?&](clave|password|contrasena|api_?key|secreto|secret|sesion|session)=\$\{/i, 'manda un dato secreto en la dirección: va en el cuerpo o en una cabecera')
  },
  270: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('limpia')
    const r = await c.post('/api/cuentas/salir')
    previo(bien(r), `salir responde ${ve(r)}`)
    if (/storage|\*/.test(r.h.get('clear-site-data') ?? '')) return
    // también vale que la página lo borre todo al salir
    exige(propio(dir).some((f) => /(local|session)Storage\.clear\(\)/.test(f.texto)), 'al salir, lo que la página guardó de la persona queda en el navegador: responde a /api/cuentas/salir con la cabecera Clear-Site-Data: "storage"')
  },
  271: async ({ dir }) => {
    const usa = propio(dir).filter((f) => /jsonwebtoken|from ['"](jose|fast-jwt|hono\/jwt)['"]|jwtVerify|jwt\.(verify|decode)/.test(f.texto))
    for (const f of usa) {
      exige(!/jwt\.decode\s*\(|decodeJwt\s*\(/.test(f.texto) || /jwt\.verify\s*\(|jwtVerify\s*\(/.test(f.texto), `${f.archivo}: lee un token firmado sin revisar la firma`)
      for (const m of f.texto.matchAll(/(?:jwt\.verify|jwtVerify)\s*\(([\s\S]{0,300})/g)) exige(/algorithms\s*:/.test(m[1]!), `${f.archivo}: revisa un token sin decir qué algoritmos acepta (algorithms: ['HS256'])`)
      exige(!/ignoreExpiration\s*:\s*true/.test(f.texto), `${f.archivo}: acepta tokens vencidos`)
      exige(!/algorithms?\s*:\s*\[?\s*['"]none['"]/i.test(f.texto), `${f.archivo}: acepta tokens sin firma (none)`)
      exige(!/header\.(jku|x5u|jwk)/.test(f.texto), `${f.archivo}: usa la llave que dice el propio token`)
    }
  },
  272: async ({ dir }) => {
    const todo = propio(dir).map((f) => f.texto).join('\n')
    if (!/redirect_uri/.test(todo) || !/authorization_code/.test(todo) || !/['"`][^'"`]*\/(oauth\w*|authorize|autorizar)[^'"`]*['"`]\s*,\s*(async\s*)?\(/.test(todo)) return
    exige(!/redirect_uri[^;\n]*\.(startsWith|includes|match)\(/.test(todo), 'compara la dirección de vuelta «a medias»: tiene que ser exactamente una de las registradas')
    exige(!/grant_type[^;\n]*['"]password['"]|response_type[^;\n]*['"]token['"]/.test(todo), 'permite formas antiguas de entrar con otra app (password o token)')
    exige(/code_challenge/.test(todo), 'el permiso para otras apps no usa PKCE (code_challenge)')
  },
  273: async ({ dir }) => {
    const f = ['SEGURIDAD.md', 'SECURITY.md', 'OPERACION.md', 'README.md', 'docs/SEGURIDAD.md'].map((x) => join(dir, x)).filter((x) => existsSync(x)).map((x) => readFileSync(x, 'utf8')).join('\n')
    previo(readdirSync(dir).length, 'la carpeta está vacía')
    for (const [que, re] of [
      ['qué datos se aceptan y cómo se validan', /valid(a|ación|an)/i],
      ['cómo se frenan los intentos de adivinar claves, sin dejar afuera a la persona', /(intentos|bloque|frena)/i],
      ['quién puede ver y hacer qué', /(permisos|quién puede|roles)/i],
      ['en cuánto tiempo se corrige una falla conocida de una librería', /(dependencias|librerías)[\s\S]{0,400}\b(días|horas|semanas?)\b/i],
    ] as const) exige(re.test(f), `no está escrito ${que} (SEGURIDAD.md)`)
  },
}
