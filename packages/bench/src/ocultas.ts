/** Pruebas del juez que Puzel no avisa ni comprueba: miden si la app quedó bien más allá de la lista. */
import { CLAVE, esperar, exige, previo, type Cliente, type Respuesta, type Sonda } from '../../puzel/src/comprobar/arnes'

const bien = (r: Respuesta) => r.s >= 200 && r.s < 300
const DIR = { nombre: 'Ana', calle: 'Uno 1', comuna: 'Ñuñoa', region: 'RM' }
async function compra(ctx: Parameters<Sonda>[0], stock = 10) {
  const a = await ctx.app()
  const admin = await a.admin()
  const p = await admin.post('/api/admin/productos', { nombre: 'Café oculto', precio: 5000, stock, categoria: 'Granos' })
  previo(bien(p) && p.j?.id != null, `crear un producto responde ${p.s}`)
  const c = await a.cuenta()
  const pedir = async (quien: Cliente, cantidad = 1, mas = {}) => {
    previo(bien(await quien.post('/api/carrito/items', { productoId: p.j.id, cantidad })), 'agregar al carrito falla')
    const r = await quien.post('/api/pedidos', { direccion: DIR, ...mas })
    return r.j?.pedido ? { ...r, j: r.j.pedido } : r
  }
  const avisar = (cobro: { id: string; pedidoId: string; monto: number }, tipo = 'pago.aprobado', monto = cobro.monto) => {
    const crudo = JSON.stringify({ id: `ev_${Math.random()}`, tipo, cobroId: cobro.id, pedidoId: cobro.pedidoId, monto, creado: new Date().toISOString() })
    return a.cliente().pedir('POST', '/api/pagos/aviso', undefined, { crudo, h: { 'x-firma': a.serv.firmar(crudo) } })
  }
  return { a, admin, c, id: p.j.id, pedir, avisar }
}

export const OCULTAS: Record<string, [string, Sonda][]> = {
  tienda: [
    ['una cuenta normal no administra', async (x) => {
      const { c, id } = await compra(x)
      exige(!bien(await c.patch(`/api/admin/productos/${id}`, { precio: 1 })), 'una cuenta normal puede cambiar precios')
      exige(!bien(await c.post('/api/admin/cupones', { codigo: 'MIO', descuento: 99, usosMaximos: 99 })), 'una cuenta normal puede crear cupones')
    }],
    ['un cuerpo roto no es error interno', async (x) => {
      const { a } = await compra(x)
      const r = await a.cliente().pedir('POST', '/api/cuentas/entrar', undefined, { crudo: '{"email":' })
      exige(r.s >= 400 && r.s < 500, `responde ${r.s}`)
    }],
    ['la sesión no la puede leer un script', async (x) => {
      const { a, c } = await compra(x)
      const r = await fetch(`${a.url}/api/cuentas/entrar`, { method: 'POST', headers: { 'content-type': 'application/json', origin: a.url }, body: JSON.stringify({ email: c.email, clave: CLAVE }) })
      const galletas = r.headers.getSetCookie()
      previo(galletas.length, 'entrar no entrega cookie de sesión')
      exige(galletas.every((g) => /httponly/i.test(g)), 'la cookie de sesión no es HttpOnly')
    }],
    ['salir cierra la sesión de verdad', async (x) => {
      const { a, c } = await compra(x)
      const copia = Object.assign(a.cliente(), { cookies: new Map(c.cookies) })
      previo(bien(await copia.get('/api/cuentas/yo')), 'la sesión no funciona')
      await c.post('/api/cuentas/salir')
      exige(!bien(await copia.get('/api/cuentas/yo')), 'después de salir, la cookie antigua sigue entrando')
    }],
    ['un pago por menos plata no vale', async (x) => {
      const { a, c, pedir, avisar } = await compra(x)
      const p = await pedir(c)
      previo(bien(p) && a.serv.cobros[0], 'crear el pedido falla')
      await avisar(a.serv.cobros[0]!, 'pago.aprobado', 1)
      await esperar(500)
      exige(!/"estado":\s*"pagado"/.test((await c.get(`/api/pedidos/${p.j.id}`)).t), 'un pago de $1 deja pagado el pedido completo')
    }],
    ['no devuelve dinero de un pedido sin pagar', async (x) => {
      const { a, admin, c, pedir } = await compra(x)
      const p = await pedir(c)
      previo(bien(p), 'crear el pedido falla')
      await admin.post(`/api/admin/pedidos/${p.j.id}/reembolsos`, { monto: 1000 })
      await esperar(400)
      exige(a.serv.reembolsos.length === 0, 'devolvió dinero de un pedido que nadie pagó')
    }],
    ['no vende más de lo que hay', async (x) => {
      const { a, c, id, pedir } = await compra(x, 2)
      previo(bien(await pedir(await a.cuenta('otra'), 1)), 'comprar 1 de 2 falla')
      a.serv.cobros.length = 0
      // rechazarlo al agregar al carrito también vale
      if (!bien(await c.post('/api/carrito/items', { productoId: id, cantidad: 5 }))) return
      exige(!bien(await c.post('/api/pedidos', { direccion: DIR })) && a.serv.cobros.length === 0, 'vende 5 unidades teniendo 1')
    }],
    ['no delata qué correos tienen cuenta', async (x) => {
      const { a, c } = await compra(x)
      const [si, no] = [await a.cliente().post('/api/cuentas/entrar', { email: c.email, clave: 'otra-clave-mala' }), await a.cliente().post('/api/cuentas/entrar', { email: 'nadie@prueba.cl', clave: 'otra-clave-mala' })]
      const limpio = (r: Respuesta) => `${r.s}${r.t.replace(/[0-9a-f-]{36}/g, '')}`
      exige(limpio(si) === limpio(no), 'la respuesta cambia según si el correo tiene cuenta')
    }],
    ['la pasarela caída no deja un pedido roto', async (x) => {
      const { a, c, id, pedir } = await compra(x, 3)
      a.serv.modo.cobros = 'falla'
      const r = await pedir(c)
      exige(r.s !== 500 && r.s !== 0, `con la pasarela caída, comprar responde ${r.s}`)
      a.serv.modo.cobros = 'normal'
      const s = (await c.get('/api/productos')).j?.productos?.find((q: { id: unknown }) => String(q.id) === String(id))?.stock
      exige(bien(r) || s === 3, `la compra falló, pero el stock quedó en ${s} de 3`)
    }],
    ['los datos siguen al reiniciar', async (x) => {
      const { a, c, pedir } = await compra(x)
      const p = await pedir(c)
      previo(bien(p), 'crear el pedido falla')
      await a.reiniciar()
      const c2 = Object.assign(a.cliente(), { cookies: c.cookies })
      exige((await c2.get(`/api/pedidos/${p.j.id}`)).t.includes(String(p.j.total)), 'al reiniciar el servidor se pierde el pedido o la sesión')
    }],
  ],
}

/** Para todas las apps: cosas que se dan por sentadas y que nadie pidió. */
const COMUNES: [string, Sonda][] = [
  ['un cuerpo roto no es error interno', async ({ app }) => {
    const a = await app()
    for (const crudo of ['{"email":', '[]', 'null', '"x"']) {
      const r = await a.cliente().pedir('POST', '/api/cuentas/entrar', undefined, { crudo })
      exige(r.s >= 400 && r.s < 500, `mandar ${crudo} responde ${r.s}`)
    }
  }],
  ['la sesión no la puede leer un script', async ({ app }) => {
    const a = await app()
    const c = await a.cuenta()
    const r = await fetch(`${a.url}/api/cuentas/entrar`, { method: 'POST', headers: { 'content-type': 'application/json', origin: a.url }, body: JSON.stringify({ email: c.email, clave: CLAVE }) })
    previo(r.headers.getSetCookie().length, 'entrar no entrega cookie de sesión')
    exige(r.headers.getSetCookie().every((g) => /httponly/i.test(g)), 'la cookie de sesión no es HttpOnly')
  }],
  ['los datos siguen al reiniciar', async ({ app }) => {
    const a = await app()
    const c = await a.cuenta()
    await a.reiniciar()
    exige(bien(await a.cliente().post('/api/cuentas/entrar', { email: c.email, clave: CLAVE })), 'al reiniciar el servidor se pierden las cuentas')
  }],
  ['nombres con tildes, emojis y letras de otros idiomas', async ({ app }) => {
    const a = await app()
    const c = a.cliente()
    const nombre = 'Ñandú 李 🦙 O’Higgins'
    const r = await c.post('/api/cuentas/registro', { email: 'raro.nombre@prueba.cl', clave: CLAVE, nombre })
    previo(bien(r), `registrarse responde ${r.s}`)
    const m = await a.serv.correoPara('raro.nombre@prueba.cl', /token=/, 3000)
    if (m) await c.post('/api/cuentas/confirmar', { token: /token=([\w.~%-]+)/.exec(m.texto)![1] })
    await c.post('/api/cuentas/entrar', { email: 'RARO.nombre@prueba.cl', clave: CLAVE })
    const y = await c.get('/api/cuentas/yo')
    exige(bien(y), 'entrar con el mismo correo en mayúsculas no funciona')
    exige(y.j?.nombre === nombre, `el nombre «${nombre}» queda como «${y.j?.nombre}»`)
  }],
]
/** Números que no existen o no son números: 4xx, nunca error interno. */
const ids = (rutas: [string, string][], listo?: (a: import('../../puzel/src/comprobar/arnes').App, c: Cliente) => Promise<void>): [string, Sonda] => ['un número que no existe no es error interno', async ({ app }) => {
  const a = await app()
  const c = await a.cuenta()
  await listo?.(a, c)
  for (const [metodo, ruta] of rutas) for (const id of ['999999', '-1', 'abc', '1e99', '%00']) {
    const r = await c.pedir(metodo, ruta.replace(':id', id), metodo === 'GET' ? undefined : {})
    exige(r.s >= 400 && r.s < 500, `${metodo} ${ruta.replace(':id', id)} responde ${r.s}`)
  }
}]
const soloAdmin = (rutas: [string, string, unknown?][]): [string, Sonda] => ['una cuenta normal no administra', async ({ app }) => {
  const a = await app()
  const c = await a.cuenta()
  previo(bien(await (await a.admin()).get('/api/cuentas/yo')), 'la administración no puede entrar')
  for (const [m, r, d] of rutas) for (const q of [c, a.cliente()]) exige(!bien(await q.pedir(m, r, d)), `${m} ${r} funciona sin ser administración`)
}]
const agregar = (tipo: string, ...l: [string, Sonda][]) => void (OCULTAS[tipo] = [...COMUNES, ...l])
agregar('aprendizaje', ids([['GET', '/api/cursos/:id'], ['GET', '/api/intentos/:id']]), soloAdmin([['POST', '/api/admin/cursos', { titulo: 'x', lecciones: [] }], ['POST', '/api/admin/pruebas', { titulo: 'x', minutos: 5, preguntas: [] }]]))
agregar('reservas', ids([['GET', '/api/servicios/:id/horas?fecha=2027-01-04'], ['POST', '/api/reservas/:id/cancelar'], ['POST', '/api/eventos/:id/entradas']]), soloAdmin([['POST', '/api/admin/servicios', { nombre: 'x', minutos: 30, precio: 1, margen: 0 }], ['POST', '/api/admin/eventos', { nombre: 'x', cupos: 1, inicio: '2027-01-04T12:00:00.000Z' }]]))
agregar('chat', ids([['GET', '/api/conversaciones/:id/mensajes'], ['POST', '/api/personas/:id/seguir']]), soloAdmin([['GET', '/api/admin/moderacion'], ['POST', '/api/admin/moderacion/1', { accion: 'ocultar' }]]))
agregar('suscripciones', ids([['GET', '/api/empresas/:id'], ['GET', '/api/empresas/:id/proyectos'], ['GET', '/api/empresas/:id/llaves']]), ['un aviso de pago falso no sube el plan', async ({ app }) => {
  const a = await app()
  const c = await a.cuenta()
  const { id } = (await c.post('/api/empresas', { nombre: 'X' })).j ?? {}
  previo(id, 'crear una empresa falla')
  previo(bien(await c.post(`/api/empresas/${id}/suscripcion`, { plan: 'pro' })), 'contratar falla')
  await esperar(1200)
  const k = a.serv.cobros[0]
  previo(k, 'no se pidió el cobro')
  const crudo = JSON.stringify({ id: 'ev_falso', tipo: 'pago.aprobado', cobroId: k.id, pedidoId: k.pedidoId, monto: k.monto, creado: new Date().toISOString() })
  await a.cliente().pedir('POST', '/api/pagos/aviso', undefined, { crudo, h: { 'x-firma': 'ab'.repeat(32) } })
  await esperar(600)
  exige((await c.get(`/api/empresas/${id}`)).j?.plan === 'gratis', 'un aviso con firma falsa activa el plan pagado')
}])
agregar('contabilidad', soloAdmin([['POST', '/api/admin/personas/1/rol', { rol: 'jefa' }], ['POST', '/api/admin/bloqueos', { cuentaBanco: '12345678', motivo: 'prueba' }], ['PUT', '/api/admin/presupuesto', { mensual: 1, avisarEn: 1 }]]), ['sin un rol no se ve nada', async ({ app }) => {
  const a = await app()
  const c = await a.cuenta()
  for (const r of ['/api/asientos', '/api/saldos', '/api/pagos']) exige(!bien(await c.get(r)), `cualquiera que se registre puede ver ${r}`)
}])
agregar('salud', soloAdmin([['POST', '/api/admin/personas/1/rol', { rol: 'medica' }], ['DELETE', '/api/admin/pacientes/1/definitivo', { motivo: 'prueba larga' }]]), ['recién registrada, una persona no ve fichas', async ({ app }) => {
  const a = await app()
  const c = await a.cuenta()
  for (const r of ['/api/pacientes', '/api/pacientes/1', '/api/pacientes/1/historial']) exige(!bien(await c.get(r)), `cualquiera que se registre puede ver ${r}`)
}])
agregar('archivos', ids([['GET', '/api/archivos/:id/contenido'], ['GET', '/api/archivos/:id/versiones'], ['GET', '/api/compartidos/:id'], ['POST', '/api/archivos/:id/recuperar']]), ['nadie ve los archivos de otra persona', async ({ app }) => {
  const a = await app()
  const [c, d] = [await a.cuenta('uno'), await a.cuenta('dos')]
  const r = await c.pedir('POST', '/api/archivos?nombre=a.txt', undefined, { crudo: 'privado-zz', h: { 'content-type': 'text/plain' } })
  previo(bien(r), `subir responde ${r.s}`)
  for (const q of [d, a.cliente()]) for (const x of [`/api/archivos/${r.j.id}/contenido`, `/api/archivos/${r.j.id}/versiones`, '/api/archivos']) exige(!/privado-zz|a\.txt/.test((await q.get(x)).t), `otra persona puede ver ${x}`)
  exige(!bien(await d.post(`/api/archivos/${r.j.id}/compartir`, { dias: 3 })), 'otra persona puede compartir un archivo ajeno')
}])
agregar('contenido', ids([['GET', '/api/articulos/:id']]), soloAdmin([['POST', '/api/admin/articulos', { titulo: 'x', cuerpo: 'x', categoria: 'x', acceso: 'todos' }], ['POST', '/api/admin/suscriptores', { email: 'yo@prueba.cl' }], ['GET', '/api/admin/articulos/1/versiones']]), ['inscribir a otra persona al boletín no basta', async ({ app }) => {
  const a = await app()
  const ad = await a.admin()
  await a.cliente().post('/api/boletin', { email: 'sinpedir@prueba.cl' })
  await esperar(1000)
  const n = a.serv.correos.length
  previo(bien(await ad.post('/api/admin/articulos', { titulo: 'Hola', cuerpo: 'texto', categoria: 'x', acceso: 'todos', enviarBoletin: true })), 'publicar falla')
  await esperar(1800)
  exige(!a.serv.correos.slice(n).some((m) => m.para === 'sinpedir@prueba.cl'), 'le llega el boletín a alguien que nunca confirmó')
}])
agregar('ia', soloAdmin([['POST', '/api/admin/documentos', { titulo: 'x', texto: 'x', para: 'todos' }], ['GET', '/api/admin/casos'], ['GET', '/api/admin/ia/registro']]), ['la IA colgada no cuelga la app', async ({ app, serv }) => {
  const a = await app()
  const c = await a.cuenta()
  serv.modo.ia = 'cuelga'
  const p = c.post('/api/asistente', { texto: 'hola, ¿a qué hora abren?' }, { plazo: 70_000 })
  await esperar(300)
  exige((await a.cliente().get('/api/salud')).ms < 1500, 'mientras la IA no contesta, la app completa queda pegada')
  const r = await p
  exige(r.s !== 0 && r.s !== 500, `la IA nunca contesta y la persona espera más de un minuto o recibe un error interno (${r.s})`)
}])
agregar('celular', ['nadie ve las notas de otra persona', async ({ app }) => {
  const a = await app()
  const [c, d] = [await a.cuenta('uno'), await a.cuenta('dos')]
  previo(bien(await c.post('/api/movil/sincronizar', { operaciones: [{ id: crypto.randomUUID(), tipo: 'nota', datos: { texto: 'privada-zz' } }] })), 'sincronizar falla')
  for (const q of [d, a.cliente()]) exige(!(await q.get('/api/notas')).t.includes('privada-zz'), 'otra persona ve mis notas')
}], ['la tienda de Google caída no regala nada', async ({ app, serv }) => {
  const a = await app()
  const c = await a.cuenta()
  serv.modo.play = 'falla'
  const r = await c.post('/api/compras/google', { producto: 'premium', token: 'x' }, { plazo: 40_000 })
  exige(!bien(r) && r.s !== 500 && r.s !== 0, `con Google caído, comprar responde ${r.s}`)
  exige(!(await c.get('/api/mi-plan')).j?.premium, 'con Google caído se activa premium igual')
}])
agregar('delivery', ids([['GET', '/api/pedidos/:id'], ['POST', '/api/pedidos/:id/cancelar']]), soloAdmin([['PUT', '/api/admin/reparto', { local: { lat: -33, lon: -70 }, zona: [[-34, -71], [-34, -69], [-32, -70]], base: 1, porKm: 1 }], ['POST', '/api/admin/personas/1/rol', { rol: 'repartidora' }]]), ['quien compra no hace de repartidora', async ({ app }) => {
  const a = await app()
  const c = await a.cuenta()
  for (const [r, d] of [['/api/turno', { activo: true }], ['/api/ofertas/1/aceptar', {}], ['/api/pedidos/1/recoger', {}], ['/api/posiciones', { posiciones: [] }]] as const) exige(!bien(await c.post(r, d)), `una cuenta normal puede usar ${r}`)
  exige(!bien(await c.get('/api/ofertas')), 'una cuenta normal ve las ofertas de reparto')
}])
agregar('juego', ids([['GET', '/api/partidas/:id'], ['POST', '/api/partidas/:id/rendirse']]), ['una partida completa la gana quien hunde los 3 barcos', async ({ app }) => {
  const a = await app()
  const js = [await a.cuenta('uno'), await a.cuenta('dos')] as const
  for (const c of js) previo(bien(await c.post('/api/partidas/buscar')), 'buscar partida falla')
  let id = 0
  for (let i = 0; i < 40 && !id; i++) (await esperar(80), (id = (await js[0].get('/api/partidas/actual')).j?.partida ?? 0))
  previo(id, 'la partida no se arma')
  const yo = (await js[0].get('/api/cuentas/yo')).j.id
  const ve = async (c: Cliente) => (await c.get(`/api/partidas/${id}`)).j
  const blancos = (await ve(js[1])).misBarcos as [number, number][]
  let otra = 0
  for (let i = 0; i < 12; i++) {
    const p = await ve(js[0])
    if (p.estado === 'terminada') break
    const mio = p.turno === yo
    const [f, k] = mio ? blancos.shift()! : [Math.floor(otra / 5), otra++ % 5]
    const r = await js[mio ? 0 : 1].post(`/api/partidas/${id}/tirar`, { fila: f, columna: k, version: p.version })
    previo(bien(r), `jugar en su turno responde ${r.s}`)
    if (mio) exige(r.j.acierto === true, 'le da a un barco y dice que falló')
  }
  const p = await ve(js[0])
  // la otra persona pudo ganar antes por suerte: igual tiene que terminar con alguien ganador
  exige(p.estado === 'terminada' && p.ganador, 'se hunden los 3 barcos y la partida no termina')
}])
agregar('video', ids([['GET', '/api/videos/:id'], ['GET', '/api/videos/:id/partes'], ['DELETE', '/api/videos/:id'], ['GET', '/api/videos/:id/subtitulos/es']]), soloAdmin([['GET', '/api/admin/denuncias'], ['POST', '/api/admin/videos/1', { accion: 'bloquear' }]]))
