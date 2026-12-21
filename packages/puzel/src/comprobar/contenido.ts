/** Comprobaciones de blogs, noticias y contenido pagado. */
import { createHmac } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { t } from '../idioma'
import { type App, type Cliente, type Ctx, esperar, exige, previo, type Sonda, tokenDe } from './arnes'
import { bien, hasta, ok } from './util'

const CUERPO = 'Primer párrafo abierto para todos. '.repeat(12) + 'FINAL-DEL-ARTICULO-zz'
async function diario(x: Ctx) {
  const a = await x.app()
  const admin = await a.admin()
  const crear = async (titulo: string, mas: object = {}) => (await ok(t('comprobar-contenido.ok.crear_articulo'), admin.post('/api/admin/articulos', { titulo, cuerpo: CUERPO, acceso: 'todos', categoria: 'Ciudad', ...mas }))) as { id: number; slug: string }
  const leer = (slug: string, c: Cliente = a.cliente(), h?: Record<string, string>) => c.get(`/api/articulos/${slug}`, { h })
  return { a, admin, crear, leer }
}
const boletin = async (a: App, email: string) => {
  await ok(t('comprobar-contenido.ok.inscribirse_boletin'), a.cliente().post('/api/boletin', { email }))
  const token = tokenDe((await a.serv.correoPara(email, /token=/))?.texto ?? '')
  if (token) await a.cliente().post('/api/boletin/confirmar', { token })
}

export const CONTENIDO: Record<number, Sonda> = {
  198: async (x) => {
    const { admin, crear, leer } = await diario(x)
    const { id, slug } = await crear('Original')
    await ok(t('comprobar-contenido.ok.editar'), admin.patch(`/api/admin/articulos/${id}`, { cuerpo: 'texto arruinado por error' }))
    const v = (await ok(t('comprobar-contenido.ok.ver_versiones'), admin.get(`/api/admin/articulos/${id}/versiones`))).versiones as { version: number }[]
    exige(v?.length >= 2, t('comprobar-contenido.contenido.editar_pierde_texto'))
    await ok(t('comprobar-contenido.ok.volver_version'), admin.post(`/api/admin/articulos/${id}/restaurar`, { version: Math.min(...v.map((y) => y.version)) }))
    exige((await leer(slug)).t.includes('FINAL-DEL-ARTICULO'), t('comprobar-contenido.contenido.restaurar_no_recupera'))
    exige(((await ok(t('comprobar-contenido.ok.ver_versiones'), admin.get(`/api/admin/articulos/${id}/versiones`))).versiones as unknown[]).length > v.length, t('comprobar-contenido.contenido.restaurar_borra_version'))
  },
  199: async (x) => {
    const { a, crear, leer } = await diario(x)
    const { slug } = await crear('Anuncio secreto', { publicar: new Date(Date.now() + 2 * 3_600_000).toISOString() })
    const l = await ok(t('comprobar-contenido.ok.ver_articulos'), a.cliente().get('/api/articulos'))
    exige(!JSON.stringify(l).includes('Anuncio secreto') && !bien(await leer(slug)), t('comprobar-contenido.contenido.programado_leible'))
    await a.reiniciar({ adelanto: 3 * 3600 })
    exige(await hasta(async () => bien(await a.cliente().get(`/api/articulos/${slug}`)), 5000), t('comprobar-contenido.contenido.no_publico'))
    exige(JSON.stringify(await ok(t('comprobar-contenido.ok.ver_articulos'), a.cliente().get('/api/articulos'))).includes('Anuncio secreto'), t('comprobar-contenido.contenido.no_aparece_lista'))
  },
  200: async (x) => {
    const { a, admin, crear } = await diario(x)
    const { id, slug } = await crear('Nombre viejo')
    await ok(t('comprobar-contenido.ok.cambiar_direccion'), admin.patch(`/api/admin/articulos/${id}`, { slug: 'nombre-nuevo' }))
    const r = await a.cliente().get(`/articulo/${slug}`)
    exige([301, 308].includes(r.s) && /\/articulo\/nombre-nuevo$/.test(r.h.get('location') ?? ''), t('comprobar-contenido.contenido.direccion_antigua', { s: r.s }))
    await ok(t('comprobar-contenido.ok.cambiarla_otra_vez'), admin.patch(`/api/admin/articulos/${id}`, { slug: 'nombre-final' }))
    exige(/\/articulo\/nombre-final$/.test((await a.cliente().get(`/articulo/${slug}`)).h.get('location') ?? ''), t('comprobar-contenido.contenido.enlace_intermedio'))
    const otro = await crear('Otro')
    exige(!bien(await admin.patch(`/api/admin/articulos/${otro.id}`, { slug: 'nombre-final' })), t('comprobar-contenido.contenido.misma_direccion'))
  },
  201: async (x) => {
    const { a, crear } = await diario(x)
    const { slug } = await crear('Abren nueva ciclovía "norte" </script><b>')
    const r = await a.cliente().get(`/articulo/${slug}`)
    previo(bien(r), t('comprobar-contenido.contenido.abrir_respuesta', { s: r.s }))
    exige(/<title>[^<]*Abren nueva ciclov/i.test(r.t), t('comprobar-contenido.contenido.mismo_titulo'))
    const ld = /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/.exec(r.t)?.[1]
    exige(ld, t('comprobar-contenido.contenido.sin_datos_busqueda'))
    let j: any
    try {
      j = JSON.parse(ld)
    } catch {
      exige(false, t('comprobar-contenido.contenido.datos_rotos'))
    }
    exige(/Article|Posting/.test(JSON.stringify(j['@type'])) && String(j.headline).includes('ciclov') && j.datePublished, t('comprobar-contenido.contenido.datos_incompletos'))
    exige(/<meta[^>]+(property="og:title"|name="description")/.test(r.t), t('comprobar-contenido.contenido.falta_descripcion'))
  },
  202: async (x) => {
    const { a, admin, crear, leer } = await diario(x)
    const { slug } = await crear('Solo suscriptores', { acceso: 'pago' })
    const c = await a.cuenta('lectora')
    for (const [quien, q] of [[t('comprobar-contenido.contenido.sin_cuenta'), a.cliente()], [t('comprobar-contenido.contenido.con_cuenta_gratis'), c]] as const) {
      const r = await leer(slug, q)
      exige(!r.t.includes('FINAL-DEL-ARTICULO'), t('comprobar-contenido.contenido.leer_pagado', { quien }))
    }
    exige(!(await a.cliente().get(`/articulo/${slug}`)).t.includes('FINAL-DEL-ARTICULO') && !(await a.cliente().get('/api/articulos')).t.includes('FINAL-DEL-ARTICULO'), t('comprobar-contenido.contenido.texto_escondido'))
    await ok(t('comprobar-contenido.ok.hacerla_suscriptora'), admin.post('/api/admin/suscriptores', { email: c.email }))
    exige((await leer(slug, c)).t.includes('FINAL-DEL-ARTICULO'), t('comprobar-contenido.contenido.no_puede_leer'))
    exige(!(await leer(slug)).t.includes('FINAL-DEL-ARTICULO'), t('comprobar-contenido.contenido.desde_cache'))
  },
  203: async (x) => {
    const { admin, crear, leer } = await diario(x)
    const [uno, dos] = [await crear('Uno'), await crear('Dos')]
    const r1 = await leer(uno.slug)
    const e1 = r1.h.get('etag')
    const e2 = (await leer(dos.slug)).h.get('etag')
    exige(e1 && e2, t('comprobar-contenido.contenido.sin_etag'))
    exige((await leer(uno.slug, undefined, { 'if-none-match': e1 })).s === 304, t('comprobar-contenido.contenido.manda_todo'))
    await ok(t('comprobar-contenido.ok.corregir'), admin.patch(`/api/admin/articulos/${uno.id}`, { cuerpo: 'texto corregido' }))
    const n = await leer(uno.slug, undefined, { 'if-none-match': e1 })
    exige(n.s === 200 && n.t.includes('texto corregido'), t('comprobar-contenido.contenido.siguen_error'))
    exige((await leer(dos.slug, undefined, { 'if-none-match': e2 })).s === 304, t('comprobar-contenido.contenido.bota_cache'))
    exige(!/max-age=[1-9]\d{2,}/.test(r1.h.get('cache-control') ?? ''), t('comprobar-contenido.contenido.guarda_minutos'))
  },
  82: async (x) => {
    const { a, admin, crear } = await diario(x)
    for (const e of ['sigo@prueba.cl', 'mevoy@prueba.cl', 'rebota@prueba.cl']) await boletin(a, e)
    let n = a.serv.correos.length
    const llego = (e: string) => a.serv.correos.slice(n).filter((m) => m.para === e)
    await crear('Noticia uno', { enviarBoletin: true })
    const m = await hasta(() => llego('mevoy@prueba.cl')[0])
    previo(m, t('comprobar-contenido.contenido.boletin_no_llega'))
    const token = tokenDe(m.texto)
    exige(token && /baja/i.test(m.texto), t('comprobar-contenido.contenido.sin_baja'))
    await ok(t('comprobar-contenido.ok.darse_de_baja'), a.cliente().post('/api/boletin/baja', { token }))
    const crudo = JSON.stringify({ id: 'rb1', tipo: 'correo.rebote', email: 'rebota@prueba.cl' })
    await ok(t('comprobar-contenido.ok.avisar_rebote'), a.cliente().pedir('POST', '/api/correo/aviso', undefined, { crudo, h: { 'x-firma': createHmac('sha256', a.serv.secreto).update(crudo).digest('hex') } }))
    await esperar(800)
    n = a.serv.correos.length
    await crear('Noticia dos', { enviarBoletin: true })
    previo(await hasta(() => llego('sigo@prueba.cl')[0]), t('comprobar-contenido.contenido.segundo_no_llega'))
    await esperar(1200)
    exige(!llego('mevoy@prueba.cl').length, t('comprobar-contenido.contenido.sigue_llegando'))
    exige(!llego('rebota@prueba.cl').length, t('comprobar-contenido.contenido.sigue_mandando'))
    void admin
  },
  83: async (x) => {
    const { a, crear } = await diario(x)
    const unaVuelta = async () => {
      const f = join(a.datos, 'consultas.txt')
      const leer = () => Number(readFileSync(f, 'utf8') || 0)
      await esperar(150)
      const antes = leer()
      const r = await ok(t('comprobar-contenido.ok.ver_articulos'), a.cliente().get('/api/articulos?limite=50'))
      await esperar(150)
      return { n: leer() - antes, filas: r.articulos?.length as number }
    }
    const contar = async () => {
      const v = [await unaVuelta(), await unaVuelta(), await unaVuelta()].sort((y, z) => y.n - z.n)
      return v[1]!
    }
    await a.reiniciar({ env: { PUZEL_CUENTA_SQL: join(a.datos, 'consultas.txt'), NODE_OPTIONS: `--import=${join(a.datos, 'reloj.mjs')}` } })
    const admin = await a.admin()
    const mas = async (k: number) => { for (let i = 0; i < k; i++) await ok(t('comprobar-contenido.ok.crear'), admin.post('/api/admin/articulos', { titulo: `A${Math.random()}`, cuerpo: CUERPO, acceso: 'todos', categoria: `C${i}` })) }
    await mas(5)
    const p = await contar()
    await mas(30)
    const g = await contar()
    previo(g.filas >= 30 && p.n > 0, t('comprobar-contenido.contenido.lista_consultas', { filas: g.filas, n: p.n }))
    exige(g.n <= p.n + 5, t('comprobar-contenido.contenido.pregunta_por_fila', { pf: p.filas, pn: p.n, gf: g.filas, gn: g.n }))
    void crear
  },
}
