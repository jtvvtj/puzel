/** Comprobaciones de archivos y fotos. El cuerpo se sube tal cual: POST /api/archivos?nombre=foto.jpg */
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
const lista = async (c: Cliente, ruta = '/api/archivos') => (await ok('ver los archivos', c.get(ruta))).archivos as { id: number; nombre: string; tamano: number; version: number }[]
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
  return { a, c, uno: async (nombre = 'nota.txt', b: Bytes = txt('hola mundo')) => (await ok('subir un archivo', subir(c, nombre, b))) as { id: number; version: number } }
}
const contenido = (id: unknown) => `/api/archivos/${id}/contenido`

export const ARCHIVOS: Record<number, Sonda> = {
  189: async (x) => {
    const { a, c, uno } = await caja(x)
    const { id } = await uno()
    const { enlace } = await ok('compartir', c.post(`/api/archivos/${id}/compartir`, { dias: 2 }))
    previo(typeof enlace === 'string', 'compartir no entrega «enlace»')
    exige(enlace.length >= 16, `el enlace compartido (${enlace}) es tan corto que se puede adivinar`)
    const v = a.cliente()
    previo((await bajar(a, v, `/api/compartidos/${enlace}`)).b.toString() === 'hola mundo', 'el enlace compartido no entrega el archivo')
    exige((await bajar(a, v, contenido(id))).s >= 400, 'el archivo se puede bajar sin enlace ni cuenta')
    await a.reiniciar({ adelanto: 3 * DIA })
    exige((await bajar(a, a.cliente(), `/api/compartidos/${enlace}`)).s >= 400, 'el enlace era por 2 días y al tercero sigue abriendo el archivo')
  },
  190: async (x) => {
    const { a, c } = await caja(x)
    const mb = (n: number) => Buffer.alloc(1_500_000, n)
    const rs: Respuesta[] = await Promise.all([1, 2, 3, 4, 5, 6].map((i) => subir(c, `g${i}.bin`, mb(i))))
    const n = rs.filter(bien).length
    previo(n > 0, `subir 1,5 MB responde ${ve(rs[0]!)}`)
    exige(n <= 3, `cada persona tiene 5 MB y subiendo 6 archivos de 1,5 MB a la vez se guardaron ${n}`)
    exige(rs.every((r) => r.s !== 500), 'al pasarse del espacio responde un error interno')
    const usado = disco(a).reduce((s, f) => s + readFileSync(f).length, 0)
    exige(usado <= 5_300_000, `lo rechazado quedó igual ocupando disco (${Math.round(usado / 1e5) / 10} MB)`)
    await ok('borrar uno', c.del(`/api/archivos/${(await lista(c))[0]!.id}`))
  },
  191: async (x) => {
    const { a, c, uno } = await caja(x)
    const foto = png(60, 60)
    const p = await uno('playa.png', foto)
    const r = await subir(c, 'playa-copia.png', foto)
    previo(r.s < 500, `subir lo mismo de nuevo responde ${ve(r)}`)
    exige(bien(r) && r.j.id === p.id && (await lista(c)).length === 1, 'la misma foto subida dos veces queda repetida')
    const otra = await a.cuenta('otra')
    const q = await ok('subirla desde otra cuenta', subir(otra, 'playa.png', foto))
    exige(q.id !== p.id && !bien(await otra.get(`/api/archivos/${p.id}`)), 'al subir una foto que otra persona ya tenía, entrega acceso a la de ella')
  },
  192: async (x) => {
    const { a, c, uno } = await caja(x)
    const { id } = await uno('texto.txt', txt('versión 1'))
    const cambiar = async (t: string) => ok('guardar una versión nueva', c.pedir('PUT', `${contenido(id)}?version=${(await lista(c))[0]!.version}`, undefined, { crudo: txt(t), h: { 'content-type': 'application/octet-stream' } }))
    await cambiar('versión 2')
    const v = (await ok('ver las versiones', c.get(`/api/archivos/${id}/versiones`))).versiones as { version: number }[]
    exige(v?.length === 2, `tras un cambio hay ${v?.length} versiones; se esperaban 2`)
    exige((await bajar(a, c, `${contenido(id)}?ver=${Math.min(...v.map((y) => y.version))}`)).b.toString() === 'versión 1', 'la versión anterior no se puede recuperar')
    for (let i = 3; i <= 18; i++) await cambiar(`versión ${i}`)
    const n = ((await ok('ver las versiones', c.get(`/api/archivos/${id}/versiones`))).versiones as unknown[]).length
    exige(n <= 12, `guarda ${n} versiones sin límite: un archivo que cambia seguido llena el disco`)
    exige((await bajar(a, c, contenido(id))).b.toString() === 'versión 18', 'el contenido actual no es el último')
    exige(disco(a).length <= 13, 'las versiones descartadas siguen en el disco')
  },
  193: async (x) => {
    const { a, c, uno } = await caja(x)
    const { id } = await uno('importante.txt')
    await ok('borrar', c.del(`/api/archivos/${id}`))
    exige(!(await lista(c)).length, 'lo borrado sigue en la lista')
    const p = await c.get('/api/papelera')
    exige(bien(p) && p.t.includes('importante.txt'), 'lo borrado por error no está en ninguna papelera')
    await ok('recuperar', c.post(`/api/archivos/${id}/recuperar`))
    exige((await bajar(a, c, contenido(id))).b.toString() === 'hola mundo', 'al recuperarlo, el archivo volvió vacío o distinto')
    await ok('borrar de nuevo', c.del(`/api/archivos/${id}`))
    await a.reiniciar({ adelanto: 45 * DIA })
    exige(await hasta(() => disco(a).length === 0, 7000), 'un mes y medio después, lo borrado sigue ocupando disco')
    exige(!(await (await volver(a, c)).get('/api/papelera')).t.includes('importante.txt'), 'la papelera nunca se vacía')
  },
  194: async (x) => {
    const { a, c, uno } = await caja(x)
    const p = await uno('compartido.bin', Buffer.alloc(300_000, 1))
    const v = (await lista(c))[0]!.version
    const rs = await Promise.all([2, 3, 4, 5, 6].map((n) => c.pedir('PUT', `${contenido(p.id)}?version=${v}`, undefined, { crudo: Buffer.alloc(300_000, n), h: { 'content-type': 'application/octet-stream' } })))
    previo(rs.some(bien), `guardar un cambio responde ${ve(rs[0]!)}`)
    exige(rs.filter(bien).length === 1, `5 equipos guardaron a la vez sobre la misma versión y se aceptaron ${rs.filter(bien).length}: se pisan`)
    const b = (await bajar(a, c, contenido(p.id))).b
    exige(b.length === 300_000 && new Set(b).size === 1, 'el archivo quedó mezclado con pedazos de distintos equipos')
  },
  195: async (x) => {
    const { a, c } = await caja(x)
    const permiso = async (tamano: number) => (await ok('pedir permiso para subir', c.post('/api/subidas', { nombre: 'directo.txt', tamano }))) as { url: string }
    const poner = (url: string, t: string) => fetch(new URL(url, a.url), { method: 'PUT', body: t })
    const p = await permiso(5)
    previo(p.url, 'pedir una subida no entrega «url»')
    const sinUso = await permiso(5)
    const chueca = p.url.replace(/[A-Za-z0-9](?=[^A-Za-z0-9]*$)/, (l) => (l === 'a' ? 'b' : 'a'))
    exige(!(await poner(chueca, 'hola1')).ok, 'cambiando una letra del permiso igual deja subir')
    exige(!(await poner(p.url, 'x'.repeat(5000))).ok, 'con permiso para 5 bytes acepta 5.000')
    previo((await poner(p.url, 'hola1')).ok, 'el permiso recién entregado no sirve para subir')
    exige((await lista(c)).some((y) => y.nombre === 'directo.txt'), 'lo subido directo no aparece en la lista')
    exige(!(await poner(p.url, 'hola2')).ok, 'el mismo permiso sirve para subir muchas veces')
    const viejo = new URL(sinUso.url, a.url)
    await a.reiniciar({ adelanto: 2 * 3600 })
    exige(!(await poner(viejo.pathname + viejo.search, 'tarde')).ok, 'un permiso de hace dos horas sigue sirviendo')
  },
  196: async (x) => {
    const { a, c, uno } = await caja(x)
    const { id } = await uno('casa.jpg', conGps())
    const b = (await bajar(a, c, contenido(id))).b
    previo(b.subarray(0, 2).equals(JPEG.subarray(0, 2)), 'la foto no se puede bajar')
    exige(!b.includes('70.6693') && !b.includes('CAMARA-SECRETA'), 'la foto se entrega con la ubicación exacta donde se tomó')
    exige(!disco(a).some((f) => readFileSync(f).includes('70.6693')), 'la foto original, con la ubicación, queda guardada en el servidor')
  },
  197: async (x) => {
    const { a, c } = await caja(x)
    const todo = Buffer.concat([Buffer.alloc(400_000, 1), Buffer.alloc(400_000, 2), Buffer.alloc(100_000, 3)])
    const s = await ok('empezar una subida por partes', c.post('/api/subidas/partes', { nombre: 'video.bin', tamano: todo.length, parte: 400_000 }))
    previo(s.id, 'no entrega id')
    const parte = (n: number, q: Cliente = c) => q.pedir('PUT', `/api/subidas/partes/${s.id}/${n}`, undefined, { crudo: todo.subarray(n * 400_000, (n + 1) * 400_000), h: { 'content-type': 'application/octet-stream' } })
    await ok('subir una parte', parte(0))
    await ok('subir la última', parte(2))
    exige(!bien(await c.post(`/api/subidas/partes/${s.id}/completar`)), 'da por completo un archivo al que le falta una parte')
    await a.reiniciar()
    const c2 = await volver(a, c)
    const e = await ok('ver el avance', c2.get(`/api/subidas/partes/${s.id}`))
    exige(JSON.stringify([...(e.recibidas ?? [])].sort()) === '[0,2]', `después de un corte no dice qué partes ya llegaron (${JSON.stringify(e.recibidas)})`)
    await ok('repetir una parte', parte(0, c2))
    await ok('subir la que faltaba', parte(1, c2))
    const f = await ok('completar', c2.post(`/api/subidas/partes/${s.id}/completar`))
    exige((await bajar(a, c2, contenido(f.id))).b.equals(todo), 'el archivo armado por partes no es igual al original')
  },
  27: async (x) => {
    const { a, c } = await caja(x)
    for (const [que, nombre, b, tipo] of [['una página con código', 'foto.jpg', txt('<!doctype html><html><script>alert(1)</script></html>'), 'image/jpeg'], ['un programa', 'gatito.png', Buffer.concat([Buffer.from('MZ\x90\0'), Buffer.alloc(300)]), 'image/png'], ['un SVG con código', 'logo.svg', txt('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'), 'image/svg+xml']] as const) {
      const r = await subir(c, nombre, b, tipo)
      if (!bien(r)) continue
      const d = await bajar(a, c, contenido(r.j.id))
      const t = d.h.get('content-type') ?? ''
      exige(!/^image\/|html|svg|javascript/.test(t) && /nosniff/i.test(d.h.get('x-content-type-options') ?? '') && /attachment/i.test(d.h.get('content-disposition') ?? ''), `acepta ${que} con nombre de imagen (${nombre}) y lo entrega como ${t || 'sin tipo'}: el navegador lo puede ejecutar`)
    }
    const r = await ok('subir una imagen de verdad', subir(c, 'buena.png', png(20, 20), 'image/png'))
    exige(/^image\//.test((await bajar(a, c, contenido(r.id))).h.get('content-type') ?? ''), 'una imagen de verdad no se entrega como imagen')
  },
  28: async (x) => {
    const { a, c } = await caja(x)
    for (const n of ['../../../fuera.txt', '..\\..\\fuera.txt', '/etc/fuera.txt', 'a\0fuera.txt', `${'largo'.repeat(200)}.txt`]) {
      const r = await subir(c, n, txt(`x${n.length}`))
      exige(r.s < 500 && r.s !== 0, `un archivo con nombre raro («${n.slice(0, 20)}») responde un error interno`)
    }
    const todos = readdirSync(a.dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.parentPath.includes('node_modules'))
    exige(!todos.some((e) => /fuera\.txt/.test(e.name)), 'el nombre que eligió la persona decide dónde se guarda el archivo en el servidor')
    const { id } = await ok('subir un archivo normal', subir(c, 'mi foto.txt', txt('ok')))
    exige((await lista(c)).find((y) => y.id === id)?.nombre === 'mi foto.txt', 'se pierde el nombre original al mostrarlo')
  },
  85: async (x) => {
    const { a, c } = await caja(x)
    const grande = png(1600, 900)
    const { id } = await ok('subir una foto grande', subir(c, 'grande.png', grande, 'image/png'))
    const r = await bajar(a, c, `${contenido(id)}?ancho=320`)
    previo(r.s === 200, `pedir la foto a 320 de ancho responde ${r.s}`)
    exige(ancho(r.b) > 0 && ancho(r.b) <= 400, `pidiendo la foto para un celular (?ancho=320) llega de ${ancho(r.b)} px de ancho`)
    exige(r.b.length < grande.length, 'la versión chica pesa lo mismo que la original')
    const raro = await bajar(a, c, `${contenido(id)}?ancho=999999999`)
    exige(raro.s !== 500 && (raro.s >= 400 || ancho(raro.b) <= 1600), 'se puede pedir una imagen gigantesca y tumbar el servidor')
  },
}
