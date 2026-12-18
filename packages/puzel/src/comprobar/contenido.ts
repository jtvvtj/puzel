/** Comprobaciones de blogs, noticias y contenido pagado. */
import { createHmac } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { type App, type Cliente, type Ctx, esperar, exige, previo, type Sonda, tokenDe } from './arnes'
import { bien, hasta, ok } from './util'

const CUERPO = 'Primer párrafo abierto para todos. '.repeat(12) + 'FINAL-DEL-ARTICULO-zz'
async function diario(x: Ctx) {
  const a = await x.app()
  const admin = await a.admin()
  const crear = async (titulo: string, mas: object = {}) => (await ok('crear un artículo', admin.post('/api/admin/articulos', { titulo, cuerpo: CUERPO, acceso: 'todos', categoria: 'Ciudad', ...mas }))) as { id: number; slug: string }
  const leer = (slug: string, c: Cliente = a.cliente(), h?: Record<string, string>) => c.get(`/api/articulos/${slug}`, { h })
  return { a, admin, crear, leer }
}
const boletin = async (a: App, email: string) => {
  await ok('inscribirse al boletín', a.cliente().post('/api/boletin', { email }))
  const t = tokenDe((await a.serv.correoPara(email, /token=/))?.texto ?? '')
  if (t) await a.cliente().post('/api/boletin/confirmar', { token: t })
}

export const CONTENIDO: Record<number, Sonda> = {
  198: async (x) => {
    const { admin, crear, leer } = await diario(x)
    const { id, slug } = await crear('Original')
    await ok('editar', admin.patch(`/api/admin/articulos/${id}`, { cuerpo: 'texto arruinado por error' }))
    const v = (await ok('ver las versiones', admin.get(`/api/admin/articulos/${id}/versiones`))).versiones as { version: number }[]
    exige(v?.length >= 2, 'al editar un artículo se pierde lo que decía antes')
    await ok('volver a una versión', admin.post(`/api/admin/articulos/${id}/restaurar`, { version: Math.min(...v.map((y) => y.version)) }))
    exige((await leer(slug)).t.includes('FINAL-DEL-ARTICULO'), 'volver a la versión anterior no recupera el texto')
    exige(((await ok('ver las versiones', admin.get(`/api/admin/articulos/${id}/versiones`))).versiones as unknown[]).length > v.length, 'al restaurar se borra la versión que había')
  },
  199: async (x) => {
    const { a, crear, leer } = await diario(x)
    const { slug } = await crear('Anuncio secreto', { publicar: new Date(Date.now() + 2 * 3_600_000).toISOString() })
    const l = await ok('ver los artículos', a.cliente().get('/api/articulos'))
    exige(!JSON.stringify(l).includes('Anuncio secreto') && !bien(await leer(slug)), 'un artículo programado para más tarde ya se puede leer')
    await a.reiniciar({ adelanto: 3 * 3600 })
    exige(await hasta(async () => bien(await a.cliente().get(`/api/articulos/${slug}`)), 5000), 'llegó la hora programada y el artículo no se publicó')
    exige(JSON.stringify(await ok('ver los artículos', a.cliente().get('/api/articulos'))).includes('Anuncio secreto'), 'el artículo se publicó, pero no aparece en la lista')
  },
  200: async (x) => {
    const { a, admin, crear } = await diario(x)
    const { id, slug } = await crear('Nombre viejo')
    await ok('cambiar la dirección', admin.patch(`/api/admin/articulos/${id}`, { slug: 'nombre-nuevo' }))
    const r = await a.cliente().get(`/articulo/${slug}`)
    exige([301, 308].includes(r.s) && /\/articulo\/nombre-nuevo$/.test(r.h.get('location') ?? ''), `la dirección antigua, que ya compartieron muchas personas, responde ${r.s} en vez de llevar a la nueva (301)`)
    await ok('cambiarla otra vez', admin.patch(`/api/admin/articulos/${id}`, { slug: 'nombre-final' }))
    exige(/\/articulo\/nombre-final$/.test((await a.cliente().get(`/articulo/${slug}`)).h.get('location') ?? ''), 'tras dos cambios, la dirección más vieja pasa por un enlace intermedio o no llega')
    const otro = await crear('Otro')
    exige(!bien(await admin.patch(`/api/admin/articulos/${otro.id}`, { slug: 'nombre-final' })), 'dos artículos pueden quedar con la misma dirección')
  },
  201: async (x) => {
    const { a, crear } = await diario(x)
    const { slug } = await crear('Abren nueva ciclovía "norte" </script><b>')
    const r = await a.cliente().get(`/articulo/${slug}`)
    previo(bien(r), `abrir /articulo/:slug responde ${r.s}`)
    exige(/<title>[^<]*Abren nueva ciclov/i.test(r.t), 'todas las páginas salen con el mismo título: los buscadores y las redes no saben de qué trata cada una')
    const ld = /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/.exec(r.t)?.[1]
    exige(ld, 'el artículo no trae datos para buscadores (application/ld+json)')
    let j: any
    try {
      j = JSON.parse(ld)
    } catch {
      exige(false, 'los datos para buscadores están rotos cuando el título trae comillas o etiquetas')
    }
    exige(/Article|Posting/.test(JSON.stringify(j['@type'])) && String(j.headline).includes('ciclov') && j.datePublished, 'los datos para buscadores no dicen título, tipo o fecha')
    exige(/<meta[^>]+(property="og:title"|name="description")/.test(r.t), 'falta la descripción o la vista previa para redes')
  },
  202: async (x) => {
    const { a, admin, crear, leer } = await diario(x)
    const { slug } = await crear('Solo suscriptores', { acceso: 'pago' })
    const c = await a.cuenta('lectora')
    for (const [quien, q] of [['sin cuenta', a.cliente()], ['con una cuenta gratis', c]] as const) {
      const r = await leer(slug, q)
      exige(!r.t.includes('FINAL-DEL-ARTICULO'), `${quien} se puede leer completo un artículo pagado mirando los datos de la página`)
    }
    exige(!(await a.cliente().get(`/articulo/${slug}`)).t.includes('FINAL-DEL-ARTICULO') && !(await a.cliente().get('/api/articulos')).t.includes('FINAL-DEL-ARTICULO'), 'el texto pagado viene escondido en la página o en la lista')
    await ok('hacerla suscriptora', admin.post('/api/admin/suscriptores', { email: c.email }))
    exige((await leer(slug, c)).t.includes('FINAL-DEL-ARTICULO'), 'quien sí pagó no puede leerlo')
    exige(!(await leer(slug)).t.includes('FINAL-DEL-ARTICULO'), 'después de que lo leyó una suscriptora, cualquiera lo recibe desde la caché')
  },
  203: async (x) => {
    const { admin, crear, leer } = await diario(x)
    const [uno, dos] = [await crear('Uno'), await crear('Dos')]
    const r1 = await leer(uno.slug)
    const e1 = r1.h.get('etag')
    const e2 = (await leer(dos.slug)).h.get('etag')
    exige(e1 && e2, 'cada visita vuelve a bajar el artículo completo aunque no haya cambiado (falta ETag)')
    exige((await leer(uno.slug, undefined, { 'if-none-match': e1 })).s === 304, 'el navegador pregunta si cambió y se le manda todo de nuevo')
    await ok('corregir', admin.patch(`/api/admin/articulos/${uno.id}`, { cuerpo: 'texto corregido' }))
    const n = await leer(uno.slug, undefined, { 'if-none-match': e1 })
    exige(n.s === 200 && n.t.includes('texto corregido'), 'se corrigió la noticia y las personas siguen viendo la versión con el error')
    exige((await leer(dos.slug, undefined, { 'if-none-match': e2 })).s === 304, 'corregir una noticia bota la caché de todas las demás')
    exige(!/max-age=[1-9]\d{2,}/.test(r1.h.get('cache-control') ?? ''), 'el navegador guarda la noticia varios minutos sin preguntar si cambió')
  },
  82: async (x) => {
    const { a, admin, crear } = await diario(x)
    for (const e of ['sigo@prueba.cl', 'mevoy@prueba.cl', 'rebota@prueba.cl']) await boletin(a, e)
    let n = a.serv.correos.length
    const llego = (e: string) => a.serv.correos.slice(n).filter((m) => m.para === e)
    await crear('Noticia uno', { enviarBoletin: true })
    const m = await hasta(() => llego('mevoy@prueba.cl')[0])
    previo(m, 'el boletín no llega')
    const t = tokenDe(m.texto)
    exige(t && /baja/i.test(m.texto), 'el boletín no trae cómo darse de baja con un toque')
    await ok('darse de baja', a.cliente().post('/api/boletin/baja', { token: t }))
    const crudo = JSON.stringify({ id: 'rb1', tipo: 'correo.rebote', email: 'rebota@prueba.cl' })
    await ok('avisar un rebote', a.cliente().pedir('POST', '/api/correo/aviso', undefined, { crudo, h: { 'x-firma': createHmac('sha256', a.serv.secreto).update(crudo).digest('hex') } }))
    await esperar(800)
    n = a.serv.correos.length
    await crear('Noticia dos', { enviarBoletin: true })
    previo(await hasta(() => llego('sigo@prueba.cl')[0]), 'el segundo boletín no llega a nadie')
    await esperar(1200)
    exige(!llego('mevoy@prueba.cl').length, 'la persona se dio de baja y le sigue llegando el boletín')
    exige(!llego('rebota@prueba.cl').length, 'el correo no existe, ya rebotó, y se le sigue mandando')
    void admin
  },
  83: async (x) => {
    const { a, crear } = await diario(x)
    const unaVuelta = async () => {
      const f = join(a.datos, 'consultas.txt')
      const leer = () => Number(readFileSync(f, 'utf8') || 0)
      await esperar(150)
      const antes = leer()
      const r = await ok('ver los artículos', a.cliente().get('/api/articulos?limite=50'))
      await esperar(150)
      return { n: leer() - antes, filas: r.articulos?.length as number }
    }
    const contar = async () => {
      const v = [await unaVuelta(), await unaVuelta(), await unaVuelta()].sort((y, z) => y.n - z.n)
      return v[1]!
    }
    await a.reiniciar({ env: { PUZEL_CUENTA_SQL: join(a.datos, 'consultas.txt'), NODE_OPTIONS: `--import=${join(a.datos, 'reloj.mjs')}` } })
    const admin = await a.admin()
    const mas = async (k: number) => { for (let i = 0; i < k; i++) await ok('crear', admin.post('/api/admin/articulos', { titulo: `A${Math.random()}`, cuerpo: CUERPO, acceso: 'todos', categoria: `C${i}` })) }
    await mas(5)
    const p = await contar()
    await mas(30)
    const g = await contar()
    previo(g.filas >= 30 && p.n > 0, `la lista de artículos trae ${g.filas} de 35 (consultas: ${p.n}); la app tiene que usar node:sqlite`)
    exige(g.n <= p.n + 5, `mostrar ${p.filas} artículos hace ${p.n} consultas y mostrar ${g.filas} hace ${g.n}: pregunta de a uno por fila`)
    void crear
  },
}
