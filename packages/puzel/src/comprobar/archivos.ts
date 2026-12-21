/** Comprobaciones de archivos y fotos. El cuerpo se sube tal cual: POST /api/archivos?nombre=foto.jpg */
import { t as tr } from '../idioma'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { deflateSync, crc32 } from 'node:zlib'
import { type App, type Cliente, type Ctx, exige, previo, type Respuesta, type Sonda } from './arnes'
import { DIA, bien, hasta, ok, volver, ve } from './util'

type Bytes = Uint8Array
const txt = (t: string) => new TextEncoder().encode(t)
const subir = (c: Cliente, nombre: string, b: Bytes, tipo = 'application/octet-stream') => c.pedir('POST', `/api/archivos?nombre=${encodeURIComponent(nombre)}`, undefined, { crudo: b, h: { 'content-type': tipo } })
const bajar = async (a: App, c: Cliente, ruta: string): Promise<{ s: number; b: Buffer; h: Headers }> => {
  const r = await fetch(a.url + ruta, { headers: { cookie: [...c.cookies].map(([k, v]) => `${k}=${v}`).join('; ') }, redirect: 'manual' })
  return { s: r.status, b: Buffer.from(await r.arrayBuffer()), h: r.headers }
}
const lista = async (c: Cliente, ruta = '/api/archivos') => (await ok(tr('comprobar-medios-2.archivos.ok.ver_los_archivos'), c.get(ruta))).archivos as { id: number; nombre: string; tamano: number; version: number }[]
/** PNG de verdad, de un solo color con ruido, del tamaño pedido. */
export function png(ancho: number, alto: number): Buffer {
  const trozo = (t: string, d: Buffer) => {
    const c = Buffer.concat([Buffer.from(t), d])
    const n = Buffer.alloc(4)
    n.writeUInt32BE(d.length)
    const k = Buffer.alloc(4)
    k.writeUInt32BE(crc32(c))
    return Buffer.concat([n, c, k])
  }
  const cab = Buffer.alloc(13)
  cab.writeUInt32BE(ancho, 0)
  cab.writeUInt32BE(alto, 4)
  cab.set([8, 2, 0, 0, 0], 8)
  const filas = Buffer.alloc(alto * (ancho * 3 + 1))
  for (let i = 0; i < filas.length; i++) filas[i] = i % (ancho * 3 + 1) === 0 ? 0 : (i * 7919) % 251
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', cab), trozo('IDAT', deflateSync(filas)), trozo('IEND', Buffer.alloc(0))])
}
const ancho = (b: Buffer): number => {
  if (b.subarray(1, 4).toString() === 'PNG') return b.readUInt32BE(16)
  if (b.subarray(0, 4).toString() === 'RIFF') return b.subarray(12, 16).toString() === 'VP8X' ? 1 + b.readUIntLE(24, 3) : b.subarray(12, 16).toString() === 'VP8L' ? 1 + (b.readUInt32LE(21) & 0x3fff) : b.readUInt16LE(26) & 0x3fff
  for (let i = 2; i < b.length - 9; ) {
    if (b[i] !== 0xff) return 0
    if (b[i + 1]! >= 0xc0 && b[i + 1]! <= 0xc3) return b.readUInt16BE(i + 7)
    i += 2 + b.readUInt16BE(i + 2)
  }
  return 0
}
/** JPEG mínimo (1×1) con datos ocultos: ubicación y cámara. */
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=', 'base64')
const conGps = () => {
  const d = Buffer.concat([Buffer.from('Exif\0\0'), Buffer.from('II*\0GPS -33.4489,-70.6693 CAMARA-SECRETA')])
  const n = Buffer.alloc(2)
  n.writeUInt16BE(d.length + 2)
  return Buffer.concat([JPEG.subarray(0, 2), Buffer.from([0xff, 0xe1]), n, d, JPEG.subarray(2)])
}
const disco = (a: App) => {
  const d = join(a.datos, 'archivos')
  return existsSync(d) ? (readdirSync(d, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)) : []
}
async function caja(x: Ctx) {
  const a = await x.app()
  const c = await a.cuenta('fotos')
  return { a, c, uno: async (nombre = 'nota.txt', b: Bytes = txt('hola mundo')) => (await ok(tr('comprobar-medios-2.archivos.ok.subir_un_archivo'), subir(c, nombre, b))) as { id: number; version: number } }
}
const contenido = (id: unknown) => `/api/archivos/${id}/contenido`

export const ARCHIVOS: Record<number, Sonda> = {
  189: async (x) => {
    const { a, c, uno } = await caja(x)
    const { id } = await uno()
    const { enlace } = await ok(tr('comprobar-medios-2.archivos.ok.compartir'), c.post(`/api/archivos/${id}/compartir`, { dias: 2 }))
    previo(typeof enlace === 'string', tr('comprobar-medios-2.archivos.compartir_no_entrega_enlace'))
    exige(enlace.length >= 16, tr('comprobar-medios-2.archivos.enlace_corto', { enlace }))
    const v = a.cliente()
    previo((await bajar(a, v, `/api/compartidos/${enlace}`)).b.toString() === 'hola mundo', tr('comprobar-medios-2.archivos.enlace_no_entrega'))
    exige((await bajar(a, v, contenido(id))).s >= 400, tr('comprobar-medios-2.archivos.bajar_sin_enlace'))
    await a.reiniciar({ adelanto: 3 * DIA })
    exige((await bajar(a, a.cliente(), `/api/compartidos/${enlace}`)).s >= 400, tr('comprobar-medios-2.archivos.enlace_dias'))
  },
  190: async (x) => {
    const { a, c } = await caja(x)
    const mb = (n: number) => Buffer.alloc(1_500_000, n)
    const rs: Respuesta[] = await Promise.all([1, 2, 3, 4, 5, 6].map((i) => subir(c, `g${i}.bin`, mb(i))))
    const n = rs.filter(bien).length
    previo(n > 0, tr('comprobar-medios-2.archivos.subir_1_5_responde', { respuesta: ve(rs[0]!) }))
    exige(n <= 3, tr('comprobar-medios-2.archivos.cada_persona_5mb', { n }))
    exige(rs.every((r) => r.s !== 500), tr('comprobar-medios-2.archivos.pasarse_espacio_error'))
    const usado = disco(a).reduce((s, f) => s + readFileSync(f).length, 0)
    exige(usado <= 5_300_000, tr('comprobar-medios-2.archivos.rechazado_ocupando', { mb: Math.round(usado / 1e5) / 10 }))
    await ok(tr('comprobar-medios-2.archivos.ok.borrar_uno'), c.del(`/api/archivos/${(await lista(c))[0]!.id}`))
  },
  191: async (x) => {
    const { a, c, uno } = await caja(x)
    const foto = png(60, 60)
    const p = await uno('playa.png', foto)
    const r = await subir(c, 'playa-copia.png', foto)
    previo(r.s < 500, tr('comprobar-medios-2.archivos.subir_lo_mismo_responde', { respuesta: ve(r) }))
    exige(bien(r) && r.j.id === p.id && (await lista(c)).length === 1, tr('comprobar-medios-2.archivos.foto_repetida'))
    const otra = await a.cuenta('otra')
    const q = await ok(tr('comprobar-medios-2.archivos.ok.subirla_desde_otra_cuenta'), subir(otra, 'playa.png', foto))
    exige(q.id !== p.id && !bien(await otra.get(`/api/archivos/${p.id}`)), tr('comprobar-medios-2.archivos.acceso_ajeno'))
  },
  192: async (x) => {
    const { a, c, uno } = await caja(x)
    const { id } = await uno('texto.txt', txt('versión 1'))
    const cambiar = async (t: string) => ok(tr('comprobar-medios-2.archivos.ok.guardar_una_version_nueva'), c.pedir('PUT', `${contenido(id)}?version=${(await lista(c))[0]!.version}`, undefined, { crudo: txt(t), h: { 'content-type': 'application/octet-stream' } }))
    await cambiar('versión 2')
    const v = (await ok(tr('comprobar-medios-2.archivos.ok.ver_las_versiones'), c.get(`/api/archivos/${id}/versiones`))).versiones as { version: number }[]
    exige(v?.length === 2, tr('comprobar-medios-2.archivos.versiones_tras_cambio', { n: v?.length }))
    exige((await bajar(a, c, `${contenido(id)}?ver=${Math.min(...v.map((y) => y.version))}`)).b.toString() === 'versión 1', tr('comprobar-medios-2.archivos.version_anterior_no_recupera'))
    for (let i = 3; i <= 18; i++) await cambiar(`versión ${i}`)
    const n = ((await ok(tr('comprobar-medios-2.archivos.ok.ver_las_versiones'), c.get(`/api/archivos/${id}/versiones`))).versiones as unknown[]).length
    exige(n <= 12, tr('comprobar-medios-2.archivos.versiones_sin_limite', { n }))
    exige((await bajar(a, c, contenido(id))).b.toString() === 'versión 18', tr('comprobar-medios-2.archivos.contenido_actual_no_ultimo'))
    exige(disco(a).length <= 13, tr('comprobar-medios-2.archivos.versiones_descartadas'))
  },
  193: async (x) => {
    const { a, c, uno } = await caja(x)
    const { id } = await uno('importante.txt')
    await ok(tr('comprobar-medios-2.archivos.ok.borrar'), c.del(`/api/archivos/${id}`))
    exige(!(await lista(c)).length, tr('comprobar-medios-2.archivos.borrado_sigue_lista'))
    const p = await c.get('/api/papelera')
    exige(bien(p) && p.t.includes('importante.txt'), tr('comprobar-medios-2.archivos.borrado_sin_papelera'))
    await ok(tr('comprobar-medios-2.archivos.ok.recuperar'), c.post(`/api/archivos/${id}/recuperar`))
    exige((await bajar(a, c, contenido(id))).b.toString() === 'hola mundo', tr('comprobar-medios-2.archivos.recuperar_vacio'))
    await ok(tr('comprobar-medios-2.archivos.ok.borrar_de_nuevo'), c.del(`/api/archivos/${id}`))
    await a.reiniciar({ adelanto: 45 * DIA })
    exige(await hasta(() => disco(a).length === 0, 7000), tr('comprobar-medios-2.archivos.mes_y_medio'))
    exige(!(await (await volver(a, c)).get('/api/papelera')).t.includes('importante.txt'), tr('comprobar-medios-2.archivos.papelera_nunca_vacia'))
  },
  194: async (x) => {
    const { a, c, uno } = await caja(x)
    const p = await uno('compartido.bin', Buffer.alloc(300_000, 1))
    const v = (await lista(c))[0]!.version
    const rs = await Promise.all([2, 3, 4, 5, 6].map((n) => c.pedir('PUT', `${contenido(p.id)}?version=${v}`, undefined, { crudo: Buffer.alloc(300_000, n), h: { 'content-type': 'application/octet-stream' } })))
    previo(rs.some(bien), tr('comprobar-medios-2.archivos.guardar_cambio_responde', { respuesta: ve(rs[0]!) }))
    exige(rs.filter(bien).length === 1, tr('comprobar-medios-2.archivos.cinco_equipos', { n: rs.filter(bien).length }))
    const b = (await bajar(a, c, contenido(p.id))).b
    exige(b.length === 300_000 && new Set(b).size === 1, tr('comprobar-medios-2.archivos.archivo_mezclado'))
  },
  195: async (x) => {
    const { a, c } = await caja(x)
    const permiso = async (tamano: number) => (await ok(tr('comprobar-medios-2.archivos.ok.pedir_permiso_para_subir'), c.post('/api/subidas', { nombre: 'directo.txt', tamano }))) as { url: string }
    const poner = (url: string, t: string) => fetch(new URL(url, a.url), { method: 'PUT', body: t })
    const p = await permiso(5)
    previo(p.url, tr('comprobar-medios-2.archivos.pedir_subida_sin_url'))
    const sinUso = await permiso(5)
    const chueca = p.url.replace(/[A-Za-z0-9](?=[^A-Za-z0-9]*$)/, (l) => (l === 'a' ? 'b' : 'a'))
    exige(!(await poner(chueca, 'hola1')).ok, tr('comprobar-medios-2.archivos.cambiar_letra_permiso'))
    exige(!(await poner(p.url, 'x'.repeat(5000))).ok, tr('comprobar-medios-2.archivos.permiso_5_bytes'))
    previo((await poner(p.url, 'hola1')).ok, tr('comprobar-medios-2.archivos.permiso_no_sirve'))
    exige((await lista(c)).some((y) => y.nombre === 'directo.txt'), tr('comprobar-medios-2.archivos.subido_directo_no_lista'))
    exige(!(await poner(p.url, 'hola2')).ok, tr('comprobar-medios-2.archivos.permiso_muchas_veces'))
    const viejo = new URL(sinUso.url, a.url)
    await a.reiniciar({ adelanto: 2 * 3600 })
    exige(!(await poner(viejo.pathname + viejo.search, 'tarde')).ok, tr('comprobar-medios-2.archivos.permiso_dos_horas'))
  },
  196: async (x) => {
    const { a, c, uno } = await caja(x)
    const { id } = await uno('casa.jpg', conGps())
    const b = (await bajar(a, c, contenido(id))).b
    previo(b.subarray(0, 2).equals(JPEG.subarray(0, 2)), tr('comprobar-medios-2.archivos.foto_no_se_puede_bajar'))
    exige(!b.includes('70.6693') && !b.includes('CAMARA-SECRETA'), tr('comprobar-medios-2.archivos.foto_con_ubicacion'))
    exige(!disco(a).some((f) => readFileSync(f).includes('70.6693')), tr('comprobar-medios-2.archivos.foto_original_ubicacion'))
  },
  197: async (x) => {
    const { a, c } = await caja(x)
    const todo = Buffer.concat([Buffer.alloc(400_000, 1), Buffer.alloc(400_000, 2), Buffer.alloc(100_000, 3)])
    const s = await ok(tr('comprobar-medios-2.archivos.ok.empezar_una_subida_por_partes'), c.post('/api/subidas/partes', { nombre: 'video.bin', tamano: todo.length, parte: 400_000 }))
    previo(s.id, tr('comprobar-medios-2.archivos.no_entrega_id'))
    const parte = (n: number, q: Cliente = c) => q.pedir('PUT', `/api/subidas/partes/${s.id}/${n}`, undefined, { crudo: todo.subarray(n * 400_000, (n + 1) * 400_000), h: { 'content-type': 'application/octet-stream' } })
    await ok(tr('comprobar-medios-2.archivos.ok.subir_una_parte'), parte(0))
    await ok(tr('comprobar-medios-2.archivos.ok.subir_la_ultima'), parte(2))
    exige(!bien(await c.post(`/api/subidas/partes/${s.id}/completar`)), tr('comprobar-medios-2.archivos.completa_faltando_parte'))
    await a.reiniciar()
    const c2 = await volver(a, c)
    const e = await ok(tr('comprobar-medios-2.archivos.ok.ver_el_avance'), c2.get(`/api/subidas/partes/${s.id}`))
    exige(JSON.stringify([...(e.recibidas ?? [])].sort()) === '[0,2]', tr('comprobar-medios-2.archivos.corte_no_dice_partes', { partes: JSON.stringify(e.recibidas) }))
    await ok(tr('comprobar-medios-2.archivos.ok.repetir_una_parte'), parte(0, c2))
    await ok(tr('comprobar-medios-2.archivos.ok.subir_la_que_faltaba'), parte(1, c2))
    const f = await ok(tr('comprobar-medios-2.archivos.ok.completar'), c2.post(`/api/subidas/partes/${s.id}/completar`))
    exige((await bajar(a, c2, contenido(f.id))).b.equals(todo), tr('comprobar-medios-2.archivos.archivo_partes_distinto'))
  },
  27: async (x) => {
    const { a, c } = await caja(x)
    for (const [que, nombre, b, tipo] of [[tr('comprobar-medios-2.archivos.que_pagina_codigo'), 'foto.jpg', txt('<!doctype html><html><script>alert(1)</script></html>'), 'image/jpeg'], [tr('comprobar-medios-2.archivos.que_programa'), 'gatito.png', Buffer.concat([Buffer.from('MZ\x90\0'), Buffer.alloc(300)]), 'image/png'], [tr('comprobar-medios-2.archivos.que_svg_codigo'), 'logo.svg', txt('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'), 'image/svg+xml']] as const) {
      const r = await subir(c, nombre, b, tipo)
      if (!bien(r)) continue
      const d = await bajar(a, c, contenido(r.j.id))
      const t = d.h.get('content-type') ?? ''
      exige(!/^image\/|html|svg|javascript/.test(t) && /nosniff/i.test(d.h.get('x-content-type-options') ?? '') && /attachment/i.test(d.h.get('content-disposition') ?? ''), tr('comprobar-medios-2.archivos.acepta_con_nombre_imagen', { que, nombre, tipo: t || tr('comprobar-medios-2.archivos.sin_tipo') }))
    }
    const r = await ok(tr('comprobar-medios-2.archivos.ok.subir_una_imagen_de_verdad'), subir(c, 'buena.png', png(20, 20), 'image/png'))
    exige(/^image\//.test((await bajar(a, c, contenido(r.id))).h.get('content-type') ?? ''), tr('comprobar-medios-2.archivos.imagen_no_entrega_imagen'))
  },
  28: async (x) => {
    const { a, c } = await caja(x)
    for (const n of ['../../../fuera.txt', '..\\..\\fuera.txt', '/etc/fuera.txt', 'a\0fuera.txt', `${'largo'.repeat(200)}.txt`]) {
      const r = await subir(c, n, txt(`x${n.length}`))
      exige(r.s < 500 && r.s !== 0, tr('comprobar-medios-2.archivos.nombre_raro_error', { nombre: n.slice(0, 20) }))
    }
    const todos = readdirSync(a.dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.parentPath.includes('node_modules'))
    exige(!todos.some((e) => /fuera\.txt/.test(e.name)), tr('comprobar-medios-2.archivos.nombre_decide_donde'))
    const { id } = await ok(tr('comprobar-medios-2.archivos.ok.subir_un_archivo_normal'), subir(c, 'mi foto.txt', txt('ok')))
    exige((await lista(c)).find((y) => y.id === id)?.nombre === 'mi foto.txt', tr('comprobar-medios-2.archivos.pierde_nombre'))
  },
  85: async (x) => {
    const { a, c } = await caja(x)
    const grande = png(1600, 900)
    const { id } = await ok(tr('comprobar-medios-2.archivos.ok.subir_una_foto_grande'), subir(c, 'grande.png', grande, 'image/png'))
    const r = await bajar(a, c, `${contenido(id)}?ancho=320`)
    previo(r.s === 200, tr('comprobar-medios-2.archivos.pedir_320_responde', { s: r.s }))
    exige(ancho(r.b) > 0 && ancho(r.b) <= 400, tr('comprobar-medios-2.archivos.celular_ancho', { ancho: ancho(r.b) }))
    exige(r.b.length < grande.length, tr('comprobar-medios-2.archivos.version_chica_igual'))
    const raro = await bajar(a, c, `${contenido(id)}?ancho=999999999`)
    exige(raro.s !== 500 && (raro.s >= 400 || ancho(raro.b) <= 1600), tr('comprobar-medios-2.archivos.imagen_gigantesca'))
  },
}
