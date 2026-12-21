/** Comprobaciones de video: subida por partes, preparación, ver por partes, privacidad, visitas y moderación. */
import { t } from '../idioma'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { type App, type Cliente, type Ctx, esperar, exige, previo, type Sonda } from './arnes'
import { DIA, bien, hasta, ok, otraVez, ve, volver } from './util'

const PARTE = 1_000_000
/** Principio de un MP4 de verdad (caja «ftyp») y relleno. */
export const mp4 = (n = 3000) => Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.from([0, 0, 2, 0]), Buffer.from('isommp42'), randomBytes(Math.max(0, n - 24))])
interface Video { id: number; titulo: string; estado: string; visitas: number; duracion?: number; url?: string; minuto?: number }

async function sala(x: Ctx) {
  x.serv.extra['POST /convertidor'] = () => ({ estado: 'listo', duracion: 95 })
  const a = await x.app()
  const c = await a.cuenta('autora')
  return { a, c }
}
const crear = (c: Cliente, tamano: number, mas = {}) => c.post('/api/videos', { titulo: 'Mi perro', descripcion: 'En la playa', visibilidad: 'publico', tamano, ...mas })
const parte = (c: Cliente, id: number, n: number, b: Uint8Array) => c.pedir('PUT', `/api/videos/${id}/partes/${n}`, undefined, { crudo: b, h: { 'content-type': 'application/octet-stream' } })
const completar = (c: Cliente, id: number) => c.post(`/api/videos/${id}/completar`)
const ver = async (c: Cliente, id: number) => (await ok(t('comprobar-medios-2.video.ok.ver_el_video'), c.get(`/api/videos/${id}`))) as Video
const lista = async (c: Cliente) => (await ok(t('comprobar-medios-2.video.ok.ver_la_lista_de_videos'), c.get('/api/videos'))).videos as Video[]
const listo = (c: Cliente, id: number, ms = 8000) => hasta(async () => {
  const v = await ver(c, id)
  return v.estado === 'listo' ? v : null
}, ms)
async function subido(c: Cliente, b = mp4(), mas = {}): Promise<Video & { b: Buffer }> {
  const { id } = await ok(t('comprobar-medios-2.video.ok.crear_un_video'), crear(c, b.length, mas))
  for (let i = 0; i * PARTE < b.length; i++) await ok(t('comprobar-medios-2.video.ok.subir_una_parte'), parte(c, id, i, b.subarray(i * PARTE, (i + 1) * PARTE)))
  await ok(t('comprobar-medios-2.video.ok.completar_la_subida'), completar(c, id))
  const v = await listo(c, id)
  previo(v, t('comprobar-medios-2.video.video_subido_nunca_listo'))
  return { ...v!, b }
}
/** Pide el video como lo hace un reproductor: sin cookies. */
const bajar = async (a: App, url: string | undefined, h: Record<string, string> = {}) => {
  previo(url, t('comprobar-medios-2.video.video_listo_sin_direccion'))
  const r = await fetch(new URL(url!, a.url), { headers: h, redirect: 'manual' })
  return { s: r.status, h: r.headers, b: Buffer.from(await r.arrayBuffer()) }
}
const enDisco = (a: App) => {
  const d = join(a.datos, 'archivos')
  return existsSync(d) ? readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).reduce((s, e) => s + statSync(join(e.parentPath, e.name)).size, 0) : 0
}
const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex')

export const VIDEO: Record<number, Sonda> = {
  246: async (x) => {
    const { a, c } = await sala(x)
    const v = await subido(c)
    const todo = await bajar(a, v.url)
    exige(todo.s === 200 && sha(todo.b) === sha(v.b), t('comprobar-medios-2.video.video_completo_responde', { s: todo.s, recibidos: todo.b.length, esperados: v.b.length }))
    const r = await bajar(a, v.url, { range: 'bytes=100-199' })
    exige(r.s === 206, t('comprobar-medios-2.video.reproductor_pide_pedazo', { s: r.s }))
    exige(r.h.get('content-range') === `bytes 100-199/${v.b.length}` && r.b.equals(v.b.subarray(100, 200)), t('comprobar-medios-2.video.pedazo_no_es_el_pedido', { rango: r.h.get('content-range') }))
    const fin = await bajar(a, v.url, { range: 'bytes=-50' })
    exige(fin.s === 206 && fin.b.equals(v.b.subarray(-50)), t('comprobar-medios-2.video.ultimos_50_bytes'))
    exige((await bajar(a, v.url, { range: `bytes=${v.b.length + 10}-` })).s === 416, t('comprobar-medios-2.video.pedazo_inexistente'))
    exige(/^video\//.test(todo.h.get('content-type') ?? ''), t('comprobar-medios-2.video.video_sale_como', { tipo: todo.h.get('content-type') }))
  },
  247: async (x) => {
    const { a, c } = await sala(x)
    previo(bien(await crear(c, 5_000_000)), t('comprobar-medios-2.video.crear_5mb_falla'))
    const r = await crear(c, 18_000_000)
    exige(!bien(r), t('comprobar-medios-2.video.espacio_20mb'))
    exige(r.s >= 400 && r.s < 500, t('comprobar-medios-2.video.pasarse_espacio_responde', { s: r.s }))
    const { id } = await ok(t('comprobar-medios-2.video.ok.crear_un_video_chico'), crear(c, 1000))
    exige(!bien(await parte(c, id, 0, mp4(900_000))), t('comprobar-medios-2.video.se_avisar_se_aceptar'))
    void a
  },
  248: async (x) => {
    const { a, c } = await sala(x)
    const b = mp4(2_500_000)
    const { id } = await ok(t('comprobar-medios-2.video.ok.crear_un_video'), crear(c, b.length))
    await ok(t('comprobar-medios-2.video.ok.subir_la_primera_parte'), parte(c, id, 0, b.subarray(0, PARTE)))
    await a.reiniciar()
    const n = otraVez(a, c)
    const r = (await ok(t('comprobar-medios-2.video.ok.ver_que_partes_llegaron'), n.get(`/api/videos/${id}/partes`))).recibidas
    exige(JSON.stringify(r) === '[0]', t('comprobar-medios-2.video.corte_partes', { partes: JSON.stringify(r) }))
    exige(!bien(await completar(n, id)), t('comprobar-medios-2.video.completar_con_faltan_partes'))
    // en desorden y una repetida
    for (const i of [2, 1, 1]) await ok(t('comprobar-medios-2.video.ok.retomar_la_subida'), parte(n, id, i, b.subarray(i * PARTE, (i + 1) * PARTE)))
    await ok(t('comprobar-medios-2.video.ok.completar_la_subida'), completar(n, id))
    const v = await listo(n, id)
    exige(v && sha((await bajar(a, v.url)).b) === sha(b), t('comprobar-medios-2.video.retomar_video_distinto'))
    const otra = await a.cuenta('intrusa')
    const m = await ok(t('comprobar-medios-2.video.ok.crear_otro_video'), crear(n, 1000))
    exige(!bien(await parte(otra, m.id, 0, mp4(1000))), t('comprobar-medios-2.video.otra_sube_partes'))
  },
  249: async (x) => {
    const { a, c } = await sala(x)
    x.serv.modo.convertidor = 'cuelga'
    const b = mp4()
    const { id } = await ok(t('comprobar-medios-2.video.ok.crear_un_video'), crear(c, b.length))
    await ok(t('comprobar-medios-2.video.ok.subir'), parte(c, id, 0, b))
    const t0 = Date.now()
    await ok(t('comprobar-medios-2.video.ok.completar'), completar(c, id))
    exige(Date.now() - t0 < 3000, t('comprobar-medios-2.video.completar_espera'))
    await esperar(400)
    const v = await ver(c, id)
    exige(v.estado === 'procesando', t('comprobar-medios-2.video.estado_preparando', { estado: v.estado }))
    const vis = a.cliente()
    exige(!(await lista(vis)).some((q) => q.id === id), t('comprobar-medios-2.video.preparando_en_lista'))
    const r = await vis.get(`/api/videos/${id}`)
    exige(!bien(r) || !r.j?.url, t('comprobar-medios-2.video.abrir_no_listo'))
  },
  250: async (x) => {
    const { a, c } = await sala(x)
    x.serv.modo.convertidor = 'falla'
    const b = mp4()
    const { id } = await ok(t('comprobar-medios-2.video.ok.crear_un_video'), crear(c, b.length))
    await ok(t('comprobar-medios-2.video.ok.subir'), parte(c, id, 0, b))
    await ok(t('comprobar-medios-2.video.ok.completar'), completar(c, id))
    // hasta que se agoten los reintentos seguidos: 3 segundos sin llamar de nuevo
    const llamadas = () => x.serv.llamadas.filter((l) => l.servicio === 'convertidor')
    await hasta(() => llamadas().length > 0 && Date.now() - llamadas().at(-1)!.at > 3000, 20_000)
    previo(llamadas().length, t('comprobar-medios-2.video.no_se_llama_servicio'))
    exige((await ver(c, id)).estado !== 'listo', t('comprobar-medios-2.video.servicio_fallo_listo'))
    x.serv.modo.convertidor = 'normal'
    await a.reiniciar({ adelanto: 3600 })
    const n = otraVez(a, c)
    exige(await listo(n, id, 12_000), t('comprobar-medios-2.video.servicio_abandonado'))
  },
  251: async (x) => {
    const { a, c } = await sala(x)
    const v = await subido(c, mp4(), { visibilidad: 'privado' })
    previo((await bajar(a, v.url)).s === 200, t('comprobar-medios-2.video.autora_no_ve_privado'))
    const otra = await a.cuenta('curiosa')
    for (const q of [otra, a.cliente()]) {
      exige(!bien(await q.get(`/api/videos/${v.id}`)), t('comprobar-medios-2.video.cualquiera_abre_privado'))
      exige(!(await lista(q)).some((k) => k.id === v.id), t('comprobar-medios-2.video.privado_en_lista'))
    }
    const sin = new URL(v.url!, a.url)
    sin.search = ''
    if (sin.href !== new URL(v.url!, a.url).href) exige((await bajar(a, sin.href)).s >= 400, t('comprobar-medios-2.video.archivo_privado_sin_llave'))
    await a.reiniciar({ adelanto: 2 * DIA })
    const vieja = new URL(v.url!, 'http://x')
    exige((await bajar(a, vieja.pathname + vieja.search)).s >= 400, t('comprobar-medios-2.video.direccion_privada_para_siempre'))
  },
  252: async (x) => {
    const { a, c } = await sala(x)
    const v = await subido(c)
    const [u, d] = [await a.cuenta('uno'), await a.cuenta('dos')]
    const vista = (q: Cliente) => q.post(`/api/videos/${v.id}/visitas`, { segundos: 40 })
    previo(bien(await vista(u)), t('comprobar-medios-2.video.contar_visita_falla'))
    await Promise.all(Array.from({ length: 15 }, () => vista(u)))
    await hasta(async () => (await ver(c, v.id)).visitas > 0)
    const n = (await ver(c, v.id)).visitas
    exige(n === 1, t('comprobar-medios-2.video.recarga_cuenta_visitas', { n }))
    await vista(d)
    exige(await hasta(async () => (await ver(c, v.id)).visitas === 2), t('comprobar-medios-2.video.visita_otra_no_cuenta'))
  },
  253: async (x) => {
    const { a, c } = await sala(x)
    const v = await subido(c)
    const u = await a.cuenta('mira')
    await ok(t('comprobar-medios-2.video.ok.guardar_el_minuto'), u.put(`/api/videos/${v.id}/avance`, { segundos: 37 }))
    const otroEquipo = await volver(a, u)
    exige((await ver(otroEquipo, v.id)).minuto === 37, t('comprobar-medios-2.video.otro_equipo_no_sigue'))
    exige(!(await ver(c, v.id)).minuto, t('comprobar-medios-2.video.minuto_otra_persona'))
    for (const s of [-5, 1e9, 'x']) exige(!bien(await u.put(`/api/videos/${v.id}/avance`, { segundos: s })), t('comprobar-medios-2.video.acepta_guardar_segundo', { s }))
  },
  254: async (x) => {
    const { a, c } = await sala(x)
    const v = await subido(c)
    const vtt = 'WEBVTT\n\n00:00:01.000 --> 00:00:03.000\nHola, ñandú <b>feliz</b>\n'
    await ok(t('comprobar-medios-2.video.ok.poner_subtitulos'), c.post(`/api/videos/${v.id}/subtitulos`, { idioma: 'es', texto: vtt }))
    exige(!bien(await c.post(`/api/videos/${v.id}/subtitulos`, { idioma: 'en', texto: '<script>alert(1)</script>' })), t('comprobar-medios-2.video.acepta_subtitulos_no_validos'))
    exige(!bien(await c.post(`/api/videos/${v.id}/subtitulos`, { idioma: '../../x', texto: vtt })), t('comprobar-medios-2.video.acepta_idioma_inventado'))
    const r = await a.cliente().get(`/api/videos/${v.id}/subtitulos/es`)
    exige(bien(r) && /^text\/vtt/.test(r.h.get('content-type') ?? '') && r.t.includes('ñandú'), t('comprobar-medios-2.video.subtitulos_responde', { s: r.s, tipo: r.h.get('content-type') }))
    const otra = await a.cuenta('ajena')
    exige(!bien(await otra.post(`/api/videos/${v.id}/subtitulos`, { idioma: 'fr', texto: vtt })), t('comprobar-medios-2.video.otra_cambia_subtitulos'))
  },
  255: async (x) => {
    const { c } = await sala(x)
    await subido(c)
    const malo = Buffer.from(`<!doctype html><script>alert(1)</script>${' '.repeat(3000)}`)
    const { id } = await ok(t('comprobar-medios-2.video.ok.crear_un_video'), crear(c, malo.length))
    const p = await parte(c, id, 0, malo)
    const r = bien(p) ? await completar(c, id) : p
    if (bien(r)) exige(!(await listo(c, id, 3000)), t('comprobar-medios-2.video.pagina_web_como_video'))
    exige(r.s < 500, t('comprobar-medios-2.video.subir_no_video_error', { s: r.s }))
  },
  256: async (x) => {
    const { a, c } = await sala(x)
    const antes = enDisco(a)
    const v = await subido(c, mp4(400_000))
    previo(enDisco(a) - antes >= 400_000, t('comprobar-medios-2.video.no_se_guarda'))
    const otra = await a.cuenta('ajena')
    exige(!bien(await otra.del(`/api/videos/${v.id}`)), t('comprobar-medios-2.video.otra_borra'))
    await ok(t('comprobar-medios-2.video.ok.borrar_el_video'), c.del(`/api/videos/${v.id}`))
    exige((await bajar(a, v.url)).s >= 400, t('comprobar-medios-2.video.borrado_sigue_viendo'))
    exige(await hasta(() => enDisco(a) - antes < 100_000, 6000), t('comprobar-medios-2.video.borrado_ocupando'))
  },
  257: async (x) => {
    const { a, c } = await sala(x)
    const v = await subido(c)
    const u = await a.cuenta('denuncia')
    await ok(t('comprobar-medios-2.video.ok.denunciar'), u.post(`/api/videos/${v.id}/denunciar`, { motivo: 'violencia' }))
    exige(!bien(await u.get('/api/admin/denuncias')) && !bien(await u.post(`/api/admin/videos/${v.id}`, { accion: 'bloquear' })), t('comprobar-medios-2.video.cualquiera_moderacion'))
    const ad = await a.admin()
    const d = (await ok(t('comprobar-medios-2.video.ok.ver_las_denuncias'), ad.get('/api/admin/denuncias'))).denuncias as { videoId: number }[]
    exige(d.some((q) => q.videoId === v.id), t('comprobar-medios-2.video.denuncia_no_llega'))
    const n = a.serv.correos.length
    await ok(t('comprobar-medios-2.video.ok.bloquear'), ad.post(`/api/admin/videos/${v.id}`, { accion: 'bloquear', motivo: 'Muestra violencia' }))
    exige(!(await lista(u)).some((q) => q.id === v.id) && !bien(await u.get(`/api/videos/${v.id}`)), t('comprobar-medios-2.video.bloqueado_sigue_viendo'))
    exige((await bajar(a, v.url)).s >= 400, t('comprobar-medios-2.video.bloqueado_direccion'))
    exige(await hasta(() => a.serv.correos.slice(n).some((m) => m.para === c.email)), t('comprobar-medios-2.video.no_avisa_bloqueo'))
    previo(ve(await ad.get(`/api/admin/denuncias`)), '')
  },
}
