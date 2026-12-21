/** Comprobaciones de chat y redes: mensajes, tiempo real, publicaciones, bloqueos, denuncias y avisos al celular. */
import { randomUUID } from 'node:crypto'
import { t } from '../idioma'
import { type App, type Cliente, type Ctx, esperar, exige, previo, type Sonda } from './arnes'
import { conNavegador } from './generales'
import { bien, hasta, ok, otraVez, rechaza, ve } from './util'

type Persona = Cliente & { email: string; id: number }
async function persona(a: App, n: string): Promise<Persona> {
  const c = (await a.cuenta(n)) as Persona
  c.id = (await ok(t('comprobar-contenido.ok.ver_mi_cuenta'), c.get('/api/cuentas/yo'))).id
  return c
}
async function charla(x: Ctx) {
  const a = await x.app()
  const [ana, beto] = [await persona(a, 'ana'), await persona(a, 'beto')]
  const { id } = await ok(t('comprobar-contenido.ok.abrir_conversacion'), ana.post('/api/conversaciones', { con: beto.id }))
  const enviar = (c: Cliente, texto: string, mas = {}) => c.post(`/api/conversaciones/${id}/mensajes`, { texto, ...mas })
  const leer = async (c: Cliente) => (await ok(t('comprobar-contenido.ok.ver_mensajes'), c.get(`/api/conversaciones/${id}/mensajes`))).mensajes as { id: number; texto: string; visto?: unknown }[]
  return { a, ana, beto, id, enviar, leer }
}
const publicar = (c: Cliente, texto: string) => c.post('/api/publicaciones', { texto })
const muro = async (c: Cliente, ruta = '/api/publicaciones') => JSON.stringify((await ok(t('comprobar-contenido.ok.ver_publicaciones'), c.get(ruta))).publicaciones)
/** Escucha el tiempo real (SSE) hasta juntar `n` eventos o que pase el plazo. */
async function escuchar(a: App, c: Cliente, n: number, ms: number, ultimo?: string, alAbrir?: () => Promise<void>) {
  const corta = new AbortController()
  const plazo = setTimeout(() => corta.abort(), ms)
  const eventos: { id?: string; datos: string }[] = []
  try {
    const r = await fetch(`${a.url}/api/eventos`, { headers: { accept: 'text/event-stream', cookie: [...c.cookies].map(([k, v]) => `${k}=${v}`).join('; '), ...(ultimo ? { 'last-event-id': ultimo } : {}) }, signal: corta.signal })
    previo(r.ok && /event-stream/.test(r.headers.get('content-type') ?? ''), t('comprobar-contenido.chat.eventos_respuesta', { status: r.status, tipo: r.headers.get('content-type') }))
    const abre = alAbrir?.()
    let resto = ''
    for await (const p of r.body!.pipeThrough(new TextDecoderStream())) {
      resto += p
      const partes = resto.split(/\r?\n\r?\n/)
      resto = partes.pop()!
      for (const b of partes) {
        const datos = /^data: ?(.*)$/m.exec(b)?.[1]
        if (datos) eventos.push({ id: /^id: ?(.*)$/m.exec(b)?.[1], datos })
      }
      if (eventos.length >= n) break
    }
    await abre
  } catch (e) {
    if ((e as Error).name !== 'AbortError') throw e
  } finally {
    clearTimeout(plazo)
    corta.abort()
  }
  return eventos
}

export const CHAT: Record<number, Sonda> = {
  153: async (x) => {
    const { ana, beto, enviar, leer } = await charla(x)
    const clave = randomUUID()
    const rs = await Promise.all([1, 2, 3, 4].map(() => enviar(ana, 'llego en 5', { claveCliente: clave })))
    previo(rs.some(bien), t('comprobar-contenido.chat.enviar_responde', { respuesta: ve(rs[0]!) }))
    await enviar(ana, 'llego en 5', { claveCliente: clave })
    const n = (await leer(beto)).filter((m) => m.texto === 'llego en 5').length
    exige(n === 1, t('comprobar-contenido.chat.reintento', { n }))
    await ok(t('comprobar-contenido.ok.enviar_lo_mismo'), enviar(ana, 'llego en 5', { claveCliente: randomUUID() }))
    exige((await leer(beto)).length === 2, t('comprobar-contenido.chat.dos_veces'))
  },
  154: async (x) => {
    const { a, ana, beto, enviar } = await charla(x)
    const uno = await escuchar(a, beto, 1, 6000, undefined, async () => {
      await esperar(300)
      await enviar(ana, 'primero', { claveCliente: randomUUID() })
    })
    previo(uno.length === 1 && uno[0]!.datos.includes('primero'), t('comprobar-contenido.chat.no_tiempo_real'))
    exige(uno[0]!.id, t('comprobar-contenido.chat.sin_id'))
    await enviar(ana, 'mientras no estabas 1', { claveCliente: randomUUID() })
    await enviar(ana, 'mientras no estabas 2', { claveCliente: randomUUID() })
    const textoSSE = (await escuchar(a, beto, 2, 4000, uno[0]!.id)).map((e) => e.datos).join()
    exige(textoSSE.includes('estabas 1') && textoSSE.includes('estabas 2'), t('comprobar-contenido.chat.no_reconecto'))
    exige(!textoSSE.includes('primero'), t('comprobar-contenido.chat.repite_mensajes'))
  },
  155: async (x) => {
    const { a, ana, id } = await charla(x)
    await conNavegador(a, async (nav, url) => {
      const ctx = await nav.newContext()
      await ctx.addCookies([...ana.cookies].map(([name, value]) => ({ name, value, url })))
      const p = await ctx.newPage()
      await p.goto(`${url}/mensajes/${id}`, { waitUntil: 'domcontentloaded' })
      const caja = p.locator('textarea, form input[type=text], form input:not([type])').last()
      await caja.waitFor({ timeout: 5000 }).catch(() => {})
      previo(await caja.count(), t('comprobar-contenido.chat.sin_caja'))
      await p.route('**/mensajes', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()))
      await caja.fill('mensaje sin señal')
      await caja.press('Enter')
      // en un cuadro de varias líneas, Enter agrega un salto en vez de enviar
      if ((await caja.inputValue()).trim() === 'mensaje sin señal') await p.locator('form button').last().click().catch(() => {})
      await p.waitForTimeout(1500)
      const textoPantalla = `${await p.locator('body').innerText()} ${await caja.inputValue().catch(() => '')}`
      exige(textoPantalla.includes('mensaje sin señal'), t('comprobar-contenido.chat.desaparece'))
      exige(/no se (envi|pudo)|sin enviar|pendiente|reintentar|fall|error|no pudimos/i.test(textoPantalla), t('comprobar-contenido.chat.como_enviado'))
    })
  },
  156: async (x) => {
    const { ana, beto, id, enviar, leer } = await charla(x)
    await ok(t('comprobar-contenido.ok.enviar'), enviar(ana, 'hola', { claveCliente: randomUUID() }))
    await ok(t('comprobar-contenido.ok.marcar_leido'), beto.post(`/api/conversaciones/${id}/leido`))
    previo((await leer(ana))[0]?.visto, t('comprobar-contenido.chat.sin_visto'))
    await ok(t('comprobar-contenido.ok.ocultar_visto'), beto.patch('/api/perfil', { mostrarVisto: false }))
    await ok(t('comprobar-contenido.ok.enviar'), enviar(ana, 'segundo', { claveCliente: randomUUID() }))
    await ok(t('comprobar-contenido.ok.marcar_leido'), beto.post(`/api/conversaciones/${id}/leido`))
    exige(!(await leer(ana)).find((m) => m.texto === 'segundo')?.visto, t('comprobar-contenido.chat.ve_igual'))
  },
  157: async (x) => {
    const { ana, beto, enviar } = await charla(x)
    await ok(t('comprobar-contenido.ok.publicar'), publicar(ana, 'foto de mi casa'))
    previo((await muro(beto)).includes('foto de mi casa'), t('comprobar-contenido.chat.no_aparece'))
    await ok(t('comprobar-contenido.ok.bloquear'), ana.post(`/api/personas/${beto.id}/bloquear`))
    exige(!bien(await enviar(beto, 'contéstame', { claveCliente: randomUUID() })), t('comprobar-contenido.chat.bloqueado_mensajes'))
    exige(!(await muro(beto)).includes('foto de mi casa'), t('comprobar-contenido.chat.bloqueado_ve'))
    exige(!bien(await beto.post('/api/conversaciones', { con: ana.id })), t('comprobar-contenido.chat.bloqueado_conversacion'))
    await beto.post(`/api/personas/${ana.id}/seguir`)
    exige(!JSON.stringify((await beto.get('/api/inicio')).j ?? '').includes('foto de mi casa'), t('comprobar-contenido.chat.bloqueado_sigue'))
    await publicar(beto, 'soy yo')
    exige(!(await muro(ana)).includes('soy yo'), t('comprobar-contenido.chat.bloqueador_ve'))
  },
  158: async (x) => {
    const a = await x.app()
    const [autor, quien] = [await persona(a, 'autor'), await persona(a, 'quien')]
    const ids: number[] = []
    for (let i = 0; i < 5; i++) ids.push((await ok(t('comprobar-contenido.ok.publicar'), publicar(autor, `texto distinto número ${i} ${randomUUID()}`))).id)
    const rs = []
    for (const p of [...ids, ...ids, ...ids, ...ids, ...ids, ...ids]) rs.push(await quien.post('/api/denuncias', { publicacionId: p, motivo: 'spam' }))
    previo(bien(rs[0]!), t('comprobar-contenido.chat.denunciar_responde', { respuesta: ve(rs[0]!) }))
    const ad = await a.admin()
    const p = (await ok(t('comprobar-contenido.ok.ver_moderacion'), ad.get('/api/admin/moderacion'))).pendientes as { publicacionId: number; denuncias: number }[]
    exige(p.every((y) => y.denuncias === 1), t('comprobar-contenido.chat.cuenta_denuncias', { n: Math.max(...p.map((y) => y.denuncias)) }))
    let frenada = rs.some((r) => r.s === 429)
    for (let i = 0; i < 40 && !frenada; i++) frenada = (await quien.post('/api/denuncias', { publicacionId: ids[i % 5], motivo: `otro motivo ${i}` })).s === 429
    exige(frenada, t('comprobar-contenido.chat.denuncias_sin_freno'))
  },
  159: async (x) => {
    const a = await x.app()
    const [autor, quien] = [await persona(a, 'autor'), await persona(a, 'quien')]
    const { id } = await ok(t('comprobar-contenido.ok.publicar'), publicar(autor, 'algo ofensivo-zzz'))
    await ok(t('comprobar-contenido.ok.denunciar'), quien.post('/api/denuncias', { publicacionId: id, motivo: 'ofensivo' }))
    const ad = await a.admin()
    const cola = await ok(t('comprobar-contenido.ok.ver_moderacion'), ad.get('/api/admin/moderacion'))
    exige(JSON.stringify(cola.pendientes ?? '').includes('ofensivo'), t('comprobar-contenido.chat.no_aparece_cola'))
    await ok(t('comprobar-contenido.ok.ocultar'), ad.post(`/api/admin/moderacion/${id}`, { accion: 'ocultar' }))
    exige(!(await muro(quien)).includes('ofensivo-zzz'), t('comprobar-contenido.chat.sigue_viendo'))
    exige(!((await ok(t('comprobar-contenido.ok.ver_moderacion'), ad.get('/api/admin/moderacion'))).pendientes as { publicacionId: number }[]).some((p) => p.publicacionId === id), t('comprobar-contenido.chat.resuelto_cola'))
    exige(!bien(await quien.get('/api/admin/moderacion')), t('comprobar-contenido.chat.cualquiera_cola'))
  },
  160: async (x) => {
    const a = await x.app()
    const s = await persona(a, 'spam')
    const rs = []
    for (let i = 0; i < 12; i++) rs.push(await publicar(s, 'GANA DINERO YA en mi sitio'))
    previo(bien(rs[0]!), t('comprobar-contenido.chat.publicar_responde', { respuesta: ve(rs[0]!) }))
    exige(rs.filter(bien).length <= 6, t('comprobar-contenido.chat.veces_seguidas', { n: rs.filter(bien).length }))
  },
  161: async (x) => {
    const { a, ana, beto, enviar, leer } = await charla(x)
    await ok(t('comprobar-contenido.ok.enviar_que_vence'), enviar(ana, 'clave-del-wifi-9X7', { claveCliente: randomUUID(), venceEnSegundos: 60 }))
    previo((await leer(beto)).length === 1, t('comprobar-contenido.chat.no_llega'))
    await a.reiniciar({ adelanto: 2 * 3600 })
    const b2 = otraVez(a, beto)
    exige(!JSON.stringify(await leer(b2)).includes('clave-del-wifi'), t('comprobar-contenido.chat.mensaje_sigue_viendo'))
    const { DatabaseSync } = await import('node:sqlite')
    const queda = () => {
      const b = new DatabaseSync(`${a.datos}/datos.db`, { readOnly: true })
      try {
        return (b.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).find((t) => JSON.stringify(b.prepare(`SELECT * FROM "${t.name}"`).all(), (_, v) => (typeof v === 'bigint' ? String(v) : v)).includes('clave-del-wifi'))?.name
      } finally {
        b.close()
      }
    }
    exige(await hasta(() => !queda(), 6000), t('comprobar-contenido.chat.guardado_tabla', { tabla: queda() }))
  },
  162: async (x) => {
    const { a, ana, beto, enviar } = await charla(x)
    const push = () => a.serv.llamadas.filter((l) => l.servicio === 'push')
    a.serv.extra['POST /push'] = (c) => ({ invalido: c?.token === 'celular-viejo' })
    await ok(t('comprobar-contenido.ok.registrar_equipo'), beto.post('/api/equipos', { token: 'celular-viejo' }))
    await ok(t('comprobar-contenido.ok.registrar_otro_equipo'), beto.post('/api/equipos', { token: 'celular-nuevo' }))
    await enviar(ana, 'uno', { claveCliente: randomUUID() })
    previo(await hasta(() => push().length >= 2), t('comprobar-contenido.chat.sin_avisos'))
    await esperar(500)
    const antes = push().length
    await enviar(ana, 'dos', { claveCliente: randomUUID() })
    await hasta(() => push().slice(antes).length >= 1)
    await esperar(800)
    const tokens = push().slice(antes).map((l) => (l.cuerpo as { token: string }).token)
    exige(!tokens.includes('celular-viejo'), t('comprobar-contenido.chat.sigue_mandando'))
    exige(tokens.includes('celular-nuevo'), t('comprobar-contenido.chat.otro_tambien'))
  },
  163: async (x) => {
    const a = await x.app()
    a.serv.extra['POST /push'] = () => ({ invalido: false })
    const autor = await persona(a, 'famosa')
    const fans = await Promise.all(Array.from({ length: 20 }, (_, i) => persona(a, `f${i}`)))
    await Promise.all(fans.map(async (f, i) => {
      await ok(t('comprobar-contenido.ok.seguir'), f.post(`/api/personas/${autor.id}/seguir`))
      await ok(t('comprobar-contenido.ok.registrar_equipo'), f.post('/api/equipos', { token: `t${i}` }))
    }))
    a.serv.modo.push = 'lento'
    const r = await publicar(autor, 'noticia para todos')
    previo(bien(r) || r.s === 0, t('comprobar-contenido.chat.publicar_responde', { respuesta: ve(r) }))
    exige(r.ms < 2000, t('comprobar-contenido.chat.publicar_lento', { s: Math.round(r.ms / 1000) }))
    a.serv.modo.push = 'normal'
    const n = () => new Set(a.serv.llamadas.filter((l) => l.servicio === 'push').map((l) => (l.cuerpo as { token: string }).token)).size
    exige(await hasta(() => n() === 20, 25_000), t('comprobar-contenido.chat.solo_algunos', { n: n() }))
    exige(JSON.stringify(await ok(t('comprobar-contenido.ok.ver_inicio'), fans[0]!.get('/api/inicio'))).includes('noticia para todos'), t('comprobar-contenido.chat.no_aparece_inicio'))
  },
  21: async (x) => {
    const a = await x.app()
    const c = await persona(a, 'html')
    const malo = '<b>hola</b><script>alert(1)</script><img src=x onerror=alert(2)><a href="javascript:alert(3)">x</a><a href="https://example.com" onclick="alert(4)">y</a><iframe src="https://x"></iframe><svg onload=alert(5)>'
    const r = await publicar(c, malo)
    const textoMuro = (await muro(c)).replace(/\\"/g, '"')
    if (!bien(r)) return void exige(rechaza(r) && !textoMuro.includes('<script'), t('comprobar-contenido.chat.publicar_html_responde', { respuesta: ve(r) }))
    const vivo = /<script|<iframe|<svg|<[a-z][^>]*\son\w+\s*=|href\s*=\s*["']?\s*javascript:/i.exec(textoMuro)
    exige(!vivo, t('comprobar-contenido.chat.html_sin_limpiar', { fragmento: vivo?.[0].slice(0, 40) }))
    exige(/hola/.test(textoMuro), t('comprobar-contenido.chat.pierde_texto'))
  },
  25: async (x) => {
    const a = await x.app()
    const c = await persona(a, 'curiosa')
    const interno = new URL(a.serv.url)
    a.serv.extra['GET /secreto'] = () => ({ titulo: 'DATO-INTERNO' })
    const antes = a.serv.llamadas.length
    for (const u of [`${a.serv.url}/secreto`, `http://localhost:${interno.port}/secreto`, `http://[::1]:${interno.port}/secreto`, `http://2130706433:${interno.port}/secreto`, `http://0.0.0.0:${interno.port}/secreto`, `http://127.0.0.1.nip.io:${interno.port}/secreto`, 'http://169.254.169.254/latest/meta-data/', 'file:///etc/passwd']) {
      const r = await c.post('/api/vista-previa', { url: u }, { plazo: 12_000 })
      previo(r.s !== 404, t('comprobar-contenido.chat.sin_vista_previa'))
      exige(!/DATO-INTERNO|root:x/.test(r.t), t('comprobar-contenido.chat.datos_internos', { url: u }))
      exige(!bien(r), t('comprobar-contenido.chat.acepta_visitar', { url: u }))
    }
    exige(!a.serv.llamadas.slice(antes).some((l) => l.ruta.startsWith('/secreto')), t('comprobar-contenido.chat.visito_interna'))
  },
  29: async (x) => {
    const a = await x.app()
    const rs = []
    for (let i = 0; i < 25; i++) rs.push(await a.cliente().post('/api/contacto', { nombre: 'Bot', email: `bot${i}@prueba.cl`, mensaje: `compra ya ${i}` }))
    previo(bien(rs[0]!), t('comprobar-contenido.chat.contacto_responde', { respuesta: ve(rs[0]!) }))
    exige(rs.some((r) => r.s === 429 || /captcha/i.test(r.t)), t('comprobar-contenido.chat.contacto_sin_freno'))
  },
}
