import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { direccion, enviarMensaje, leerAviso, publicarCarrusel, publicarImagen, renovarToken, responderVerificacion, verificarFirma } from './modulo'

describe('adaptador Instagram', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  const rapido = { esperaMs: 5 }
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('publica una foto en dos pasos (contenedor y media_publish) con el token en la cabecera', async () => {
    const r = await publicarImagen('https://mitienda.cl/fotos/torta.jpg', 'Torta de mil hojas #reposteria', rapido, f.env)
    expect(r.id).toMatch(/^1791/)
    const crear = s.llamadas.find((l) => l.ruta === `/v27.0/${f.env.INSTAGRAM_CUENTA_ID}/media`)!
    expect(crear.cuerpo).toEqual({ image_url: 'https://mitienda.cl/fotos/torta.jpg', caption: 'Torta de mil hojas #reposteria' })
    expect(crear.h.authorization).toBe(`Bearer ${f.env.INSTAGRAM_TOKEN}`)
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe(`/v27.0/${f.env.INSTAGRAM_CUENTA_ID}/media_publish`)
    expect(f.estado.publicadas.at(-1)!.caption).toBe('Torta de mil hojas #reposteria')
  })
  it('espera a que la foto esté lista (IN_PROGRESS → FINISHED) antes de publicar', async () => {
    f.estado.demora = 2
    await publicarImagen('https://mitienda.cl/fotos/pan.jpg', undefined, rapido, f.env)
    const consultas = s.llamadas.filter((l) => l.metodo === 'GET' && l.ruta.endsWith('?fields=status_code'))
    expect(consultas.length).toBeGreaterThanOrEqual(3)
    f.estado.demora = 0
    f.estado.fallaPreparar = true
    await expect(publicarImagen('https://mitienda.cl/fotos/mala.png', undefined, rapido, f.env)).rejects.toThrow(/JPEG/)
    f.estado.fallaPreparar = false
  })
  it('publica un carrusel: una foto por contenedor, después el carrusel con los hijos', async () => {
    const fotos = ['https://mitienda.cl/1.jpg', 'https://mitienda.cl/2.jpg', 'https://mitienda.cl/3.jpg']
    await publicarCarrusel(fotos, 'Nuevos sabores', rapido, f.env)
    const p = f.estado.publicadas.at(-1)!
    expect(p.tipo).toBe('carrusel')
    expect(p.hijos!.map((h) => f.estado.contenedores.get(h)!.image_url)).toEqual(fotos)
    const carrusel = s.llamadas.filter((l) => (l.cuerpo as { media_type?: string })?.media_type === 'CAROUSEL').at(-1)!
    expect(carrusel.cuerpo).toMatchObject({ media_type: 'CAROUSEL', caption: 'Nuevos sabores' })
  })
  it('manda un mensaje directo con la forma de Meta', async () => {
    const r = await enviarMensaje('6789012345678901', 'Hola, sí tenemos despacho', f.env)
    expect(r.para).toBe('6789012345678901')
    expect(s.llamadas.at(-1)!.cuerpo).toEqual({ recipient: { id: '6789012345678901' }, message: { text: 'Hola, sí tenemos despacho' } })
  })
  it('valida antes de llamar', async () => {
    const n = s.llamadas.length
    await expect(publicarImagen('http://mitienda.cl/x.jpg', '', rapido, f.env)).rejects.toThrow(/https/)
    await expect(publicarImagen('https://localhost/x.jpg', '', rapido, f.env)).rejects.toThrow(/pública/)
    await expect(publicarImagen('no es url', '', rapido, f.env)).rejects.toThrow(/dirección completa/)
    await expect(publicarImagen('https://mitienda.cl/x.jpg', 'x'.repeat(2201), rapido, f.env)).rejects.toThrow(/2.200/)
    await expect(publicarImagen('https://mitienda.cl/x.jpg', Array.from({ length: 31 }, (_, i) => `#t${i}`).join(' '), rapido, f.env)).rejects.toThrow(/30 hashtags/)
    await expect(publicarCarrusel(['https://mitienda.cl/1.jpg'], '', rapido, f.env)).rejects.toThrow(/entre 2 y 20/)
    await expect(enviarMensaje('ana.perez', 'hola', f.env)).rejects.toThrow(/solo números/)
    await expect(enviarMensaje('6789012345678901', 'ñ'.repeat(501), f.env)).rejects.toThrow(/1.000 bytes/)
    await expect(enviarMensaje('6789012345678901', 'hola', { INSTAGRAM_CUENTA_ID: f.env.INSTAGRAM_CUENTA_ID })).rejects.toThrow(/INSTAGRAM_TOKEN/)
    await expect(enviarMensaje('6789012345678901', 'hola', { ...f.env, INSTAGRAM_CUENTA_ID: '' })).rejects.toThrow(/INSTAGRAM_CUENTA_ID/)
    expect(s.llamadas.length).toBe(n)
  })
  it('explica los errores de Meta sin mostrar el token', async () => {
    const e = (await enviarMensaje('6789012345678901', 'hola', { ...f.env, INSTAGRAM_TOKEN: 'token-que-no-sirve' }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/no aceptó el token/)
    expect(e.message).not.toContain('token-que-no-sirve')
    f.estado.sinPermiso = true
    await expect(publicarImagen('https://mitienda.cl/x.jpg', '', rapido, f.env)).rejects.toThrow(/instagram_business_content_publish/)
    f.estado.sinPermiso = false
    f.estado.limite = true
    await expect(enviarMensaje('6789012345678901', 'hola', f.env)).rejects.toThrow(/límite/)
    f.estado.limite = false
  })
  it('renueva el token largo y devuelve el nuevo (no lo escribe)', async () => {
    expect(await renovarToken(f.env)).toEqual({ token: `${f.env.INSTAGRAM_TOKEN}-renovado`, venceEnSegundos: 5183944 })
    await expect(renovarToken({ ...f.env, INSTAGRAM_TOKEN: 'vencido' })).rejects.toThrow(/no se puede renovar/)
  })
  it('verificación del webhook: responde el challenge solo con el token correcto', () => {
    const p = (t: string) => new URLSearchParams({ 'hub.mode': 'subscribe', 'hub.verify_token': t, 'hub.challenge': '1158201444' })
    expect(responderVerificacion(p(f.env.INSTAGRAM_TOKEN_VERIFICACION), f.env)).toEqual({ estado: 200, cuerpo: '1158201444' })
    expect(responderVerificacion(p('otro'), f.env).estado).toBe(403)
    expect(responderVerificacion(p(''), { ...f.env, INSTAGRAM_TOKEN_VERIFICACION: '' }).estado).toBe(403)
  })
  it('seguridad: el hub.challenge solo se devuelve si son dígitos (nada de HTML ni texto que se refleje)', () => {
    const conChallenge = (c: string) => new URLSearchParams({ 'hub.mode': 'subscribe', 'hub.verify_token': f.env.INSTAGRAM_TOKEN_VERIFICACION, 'hub.challenge': c })
    for (const malo of ['<script>alert(1)</script>', '123abc', '12 34', '-1', '1.5', '', '1'.repeat(201), '123\n<b>']) {
      expect(responderVerificacion(conChallenge(malo), f.env), malo).toEqual({ estado: 403, cuerpo: '' })
    }
    expect(responderVerificacion(conChallenge('0042'), f.env)).toEqual({ estado: 200, cuerpo: '0042' })
  })
  it('lee avisos firmados (mensajes sin ecos y comentarios) y rechaza firmas falsas', () => {
    const a = f.aviso({ texto: '¿Tienen torta sin azúcar?', id: 'mid.uno' })
    expect(leerAviso(a.crudo, a.firma, f.env)).toEqual({ mensajes: [{ id: 'mid.uno', de: '6789012345678901', fecha: new Date(1766300000123), texto: '¿Tienen torta sin azúcar?' }], comentarios: [] })
    const eco = f.aviso({ eco: true })
    expect(leerAviso(eco.crudo, eco.firma, f.env).mensajes).toEqual([])
    const c = f.aviso({ comentario: '¡Qué rica!' })
    expect(leerAviso(c.crudo, c.firma, f.env).comentarios).toEqual([{ id: '17865799348089039', deId: '1234567890', usuario: 'ana.perez', texto: '¡Qué rica!', publicacionId: '17887498072083520' }])
    expect(verificarFirma(Buffer.from(a.crudo), a.firma, f.env)).toBe(true)
    const falsa = f.aviso({ secreto: 'otro' })
    expect(() => leerAviso(falsa.crudo, falsa.firma, f.env)).toThrow(/firma/)
    expect(() => leerAviso(a.crudo.replace('azúcar', 'harina'), a.firma, f.env)).toThrow(/firma/)
    expect(() => leerAviso(a.crudo, undefined, f.env)).toThrow(/firma/)
    expect(() => leerAviso(a.crudo, a.firma, { ...f.env, INSTAGRAM_SECRETO_APP: '' })).toThrow(/INSTAGRAM_SECRETO_APP/)
  })
  it('no manda el token a otra dirección y avisa si Meta está caído', async () => {
    expect(direccion({})).toBe('https://graph.instagram.com')
    expect(direccion({ INSTAGRAM_URL: 'https://otro.example' })).toBe('https://graph.instagram.com')
    expect(direccion({ INSTAGRAM_URL: 'http://127.0.0.1.otro.example:80' })).toBe('https://graph.instagram.com')
    expect(direccion({ INSTAGRAM_URL: 'http://localhost:9999' })).toBe('http://localhost:9999')
    s.modo['v27.0'] = 'falla'
    await expect(enviarMensaje('6789012345678901', 'hola', f.env)).rejects.toThrow(/503/)
    s.modo['v27.0'] = 'normal'
  })
})
