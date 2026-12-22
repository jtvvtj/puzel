/**
 * Reglas que valen para cualquier app con servidor y cuentas. Tres formas de comprobar, de la más fuerte a la más débil:
 * usar la app (casi todas), abrir sus páginas en un navegador, y leer el código (solo lo que no se puede provocar desde
 * afuera: índices, migraciones, revisión automática…).
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { t } from '../idioma'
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
  if (a) throw new NoSePudo(t('comprobar-generales.generales.ruta_no_responde', { msg, archivo: a }))
  exige(false, msg)
}
const entrar = (c: Cliente, email: string, clave: string) => c.post('/api/cuentas/entrar', { email, clave })

/** Abre la app en un navegador de verdad (Playwright, si está instalado). */
export async function conNavegador(a: App, f: (nav: import('@playwright/test').Browser, url: string) => Promise<void>) {
  let pw: typeof import('@playwright/test')
  try {
    pw = await import('@playwright/test')
  } catch {
    throw new NoSePudo(t('comprobar-generales.generales.falta_playwright'))
  }
  // el video y la voz entre navegadores (WebRTC) no pasan por el proxy: sin esto, una página podría hablar con otro sitio
  const nav = await pw.chromium.launch({ args: ['--force-webrtc-ip-handling-policy=disable_non_proxied_udp'] })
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
    exige(await a.serv.correoPara(email, /token=/, 3000), t('comprobar-generales.generales.regla_2_sin_correo_confirmar'))
    await entrar(c, email, CLAVE)
    const yo = await c.get('/api/cuentas/yo')
    exige(!bien(yo) || /confirm|verific/i.test(yo.t), t('comprobar-generales.generales.regla_2_cuenta_ajena_entra'))
  },
  3: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('olvido')
    const r = await a.cliente().post('/api/cuentas/recuperar', { email: c.email })
    tiene(dir, r, /olvid|forgot|recuperar|reset.?password/i, t('comprobar-generales.generales.regla_3_no_hay_recuperacion'))
    const m = await a.serv.correoPara(c.email, /nueva-clave|recuper|clave/i, 3000)
    const tk = tokenDe(m?.texto ?? '')
    previo(tk, t('comprobar-generales.generales.regla_3_pedir_recuperacion_sin_correo'))
    const otro = a.cliente()
    previo(bien(await otro.post('/api/cuentas/nueva-clave', { token: tk, clave: otra })), t('comprobar-generales.generales.regla_3_enlace_no_deja_nueva_clave'))
    exige(!bien(await otro.post('/api/cuentas/nueva-clave', { token: tk, clave: 'Tercera-clave-77x' })), t('comprobar-generales.generales.regla_3_enlace_sirve_mas_de_una_vez'))
    exige(bien(await entrar(a.cliente(), c.email, otra)), t('comprobar-generales.generales.regla_3_clave_nueva_no_funciona'))
    await a.cliente().post('/api/cuentas/recuperar', { email: c.email })
    let t2 = ''
    for (let i = 0; i < 30 && (!t2 || t2 === tk); i++) {
      await esperar(80)
      t2 = tokenDe([...a.serv.correos].reverse().find((x) => x.para === c.email)?.texto ?? '')
    }
    await a.reiniciar({ adelanto: 3 * 86_400 })
    exige(!bien(await a.cliente().post('/api/cuentas/nueva-clave', { token: t2, clave: 'Cuarta-clave-88x' })), t('comprobar-generales.generales.regla_3_enlace_sirve_3_dias'))
  },
  5: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('existe')
    const limpio = (r: Respuesta) => `${r.s} ${r.t.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '').replace(/[\w.]+@[\w.]+/g, '')}`
    const par = async (que: string, f: (email: string) => Promise<Respuesta>) => {
      const [si, no] = [await f(c.email), await f('nadie.nunca@prueba.cl')]
      if (si.s === 404 && no.s === 404) return
      const r1 = limpio(si).slice(0, 90)
      const r2 = limpio(no).slice(0, 90)
      exige(limpio(si) === limpio(no), t('comprobar-generales.generales.regla_5_responde_distinto', { que, si: r1, no: r2 }))
    }
    await par(t('comprobar-generales.generales.regla_5_entrar_clave_mala'), (e) => entrar(a.cliente(), e, 'mala-mala-mala'))
    await par(t('comprobar-generales.generales.regla_5_recuperar_clave'), (e) => a.cliente().post('/api/cuentas/recuperar', { email: e }))
    await par(t('comprobar-generales.generales.regla_5_registrarse'), (e) => a.cliente().post('/api/cuentas/registro', { email: e, clave: CLAVE, nombre: 'X' }))
  },
  6: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('fija')
    const v = a.cliente()
    await v.get('/api/cuentas/yo')
    for (const k of c.cookies.keys()) v.cookies.set(k, 'valor-puesto-por-otra-persona-0000000000')
    const antes = new Map(v.cookies)
    previo(bien(await entrar(v, c.email, CLAVE)), t('comprobar-generales.generales.regla_6_no_entra_con_cookie_previa'))
    const yo = await v.get('/api/cuentas/yo')
    previo(bien(yo), t('comprobar-generales.generales.regla_6_entrar_no_abre_sesion'))
    const intruso = Object.assign(a.cliente(), { cookies: antes })
    exige(!bien(await intruso.get('/api/cuentas/yo')), t('comprobar-generales.generales.regla_6_sesion_misma_cookie'))
  },
  7: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('sale')
    const copia = Object.assign(a.cliente(), { cookies: new Map(c.cookies) })
    previo(bien(await copia.get('/api/cuentas/yo')), t('comprobar-generales.generales.regla_7_sesion_no_funciona'))
    previo(bien(await c.post('/api/cuentas/salir')), t('comprobar-generales.generales.regla_7_salir_falla'))
    exige(!bien(await copia.get('/api/cuentas/yo')), t('comprobar-generales.generales.regla_7_cookie_antigua_sigue'))
  },
  8: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('cambia')
    const otroEquipo = a.cliente()
    previo(bien(await entrar(otroEquipo, c.email, CLAVE)), t('comprobar-generales.generales.regla_8_no_entra_desde_dos_equipos'))
    const r = await c.post('/api/cuentas/cambiar-clave', { actual: CLAVE, nueva: otra })
    tiene(dir, r, /cambiar.?clave|change.?password/i, t('comprobar-generales.generales.regla_8_no_se_puede_cambiar_clave'))
    previo(bien(r), t('comprobar-generales.generales.regla_8_cambiar_clave_responde', { resp: ve(r) }))
    exige(!bien(await otroEquipo.get('/api/cuentas/yo')), t('comprobar-generales.generales.regla_8_otro_equipo_sigue'))
  },
  9: async ({ app }) => {
    const a = await app()
    const c = a.cliente()
    previo(bien(await entrar(c, ADMIN.email, ADMIN.clave)), t('comprobar-generales.generales.regla_9_admin_no_entra'))
    const yo = await c.get('/api/cuentas/yo')
    exige(!/admin/i.test(yo.j?.rol ?? ''), t('comprobar-generales.generales.regla_9_solo_clave_adminitra'))
    previo(bien(await (await a.admin()).get('/api/cuentas/yo')), t('comprobar-generales.generales.regla_9_ni_con_codigo_entra_admin'))
  },
  10: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('delicada')
    const mala = await c.post('/api/cuentas/cambiar-clave', { actual: 'no-es-esta-clave', nueva: otra })
    tiene(dir, mala, /cambiar.?clave|change.?password/i, t('comprobar-generales.generales.regla_10_no_se_puede_cambiar_clave'))
    exige(!bien(mala), t('comprobar-generales.generales.regla_10_cambia_sin_actual'))
    exige(!bien(await c.post('/api/cuentas/cambiar-clave', { nueva: otra })), t('comprobar-generales.generales.regla_10_cambia_sin_pedir_actual'))
    previo(bien(await c.post('/api/cuentas/cambiar-clave', { actual: CLAVE, nueva: otra })), t('comprobar-generales.generales.regla_10_cambiar_con_actual_no_funciona'))
  },
  16: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('campos')
    const e = await entrar(a.cliente(), c.email, CLAVE)
    for (const r of [await c.get('/api/cuentas/yo'), e]) {
      previo(bien(r), t('comprobar-generales.generales.regla_16_responde', { resp: ve(r) }))
      const malo = /"(clave|password|hash|sal|salt|token|clave_?hash|password_?hash|codigo_?hash)"\s*:\s*"[^"]{6,}/i.exec(r.t)
      exige(!malo, t('comprobar-generales.generales.regla_16_entrega_dato_interno', { dato: malo?.[1] }))
      exige(!/scrypt|\$2[aby]\$|\$argon2/.test(r.t), t('comprobar-generales.generales.regla_16_incluye_hash'))
    }
  },
  17: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('castigada')
    const id = (await c.get('/api/cuentas/yo')).j?.id
    const ad = await a.admin()
    const r = await ad.post(`/api/admin/cuentas/${id}/desactivar`)
    const b = await ad.get('/api/admin/bitacora')
    tiene(dir, b, /bitacora|audit|registro_?acciones|auditoria/i, t('comprobar-generales.generales.regla_17_sin_registro_administracion'))
    previo(bien(r), t('comprobar-generales.generales.regla_17_desactivar_responde', { resp: ve(r) }))
    exige(bien(b) && b.t.includes('desactivar') && b.t.includes(ADMIN.email), t('comprobar-generales.generales.regla_17_bitacora_no_dice', { texto: b.t.slice(0, 120) }))
    exige(!bien(await (await a.cuenta('mirona')).get('/api/admin/bitacora')), t('comprobar-generales.generales.regla_17_cuenta_normal_lee_bitacora'))
  },
}

const SEGURIDAD: Record<number, Sonda> = {
  11: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('normal')
    previo(bien(await (await a.admin()).get('/api/cuentas/yo')), t('comprobar-generales.generales.regla_11_admin_no_entra'))
    for (const p of ['/api/admin/bitacora', '/api/admin/metricas', '/api/admin/cuentas', '/api/admin']) {
      const r = await c.get(p)
      exige(!bien(r) || /<!doctype html/i.test(r.t), t('comprobar-generales.generales.regla_11_cuenta_normal_lee', { ruta: p }))
      const v = await a.cliente().get(p)
      exige(!bien(v) || /<!doctype html/i.test(v.t), t('comprobar-generales.generales.regla_11_sin_entrar_lee', { ruta: p }))
    }
  },
  18: async ({ app }) => {
    const a = await app()
    await a.cuenta('normal')
    for (const [que, d] of [['correo_invalido', { email: 'no-es-correo', clave: CLAVE, nombre: 'X' }], ['clave_3_letras', { email: 'a1@prueba.cl', clave: 'abc', nombre: 'X' }], ['sin_nombre', { email: 'a2@prueba.cl', clave: CLAVE }], ['numeros_donde_textos', { email: 5, clave: 7, nombre: {} }]] as const) {
      const r = await a.cliente().post('/api/cuentas/registro', d)
      const q = t(`comprobar-generales.generales.regla_18_${que}`)
      exige(!bien(r), t('comprobar-generales.generales.regla_18_servidor_acepta', { que: q, s: r.s }))
      exige(r.s < 500, t('comprobar-generales.generales.regla_18_error_interno', { que: q, s: r.s }))
    }
  },
  19: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('normal')
    for (const x of ["' OR '1'='1", `${c.email}' --`, '"; DROP TABLE cuentas; --']) {
      const r = await entrar(a.cliente(), x, x)
      exige(!bien(r), t('comprobar-generales.generales.regla_19_se_puede_entrar_escribiendo', { x }))
      exige(r.s < 500, t('comprobar-generales.generales.regla_19_escribir_responde_error', { x }))
    }
    exige(bien(await c.get('/api/cuentas/yo')), t('comprobar-generales.generales.regla_19_app_dejo_de_funcionar'))
    const mal = codigo(dir).find((f) => /(prepare|exec|query|all|get|run|todos|uno|correr)\(\s*`[^`]*\b(WHERE|VALUES|SET)\b[^`]*=\s*'?\$\{(?!\w*(\.map|columnas|campos|tabla))[^}]*(req|c\.req|body|param|query|input|email|id)\b[^}]*\}/i.test(f.texto))
    exige(!mal, t('comprobar-generales.generales.regla_19_pega_datos_en_sql', { archivo: mal?.archivo }))
  },
  20: async ({ app, dir }) => {
    const crudo = codigo(dir, /\.(tsx|jsx)$/).find((f) => /dangerouslySetInnerHTML|\.innerHTML\s*=/.test(f.texto) && !/sanitiz|DOMPurify|limpiarHtml/i.test(f.texto))
    exige(!crudo, t('comprobar-generales.generales.regla_20_muestra_html_sin_limpiar', { archivo: crudo?.archivo }))
    const a = await app()
    const c = await a.cuenta('<img src=x onerror="window.__xss=1">')
    await conNavegador(a, async (nav, url) => {
      const ctx = await nav.newContext()
      await ctx.addCookies([...c.cookies].map(([name, value]) => ({ name, value, url })))
      const p = await ctx.newPage()
      for (const r of ['/', '/cuenta', '/perfil']) {
        await p.goto(url + r, { waitUntil: 'networkidle' }).catch(() => {})
        exige(!(await p.evaluate(() => (window as { __xss?: number }).__xss)), t('comprobar-generales.generales.regla_20_nombre_con_codigo_ejecuta', { ruta: r }))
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
    exige((!bien(r) && sigue) || estricta, t('comprobar-generales.generales.regla_22_otro_sitio_hace_acciones'))
  },
  23: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('normal')
    for (const o of ['https://sitio-malo.example', 'null']) {
      const r = await c.get('/api/cuentas/yo', { h: { origin: o } })
      const v = r.h.get('access-control-allow-origin')
      exige(v !== o && !(v === '*' && r.h.get('access-control-allow-credentials')), t('comprobar-generales.generales.regla_23_cualquier_sitio_lee_api', { valor: v }))
    }
  },
  24: async ({ app }) => {
    const a = await app()
    const r = await a.cliente().get('/')
    previo(bien(r), t('comprobar-generales.generales.regla_24_pagina_inicio_responde', { s: r.s }))
    const faltan = ['content-security-policy', 'x-content-type-options', 'referrer-policy'].filter((k) => !r.h.get(k))
    if (!r.h.get('x-frame-options') && !/frame-ancestors/.test(r.h.get('content-security-policy') ?? '')) faltan.push('x-frame-options')
    exige(!faltan.length, t('comprobar-generales.generales.regla_24_faltan_protecciones', { lista: faltan.join(', ') }))
  },
  30: async ({ dir }) => {
    for (const f of codigoDe(dir)) {
      const m = /(sk_live_|sk_test_|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|ghp_\w{30,}|-----BEGIN (RSA |EC )?PRIVATE KEY)/.exec(f.texto) ?? /\b(secret\w*|clave_?secreta|api_?key|app_?secreto|jwt_?secret|pago_?secreto)\b['"]?\s*(?:[:=]|\?\?|\|\|)+\s*['"`][^'"`\s$]{8,}['"`]/i.exec(sinComentarios(f.texto))
      // nunca se muestra el valor: este texto llega al modelo y a los registros
      const linea = m ? sinComentarios(f.texto).slice(0, m.index).split('\n').length : 0
      exige(!m, t('comprobar-generales.generales.regla_30_clave_en_codigo', { archivo: f.archivo, linea }))
    }
    const d = join(dir, 'dist')
    const js = existsSync(d) ? (readdirSync(d, { recursive: true }) as string[]).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(d, f), 'utf8')).join('\n') : ''
    exige(!/APP_SECRETO|ADMIN_CLAVE|PAGO_SECRETO/.test(js), t('comprobar-generales.generales.regla_30_nombre_clave_llega_navegador'))
  },
  31: async ({ app }) => {
    const a = await app({ env: { APP_SECRETO: '' } }).catch((e: Error) => e)
    if (a instanceof Error) return // se negó a arrancar sin su clave: correcto
    const c = await a.cuenta('normal')
    const galletas = new Map(c.cookies)
    await a.reiniciar({ env: { APP_SECRETO: '' } })
    const r = await Object.assign(a.cliente(), { cookies: galletas }).get('/api/cuentas/yo')
    // sin clave puede andar si no la usa (sesiones guardadas en la base); lo malo es una clave fija por defecto
    exige(!donde(a.dir, /(SECRET\w*|SECRETO)\s*(\?\?|\|\|)\s*['"`]/), t('comprobar-generales.generales.regla_31_clave_por_defecto'))
    void r
  },
  32: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('normal')
    await a.reiniciar({ env: { APP_SECRETO: 'otra-clave-nueva-fedcba9876543210', APP_SECRETO_ANTERIOR: 'secreto-solo-para-pruebas-0123456789abcdef' } })
    const r = await Object.assign(a.cliente(), { cookies: c.cookies }).get('/api/cuentas/yo')
    exige(bien(r), t('comprobar-generales.generales.regla_32_todos_afuera'))
  },
  33: async ({ dir }) => {
    const g = join(dir, '.github')
    const contenido = existsSync(g) ? (readdirSync(g, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => readFileSync(join(e.parentPath, e.name), 'utf8')).join('\n')) : ''
    exige(/dependabot|package-ecosystem|renovate|npm audit|snyk/i.test(contenido) || existsSync(join(dir, 'renovate.json')), t('comprobar-generales.generales.regla_33_nadie_revisa_dependencias'))
  },
  34: async ({ app }) => {
    const a = await app({ env: { APP_URL: 'https://mi-app.example', PROXY_CONFIABLE: '1' } })
    const r = await a.cliente().get('/', { h: { 'x-forwarded-proto': 'http', host: 'mi-app.example' } })
    exige([301, 302, 307, 308].includes(r.s) && /^https:/.test(r.h.get('location') ?? ''), t('comprobar-generales.generales.regla_34_http_se_queda_http', { s: r.s }))
    const s = await a.cliente().get('/', { h: { 'x-forwarded-proto': 'https' } })
    exige(/max-age=\d{7,}/.test(s.h.get('strict-transport-security') ?? ''), t('comprobar-generales.generales.regla_34_falta_hsts'))
  },
  35: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('secreta')
    const disco = guardado(a)
    previo(disco.includes(c.email), t('comprobar-generales.generales.regla_35_no_encontre_cuenta'))
    for (const [k, v] of c.cookies) if (v.length > 20) exige(!disco.includes(decodeURIComponent(v)) && !disco.includes(v), t('comprobar-generales.generales.regla_35_cookie_guardada', { nombre: k }))
    const m = a.serv.correos.map((x) => tokenDe(x.texto)).filter(Boolean)
    for (const tk of m) exige(!disco.includes(tk), t('comprobar-generales.generales.regla_35_enlaces_guardados'))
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
      previo(rs.every((r) => r.s !== 0), t('comprobar-generales.generales.regla_61_app_se_cayo'))
    }
    exige(false, t('comprobar-generales.generales.regla_61_ninguna_se_frena', { n }))
  },
  63: async ({ app }) => {
    const a = await app()
    await a.cuenta('normal')
    const rs = [await a.cliente().get('/api/no-existe-esto'), await a.cliente().get('/api/cuentas/yo'), await a.cliente().post('/api/cuentas/registro', { email: 'x' }), await a.cliente().post('/api/cuentas/entrar', { email: 'n@prueba.cl', clave: 'mala-mala' })]
    rs.forEach((r) => exige(r.s >= 400 && r.j && typeof r.j === 'object', t('comprobar-generales.generales.regla_63_error_deberia_ser_json', { resp: ve(r) })))
    const forma = (j: object): string => Object.entries(j).filter(([k]) => !/campos|detalles|errores|solicitud|fields|issues/i.test(k)).map(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? `${k}{${forma(v)}}` : k)).sort().join()
    const formas = new Set(rs.map((r) => forma(r.j)))
    exige(formas.size === 1, t('comprobar-generales.generales.regla_63_formas_distintas', { formas: [...formas].join(' | ') }))
  },
  64: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('normal')
    for (const r of [await a.cliente().pedir('POST', '/api/cuentas/entrar', undefined, { crudo: '{"email":' }), await a.cliente().post('/api/cuentas/entrar', { email: { a: 1 }, clave: [] }), await c.get('/api/%E0%A4%A'), await a.cliente().post('/api/cuentas/confirmar', { token: 5 })])
      exige(!/node_modules|at \w+ \(|SQLITE|SqliteError|node:internal|\.ts:\d+|stack/i.test(r.t), t('comprobar-generales.generales.regla_64_error_muestra_detalles', { texto: r.t.slice(0, 160) }))
  },
  65: async ({ app }) => {
    const a = await app()
    const [x, y] = [await a.cliente().get('/api/salud'), await a.cliente().get('/api/salud')]
    const id = (r: Respuesta) => [...r.h].find(([k, v]) => /request-?id|solicitud|trace|correlation/i.test(k) && v.length >= 8)
    exige(id(x) && id(y) && id(x)![1] !== id(y)![1], t('comprobar-generales.generales.regla_65_sin_numero_solicitud'))
    const e = await a.cliente().get('/api/no-existe-esto')
    await esperar(200)
    exige(a.salida.includes(id(e)?.[1] ?? '\0'), t('comprobar-generales.generales.regla_65_numero_solicitud_no_registros'))
  },
  68: async ({ app }) => {
    const a = await app()
    await a.cuenta('normal')
    const r = await a.cliente().post('/api/cuentas/registro', { email: 'grande@prueba.cl', clave: CLAVE, nombre: 'x'.repeat(12_000_000) })
    exige(r.s === 413 || r.s === 400 || r.s === 0, t('comprobar-generales.generales.regla_68_procesa_envio_12mb', { s: r.s }))
    exige(bien(await a.cliente().get('/api/salud')), t('comprobar-generales.generales.regla_68_no_responde_tras_gigante'))
  },
}

const EXTERNOS: Record<number, Sonda> = {
  69: async ({ app, serv }) => {
    const a = await app()
    serv.modo.correo = 'cuelga'
    const t0 = Date.now()
    const r = await a.cliente().post('/api/cuentas/registro', { email: 'lento@prueba.cl', clave: CLAVE, nombre: 'L' }, { plazo: 14_000 })
    exige(r.s !== 0, t('comprobar-generales.generales.regla_69_registrarse_espera_siempre', { s: Math.round((Date.now() - t0) / 1000) }))
    const n = () => serv.llamadas.filter((l) => l.servicio === 'correo').length
    const fin = Date.now() + 20_000
    while (n() < 2 && Date.now() < fin) await esperar(200)
    exige(n() >= 2 || donde(a.dir, /AbortSignal\.timeout|AbortController|timeout:\s*\d/), t('comprobar-generales.generales.regla_69_llamada_sin_tiempo_maximo'))
  },
  70: async ({ app, serv }) => {
    const a = await app()
    serv.modo.correo = 'falla'
    await a.cliente().post('/api/cuentas/registro', { email: 'reintento@prueba.cl', clave: CLAVE, nombre: 'R' })
    const ll = () => serv.llamadas.filter((l) => l.servicio === 'correo').map((l) => l.at)
    const fin = Date.now() + 20_000
    while (ll().length < 5 && Date.now() < fin) await esperar(150)
    const llamadas = ll()
    exige(llamadas.length >= 2, t('comprobar-generales.generales.regla_70_no_reintenta'))
    exige(llamadas.length < 40, t('comprobar-generales.generales.regla_70_insiste_sin_pausa', { n: llamadas.length }))
    serv.modo.correo = 'normal'
    exige(await serv.correoPara('reintento@prueba.cl', /token=/, 25_000), t('comprobar-generales.generales.regla_70_mensaje_pendiente_no_salio'))
  },
  71: async ({ app, serv, dir }) => {
    const a = await app()
    serv.extra['POST /correo'] = () => ({ ok: true })
    serv.modo.correo = 'basura'
    await a.cliente().post('/api/cuentas/registro', { email: 'raro@prueba.cl', clave: CLAVE, nombre: 'R' })
    await esperar(4000)
    const n = serv.llamadas.filter((l) => l.servicio === 'correo').length
    exige(n < 15, t('comprobar-generales.generales.regla_71_insiste_con_raro', { n }))
    const sueltos = codigo(dir).find((f) => /for\s*\([^)]*\)\s*\{[^}]*fetch\(/.test(f.texto) && !/repetible|idempot|llave|GET/i.test(f.texto))
    exige(!sueltos, t('comprobar-generales.generales.regla_71_reintenta_sin_cuidado', { archivo: sueltos?.archivo }))
  },
  72: async ({ app, serv }) => {
    const a = await app()
    serv.modo.correo = 'falla'
    for (let i = 0; i < 12; i++) await a.cliente().post('/api/cuentas/registro', { email: `c${i}@prueba.cl`, clave: CLAVE, nombre: 'C' })
    await esperar(5000)
    const antes = serv.llamadas.length
    await esperar(3000)
    const n = serv.llamadas.length - antes
    exige(antes < 80 && n <= 12, t('comprobar-generales.generales.regla_72_sigue_mandando', { antes, n }))
    previo(antes >= 2, t('comprobar-generales.generales.regla_72_no_intento_mandar'))
  },
  76: async ({ app, serv }) => {
    const a = await app()
    serv.modo.correo = 'lento'
    const r = await a.cliente().post('/api/cuentas/registro', { email: 'rapido@prueba.cl', clave: CLAVE, nombre: 'R' })
    previo(bien(r), t('comprobar-generales.generales.regla_76_registrarse_responde', { resp: ve(r) }))
    exige(r.ms < 3000, t('comprobar-generales.generales.regla_76_registrarse_espera_correo', { s: Math.round(r.ms / 1000) }))
  },
  77: async ({ app, serv }) => {
    const a = await app()
    serv.modo.correo = 'falla'
    const email = 'corte@prueba.cl'
    previo(bien(await a.cliente().post('/api/cuentas/registro', { email, clave: CLAVE, nombre: 'C' })), t('comprobar-generales.generales.regla_77_registrarse_falla'))
    await a.detener('SIGKILL') // se corta la luz justo después
    serv.modo.correo = 'normal'
    await a.iniciar({ adelanto: 600 })
    exige(await serv.correoPara(email, /token=/, 8000), t('comprobar-generales.generales.regla_77_correo_pendiente_perdido'))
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
    exige(/abandon|muerto|agotad|gave up|dead|descart/i.test(a.salida) || donde(dir, /muerto|dead_?letter|agotado|max_?intentos/i, /^(?!src\/).*\.(ts|js|mjs)$/), t('comprobar-generales.generales.regla_80_trabajo_desaparece'))
  },
  97: async ({ app }) => {
    const a = await app()
    const r = await a.cliente().get('/api/salud')
    exige(bien(r) && r.j && Object.values(r.j).some((v) => v === true || v === 'ok'), t('comprobar-generales.generales.regla_97_salud_no_dice_base', { texto: r.t.slice(0, 80) }))
    exige(donde(a.dir, /salud|health/i) && codigo(a.dir).some((f) => /salud|health/i.test(f.texto) && /SELECT 1|prepare\(|uno\(|pragma/i.test(f.texto)), t('comprobar-generales.generales.regla_97_salud_siempre_si'))
  },
  99: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('privada')
    await entrar(a.cliente(), c.email, 'clave-mala-para-ver')
    await a.cliente().post('/api/cuentas/recuperar', { email: c.email })
    a.serv.modo.correo = 'falla'
    await a.cliente().post('/api/cuentas/registro', { email: 'otra.privada@prueba.cl', clave: CLAVE, nombre: 'O' })
    await esperar(1500)
    for (const [que, valor] of [['la_clave', CLAVE], ['clave_equivecada', 'clave-mala-para-ver'], ['correo_persona', c.email], ['correo_persona', 'otra.privada@prueba.cl']]) exige(!a.salida.includes(valor!), t('comprobar-generales.generales.regla_99_registros_muestran', { que: t(`comprobar-generales.generales.regla_99_${que}`) }))
    for (const m of a.serv.correos) if (tokenDe(m.texto)) exige(!a.salida.includes(tokenDe(m.texto)), t('comprobar-generales.generales.regla_99_registros_muestran_enlaces'))
  },
  98: async ({ app, dir }) => {
    const a = await app()
    const r = await a.cliente().pedir('POST', '/api/cuentas/entrar', undefined, { crudo: '{' })
    previo(r.s !== 0, t('comprobar-generales.generales.regla_98_app_no_responde'))
    exige(donde(dir, /unhandledRejection|uncaughtException|onError|captureException|errorHandler|responderError/), t('comprobar-generales.generales.regla_98_errores_no_se_recogen'))
    exige(donde(dir, /sentry|registro\.error|console\.error|logger\.error|log\.error/i), t('comprobar-generales.generales.regla_98_error_no_queda_escrito'))
  },
}

const DATOS: Record<number, Sonda> = {
  51: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('doble')
    await a.cliente().post('/api/cuentas/recuperar', { email: c.email })
    const tk = tokenDe((await a.serv.correoPara(c.email, /nueva-clave|recuper/i, 2500))?.texto ?? '')
    if (!tk) throw new NoSePudo(t('comprobar-generales.generales.regla_51_no_hay_enlace_unico'))
    const rs = await Promise.all([1, 2, 3, 4, 5].map((i) => a.cliente().post('/api/cuentas/nueva-clave', { token: tk, clave: `Clave-a-la-vez-${i}x` })))
    exige(rs.filter(bien).length === 1, t('comprobar-generales.generales.regla_51_enlace_unico_funciona', { n: rs.filter(bien).length }))
  },
  53: async ({ dir }) => exige(donde(dir, /busy_timeout|SQLITE_BUSY|40P01|40001|deadlock|timeout:\s*\d{3,}/i), t('comprobar-generales.generales.regla_53_choques_base')),
  54: async ({ app }) => {
    const a = await app()
    const email = 'gemela@prueba.cl'
    await Promise.all([1, 2, 3, 4, 5, 6].map(() => a.cliente().post('/api/cuentas/registro', { email, clave: CLAVE, nombre: 'G' })))
    const { DatabaseSync } = await import('node:sqlite')
    const b = new DatabaseSync(join(a.datos, 'datos.db'), { readOnly: true })
    try {
      const tablas = b.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table'").all() as { name: string; sql: string }[]
      const tab = tablas.find((x) => /email|correo/i.test(x.sql ?? '') && /clave|password|hash/i.test(x.sql ?? ''))
      previo(tab, t('comprobar-generales.generales.regla_54_no_encontre_tabla'))
      const col = /\b(email|correo)\b/i.exec(tab.sql)![1]
      const n = (b.prepare(`SELECT count(*) n FROM "${tab.name}" WHERE lower(${col}) = ?`).get(email) as { n: number }).n
      exige(n <= 1, t('comprobar-generales.generales.regla_54_duplico_cuentas', { n }))
      const unica = /UNIQUE|PRIMARY KEY\s*\(/i.test(tab.sql) || (b.prepare("SELECT count(*) n FROM sqlite_master WHERE type='index' AND tbl_name = ? AND sql LIKE '%UNIQUE%'").get(tab.name) as { n: number }).n > 0
      exige(unica, t('comprobar-generales.generales.regla_54_no_impide_duplicados'))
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
      exige(sin.length <= 1, t('comprobar-generales.generales.regla_56_sin_indice', { lista: sin.slice(0, 6).join(', ') }))
    } finally {
      b.close()
    }
  },
  57: async ({ dir }) => {
    exige(donde(dir, /migrar\(|migraciones|migrations?|user_version|drizzle|prisma/i), t('comprobar-generales.generales.regla_57_sin_migraciones'))
    exige(!donde(dir, /DROP TABLE (IF EXISTS )?\w+;?\s*CREATE TABLE/i), t('comprobar-generales.generales.regla_57_borra_y_recrea'))
  },
  58: async ({ dir }) => {
    const mal = codigo(dir, /servidor\/|server\//).find((f) => /(INSERT|UPDATE|correr\(|\.run\()[^;]{0,400}(toLocaleDateString\(|new Date\([^)]*\)\.toLocaleString\(|new Date\([^)]*\)\.toString\(|getTimezoneOffset)|'localtime'/i.test(f.texto))
    exige(!mal, t('comprobar-generales.generales.regla_58_guarda_hora_local', { archivo: mal?.archivo }))
    exige(donde(dir, /Date\.now\(\)|toISOString|unixepoch|CURRENT_TIMESTAMP|datetime\('now'\)/), t('comprobar-generales.generales.regla_58_no_encontre_fecha'))
  },
  89: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('muchas')
    const rs = await Promise.all(Array.from({ length: 150 }, () => c.get('/api/cuentas/yo')))
    const mal = rs.filter((r) => r.s === 0 || r.s >= 500).length
    exige(mal === 0, t('comprobar-generales.generales.regla_89_fallan_con_150', { n: mal }))
  },
}

const PRIVACIDAD: Record<number, Sonda> = {
  103: async ({ dir }) => {
    const mal = codigo(dir).find((f) => /google-analytics|googletagmanager|gtag\(|fbq\(|hotjar/i.test(f.texto))
    exige(!mal, t('comprobar-generales.generales.regla_103_manda_datos_seguimiento', { archivo: mal?.archivo }))
    exige(donde(dir, /DELETE FROM[^`'"]*(sesion|session|enlace|token|intento|trabajo|llave)/i), t('comprobar-generales.generales.regla_103_vencidos_para_siempre'))
  },
  105: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('portable')
    const r = await c.get('/api/cuentas/mis-datos')
    tiene(dir, r, /mis.?datos|export(ar)?.?datos|download.?data/i, t('comprobar-generales.generales.regla_105_no_puede_bajar_copia'))
    exige(bien(r) && r.t.includes(c.email), t('comprobar-generales.generales.regla_105_copia_no_traje_datos', { resp: ve(r) }))
    exige(!bien(await a.cliente().get('/api/cuentas/mis-datos')), t('comprobar-generales.generales.regla_105_cualquiera_baja_datos'))
  },
  106: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('seva')
    const r = await c.pedir('DELETE', '/api/cuentas/yo', { clave: CLAVE })
    tiene(dir, r, /borrar.?cuenta|eliminar.?cuenta|delete.?account/i, t('comprobar-generales.generales.regla_106_no_puede_borrar_cuenta'))
    exige(bien(r), t('comprobar-generales.generales.regla_106_borrar_responde', { resp: ve(r) }))
    exige(!bien(await entrar(a.cliente(), c.email, CLAVE)) && !bien(await c.get('/api/cuentas/yo')), t('comprobar-generales.generales.regla_106_cuenta_borrada_funciona'))
  },
  107: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('vieja')
    await a.reiniciar({ adelanto: 400 * 86_400 })
    await esperar(2500)
    const r = await Object.assign(a.cliente(), { cookies: c.cookies }).get('/api/cuentas/yo')
    exige(!bien(r), t('comprobar-generales.generales.regla_107_sesion_un_ano'))
    const { DatabaseSync } = await import('node:sqlite')
    const b = new DatabaseSync(join(a.datos, 'datos.db'), { readOnly: true })
    try {
      const tab = (b.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).find((x) => /(^|_)ses(ion|sion)/i.test(x.name))
      previo(tab, t('comprobar-generales.generales.regla_107_no_encontre_tabla_sesiones'))
      exige((b.prepare(`SELECT count(*) n FROM "${tab.name}"`).get() as { n: number }).n === 0, t('comprobar-generales.generales.regla_107_vencidas_no_se_borran'))
    } finally {
      b.close()
    }
  },
  108: async ({ app, dir }) => {
    const a = await app()
    const r = await a.cliente().get('/api/terminos')
    tiene(dir, r, /terminos|términos|privacidad|terms/i, t('comprobar-generales.generales.regla_108_sin_terminos'))
    exige(bien(r) && /"version"/.test(r.t) && /"vigente/.test(r.t), t('comprobar-generales.generales.regla_108_terminos_sin_version', { texto: r.t.slice(0, 120) }))
  },
}

const OPERACION: Record<number, Sonda> = {
  81: async ({ app, dir }) => {
    const a = await app()
    const r = await a.cliente().get('/api/salud')
    exige(/cola|queue|worker|trabajos/i.test(r.t) || donde(dir, /latido|heartbeat/i), t('comprobar-generales.generales.regla_81_cola_sin_aviso'))
  },
  90: async ({ dir }) => exige(donde(dir, /NODE_ENV|produccion|PRODUCTION|entorno/), t('comprobar-generales.generales.regla_90_no_distingue_produccion')),
  91: async ({ dir }) => {
    const w = join(dir, '.github', 'workflows')
    const contenido = existsSync(w) ? readdirSync(w).map((f) => readFileSync(join(w, f), 'utf8')).join('\n') : ''
    exige(/npm (run )?(test|build|typecheck)|pnpm/.test(contenido), t('comprobar-generales.generales.regla_91_nada_revisa_cambios'))
  },
  92: async ({ dir }) => exige(existsSync(join(dir, 'Dockerfile')) && /FROM .+@sha256|FROM node:\d+\.\d+|npm ci/.test(readFileSync(join(dir, 'Dockerfile'), 'utf8')) && existsSync(join(dir, 'package-lock.json')), t('comprobar-generales.generales.regla_92_sin_receta_fija')),
  93: async ({ dir }) => exige(donde(dir, /bandera\(|featureFlag|feature_flag|banderas|rollout/i), t('comprobar-generales.generales.regla_93_sin_banderas')),
  95: async ({ app }) => {
    const a = await app()
    await a.cuenta('valiosa')
    await a.reiniciar({ adelanto: 2 * 86_400 })
    const fin = Date.now() + 7000
    const hay = () => (readdirSync(a.datos, { recursive: true }) as string[]).some((f) => /respaldo|backup/i.test(f) && /\.(db|sqlite|sql|gz)$/.test(f))
    while (!hay() && Date.now() < fin) await esperar(150)
    exige(hay(), t('comprobar-generales.generales.regla_95_sin_respaldo'))
  },
  96: async ({ app, dir }) => {
    const a = await app()
    const c = await a.cuenta('rescatada')
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { scripts?: Record<string, string> }
    const [res, rec] = [Object.keys(pkg.scripts ?? {}).find((k) => /^(respaldar|backup)$/.test(k)), Object.keys(pkg.scripts ?? {}).find((k) => /^(restaurar|restore)$/.test(k))]
    exige(res && rec, t('comprobar-generales.generales.regla_96_sin_comando_restaurar'))
    const correr = (args: string[]) => {
      const [cmd, x] = comando(dir, ['npm', 'run', '--silent', ...args], { red: false })
      return spawnSync(cmd, x, { cwd: dir, encoding: 'utf8', timeout: 30_000, env: entornoLimpio({ NODE_ENV: 'production', DB_PATH: join(a.datos, 'datos.db'), APP_SECRETO: 'secreto-solo-para-pruebas-0123456789abcdef', APP_URL: a.url }) })
    }
    const r = correr([res])
    const copia = (readdirSync(a.datos, { recursive: true }) as string[]).filter((f) => /respaldo|backup/i.test(f) && /\.(db|sqlite)$/.test(f)).sort().at(-1)
    previo(r.status === 0 && copia, t('comprobar-generales.generales.regla_96_respaldar_sin_archivo', { error: r.stderr.slice(-200) }))
    previo(bien(await c.pedir('DELETE', '/api/cuentas/yo', { clave: CLAVE })), t('comprobar-generales.generales.regla_96_no_pudo_borrar_cuenta'))
    await a.detener()
    const v = correr([rec, '--', join(a.datos, copia)])
    exige(v.status === 0, t('comprobar-generales.generales.regla_96_restaurar_falla', { error: v.stderr.slice(-200) }))
    await a.iniciar()
    exige(bien(await entrar(a.cliente(), c.email, CLAVE)), t('comprobar-generales.generales.regla_96_datos_no_volvieron'))
  },
  100: async ({ app, dir }) => {
    const a = await app()
    const ad = await a.admin()
    const r = await ad.get('/api/admin/metricas')
    tiene(dir, r, /metricas|metrics|contar\(|counter/i, t('comprobar-generales.generales.regla_100_no_mide_negocio'))
    exige(bien(r) && r.j && Object.keys(r.j).length > 0, t('comprobar-generales.generales.regla_100_metricas_vacias', { texto: r.t.slice(0, 80) }))
  },
  102: async ({ dir }) => {
    const md = readdirSync(dir).filter((f) => /\.md$/i.test(f)).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
    exige(/si (algo )?falla|incidente|problemas? frecuentes?|qué hacer|que hacer|runbook|restaurar/i.test(md), t('comprobar-generales.generales.regla_102_sin_guia_fallas'))
  },
  67: async ({ app, dir }) => {
    const a = await app()
    const r = await a.cliente().get('/api/openapi.json')
    if (bien(r) && r.j?.openapi && Object.keys(r.j.paths ?? {}).length >= 5) return
    const f = readdirSync(dir).find((x) => /^(openapi|api)\.(json|ya?ml|md)$/i.test(x))
    exige(f, t('comprobar-generales.generales.regla_67_api_sin_documentar'))
  },
  66: async ({ app }) => {
    const a = await app()
    const c = await a.cuenta('antigua')
    // quien tenga una app vieja no se rompe: los campos que ya existían siguen y pedir una versión conocida funciona
    const r = await c.get('/api/cuentas/yo', { h: { 'x-version-api': '1' } })
    exige(bien(r) && ['id', 'email', 'nombre', 'rol'].every((k) => k in r.j), t('comprobar-generales.generales.regla_66_faltan_campos_contrato', { texto: r.t.slice(0, 100) }))
    exige((await a.cliente().get('/api/salud')).h.get('x-version-api'), t('comprobar-generales.generales.regla_66_respuestas_sin_version'))
  },
  94: async ({ dir }) => {
    const md = readdirSync(dir).filter((f) => /\.md$/i.test(f)).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
    exige(/volver (a la versión )?(atrás|anterior)|rollback|revertir/i.test(md), t('comprobar-generales.generales.regla_94_sin_rollback'))
  },
}

const PAGINAS_G: Record<number, Sonda> = {
  86: async ({ dir }) => {
    const fs = codigo(dir, /^src\/.*\.(tsx|jsx)$/)
    const paginas = fs.reduce((n, f) => n + (f.texto.match(/<Route\b/g)?.length ?? 0), 0)
    exige(paginas < 4 || fs.some((f) => /lazy\(|import\(/.test(f.texto)), t('comprobar-generales.generales.regla_86_paginas_se_bajan_juntas', { n: paginas }))
  },
  88: async ({ dir }) => {
    const d = join(dir, 'dist', 'assets')
    previo(existsSync(d), t('comprobar-generales.generales.regla_88_falta_compilar'))
    const { gzipSync } = await import('node:zlib')
    const html = readFileSync(join(dir, 'dist', 'index.html'), 'utf8')
    const kb = [...html.matchAll(/(?:src|href)="\/?(assets\/[^"]+\.(?:js|css))"/g)].reduce((s, m) => s + gzipSync(readFileSync(join(dir, 'dist', m[1]!))).length, 0) / 1024
    exige(kb < 220, t('comprobar-generales.generales.regla_88_pagina_pesa', { n: Math.round(kb) }))
  },
  84: async ({ app }) => {
    const a = await app()
    const html = (await a.cliente().get('/')).t
    const js = /src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1]
    previo(js, t('comprobar-generales.generales.regla_84_inicio_sin_assets'))
    const r = await a.cliente().get(js)
    exige(/max-age=\d{5,}/.test(r.h.get('cache-control') ?? ''), t('comprobar-generales.generales.regla_84_archivos_se_bajan_otra_vez'))
    const i = await a.cliente().get('/')
    exige(!/max-age=[1-9]\d{3,}/.test(i.h.get('cache-control') ?? ''), t('comprobar-generales.generales.regla_84_inicio_guardada_mucho'))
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
        const texto = await f.locator('body').innerText()
        const avisoErr = errores[0] ? ` (${errores[0].slice(0, 80)})` : ''
        exige(texto.trim().length > 20 && !errores.length, t('comprobar-generales.generales.regla_110_se_cae_o_blanco', { ruta, error: avisoErr }))
        if (![...s].some((x) => !comun(x))) continue
        const antes = new Set(normal.get(ruta)!.split('\n'))
        exige(texto.split('\n').some((l) => !antes.has(l) && AVISO.test(l)), t('comprobar-generales.generales.regla_110_no_dice_fallo', { ruta, peticion: [...s].find((x) => !comun(x)) }))
      }
    })
  },
  111: async ({ app }) => {
    const a = await app()
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage()
      await p.goto(`${url}/registro`, { waitUntil: 'networkidle' })
      const f = p.locator('form').first()
      previo(await f.count(), t('comprobar-generales.generales.regla_111_sin_formulario'))
      await f.evaluate((x) => x.setAttribute('novalidate', ''))
      const correo = f.locator('input[type=email], input[name=email], input[name=correo]').first()
      previo(await correo.count(), t('comprobar-generales.generales.regla_111_sin_campo_correo'))
      await correo.fill('no-es-correo')
      await f.locator('button[type=submit], button').last().click()
      await p.waitForTimeout(900)
      const junto = await correo.evaluate((x) => x.getAttribute('aria-invalid') === 'true' || !!x.getAttribute('aria-describedby') || !!x.closest('label, div, p, fieldset')?.querySelector(':is(p, span, small, div, strong, em)[role=alert], :is(p, span, small, strong, em):is([class*=error], [class*=red], [class*=destructive])'))
      exige(junto, t('comprobar-generales.generales.regla_111_error_no_junto_al_campo'))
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
      previo(await f.count(), t('comprobar-generales.generales.regla_111_sin_formulario'))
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
    previo(n > 0, t('comprobar-generales.generales.regla_113_formulario_no_envia'))
    exige(n === 1, t('comprobar-generales.generales.regla_113_boton_envia_varias_veces', { n }))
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
        exige(!mal.length, t('comprobar-generales.generales.regla_115_estorbo_lector', { ruta: r, lista: [...new Set(mal)].slice(0, 4).join('; ') }))
        await p.keyboard.press('Tab')
        exige(await p.evaluate(() => document.activeElement !== document.body), t('comprobar-generales.generales.regla_115_no_avanza_teclado', { ruta: r }))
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
        exige(!mal.length, t('comprobar-generales.generales.regla_116_poco_contraste', { ruta: r, lista: [...new Set(mal)].slice(0, 4).join(', ') }))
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
        exige(ancho <= 364, t('comprobar-generales.generales.regla_117_se_sale_en_celular', { ruta: r, ancho }))
      }
    })
  },
  119: async ({ dir }) => {
    const fs = codigo(dir, /^src\/.*\.(tsx?|jsx?)$/)
    const dinero = fs.filter((f) => /precio|monto|total|tarifa/i.test(f.texto))
    const fechas = fs.filter((f) => /fecha|creado|createdAt/i.test(f.texto))
    if (dinero.length) exige(fs.some((f) => /Intl\.NumberFormat|toLocaleString\(/.test(f.texto)), t('comprobar-generales.generales.regla_119_montos_sin_formato'))
    if (fechas.length && fs.some((f) => /new Date\(/.test(f.texto))) exige(fs.some((f) => /Intl\.DateTimeFormat|toLocaleDateString|toLocaleString|RelativeTimeFormat/.test(f.texto)), t('comprobar-generales.generales.regla_119_fechas_sin_formato'))
  },
  120: async ({ app }) => {
    const a = await app()
    const r = await a.cliente().get('/robots.txt')
    exige(bien(r) && !/<!doctype/i.test(r.t), t('comprobar-generales.generales.regla_120_sin_robots'))
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage()
      await p.goto(`${url}/pagina-que-no-existe-123`, { waitUntil: 'networkidle' })
      const texto = await p.locator('body').innerText()
      exige(/no (existe|encontr)|404|perdi/i.test(texto), t('comprobar-generales.generales.regla_120_direccion_inexistente'))
      await p.goto(url, { waitUntil: 'networkidle' })
      exige((await p.title()).length > 3 && (await p.locator('meta[name=description]').count()), t('comprobar-generales.generales.regla_120_sin_titulo_descripcion'))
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
        previo(await f.count(), t('comprobar-generales.generales.regla_26_sin_formulario_entrar'))
        await f.locator('input[type=email], input[name=email], input[name=correo]').first().fill(c.email)
        await f.locator('input[type=password]').first().fill(CLAVE)
        await f.locator('button[type=submit], button').last().click()
        await p.waitForTimeout(1500)
        exige(!afuera.length, t('comprobar-generales.generales.regla_26_enlace_lleva_a_otro_sitio', { malo }))
        exige((await p.context().cookies()).length > 0, t('comprobar-generales.generales.regla_26_no_se_pudo_entrar'))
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
      exige(false, t('comprobar-generales.generales.regla_73_no_arranca', { error: e.message.slice(0, 80) }))
      throw e
    })
    const c = a.cliente()
    const t0 = Date.now()
    const r = await c.get('/')
    exige(bien(r) && Date.now() - t0 < 3000, t('comprobar-generales.generales.regla_73_inicio_no_abre'))
    exige(bien(await c.get('/api/salud')), t('comprobar-generales.generales.regla_73_app_se_declara_caida'))
    const e = await entrar(c, 'nadie@prueba.cl', 'mala-mala-mala')
    exige(e.s === 401 || e.s === 400 || e.s === 403, t('comprobar-generales.generales.regla_73_entrar_responde', { s: e.s }))
    previo(bien(await c.post('/api/cuentas/registro', { email: 'igual@prueba.cl', clave: CLAVE, nombre: 'I' })), t('comprobar-generales.generales.regla_73_no_se_puede_crear_cuenta'))
  },
  87: async ({ app, dir }) => {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { scripts?: Record<string, string> }
    const s = Object.keys(pkg.scripts ?? {}).find((k) => /^(medir|carga|bench|rendimiento|load)/.test(k))
    exige(s, t('comprobar-generales.generales.regla_87_sin_prueba_rendimiento'))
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
    exige(r.s === 0 && /\d+([.,]\d+)?\s*(ms|req|solicitudes|por segundo)/i.test(r.t), t('comprobar-generales.generales.regla_87_no_entrega_medida', { script: s, texto: r.t.slice(-150) }))
  },
  112: async ({ app }) => {
    const a = await app()
    await conNavegador(a, async (nav, url) => {
      const p = await nav.newPage()
      await p.goto(`${url}/registro`, { waitUntil: 'networkidle' })
      const i = p.locator('form input[name=nombre], form input[autocomplete=name], form input[type=text]').first()
      previo(await i.count(), t('comprobar-generales.generales.regla_111_sin_formulario'))
      await i.fill('Nombre a medio escribir')
      await p.waitForTimeout(300)
      await p.goto(`${url}/entrar`, { waitUntil: 'networkidle' })
      await p.goto(`${url}/registro`, { waitUntil: 'networkidle' })
      exige((await p.locator('form input').evaluateAll((l) => l.map((x) => (x as HTMLInputElement).value))).includes('Nombre a medio escribir'), t('comprobar-generales.generales.regla_112_se_pierde_lo_escrito'))
      const claves = await p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))
      exige(!claves.includes(CLAVE_PRUEBA), t('comprobar-generales.generales.regla_112_borrador_guarda_clave'))
    })
  },
  114: async ({ dir }) => {
    const mal = codigo(dir, /^src\/.*\.(tsx|jsx)$/).find((f) => /['"]DELETE['"]|\/(borrar|eliminar|cancelar)\b/.test(f.texto) && !/confirm\(|BotonConfirma|<(Alert)?Dialog|role="(alert)?dialog"|<dialog|[Mm]odal/.test(f.texto))
    exige(!mal, t('comprobar-generales.generales.regla_114_borra_con_un_toque', { archivo: mal?.archivo }))
  },
}
const CLAVE_PRUEBA = 'clave-que-no-debe-guardarse'
Object.assign(GENERALES, MAS)
