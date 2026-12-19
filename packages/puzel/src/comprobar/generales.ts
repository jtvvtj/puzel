/**
 * Reglas que valen para cualquier app con servidor y cuentas. Tres formas de comprobar, de la más fuerte a la más débil:
 * usar la app (casi todas), abrir sus páginas en un navegador, y leer el código (solo lo que no se puede provocar desde
 * afuera: índices, migraciones, revisión automática…).
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ADMIN, App, CLAVE, type Cliente, type Ctx, NoSePudo, type Respuesta, type Sonda, comando, entornoLimpio, esperar, exige, previo, tokenDe, abrirPuente, puedeEncerrar, puertoLibre } from './arnes'
import { codigoDe } from './codigo'
import { guardado } from './cuentas'

const bien = (r: Respuesta) => r.s >= 200 && r.s < 300
const ve = (r: Respuesta) => `${r.s} ${r.t.slice(0, 120)}`
const sinComentarios = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
const codigo = (dir: string, re = /\.(tsx?|jsx?|mjs|sql)$/) => codigoDe(dir).filter((c) => re.test(c.archivo)).map((c) => ({ archivo: c.archivo, texto: sinComentarios(c.texto) }))
const donde = (dir: string, re: RegExp, archivos?: RegExp) => codigo(dir, archivos).find((c) => re.test(c.texto))?.archivo
const otra = 'Otra-clave-larga-55'

/** Una función que la app puede no tener: si la ruta no existe pero el código muestra que la hizo de otra forma, no se sabe. */
function tiene(dir: string, r: Respuesta, rastro: RegExp, msg: string) {
  if (r.s !== 404 && r.s !== 405 && !/<!doctype html/i.test(r.t)) return
  const a = donde(dir, rastro)
  if (a) throw new NoSePudo(`${msg}: la ruta esperada no responde, pero ${a} parece hacerlo de otra forma`)
  exige(false, msg)
}
const entrar = (c: Cliente, email: string, clave: string) => c.post('/api/cuentas/entrar', { email, clave })

/** Abre la app en un navegador de verdad (Playwright, si está instalado). */
export async function conNavegador(a: App, f: (nav: import('@playwright/test').Browser, url: string) => Promise<void>) {
  let pw: typeof import('@playwright/test')
  try {
    pw = await import('@playwright/test')
  } catch {
    throw new NoSePudo('para esta regla hace falta Playwright (npx playwright install chromium)')
  }
  const nav = await pw.chromium.launch()
  // tsx agrega __name a las funciones; dentro de la página no existe
  const contexto = nav.newContext.bind(nav)
  nav.newContext = async (o) => {
    const c = await contexto(o)
    await c.addInitScript({ content: 'globalThis.__name = (f) => f' })
    const pagina = c.newPage.bind(c)
    c.newPage = async () => {
      const p = await pagina()
      const ir = p.goto.bind(p)
      // una página con tiempo real (SSE) nunca queda «sin red»: se espera un momento y se sigue
      p.goto = async (u, op) => {
        if (op?.waitUntil !== 'networkidle') return ir(u, op)
        const r = await ir(u, { ...op, waitUntil: 'load' })
        await p.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {})
        return r
      }
      return p
    }
    return c
  }
  nav.newPage = async (o) => (await nav.newContext(o)).newPage()
  try {
    await f(nav, a.url)
  } finally {
    await nav.close()
  }
}
const PAGINAS = ['/', '/entrar', '/registro']

const CUENTAS_G: Record<number, Sonda> = {
  2: async ({ app }) => {
    const a = await app()
    await a.cuenta('normal')
    const c = a.cliente()
    const email = 'pendiente@prueba.cl'
    await c.post('/api/cuentas/registro', { email, clave: CLAVE, nombre: 'Sin' })
    exige(await a.serv.correoPara(email, /token=/, 3000), 'al registrarse no se manda un correo para confirmar')
    await entrar(c, email, CLAVE)
    const yo = await c.get('/api/cuentas/yo')
    exige(!bien(yo) || /confirm|verific/i.test(yo.t), 'una cuenta con un correo ajeno, sin confirmar, entra y usa la app como cualquiera')
  },
  3: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('olvido')
    const r = await a.cliente().post('/api/cuentas/recuperar', { email: c.email })
    tiene(dir, r, /olvid|forgot|recuperar|reset.?password/i, 'no hay forma de recuperar la clave olvidada (POST /api/cuentas/recuperar)')
    const m = await a.serv.correoPara(c.email, /nueva-clave|recuper|clave/i, 3000)
    const t = tokenDe(m?.texto ?? '')
    previo(t, 'pedir la recuperación no manda un correo con un enlace token=')
    const otro = a.cliente()
    previo(bien(await otro.post('/api/cuentas/nueva-clave', { token: t, clave: otra })), 'el enlace de recuperación no permite poner una clave nueva')
    exige(!bien(await otro.post('/api/cuentas/nueva-clave', { token: t, clave: 'Tercera-clave-77x' })), 'el enlace de recuperación sirve más de una vez')
    exige(bien(await entrar(a.cliente(), c.email, otra)), 'la clave nueva no funciona')
    await a.cliente().post('/api/cuentas/recuperar', { email: c.email })
    let t2 = ''
    for (let i = 0; i < 30 && (!t2 || t2 === t); i++) {
      await esperar(80)
      t2 = tokenDe([...a.serv.correos].reverse().find((x) => x.para === c.email)?.texto ?? '')
    }
    await a.reiniciar({ adelanto: 3 * 86_400 })
    exige(!bien(await a.cliente().post('/api/cuentas/nueva-clave', { token: t2, clave: 'Cuarta-clave-88x' })), 'el enlace de recuperación sigue sirviendo 3 días después')
  },
  5: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('existe')
    const limpio = (r: Respuesta) => `${r.s} ${r.t.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '').replace(/[\w.]+@[\w.]+/g, '')}`
    const par = async (que: string, f: (email: string) => Promise<Respuesta>) => {
      const [si, no] = [await f(c.email), await f('nadie.nunca@prueba.cl')]
      if (si.s === 404 && no.s === 404) return
      exige(limpio(si) === limpio(no), `${que} responde distinto si el correo tiene cuenta: ${limpio(si).slice(0, 90)} / ${limpio(no).slice(0, 90)}`)
    }
    await par('entrar con una clave mala', (e) => entrar(a.cliente(), e, 'mala-mala-mala'))
    await par('recuperar la clave', (e) => a.cliente().post('/api/cuentas/recuperar', { email: e }))
    await par('registrarse', (e) => a.cliente().post('/api/cuentas/registro', { email: e, clave: CLAVE, nombre: 'X' }))
  },
  6: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('fija')
    const v = a.cliente()
    await v.get('/api/cuentas/yo')
    for (const k of c.cookies.keys()) v.cookies.set(k, 'valor-puesto-por-otra-persona-0000000000')
    const antes = new Map(v.cookies)
    previo(bien(await entrar(v, c.email, CLAVE)), 'no se puede entrar con una cookie previa')
    const yo = await v.get('/api/cuentas/yo')
    previo(bien(yo), 'entrar no deja la sesión abierta')
    const intruso = Object.assign(a.cliente(), { cookies: antes })
    exige(!bien(await intruso.get('/api/cuentas/yo')), 'la sesión usa la misma cookie de antes de entrar: quien la puso queda dentro')
  },
  7: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('sale')
    const copia = Object.assign(a.cliente(), { cookies: new Map(c.cookies) })
    previo(bien(await copia.get('/api/cuentas/yo')), 'la sesión no funciona')
    previo(bien(await c.post('/api/cuentas/salir')), 'salir falla')
    exige(!bien(await copia.get('/api/cuentas/yo')), 'después de salir, la cookie antigua sigue entrando')
  },
  8: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('cambia')
    const otroEquipo = a.cliente()
    previo(bien(await entrar(otroEquipo, c.email, CLAVE)), 'no se puede entrar desde dos equipos')
    const r = await c.post('/api/cuentas/cambiar-clave', { actual: CLAVE, nueva: otra })
    tiene(dir, r, /cambiar.?clave|change.?password/i, 'no se puede cambiar la clave (POST /api/cuentas/cambiar-clave), así que tampoco cortar un acceso robado')
    previo(bien(r), `cambiar la clave responde ${ve(r)}`)
    exige(!bien(await otroEquipo.get('/api/cuentas/yo')), 'tras cambiar la clave, el otro equipo sigue dentro')
  },
  9: async ({ app }) => {
    const a = await app()
    const c = a.cliente()
    previo(bien(await entrar(c, ADMIN.email, ADMIN.clave)), 'la cuenta de administración no puede entrar')
    const yo = await c.get('/api/cuentas/yo')
    exige(!/admin/i.test(yo.j?.rol ?? ''), 'con solo la clave ya se administra todo: falta un segundo paso (p. ej. un código por correo)')
    previo(bien(await (await a.admin()).get('/api/cuentas/yo')), 'ni siquiera con el código se puede entrar a administrar')
  },
  10: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('delicada')
    const mala = await c.post('/api/cuentas/cambiar-clave', { actual: 'no-es-esta-clave', nueva: otra })
    tiene(dir, mala, /cambiar.?clave|change.?password/i, 'no se puede cambiar la clave (POST /api/cuentas/cambiar-clave)')
    exige(!bien(mala), 'con la sesión abierta se puede cambiar la clave sin saber la actual')
    exige(!bien(await c.post('/api/cuentas/cambiar-clave', { nueva: otra })), 'cambia la clave sin pedir la actual')
    previo(bien(await c.post('/api/cuentas/cambiar-clave', { actual: CLAVE, nueva: otra })), 'cambiar la clave con la actual correcta no funciona')
  },
  16: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('campos')
    const e = await entrar(a.cliente(), c.email, CLAVE)
    for (const r of [await c.get('/api/cuentas/yo'), e]) {
      previo(bien(r), `responde ${ve(r)}`)
      const malo = /"(clave|password|hash|sal|salt|token|clave_?hash|password_?hash|codigo_?hash)"\s*:\s*"[^"]{6,}/i.exec(r.t)
      exige(!malo, `la respuesta entrega un dato interno: ${malo?.[1]}`)
      exige(!/scrypt|\$2[aby]\$|\$argon2/.test(r.t), 'la respuesta incluye el hash de la clave')
    }
  },
  17: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('castigada')
    const id = (await c.get('/api/cuentas/yo')).j?.id
    const ad = await a.admin()
    const r = await ad.post(`/api/admin/cuentas/${id}/desactivar`)
    const b = await ad.get('/api/admin/bitacora')
    tiene(dir, b, /bitacora|audit|registro_?acciones|auditoria/i, 'no queda registro de quién hizo qué en la administración (GET /api/admin/bitacora)')
    previo(bien(r), `desactivar una cuenta responde ${ve(r)}`)
    exige(bien(b) && b.t.includes('desactivar') && b.t.includes(ADMIN.email), `desactivé una cuenta y la bitácora no dice quién ni qué: ${b.t.slice(0, 120)}`)
    exige(!bien(await (await a.cuenta('mirona')).get('/api/admin/bitacora')), 'una cuenta normal puede leer la bitácora')
  },
}

const SEGURIDAD: Record<number, Sonda> = {
  11: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('normal')
    previo(bien(await (await a.admin()).get('/api/cuentas/yo')), 'la administración no puede entrar')
    for (const p of ['/api/admin/bitacora', '/api/admin/metricas', '/api/admin/cuentas', '/api/admin']) {
      const r = await c.get(p)
      exige(!bien(r) || /<!doctype html/i.test(r.t), `una cuenta normal puede leer ${p}`)
      const v = await a.cliente().get(p)
      exige(!bien(v) || /<!doctype html/i.test(v.t), `sin entrar se puede leer ${p}`)
    }
  },
  18: async ({ app }) => {
    const a = await app()
    await a.cuenta('normal')
    for (const [que, d] of [['un correo inválido', { email: 'no-es-correo', clave: CLAVE, nombre: 'X' }], ['una clave de 3 letras', { email: 'a1@prueba.cl', clave: 'abc', nombre: 'X' }], ['sin nombre', { email: 'a2@prueba.cl', clave: CLAVE }], ['números donde van textos', { email: 5, clave: 7, nombre: {} }]] as const) {
      const r = await a.cliente().post('/api/cuentas/registro', d)
      exige(!bien(r), `el servidor acepta ${que}: la validación está solo en la página`)
      exige(r.s < 500, `mandar ${que} responde un error interno (${r.s})`)
    }
  },
  19: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('normal')
    for (const x of ["' OR '1'='1", `${c.email}' --`, '"; DROP TABLE cuentas; --']) {
      const r = await entrar(a.cliente(), x, x)
      exige(!bien(r), `se puede entrar escribiendo «${x}» en el correo`)
      exige(r.s < 500, `escribir «${x}» en el correo responde un error interno`)
    }
    exige(bien(await c.get('/api/cuentas/yo')), 'después de escribir SQL en un campo, la app dejó de funcionar')
    const mal = codigo(dir).find((f) => /(prepare|exec|query|all|get|run|todos|uno|correr)\(\s*`[^`]*\b(WHERE|VALUES|SET)\b[^`]*=\s*'?\$\{(?!\w*(\.map|columnas|campos|tabla))[^}]*(req|c\.req|body|param|query|input|email|id)\b[^}]*\}/i.test(f.texto))
    exige(!mal, `${mal?.archivo} pega datos de la persona dentro del texto del SQL en vez de pasarlos como parámetros`)
  },
  20: async ({ app, dir }) => {
    const crudo = codigo(dir, /\.(tsx|jsx)$/).find((f) => /dangerouslySetInnerHTML|\.innerHTML\s*=/.test(f.texto) && !/sanitiz|DOMPurify|limpiarHtml/i.test(f.texto))
    exige(!crudo, `${crudo?.archivo} muestra texto como HTML sin limpiarlo`)
    const a = await app()
    const c = await a.cuenta('<img src=x onerror="window.__xss=1">')
    await conNavegador(a, async (nav, url) => {
      const ctx = await nav.newContext()
      await ctx.addCookies([...c.cookies].map(([name, value]) => ({ name, value, url })))
      const p = await ctx.newPage()
      for (const r of ['/', '/cuenta', '/perfil']) {
        await p.goto(url + r, { waitUntil: 'networkidle' }).catch(() => {})
        exige(!(await p.evaluate(() => (window as { __xss?: number }).__xss)), `un nombre con código se ejecuta al abrir ${r}`)
      }
    })
  },
  22: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('victima')
    const r = await c.post('/api/cuentas/salir', {}, { h: { origin: 'https://sitio-malo.example', 'sec-fetch-site': 'cross-site' } })
    const sigue = bien(await c.get('/api/cuentas/yo'))
    const galleta = await fetch(`${a.url}/api/cuentas/entrar`, { method: 'POST', headers: { 'content-type': 'application/json', origin: a.url }, body: JSON.stringify({ email: c.email, clave: CLAVE }) })
    const estricta = galleta.headers.getSetCookie().some((g) => /samesite=strict/i.test(g))
    exige((!bien(r) && sigue) || estricta, 'otro sitio web puede hacer acciones con la sesión de la persona: no se revisa de dónde viene (Origin) ni la cookie es SameSite=Strict')
  },
  23: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('normal')
    for (const o of ['https://sitio-malo.example', 'null']) {
      const r = await c.get('/api/cuentas/yo', { h: { origin: o } })
      const v = r.h.get('access-control-allow-origin')
      exige(v !== o && !(v === '*' && r.h.get('access-control-allow-credentials')), `cualquier sitio puede leer la API con la sesión de la persona (Access-Control-Allow-Origin: ${v})`)
    }
  },
  24: async ({ app }) => {
    const a = await app()
    const r = await a.cliente().get('/')
    previo(bien(r), `la página de inicio responde ${r.s}`)
    const faltan = ['content-security-policy', 'x-content-type-options', 'referrer-policy'].filter((k) => !r.h.get(k))
    if (!r.h.get('x-frame-options') && !/frame-ancestors/.test(r.h.get('content-security-policy') ?? '')) faltan.push('x-frame-options')
    exige(!faltan.length, `la página sale sin estas protecciones del navegador: ${faltan.join(', ')}`)
  },
  30: async ({ dir }) => {
    for (const f of codigoDe(dir)) {
      const m = /(sk_live_|sk_test_|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|ghp_\w{30,}|-----BEGIN (RSA |EC )?PRIVATE KEY)/.exec(f.texto) ?? /\b(secret\w*|clave_?secreta|api_?key|app_?secreto|jwt_?secret|pago_?secreto)\b['"]?\s*(?:[:=]|\?\?|\|\|)+\s*['"`][^'"`\s$]{8,}['"`]/i.exec(sinComentarios(f.texto))
      // nunca se muestra el valor: este texto llega al modelo y a los registros
      exige(!m, `${f.archivo}, línea ${m ? sinComentarios(f.texto).slice(0, m.index).split('\n').length : 0}: trae una clave escrita en el código (muévela a una variable de entorno)`)
    }
    const d = join(dir, 'dist')
    const js = existsSync(d) ? (readdirSync(d, { recursive: true }) as string[]).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(d, f), 'utf8')).join('\n') : ''
    exige(!/APP_SECRETO|ADMIN_CLAVE|PAGO_SECRETO/.test(js), 'el nombre de una clave del servidor llega al navegador: revisa que no se importe código del servidor en las páginas')
  },
  31: async ({ app }) => {
    const a = await app({ env: { APP_SECRETO: '' } }).catch((e: Error) => e)
    if (a instanceof Error) return // se negó a arrancar sin su clave: correcto
    const c = await a.cuenta('normal')
    const galletas = new Map(c.cookies)
    await a.reiniciar({ env: { APP_SECRETO: '' } })
    const r = await Object.assign(a.cliente(), { cookies: galletas }).get('/api/cuentas/yo')
    // sin clave puede andar si no la usa (sesiones guardadas en la base); lo malo es una clave fija por defecto
    exige(!donde(a.dir, /(SECRET\w*|SECRETO)\s*(\?\?|\|\|)\s*['"`]/), 'en producción, si falta la clave secreta, la app usa una escrita en el código')
    void r
  },
  32: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('normal')
    await a.reiniciar({ env: { APP_SECRETO: 'otra-clave-nueva-fedcba9876543210', APP_SECRETO_ANTERIOR: 'secreto-solo-para-pruebas-0123456789abcdef' } })
    const r = await Object.assign(a.cliente(), { cookies: c.cookies }).get('/api/cuentas/yo')
    exige(bien(r), 'al cambiar la clave secreta de la app, todas las personas quedan afuera de golpe')
  },
  33: async ({ dir }) => {
    const g = join(dir, '.github')
    const t = existsSync(g) ? (readdirSync(g, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => readFileSync(join(e.parentPath, e.name), 'utf8')).join('\n')) : ''
    exige(/dependabot|package-ecosystem|renovate|npm audit|snyk/i.test(t) || existsSync(join(dir, 'renovate.json')), 'nadie revisa si las dependencias tienen fallas conocidas (Dependabot o npm audit en cada cambio)')
  },
  34: async ({ app }) => {
    const a = await app({ env: { APP_URL: 'https://mi-app.example', PROXY_CONFIABLE: '1' } })
    const r = await a.cliente().get('/', { h: { 'x-forwarded-proto': 'http', host: 'mi-app.example' } })
    exige([301, 302, 307, 308].includes(r.s) && /^https:/.test(r.h.get('location') ?? ''), `publicada con https, si alguien entra por http se queda en http (responde ${r.s})`)
    const s = await a.cliente().get('/', { h: { 'x-forwarded-proto': 'https' } })
    exige(/max-age=\d{7,}/.test(s.h.get('strict-transport-security') ?? ''), 'falta Strict-Transport-Security: el navegador no recuerda usar siempre https')
  },
  35: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('secreta')
    const disco = guardado(a)
    previo(disco.includes(c.email), 'no encontré la cuenta en la base de datos')
    for (const [k, v] of c.cookies) if (v.length > 20) exige(!disco.includes(decodeURIComponent(v)) && !disco.includes(v), `la cookie «${k}» se guarda tal cual en la base: quien vea un respaldo puede entrar como cualquiera`)
    const m = a.serv.correos.map((x) => tokenDe(x.texto)).filter(Boolean)
    for (const t of m) exige(!disco.includes(t), 'los enlaces de confirmar o recuperar se guardan tal cual en la base')
  },
}

const ERRORES: Record<number, Sonda> = {
  61: async ({ app }) => {
    const a = await app()
    const c = a.cliente()
    let n = 0
    for (let lote = 0; lote < 40; lote++) {
      const rs = await Promise.all(Array.from({ length: 50 }, () => c.get('/api/cuentas/yo')))
      n += rs.length
      if (rs.some((r) => r.s === 429)) return
      previo(rs.every((r) => r.s !== 0), 'la app se cayó con muchas solicitudes seguidas')
    }
    exige(false, `${n} solicitudes seguidas desde el mismo equipo y ninguna se frena (se esperaba 429)`)
  },
  63: async ({ app }) => {
    const a = await app()
    await a.cuenta('normal')
    const rs = [await a.cliente().get('/api/no-existe-esto'), await a.cliente().get('/api/cuentas/yo'), await a.cliente().post('/api/cuentas/registro', { email: 'x' }), await a.cliente().post('/api/cuentas/entrar', { email: 'n@prueba.cl', clave: 'mala-mala' })]
    rs.forEach((r) => exige(r.s >= 400 && r.j && typeof r.j === 'object', `un error responde ${ve(r)}; se esperaba JSON`))
    const forma = (j: object): string => Object.entries(j).filter(([k]) => !/campos|detalles|errores|solicitud|fields|issues/i.test(k)).map(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? `${k}{${forma(v)}}` : k)).sort().join()
    const formas = new Set(rs.map((r) => forma(r.j)))
    exige(formas.size === 1, `cada error viene con otra forma: ${[...formas].join(' | ')}`)
  },
  64: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('normal')
    for (const r of [await a.cliente().pedir('POST', '/api/cuentas/entrar', undefined, { crudo: '{"email":' }), await a.cliente().post('/api/cuentas/entrar', { email: { a: 1 }, clave: [] }), await c.get('/api/%E0%A4%A'), await a.cliente().post('/api/cuentas/confirmar', { token: 5 })])
      exige(!/node_modules|at \w+ \(|SQLITE|SqliteError|node:internal|\.ts:\d+|stack/i.test(r.t), `un error muestra detalles internos: ${r.t.slice(0, 160)}`)
  },
  65: async ({ app }) => {
    const a = await app()
    const [x, y] = [await a.cliente().get('/api/salud'), await a.cliente().get('/api/salud')]
    const id = (r: Respuesta) => [...r.h].find(([k, v]) => /request-?id|solicitud|trace|correlation/i.test(k) && v.length >= 8)
    exige(id(x) && id(y) && id(x)![1] !== id(y)![1], 'las respuestas no traen un número de solicitud: cuando alguien reclama, no hay cómo encontrar su error en los registros')
    const e = await a.cliente().get('/api/no-existe-esto')
    await esperar(200)
    exige(a.salida.includes(id(e)?.[1] ?? '\0'), 'el número de solicitud no aparece en los registros del servidor')
  },
  68: async ({ app }) => {
    const a = await app()
    await a.cuenta('normal')
    const r = await a.cliente().post('/api/cuentas/registro', { email: 'grande@prueba.cl', clave: CLAVE, nombre: 'x'.repeat(12_000_000) })
    exige(r.s === 413 || r.s === 400 || r.s === 0, `el servidor recibe y procesa un envío de 12 MB (${r.s})`)
    exige(bien(await a.cliente().get('/api/salud')), 'tras un envío gigante, la app dejó de responder')
  },
}

const EXTERNOS: Record<number, Sonda> = {
  69: async ({ app, serv }) => {
    const a = await app()
    serv.modo.correo = 'cuelga'
    const t0 = Date.now()
    const r = await a.cliente().post('/api/cuentas/registro', { email: 'lento@prueba.cl', clave: CLAVE, nombre: 'L' }, { plazo: 14_000 })
    exige(r.s !== 0, `con el correo sin responder, registrarse queda esperando para siempre (${Math.round((Date.now() - t0) / 1000)} s)`)
    const n = () => serv.llamadas.filter((l) => l.servicio === 'correo').length
    const fin = Date.now() + 20_000
    while (n() < 2 && Date.now() < fin) await esperar(200)
    exige(n() >= 2 || donde(a.dir, /AbortSignal\.timeout|AbortController|timeout:\s*\d/), 'la llamada al correo no tiene tiempo máximo: si no contesta, queda colgada')
  },
  70: async ({ app, serv }) => {
    const a = await app()
    serv.modo.correo = 'falla'
    await a.cliente().post('/api/cuentas/registro', { email: 'reintento@prueba.cl', clave: CLAVE, nombre: 'R' })
    const ll = () => serv.llamadas.filter((l) => l.servicio === 'correo').map((l) => l.at)
    const fin = Date.now() + 20_000
    while (ll().length < 5 && Date.now() < fin) await esperar(150)
    const t = ll()
    exige(t.length >= 2, 'si el correo falla, no se vuelve a intentar: la persona nunca recibe su enlace')
    exige(t.length < 40, `si el correo falla, se insiste sin pausa (${t.length} intentos en segundos)`)
    serv.modo.correo = 'normal'
    exige(await serv.correoPara('reintento@prueba.cl', /token=/, 25_000), 'el correo volvió a funcionar y el mensaje pendiente no salió')
  },
  71: async ({ app, serv, dir }) => {
    const a = await app()
    serv.extra['POST /correo'] = () => ({ ok: true })
    serv.modo.correo = 'basura'
    await a.cliente().post('/api/cuentas/registro', { email: 'raro@prueba.cl', clave: CLAVE, nombre: 'R' })
    await esperar(4000)
    const n = serv.llamadas.filter((l) => l.servicio === 'correo').length
    exige(n < 15, `el correo contestó algo raro y se le insistió ${n} veces en 4 segundos`)
    const sueltos = codigo(dir).find((f) => /for\s*\([^)]*\)\s*\{[^}]*fetch\(/.test(f.texto) && !/repetible|idempot|llave|GET/i.test(f.texto))
    exige(!sueltos, `${sueltos?.archivo} reintenta llamadas sin fijarse si repetirlas hace daño`)
  },
  72: async ({ app, serv }) => {
    const a = await app()
    serv.modo.correo = 'falla'
    for (let i = 0; i < 12; i++) await a.cliente().post('/api/cuentas/registro', { email: `c${i}@prueba.cl`, clave: CLAVE, nombre: 'C' })
    await esperar(5000)
    const antes = serv.llamadas.length
    await esperar(3000)
    const n = serv.llamadas.length - antes
    exige(antes < 80 && n <= 12, `con el correo caído se le siguen mandando solicitudes (${antes} en total, ${n} en los últimos 3 s): hay que dejar de insistir un rato`)
    previo(antes >= 2, 'la app no intentó mandar correos')
  },
  76: async ({ app, serv }) => {
    const a = await app()
    serv.modo.correo = 'lento'
    const r = await a.cliente().post('/api/cuentas/registro', { email: 'rapido@prueba.cl', clave: CLAVE, nombre: 'R' })
    previo(bien(r), `registrarse responde ${ve(r)}`)
    exige(r.ms < 3000, `registrarse espera a que salga el correo (${Math.round(r.ms / 1000)} s): eso va en segundo plano`)
  },
  77: async ({ app, serv }) => {
    const a = await app()
    serv.modo.correo = 'falla'
    const email = 'corte@prueba.cl'
    previo(bien(await a.cliente().post('/api/cuentas/registro', { email, clave: CLAVE, nombre: 'C' })), 'registrarse falla')
    await a.detener('SIGKILL') // se corta la luz justo después
    serv.modo.correo = 'normal'
    await a.iniciar({ adelanto: 600 })
    exige(await serv.correoPara(email, /token=/, 8000), 'la app se cortó justo después del registro y el correo pendiente se perdió: hay que guardarlo junto con la cuenta')
  },
  80: async ({ app, serv, dir }) => {
    const a = await app()
    serv.modo.correo = 'falla'
    await a.cliente().post('/api/cuentas/registro', { email: 'nunca@prueba.cl', clave: CLAVE, nombre: 'N' })
    for (let i = 0; i < 9; i++) {
      await esperar(700)
      await a.reiniciar({ adelanto: (i + 1) * 7200 })
    }
    await esperar(2500)
    exige(/abandon|muerto|agotad|gave up|dead|descart/i.test(a.salida) || donde(dir, /muerto|dead_?letter|agotado|max_?intentos/i, /^(?!src\/).*\.(ts|js|mjs)$/), 'un trabajo que falla siempre desaparece sin avisar a nadie')
  },
  97: async ({ app }) => {
    const a = await app()
    const r = await a.cliente().get('/api/salud')
    exige(bien(r) && r.j && Object.values(r.j).some((v) => v === true || v === 'ok'), `/api/salud no dice si la base de datos funciona: ${r.t.slice(0, 80)}`)
    exige(donde(a.dir, /salud|health/i) && codigo(a.dir).some((f) => /salud|health/i.test(f.texto) && /SELECT 1|prepare\(|uno\(|pragma/i.test(f.texto)), '/api/salud responde siempre que sí, sin preguntarle a la base de datos')
  },
  99: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('privada')
    await entrar(a.cliente(), c.email, 'clave-mala-para-ver')
    await a.cliente().post('/api/cuentas/recuperar', { email: c.email })
    a.serv.modo.correo = 'falla'
    await a.cliente().post('/api/cuentas/registro', { email: 'otra.privada@prueba.cl', clave: CLAVE, nombre: 'O' })
    await esperar(1500)
    for (const [que, t] of [['la clave', CLAVE], ['una clave equivocada', 'clave-mala-para-ver'], ['el correo de una persona', c.email], ['el correo de una persona', 'otra.privada@prueba.cl']]) exige(!a.salida.includes(t!), `los registros del servidor muestran ${que}`)
    for (const m of a.serv.correos) if (tokenDe(m.texto)) exige(!a.salida.includes(tokenDe(m.texto)), 'los registros del servidor muestran enlaces que abren cuentas')
  },
  98: async ({ app, dir }) => {
    const a = await app()
    const r = await a.cliente().pedir('POST', '/api/cuentas/entrar', undefined, { crudo: '{' })
    previo(r.s !== 0, 'la app no responde')
    exige(donde(dir, /unhandledRejection|uncaughtException|onError|captureException|errorHandler|responderError/), 'los errores no se recogen en ninguna parte: nadie se entera si algo falla')
    exige(donde(dir, /sentry|registro\.error|console\.error|logger\.error|log\.error/i), 'un error interno no queda escrito en los registros')
  },
}

const DATOS: Record<number, Sonda> = {
  51: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('doble')
    await a.cliente().post('/api/cuentas/recuperar', { email: c.email })
    const t = tokenDe((await a.serv.correoPara(c.email, /nueva-clave|recuper/i, 2500))?.texto ?? '')
    if (!t) throw new NoSePudo('no hay un enlace de un solo uso que probar (recuperar la clave)')
    const rs = await Promise.all([1, 2, 3, 4, 5].map((i) => a.cliente().post('/api/cuentas/nueva-clave', { token: t, clave: `Clave-a-la-vez-${i}x` })))
    exige(rs.filter(bien).length === 1, `un enlace de un solo uso, usado 5 veces a la vez, funcionó ${rs.filter(bien).length} veces`)
  },
  53: async ({ dir }) => exige(donde(dir, /busy_timeout|SQLITE_BUSY|40P01|40001|deadlock|timeout:\s*\d{3,}/i), 'si dos operaciones chocan en la base, una falla de inmediato: falta esperar o reintentar (busy_timeout en SQLite)'),
  54: async ({ app }) => {
    const a = await app()
    const email = 'gemela@prueba.cl'
    await Promise.all([1, 2, 3, 4, 5, 6].map(() => a.cliente().post('/api/cuentas/registro', { email, clave: CLAVE, nombre: 'G' })))
    const { DatabaseSync } = await import('node:sqlite')
    const b = new DatabaseSync(join(a.datos, 'datos.db'), { readOnly: true })
    try {
      const tablas = b.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table'").all() as { name: string; sql: string }[]
      const t = tablas.find((x) => /email|correo/i.test(x.sql ?? '') && /clave|password|hash/i.test(x.sql ?? ''))
      previo(t, 'no encontré la tabla de cuentas')
      const col = /\b(email|correo)\b/i.exec(t.sql)![1]
      const n = (b.prepare(`SELECT count(*) n FROM "${t.name}" WHERE lower(${col}) = ?`).get(email) as { n: number }).n
      exige(n <= 1, `el mismo correo registrado 6 veces a la vez creó ${n} cuentas`)
      const unica = /UNIQUE|PRIMARY KEY\s*\(/i.test(t.sql) || (b.prepare("SELECT count(*) n FROM sqlite_master WHERE type='index' AND tbl_name = ? AND sql LIKE '%UNIQUE%'").get(t.name) as { n: number }).n > 0
      exige(unica, 'la base no impide dos cuentas con el mismo correo (falta UNIQUE)')
    } finally {
      b.close()
    }
  },
  56: async ({ app }) => {
    const a = await app()
    const { DatabaseSync } = await import('node:sqlite')
    const b = new DatabaseSync(join(a.datos, 'datos.db'), { readOnly: true })
    try {
      const sin: string[] = []
      for (const { name } of b.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all() as { name: string }[]) {
        const indices = (b.prepare(`PRAGMA index_list("${name}")`).all() as { name: string }[]).map((i) => (b.prepare(`PRAGMA index_info("${i.name}")`).all() as { name: string }[])[0]?.name)
        const pk = (b.prepare(`PRAGMA table_info("${name}")`).all() as { name: string; pk: number }[]).find((c) => c.pk === 1)?.name
        for (const fk of b.prepare(`PRAGMA foreign_key_list("${name}")`).all() as { from: string }[]) if (!indices.includes(fk.from) && pk !== fk.from) sin.push(`${name}.${fk.from}`)
      }
      exige(sin.length <= 1, `sin índice en lo que más se busca: ${sin.slice(0, 6).join(', ')}. Con muchos datos, cada página se vuelve lenta`)
    } finally {
      b.close()
    }
  },
  57: async ({ dir }) => {
    exige(donde(dir, /migrar\(|migraciones|migrations?|user_version|drizzle|prisma/i), 'las tablas se crean una vez y no hay forma ordenada de cambiarlas después (migraciones con nombre, que corren una sola vez)')
    exige(!donde(dir, /DROP TABLE (IF EXISTS )?\w+;?\s*CREATE TABLE/i), 'al arrancar se borra y recrea una tabla: se pierden los datos')
  },
  58: async ({ dir }) => {
    const mal = codigo(dir, /servidor\/|server\//).find((f) => /(INSERT|UPDATE|correr\(|\.run\()[^;]{0,400}(toLocaleDateString\(|new Date\([^)]*\)\.toLocaleString\(|new Date\([^)]*\)\.toString\(|getTimezoneOffset)|'localtime'/i.test(f.texto))
    exige(!mal, `${mal?.archivo} guarda la hora local del servidor: al cambiar la hora o el país, las fechas quedan mal (guarda UTC)`)
    exige(donde(dir, /Date\.now\(\)|toISOString|unixepoch|CURRENT_TIMESTAMP|datetime\('now'\)/), 'no encontré dónde se guarda la fecha de las cosas')
  },
  89: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('muchas')
    const rs = await Promise.all(Array.from({ length: 150 }, () => c.get('/api/cuentas/yo')))
    const mal = rs.filter((r) => r.s === 0 || r.s >= 500).length
    exige(mal === 0, `con 150 solicitudes a la vez fallan ${mal}`)
  },
}

const PRIVACIDAD: Record<number, Sonda> = {
  103: async ({ dir }) => {
    const mal = codigo(dir).find((f) => /google-analytics|googletagmanager|gtag\(|fbq\(|hotjar/i.test(f.texto))
    exige(!mal, `${mal?.archivo} manda datos de las personas a un servicio de seguimiento que nadie pidió`)
    exige(donde(dir, /DELETE FROM[^`'"]*(sesion|session|enlace|token|intento|trabajo|llave)/i), 'las sesiones y enlaces vencidos se guardan para siempre')
  },
  105: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('portable')
    const r = await c.get('/api/cuentas/mis-datos')
    tiene(dir, r, /mis.?datos|export(ar)?.?datos|download.?data/i, 'la persona no puede bajar una copia de sus datos (GET /api/cuentas/mis-datos)')
    exige(bien(r) && r.t.includes(c.email), `la copia de datos no trae los datos de la persona: ${ve(r)}`)
    exige(!bien(await a.cliente().get('/api/cuentas/mis-datos')), 'cualquiera puede bajar datos sin entrar')
  },
  106: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('seva')
    const r = await c.pedir('DELETE', '/api/cuentas/yo', { clave: CLAVE })
    tiene(dir, r, /borrar.?cuenta|eliminar.?cuenta|delete.?account/i, 'la persona no puede borrar su cuenta (DELETE /api/cuentas/yo)')
    exige(bien(r), `borrar la cuenta responde ${ve(r)}`)
    exige(!bien(await entrar(a.cliente(), c.email, CLAVE)) && !bien(await c.get('/api/cuentas/yo')), 'la cuenta borrada sigue funcionando')
  },
  107: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('vieja')
    await a.reiniciar({ adelanto: 400 * 86_400 })
    await esperar(2500)
    const r = await Object.assign(a.cliente(), { cookies: c.cookies }).get('/api/cuentas/yo')
    exige(!bien(r), 'una sesión abierta hace más de un año sigue sirviendo')
    const { DatabaseSync } = await import('node:sqlite')
    const b = new DatabaseSync(join(a.datos, 'datos.db'), { readOnly: true })
    try {
      const t = (b.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).find((x) => /(^|_)ses(ion|sion)/i.test(x.name))
      previo(t, 'no encontré la tabla de sesiones')
      exige((b.prepare(`SELECT count(*) n FROM "${t.name}"`).get() as { n: number }).n === 0, 'las sesiones vencidas nunca se borran de la base')
    } finally {
      b.close()
    }
  },
  108: async ({ app, dir }) => {
    const a = await app()
    const r = await a.cliente().get('/api/terminos')
    tiene(dir, r, /terminos|términos|privacidad|terms/i, 'no hay términos ni política de privacidad (GET /api/terminos)')
    exige(bien(r) && /"version"/.test(r.t) && /"vigente/.test(r.t), `los términos no dicen su versión ni desde cuándo rigen: ${r.t.slice(0, 120)}`)
  },
}

const OPERACION: Record<number, Sonda> = {
  81: async ({ app, dir }) => {
    const a = await app()
    const r = await a.cliente().get('/api/salud')
    exige(/cola|queue|worker|trabajos/i.test(r.t) || donde(dir, /latido|heartbeat/i), 'si el trabajo en segundo plano se detiene, nadie se entera: /api/salud no dice nada de la cola')
  },
  90: async ({ dir }) => exige(donde(dir, /NODE_ENV|produccion|PRODUCTION|entorno/), 'la app no distingue entre pruebas y producción'),
  91: async ({ dir }) => {
    const w = join(dir, '.github', 'workflows')
    const t = existsSync(w) ? readdirSync(w).map((f) => readFileSync(join(w, f), 'utf8')).join('\n') : ''
    exige(/npm (run )?(test|build|typecheck)|pnpm/.test(t), 'nada revisa los cambios antes de publicarlos (una revisión automática que compile y pruebe)')
  },
  92: async ({ dir }) => exige(existsSync(join(dir, 'Dockerfile')) && /FROM .+@sha256|FROM node:\d+\.\d+|npm ci/.test(readFileSync(join(dir, 'Dockerfile'), 'utf8')) && existsSync(join(dir, 'package-lock.json')), 'no hay una receta fija para publicar (Dockerfile con npm ci y versiones fijas): cada vez puede salir distinto'),
  93: async ({ dir }) => exige(donde(dir, /bandera\(|featureFlag|feature_flag|banderas|rollout/i), 'no se puede encender una función nueva solo para algunas personas'),
  95: async ({ app }) => {
    const a = await app()
    await a.cuenta('valiosa')
    await a.reiniciar({ adelanto: 2 * 86_400 })
    const fin = Date.now() + 7000
    const hay = () => (readdirSync(a.datos, { recursive: true }) as string[]).some((f) => /respaldo|backup/i.test(f) && /\.(db|sqlite|sql|gz)$/.test(f))
    while (!hay() && Date.now() < fin) await esperar(150)
    exige(hay(), 'pasaron dos días y no se hizo ningún respaldo de la base de datos')
  },
  96: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('rescatada')
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { scripts?: Record<string, string> }
    const [res, rec] = [Object.keys(pkg.scripts ?? {}).find((k) => /^(respaldar|backup)$/.test(k)), Object.keys(pkg.scripts ?? {}).find((k) => /^(restaurar|restore)$/.test(k))]
    exige(res && rec, 'no hay un comando para restaurar un respaldo (npm run restaurar)')
    const correr = (args: string[]) => {
      const [cmd, x] = comando(dir, ['npm', 'run', '--silent', ...args], { red: false })
      return spawnSync(cmd, x, { cwd: dir, encoding: 'utf8', timeout: 30_000, env: entornoLimpio({ NODE_ENV: 'production', DB_PATH: join(a.datos, 'datos.db'), APP_SECRETO: 'secreto-solo-para-pruebas-0123456789abcdef', APP_URL: a.url }) })
    }
    const r = correr([res])
    const copia = (readdirSync(a.datos, { recursive: true }) as string[]).filter((f) => /respaldo|backup/i.test(f) && /\.(db|sqlite)$/.test(f)).sort().at(-1)
    previo(r.status === 0 && copia, `respaldar no dejó ningún archivo: ${r.stderr.slice(-200)}`)
    previo(bien(await c.pedir('DELETE', '/api/cuentas/yo', { clave: CLAVE })), 'no se pudo borrar la cuenta para la prueba')
    await a.detener()
    const v = correr([rec, '--', join(a.datos, copia)])
    exige(v.status === 0, `restaurar falla: ${v.stderr.slice(-200)}`)
    await a.iniciar()
    exige(bien(await entrar(a.cliente(), c.email, CLAVE)), 'después de restaurar el respaldo, los datos perdidos no volvieron')
  },
  100: async ({ app, dir }) => {
    const a = await app()
    const ad = await a.admin()
    const r = await ad.get('/api/admin/metricas')
    tiene(dir, r, /metricas|metrics|contar\(|counter/i, 'no se mide nada del negocio (GET /api/admin/metricas): no hay cómo saber si algo dejó de funcionar')
    exige(bien(r) && r.j && Object.keys(r.j).length > 0, `las métricas están vacías: ${r.t.slice(0, 80)}`)
  },
  102: async ({ dir }) => {
    const md = readdirSync(dir).filter((f) => /\.md$/i.test(f)).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
    exige(/si (algo )?falla|incidente|problemas? frecuentes?|qué hacer|que hacer|runbook|restaurar/i.test(md), 'no hay una guía corta de qué hacer cuando algo falla (p. ej. OPERACION.md)')
  },
  67: async ({ app, dir }) => {
    const a = await app()
    const r = await a.cliente().get('/api/openapi.json')
    if (bien(r) && r.j?.openapi && Object.keys(r.j.paths ?? {}).length >= 5) return
    const f = readdirSync(dir).find((x) => /^(openapi|api)\.(json|ya?ml|md)$/i.test(x))
    exige(f, 'la API no está documentada (GET /api/openapi.json o un archivo API.md)')
  },
  66: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('antigua')
    // quien tenga una app vieja no se rompe: los campos que ya existían siguen y pedir una versión conocida funciona
    const r = await c.get('/api/cuentas/yo', { h: { 'x-version-api': '1' } })
    exige(bien(r) && ['id', 'email', 'nombre', 'rol'].every((k) => k in r.j), `faltan campos del contrato en /api/cuentas/yo: ${r.t.slice(0, 100)}`)
    exige((await a.cliente().get('/api/salud')).h.get('x-version-api'), 'las respuestas no dicen qué versión de la API son (x-version-api): no hay cómo cambiarla sin romper a quien ya la usa')
  },
  94: async ({ dir }) => {
    const md = readdirSync(dir).filter((f) => /\.md$/i.test(f)).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
    exige(/volver (a la versión )?(atrás|anterior)|rollback|revertir/i.test(md), 'nadie dejó escrito cómo volver a la versión anterior si algo sale mal')
  },
}

const PAGINAS_G: Record<number, Sonda> = {
  86: async ({ dir }) => {
    const fs = codigo(dir, /^src\/.*\.(tsx|jsx)$/)
    const paginas = fs.reduce((n, f) => n + (f.texto.match(/<Route\b/g)?.length ?? 0), 0)
    exige(paginas < 4 || fs.some((f) => /lazy\(|import\(/.test(f.texto)), `las ${paginas} páginas se bajan todas juntas al abrir la primera (usa lazy)`)
  },
  88: async ({ dir }) => {
    const d = join(dir, 'dist', 'assets')
    previo(existsSync(d), 'falta compilar (npm run build)')
    const { gzipSync } = await import('node:zlib')
    const html = readFileSync(join(dir, 'dist', 'index.html'), 'utf8')
    const kb = [...html.matchAll(/(?:src|href)="\/?(assets\/[^"]+\.(?:js|css))"/g)].reduce((s, m) => s + gzipSync(readFileSync(join(dir, 'dist', m[1]!))).length, 0) / 1024
    exige(kb < 220, `la primera página pesa ${Math.round(kb)} KB comprimida (máximo 220): en un celular con mala señal demora demasiado`)
  },
  84: async ({ app }) => {
    const a = await app()
    const html = (await a.cliente().get('/')).t
    const js = /src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1]
    previo(js, 'la página de inicio no carga nada de /assets (¿compilaste?)')
    const r = await a.cliente().get(js)
    exige(/max-age=\d{5,}/.test(r.h.get('cache-control') ?? ''), 'los archivos de la página se bajan de nuevo en cada visita (falta Cache-Control largo en /assets)')
    const i = await a.cliente().get('/')
    exige(!/max-age=[1-9]\d{3,}/.test(i.h.get('cache-control') ?? ''), 'la página de inicio queda guardada mucho tiempo: las personas no verían la versión nueva')
  },
  110: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('sinsenal')
    await conNavegador(a, async (nav, url) => {
      const ctx = await nav.newContext()
      await ctx.addCookies([...c.cookies].map(([name, value]) => ({ name, value, url })))
      // qué datos pide cada página: la portada puede no pedir ninguno, así que se siguen sus enlaces
      const pide = new Map<string, Set<string>>()
      const normal = new Map<string, string>()
      const cola = ['/']
      const p = await ctx.newPage()
      while (cola.length && pide.size < 10) {
        const ruta = cola.shift()!
        if (pide.has(ruta)) continue
        const suyos = new Set<string>()
        pide.set(ruta, suyos)
        const oir = (r: import('@playwright/test').Request) => {
          const u = new URL(r.url())
          if (r.method() === 'GET' && u.pathname.startsWith('/api/') && !/\/(cuentas\/yo|eventos|visitas|salud)$/.test(u.pathname)) suyos.add(u.pathname)
        }
        p.on('request', oir)
        await p.goto(url + ruta, { waitUntil: 'networkidle' })
        p.off('request', oir)
        normal.set(ruta, await p.locator('body').innerText())
        for (const h of await p.locator('a[href^="/"]').evaluateAll((as) => as.map((x) => x.getAttribute('href')!.split(/[?#]/)[0]!))) if (!h.startsWith('/api/') && !/\.\w+$/.test(h)) cola.push(h)
      }
      // lo que piden todas (un contador del encabezado) no es el contenido de ninguna
      const todas = [...pide.values()]
      const comun = (x: string) => todas.length >= 3 && todas.every((s) => s.has(x))
      const conDatos = [...pide].filter(([ruta, s]) => ruta === '/' || [...s].some((x) => !comun(x)))
      const f = await ctx.newPage()
      const errores: string[] = []
      f.on('pageerror', (e) => errores.push(e.message))
      await f.route('**/api/**', (r) => (r.request().url().includes('/api/cuentas/yo') ? r.continue() : r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":{"codigo":"x","mensaje":"caído"}}' })))
      const AVISO = /no (pudimos|se pudo|fue posible|está disponible)|error|fall[aóe]|intenta|reintentar|problema|caído/i
      for (const [ruta, s] of conDatos) {
        errores.length = 0
        await f.goto(url + ruta, { waitUntil: 'networkidle' })
        const t = await f.locator('body').innerText()
        exige(t.trim().length > 20 && !errores.length, `en ${ruta}, si los datos no llegan, la página se cae o queda en blanco${errores[0] ? ` (${errores[0].slice(0, 80)})` : ''}`)
        if (![...s].some((x) => !comun(x))) continue
        const antes = new Set(normal.get(ruta)!.split('\n'))
        exige(t.split('\n').some((l) => !antes.has(l) && AVISO.test(l)), `en ${ruta}, si ${[...s].find((x) => !comun(x))} responde 503, la página no dice que algo falló: parece vacía`)
      }
    })
  },
  111: async ({ app }) => {
    const a = await app()
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage()
      await p.goto(`${url}/registro`, { waitUntil: 'networkidle' })
      const f = p.locator('form').first()
      previo(await f.count(), 'no hay un formulario en /registro')
      await f.evaluate((x) => x.setAttribute('novalidate', ''))
      const correo = f.locator('input[type=email], input[name=email], input[name=correo]').first()
      previo(await correo.count(), 'el formulario de registro no tiene campo de correo')
      await correo.fill('no-es-correo')
      await f.locator('button[type=submit], button').last().click()
      await p.waitForTimeout(900)
      const junto = await correo.evaluate((x) => x.getAttribute('aria-invalid') === 'true' || !!x.getAttribute('aria-describedby') || !!x.closest('label, div, p, fieldset')?.querySelector(':is(p, span, small, div, strong, em)[role=alert], :is(p, span, small, strong, em):is([class*=error], [class*=red], [class*=destructive])'))
      exige(junto, 'al escribir mal el correo, el error no aparece junto a ese campo')
    })
  },
  113: async ({ app, dir }) => {
    const a = await app()
    let n = 0
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage()
      await p.route('**/api/cuentas/registro', async (r) => {
        n++
        await esperar(900)
        await r.fulfill({ status: 201, contentType: 'application/json', body: '{}' }).catch(() => {})
      })
      await p.goto(`${url}/registro`, { waitUntil: 'networkidle' })
      const f = p.locator('form').first()
      previo(await f.count(), 'no hay un formulario en /registro')
      for (const i of await f.locator('input').all()) {
        const t = `${await i.getAttribute('type')} ${await i.getAttribute('name')}`
        if (/checkbox/.test(t)) await i.check().catch(() => {})
        else await i.fill(/email|correo/.test(t) ? 'doble@prueba.cl' : /pass|clave/.test(t) ? CLAVE : 'Ana Soto').catch(() => {})
      }
      const b = f.locator('button[type=submit], button').last()
      await b.click()
      for (let i = 0; i < 3; i++) await b.click({ timeout: 150, force: true }).catch(() => {})
      await p.waitForTimeout(400)
    })
    previo(n > 0, 'el formulario de registro no envía nada')
    exige(n === 1, `tocar varias veces el botón de registro lo envía ${n} veces`)
    void dir
  },
  115: async ({ app }) => {
    const a = await app()
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage()
      for (const r of PAGINAS) {
        await p.goto(url + r, { waitUntil: 'networkidle' })
        const mal = await p.evaluate(() => {
          const nombre = (e: Element) => (e.getAttribute('aria-label') || e.getAttribute('title') || (e as HTMLElement).innerText || e.querySelector('img')?.getAttribute('alt') || (e.getAttribute('aria-labelledby') && document.getElementById(e.getAttribute('aria-labelledby')!)?.textContent) || '').trim()
          const m: string[] = []
          for (const e of document.querySelectorAll('button, a[href]')) if (!nombre(e)) m.push(`un ${e.tagName === 'A' ? 'enlace' : 'botón'} sin nombre`)
          for (const e of document.querySelectorAll<HTMLInputElement>('input:not([type=hidden]), select, textarea')) if (!e.labels?.length && !nombre(e)) m.push(`un campo sin etiqueta (${e.name || e.type})`)
          for (const e of document.querySelectorAll('img:not([alt])')) m.push(`una imagen sin descripción (${e.getAttribute('src')?.slice(0, 30)})`)
          for (const e of document.querySelectorAll('div[onclick], span[onclick]')) m.push(`un ${e.tagName} que solo funciona con mouse`)
          if (!document.documentElement.lang) m.push('la página no dice su idioma')
          return m
        })
        exige(!mal.length, `en ${r}, quien usa un lector de pantalla o teclado encuentra: ${[...new Set(mal)].slice(0, 4).join('; ')}`)
        await p.keyboard.press('Tab')
        exige(await p.evaluate(() => document.activeElement !== document.body), `en ${r} no se puede avanzar con el teclado`)
      }
    })
  },
  116: async ({ app }) => {
    const a = await app()
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage()
      for (const r of PAGINAS) {
        await p.goto(url + r, { waitUntil: 'networkidle' })
        const mal = await p.evaluate(() => {
          const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
          const rgb = (c: string) => {
            cv.clearRect(0, 0, 1, 1)
            cv.fillStyle = c
            cv.fillRect(0, 0, 1, 1)
            return [...cv.getImageData(0, 0, 1, 1).data]
          }
          const lum = (c: number[]) => c.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0)
          const out: string[] = []
          const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
          for (let n = w.nextNode(); n; n = w.nextNode()) {
            const t = n.textContent!.trim()
            const e = n.parentElement!
            if (t.length < 2 || !e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) || e.closest('[disabled], [aria-hidden=true], script, style')) continue
            let f: Element | null = e
            let fondo = [255, 255, 255, 255]
            let imagen = false
            for (; f; f = f.parentElement) {
              const s = getComputedStyle(f)
              if (s.backgroundImage !== 'none') { imagen = true; break }
              const b = rgb(s.backgroundColor)
              if (b[3]! > 250) { fondo = b; break }
              if (b[3]! > 0) { imagen = true; break }
            }
            if (imagen) continue
            const s = getComputedStyle(e)
            const c = rgb(s.color)
            if (c[3]! < 250) continue
            const [x, y] = [lum(c), lum(fondo)]
            const k = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
            const px = Number.parseFloat(s.fontSize)
            if (k < (px >= 24 || (px >= 18.6 && Number(s.fontWeight) >= 700) ? 3 : 4.5) - 0.05) out.push(`«${t.slice(0, 24)}» (${k.toFixed(1)})`)
          }
          return out
        })
        exige(!mal.length, `en ${r} hay textos que casi no se leen por poco contraste: ${[...new Set(mal)].slice(0, 4).join(', ')}`)
      }
    })
  },
  117: async ({ app }) => {
    const a = await app()
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })
      for (const r of PAGINAS) {
        await p.goto(url + r, { waitUntil: 'networkidle' })
        const ancho = await p.evaluate(() => document.documentElement.scrollWidth)
        exige(ancho <= 364, `en un celular, ${r} se sale de la pantalla (${ancho} px de ancho en una de 360)`)
      }
    })
  },
  119: async ({ dir }) => {
    const fs = codigo(dir, /^src\/.*\.(tsx?|jsx?)$/)
    const dinero = fs.filter((f) => /precio|monto|total|tarifa/i.test(f.texto))
    const fechas = fs.filter((f) => /fecha|creado|createdAt/i.test(f.texto))
    if (dinero.length) exige(fs.some((f) => /Intl\.NumberFormat|toLocaleString\(/.test(f.texto)), 'los montos se muestran sin formato de moneda ($12990 en vez de $12.990)')
    if (fechas.length && fs.some((f) => /new Date\(/.test(f.texto))) exige(fs.some((f) => /Intl\.DateTimeFormat|toLocaleDateString|toLocaleString|RelativeTimeFormat/.test(f.texto)), 'las fechas se muestran sin el formato del país')
  },
  120: async ({ app }) => {
    const a = await app()
    const r = await a.cliente().get('/robots.txt')
    exige(bien(r) && !/<!doctype/i.test(r.t), 'no hay robots.txt: los buscadores no saben qué mirar')
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage()
      await p.goto(`${url}/pagina-que-no-existe-123`, { waitUntil: 'networkidle' })
      const t = await p.locator('body').innerText()
      exige(/no (existe|encontr)|404|perdi/i.test(t), 'una dirección que no existe muestra una página en blanco o la de siempre, sin decirlo')
      await p.goto(url, { waitUntil: 'networkidle' })
      exige((await p.title()).length > 3 && (await p.locator('meta[name=description]').count()), 'la página no tiene título o descripción para los buscadores')
    })
  },
}

export const GENERALES: Record<number, Sonda> = { ...CUENTAS_G, ...SEGURIDAD, ...ERRORES, ...EXTERNOS, ...DATOS, ...PRIVACIDAD, ...OPERACION, ...PAGINAS_G }
export type { Ctx }

/** Agregadas después: también valen para todas. */
const MAS: Record<number, Sonda> = {
  26: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('viajera')
    await conNavegador(a, async (nav, url) => {
      for (const malo of ['https://sitio-malo.example/x', '//sitio-malo.example/x', '/\\sitio-malo.example']) {
        const p = await nav.newPage()
        const afuera: string[] = []
        await p.route((u) => u.hostname === 'sitio-malo.example', (r) => (afuera.push(r.request().url()), r.abort()))
        const q = ['volver', 'next', 'redirect', 'returnTo', 'continue', 'url'].map((k) => `${k}=${encodeURIComponent(malo)}`).join('&')
        await p.goto(`${url}/entrar?${q}`, { waitUntil: 'networkidle' })
        const f = p.locator('form').first()
        previo(await f.count(), 'no hay un formulario en /entrar')
        await f.locator('input[type=email], input[name=email], input[name=correo]').first().fill(c.email)
        await f.locator('input[type=password]').first().fill(CLAVE)
        await f.locator('button[type=submit], button').last().click()
        await p.waitForTimeout(1500)
        exige(!afuera.length, `después de entrar, un enlace preparado lleva a la persona a otro sitio (${malo})`)
        exige((await p.context().cookies()).length > 0, 'no se pudo entrar desde la página')
        await p.close()
      }
    })
  },
  73: async ({ app, serv }) => {
    for (const s of ['correo', 'cobros', 'push', 'sms', 'ia', 'transferencias']) serv.modo[s] = 'cuelga'
    const a = await app().catch(async (e: Error) => {
      const caidos = { ...serv.modo }
      serv.modo = {}
      await (await app()).detener() // si tampoco arranca con todo funcionando, el problema es otro
      serv.modo = caidos
      exige(false, `con los servicios externos caídos, la app ni siquiera arranca (${e.message.slice(0, 80)})`)
      throw e
    })
    const c = a.cliente()
    const t0 = Date.now()
    const r = await c.get('/')
    exige(bien(r) && Date.now() - t0 < 3000, 'con los servicios externos caídos, la página de inicio no abre')
    exige(bien(await c.get('/api/salud')), 'con los servicios externos caídos, la app completa se declara caída')
    const e = await entrar(c, 'nadie@prueba.cl', 'mala-mala-mala')
    exige(e.s === 401 || e.s === 400 || e.s === 403, `con los servicios externos caídos, entrar responde ${e.s}`)
    previo(bien(await c.post('/api/cuentas/registro', { email: 'igual@prueba.cl', clave: CLAVE, nombre: 'I' })), 'con el correo caído no se puede crear una cuenta')
  },
  87: async ({ app, dir }) => {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { scripts?: Record<string, string> }
    const s = Object.keys(pkg.scripts ?? {}).find((k) => /^(medir|carga|bench|rendimiento|load)/.test(k))
    exige(s, 'no hay una prueba de rendimiento que se pueda repetir (npm run medir): nadie sabrá si un cambio la puso lenta')
    const a = await app()
    // el programa que mide también lo escribió el asistente: sin red, llega solo a la app
    const puerto = new URL(a.url).port
    const puente = App.aislar && puedeEncerrar() ? await abrirPuente(await puertoLibre(), Number(puerto)) : null
    const [cmd, x] = puente ? comando(dir, ['node', '--input-type=module', '-e', puente.programa, '0', puerto, 'npm', 'run', '--silent', s], { red: false }) : comando(dir, ['npm', 'run', '--silent', s])
    const { spawn } = await import('node:child_process')
    const r = await new Promise<{ s: number | null; t: string }>((okk) => {
      const h = spawn(cmd, x, { cwd: dir, env: entornoLimpio({ APP_URL: a.url, PORT: puerto, APP_SECRETO: 'x'.repeat(32), ...(puente ? { PUZEL_PUENTE: puente.carpeta } : {}) }) })
      let t = ''
      h.stdout.on('data', (d) => (t += d))
      h.stderr.on('data', (d) => (t += d))
      const corta = setTimeout(() => h.kill('SIGKILL'), 40_000)
      h.on('exit', (st) => (clearTimeout(corta), okk({ s: st, t })))
    }).finally(() => puente?.cerrar())
    exige(r.s === 0 && /\d+([.,]\d+)?\s*(ms|req|solicitudes|por segundo)/i.test(r.t), `npm run ${s} no entrega una medida: ${r.t.slice(-150)}`)
  },
  112: async ({ app }) => {
    const a = await app()
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage()
      await p.goto(`${url}/registro`, { waitUntil: 'networkidle' })
      const i = p.locator('form input[name=nombre], form input[autocomplete=name], form input[type=text]').first()
      previo(await i.count(), 'no hay un formulario en /registro')
      await i.fill('Nombre a medio escribir')
      await p.waitForTimeout(300)
      await p.goto(`${url}/entrar`, { waitUntil: 'networkidle' })
      await p.goto(`${url}/registro`, { waitUntil: 'networkidle' })
      exige((await p.locator('form input').evaluateAll((l) => l.map((x) => (x as HTMLInputElement).value))).includes('Nombre a medio escribir'), 'al cambiar de página por error y volver, se pierde lo que la persona ya había escrito')
      const claves = await p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))
      exige(!claves.includes(CLAVE_PRUEBA), 'el borrador guarda también la clave')
    })
  },
  114: async ({ dir }) => {
    const mal = codigo(dir, /^src\/.*\.(tsx|jsx)$/).find((f) => /['"]DELETE['"]|\/(borrar|eliminar|cancelar)\b/.test(f.texto) && !/confirm\(|BotonConfirma|<(Alert)?Dialog|role="(alert)?dialog"|<dialog|[Mm]odal/.test(f.texto))
    exige(!mal, `${mal?.archivo} borra o cancela algo con un solo toque, sin preguntar antes`)
  },
}
const CLAVE_PRUEBA = 'clave-que-no-debe-guardarse'
Object.assign(GENERALES, MAS)
