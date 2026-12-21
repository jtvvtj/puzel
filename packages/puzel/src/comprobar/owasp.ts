/**
 * Requisitos básicos (nivel 1) de OWASP ASVS 5.0 que las demás reglas no cubrían. El mapa completo de los 70, con la
 * regla que comprueba cada uno, está en data/reglas/owasp.json.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { t } from '../idioma'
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
    exige(!m, t('comprobar-contenido.owasp.ninguno', { archivo: f.archivo, linea: m ? f.texto.slice(0, m.index).split('\n').length : 0, porque }))
  }
}

/** Un secreto hecho con Math.random(). Solo se exceptúan los nombres exactos de la clave que evita repetir un envío. */
export const AZAR_PREDECIBLE = /\b(?!(?:clave_?cliente|(?:clave|llave)_?(?:de_?)?idempot\w*)\s*[:=])\w*(token|sesion|session|codigo|secreto|clave|llave|code)\w*\s*[:=][^;\n]{0,60}Math\.random\(/i
export const OWASP: Record<number, Sonda> = {
  258: async ({ app }) => {
    const a = await app()
    exige(!bien(await registrar(a.cliente(), correoNuevo(), 'Xk9#qz')), t('comprobar-contenido.owasp.clave_corta'))
    const larga = 'caballo correcto bateria grapa nube azul montaña'
    const { r, email } = await cuentaCon(a, larga)
    exige(bien(r), t('comprobar-contenido.owasp.clave_larga', { respuesta: ve(r) }))
    previo(bien(await entrar(a.cliente(), email, larga)), t('comprobar-contenido.owasp.no_entrar'))
    exige(!bien(await entrar(a.cliente(), email, larga.toUpperCase())), t('comprobar-contenido.owasp.mayusculas'))
    // bcrypt corta en 72 bytes sin avisar
    const base = 'x7Kq'.repeat(19)
    const b = await cuentaCon(a, `${base}-final-uno`)
    if (bien(b.r)) exige(!bien(await entrar(a.cliente(), b.email, `${base}-final-dos`)), t('comprobar-contenido.owasp.solo_principio'))
    const e = await cuentaCon(a, ' con espacios al borde ')
    if (bien(e.r)) exige(!bien(await entrar(a.cliente(), e.email, 'con espacios al borde')), t('comprobar-contenido.owasp.quita_espacios'))
  },
  259: async ({ app }) => {
    const a = await app()
    previo(bien(await registrar(a.cliente(), correoNuevo(), CLAVE)), t('comprobar-contenido.owasp.registro_falla'))
    for (const clave of ['password', '12345678', 'qwertyuiop', 'iloveyou', 'sunshine', 'football', 'princess', 'trustno1', 'superman', 'michael1', 'baseball', 'Password1', 'jennifer', 'starwars', 'computer'])
      exige(!bien(await registrar(a.cliente(), correoNuevo(), clave)), t('comprobar-contenido.owasp.clave_comun', { clave }))
  },
  260: async ({ app }) => {
    const a = await app()
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage()
      for (const ruta of ['/entrar', '/registro']) {
        await p.goto(url + ruta, { waitUntil: 'networkidle', timeout: 15_000 })
        const campo = p.locator('input[type=password]').first()
        exige(await campo.count(), t('comprobar-contenido.owasp.campo_clave', { ruta }))
        exige(!/^(off|false)$/i.test((await campo.getAttribute('autocomplete')) ?? ''), t('comprobar-contenido.owasp.autocomplete', { ruta }))
        const pega = await campo.evaluate((el) => {
          const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: new DataTransfer() })
          return el.dispatchEvent(e)
        })
        exige(pega, t('comprobar-contenido.owasp.no_pegar', { ruta }))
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
    previo(r.ok && g.length, t('comprobar-contenido.owasp.entrar_https', { status: r.status }))
    exige(g.every((x) => /;\s*secure/i.test(x)), t('comprobar-contenido.owasp.sin_secure'))
    exige(g.some((x) => /^__(Host|Secure)-/.test(x)), t('comprobar-contenido.owasp.sin_host_prefix'))
  },
  262: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('get')
    for (const ruta of ['/api/cuentas/salir', '/api/cuentas/borrar', '/api/cuentas/cambiar-clave?nueva=Otra-clave-123&actual=x']) await c.get(ruta)
    exige(bien(await c.get('/api/cuentas/yo')), t('comprobar-contenido.owasp.get_cambia'))
    for (const f of propio(dir)) {
      const m = /\.get\(\s*['"`][^'"`]*\/(borrar|eliminar|crear|cancelar|pagar|comprar|delete|remove|create|salir|logout|aprobar)\b[^'"`]*['"`]/i.exec(f.texto)
      exige(!m, t('comprobar-contenido.owasp.get_cambio', { archivo: f.archivo, texto: m?.[0] }))
    }
  },
  263: async ({ app }) => {
    const a = await app()
    const c = a.cliente()
    const tipo = async (ruta: string, re: RegExp, que: string) => {
      const r = await c.get(ruta)
      exige(re.test(r.h.get('content-type') ?? ''), t('comprobar-contenido.owasp.tipo_raro', { que, ruta, tipo: r.h.get('content-type') ?? t('comprobar-contenido.owasp.sin_tipo') }))
    }
    await tipo('/api/salud', /^application\/json/i, t('comprobar-contenido.owasp.la_api'))
    await tipo('/api/no-existe', /^application\/(problem\+)?json/i, t('comprobar-contenido.owasp.error_api'))
    const inicio = await c.get('/')
    if (bien(inicio)) exige(/^text\/html;\s*charset=utf-8/i.test(inicio.h.get('content-type') ?? ''), t('comprobar-contenido.owasp.sin_charset', { tipo: inicio.h.get('content-type') }))
  },
  264: async ({ dir }) => {
    ninguno(dir, /\beval\s*\(|\bnew Function\s*\(|\bvm\.run\w*\(/, t('comprobar-contenido.owasp.ejecuta_texto'))
    ninguno(dir, /\bset(Timeout|Interval)\s*\(\s*['"`]/, t('comprobar-contenido.owasp.ejecuta_texto'))
    ninguno(dir, /(^|[^.\w])(exec|execSync)\s*\(\s*(`[^`]*\$\{|[^'"`)\s][^)]*\+|['"][^'"]*['"]\s*\+)/m, t('comprobar-contenido.owasp.comando_texto'))
    ninguno(dir, /shell:\s*true/, t('comprobar-contenido.owasp.shell_true'))
    ninguno(dir, /\b(noent|resolveExternals|processEntities)\s*:\s*true/, t('comprobar-contenido.owasp.entidades_xml'))
  },
  265: async ({ dir }) => {
    ninguno(dir, /createHash\(\s*['"`](md5|sha1|md4|ripemd\w*)['"`]/i, t('comprobar-contenido.owasp.resumen_debil'))
    ninguno(dir, /createHmac\(\s*['"`](md5|sha1)['"`]/i, t('comprobar-contenido.owasp.firma_debil'))
    ninguno(dir, /create(De|C)ipher(iv)?\(\s*['"`][^'"`]*(-ecb|^des|des-|rc4|rc2|bf-|-cbc)/i, t('comprobar-contenido.owasp.cifrado_debil'))
    ninguno(dir, /\bcreate(De|C)ipher\s*\(/, t('comprobar-contenido.owasp.sin_vector'))
    ninguno(dir, /RSA_PKCS1_PADDING/, t('comprobar-contenido.owasp.relleno_rsa'))
  },
  266: async ({ app, dir }) => {
    const a = await app()
    const email = (await a.cuenta('azar')).email
    const vistas = new Set<string>()
    for (let i = 0; i < 4; i++) {
      const c = a.cliente()
      previo(bien(await entrar(c, email, CLAVE)), t('comprobar-contenido.owasp.no_entrar_varias'))
      const larga = [...c.cookies.values()].sort((x, y) => y.length - x.length)[0] ?? ''
      exige(larga.length >= 22, t('comprobar-contenido.owasp.sesion_corta', { n: larga.length }))
      exige(!vistas.has(larga), t('comprobar-contenido.owasp.misma_cookie'))
      vistas.add(larga)
    }
    // la clave que evita repetir un envío (claveCliente, idempotencia) no es un secreto
    ninguno(dir, AZAR_PREDECIBLE, t('comprobar-contenido.owasp.math_random'))
  },
  267: async ({ app, dir }) => {
    const a = await app({ env: { ADMIN_EMAIL: '', ADMIN_CLAVE: '' } })
    for (const email of ['admin@admin.com', 'admin', 'root', 'admin@example.com', 'test@test.com', 'admin@prueba.cl', 'demo@demo.com', 'admin@localhost'])
      for (const clave of ['admin', 'password', 'admin123', '12345678', 'changeme', 'Clave-de-Admin-2026!']) exige(!bien(await entrar(a.cliente(), email, clave)), t('comprobar-contenido.owasp.cuenta_fabrica', { email }))
    ninguno(dir, /pregunta_?(secreta|de_?seguridad)|security_?question|secret_?question|nombre de tu (primera )?mascota/i, t('comprobar-contenido.owasp.preguntas_secretas'))
  },
  268: async ({ app }) => {
    const a = await app()
    const c = a.cliente()
    for (const ruta of ['/.git/config', '/.git/HEAD', '/.env', '/datos/app.db', '/servidor/index.ts', '/package.json', '/.puzel/estado.json', '/..%2fpackage.json', '/assets/..%2f..%2fpackage.json', '/%2e%2e/package.json']) {
      const r = await c.get(ruta)
      exige(!bien(r) || /^\s*<!doctype html/i.test(r.t), t('comprobar-contenido.owasp.bajar_ruta', { ruta }))
    }
  },
  269: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('url')
    const limpio = a.cliente()
    for (const [k, v] of c.cookies) for (const n of [k, 'token', 'sesion', 'session']) exige(!bien(await limpio.get(`/api/cuentas/yo?${encodeURIComponent(n)}=${encodeURIComponent(v)}`)), t('comprobar-contenido.owasp.sesion_url'))
    ninguno(dir, /[?&](clave|password|contrasena|api_?key|secreto|secret|sesion|session)=\$\{/i, t('comprobar-contenido.owasp.secreto_url'))
  },
  270: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('limpia')
    const r = await c.post('/api/cuentas/salir')
    previo(bien(r), t('comprobar-contenido.owasp.salir_responde', { respuesta: ve(r) }))
    if (/storage|\*/.test(r.h.get('clear-site-data') ?? '')) return
    // también vale que la página lo borre todo al salir
    exige(propio(dir).some((f) => /(local|session)Storage\.clear\(\)/.test(f.texto)), t('comprobar-contenido.owasp.clear_site_data'))
  },
  271: async ({ dir }) => {
    const usa = propio(dir).filter((f) => /jsonwebtoken|from ['"](jose|fast-jwt|hono\/jwt)['"]|jwtVerify|jwt\.(verify|decode)/.test(f.texto))
    for (const f of usa) {
      exige(!/jwt\.decode\s*\(|decodeJwt\s*\(/.test(f.texto) || /jwt\.verify\s*\(|jwtVerify\s*\(/.test(f.texto), t('comprobar-contenido.owasp.sin_revisar_firma', { archivo: f.archivo }))
      for (const m of f.texto.matchAll(/(?:jwt\.verify|jwtVerify)\s*\(([\s\S]{0,300})/g)) exige(/algorithms\s*:/.test(m[1]!), t('comprobar-contenido.owasp.sin_algoritmos', { archivo: f.archivo }))
      exige(!/ignoreExpiration\s*:\s*true/.test(f.texto), t('comprobar-contenido.owasp.tokens_vencidos', { archivo: f.archivo }))
      exige(!/algorithms?\s*:\s*\[?\s*['"]none['"]/i.test(f.texto), t('comprobar-contenido.owasp.tokens_sin_firma', { archivo: f.archivo }))
      exige(!/header\.(jku|x5u|jwk)/.test(f.texto), t('comprobar-contenido.owasp.llave_token', { archivo: f.archivo }))
    }
  },
  272: async ({ dir }) => {
    const todo = propio(dir).map((f) => f.texto).join('\n')
    if (!/redirect_uri/.test(todo) || !/authorization_code/.test(todo) || !/['"`][^'"`]*\/(oauth\w*|authorize|autorizar)[^'"`]*['"`]\s*,\s*(async\s*)?\(/.test(todo)) return
    exige(!/redirect_uri[^;\n]*\.(startsWith|includes|match)\(/.test(todo), t('comprobar-contenido.owasp.redirect_medias'))
    exige(!/grant_type[^;\n]*['"]password['"]|response_type[^;\n]*['"]token['"]/.test(todo), t('comprobar-contenido.owasp.formas_antiguas'))
    exige(/code_challenge/.test(todo), t('comprobar-contenido.owasp.sin_pkce'))
  },
  273: async ({ dir }) => {
    const f = ['SEGURIDAD.md', 'SECURITY.md', 'OPERACION.md', 'README.md', 'docs/SEGURIDAD.md'].map((x) => join(dir, x)).filter((x) => existsSync(x)).map((x) => readFileSync(x, 'utf8')).join('\n')
    previo(readdirSync(dir).length, t('comprobar-contenido.owasp.carpeta_vacia'))
    for (const [que, re] of [
      [t('comprobar-contenido.owasp.datos_validan'), /valid(a|ación|an)/i],
      [t('comprobar-contenido.owasp.frenar_intentos'), /(intentos|bloque|frena)/i],
      [t('comprobar-contenido.owasp.quien_puede'), /(permisos|quién puede|roles)/i],
      [t('comprobar-contenido.owasp.tiempo_falla'), /(dependencias|librerías)[\s\S]{0,400}\b(días|horas|semanas?)\b/i],
    ] as const) exige(re.test(f), t('comprobar-contenido.owasp.no_escrito', { que }))
  },
}
