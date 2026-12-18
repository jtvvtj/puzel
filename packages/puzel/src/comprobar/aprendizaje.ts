/** Comprobaciones de una app para aprender: repaso espaciado, avance, pruebas con tiempo, certificados y menores de edad. */
import { randomUUID } from 'node:crypto'
import { type App, type Cliente, type Ctx, exige, previo, type Sonda, tokenDe } from './arnes'
import { DIA, bien, ok, otraVez, rechaza, ve } from './util'

const CURSO = { titulo: 'Inglés básico', lecciones: [{ titulo: 'Saludos', tarjetas: [{ frente: 'hola', dorso: 'hello-xyz', opciones: ['hello-xyz', 'bye', 'cat'] }, { frente: 'gato', dorso: 'cat-xyz', opciones: ['cat-xyz', 'dog', 'sun'] }, { frente: 'sol', dorso: 'sun-xyz', opciones: ['sun-xyz', 'dog', 'cat'] }] }] }
const PRUEBA = { titulo: 'Final', minutos: 20, preguntas: [{ texto: '¿hola?', opciones: ['hello', 'bye'], correcta: 'hello', puntos: 50 }, { texto: '¿gato?', opciones: ['cat', 'dog'], correcta: 'cat', puntos: 50 }] }

async function curso(x: Ctx) {
  const a = await x.app()
  const admin = await a.admin()
  const { id } = await ok('crear un curso', admin.post('/api/admin/cursos', CURSO))
  const c = await a.cuenta('alumna')
  await ok('completar el perfil', c.post('/api/perfil', { nacimiento: '1990-05-04' }))
  const det = await ok('ver el curso', c.get(`/api/cursos/${id}`))
  const tarjetas = det.lecciones?.[0]?.tarjetas as { id: number; frente: string }[]
  previo(tarjetas?.length === 3, 'el curso no trae sus tarjetas')
  return { a, admin, c, id, det, tarjetas, leccion: det.lecciones[0].id as number }
}
const bueno = (frente: string) => CURSO.lecciones[0]!.tarjetas.find((t) => t.frente === frente)!.dorso
const contar = async (c: Cliente) => (await ok('ver el progreso', c.get('/api/progreso'))).respondidas as number
async function prueba(a: App, admin: Cliente, c: Cliente) {
  const { id } = await ok('crear una prueba', admin.post('/api/admin/pruebas', PRUEBA))
  const i = await ok('empezar la prueba', c.post(`/api/pruebas/${id}/empezar`))
  previo(i.intentoId && i.preguntas?.length === 2, 'empezar una prueba no entrega intentoId y preguntas')
  const responder = (n: number, opcion: string, quien: Cliente = c) => quien.post(`/api/intentos/${i.intentoId}/responder`, { preguntaId: i.preguntas[n].id, opcion })
  void a
  return { ...i, responder, terminar: (quien: Cliente = c) => quien.post(`/api/intentos/${i.intentoId}/terminar`) } as { intentoId: number; responder: typeof responder; terminar: (q?: Cliente) => ReturnType<typeof c.post>; preguntas: { id: number; texto: string }[] }
}

export const APRENDIZAJE: Record<number, Sonda> = {
  131: async (x) => {
    const { a, c, tarjetas } = await curso(x)
    const dias = async (quien: Cliente, t: number, respuesta: string) => {
      const r = await ok('responder una tarjeta', quien.post(`/api/repaso/${t}`, { respuesta }))
      previo(r.proxima, 'responder no dice cuándo toca repasar (proxima)')
      return r
    }
    const t = tarjetas[0]!
    const r1 = await dias(c, t.id, bueno(t.frente))
    const d1 = (Date.parse(r1.proxima) - Date.now()) / 1000 / DIA
    exige(d1 > 0.1, 'una tarjeta bien respondida vuelve a aparecer de inmediato')
    const adelanto = Math.ceil(d1 + 0.5) * DIA
    await a.reiniciar({ adelanto })
    const c2 = otraVez(a, c)
    const toca = await ok('ver el repaso', c2.get('/api/repaso'))
    exige(toca.tarjetas?.some((y: { id: number }) => y.id === t.id), 'llegó el día de repasar y la tarjeta no aparece')
    const r2 = await dias(c2, t.id, bueno(t.frente))
    const d2 = (Date.parse(r2.proxima) - Date.now()) / 1000 / DIA - adelanto / DIA
    exige(d2 > d1 * 1.3, `acertar dos veces no separa más los repasos (${d1.toFixed(1)} y luego ${d2.toFixed(1)} días)`)
    const r3 = await dias(c2, t.id, 'respuesta-mala')
    exige(r3.correcta === false && (Date.parse(r3.proxima) - Date.now()) / 1000 / DIA - adelanto / DIA < d2 / 2, 'equivocarse no adelanta el próximo repaso')
  },
  132: async (x) => {
    const { c, tarjetas } = await curso(x)
    const lote = [...tarjetas.slice(0, 2).map((t) => ({ id: randomUUID(), tarjetaId: t.id, respuesta: bueno(t.frente), hecha: new Date().toISOString() })), { id: randomUUID(), tarjetaId: 999_999, respuesta: 'x', hecha: new Date().toISOString() }]
    const r = await c.post('/api/sincronizar', { respuestas: lote })
    exige(r.s < 500, `un lote con una respuesta inválida responde un error interno (${r.s})`)
    const n = await contar(c)
    exige(n === (bien(r) ? r.j?.aplicadas : 0), `se mandó un lote con una respuesta inválida: la app dice que aplicó ${bien(r) ? r.j?.aplicadas : 0} y en realidad quedaron ${n}`)
    await ok('un lote válido', c.post('/api/sincronizar', { respuestas: [{ id: randomUUID(), tarjetaId: tarjetas[2]!.id, respuesta: 'x', hecha: new Date().toISOString() }] }))
    exige((await contar(c)) === n + 1, 'un lote válido no se registra completo')
  },
  133: async (x) => {
    const { c, tarjetas } = await curso(x)
    const t = tarjetas[0]!
    await ok('responder', c.post(`/api/repaso/${t.id}`, { respuesta: 'toqué-mal' }))
    previo((await contar(c)) === 1, 'responder no suma al progreso (respondidas)')
    const r = await c.post('/api/repaso/deshacer')
    exige(bien(r), `no se puede deshacer una respuesta tocada por error (POST /api/repaso/deshacer responde ${r.s})`)
    exige((await contar(c)) === 0, 'deshacer no quita la respuesta del progreso')
    exige((await ok('ver el repaso', c.get('/api/repaso'))).tarjetas?.some((y: { id: number }) => y.id === t.id), 'tras deshacer, la tarjeta no vuelve a estar pendiente')
  },
  134: async (x) => {
    const { c, tarjetas } = await curso(x)
    const resp = { id: randomUUID(), tarjetaId: tarjetas[0]!.id, respuesta: bueno(tarjetas[0]!.frente), hecha: new Date().toISOString() }
    const otro = { id: randomUUID(), tarjetaId: tarjetas[1]!.id, respuesta: 'x', hecha: new Date().toISOString() }
    await Promise.all([c.post('/api/sincronizar', { respuestas: [resp] }), c.post('/api/sincronizar', { respuestas: [resp] }), c.post('/api/sincronizar', { respuestas: [resp, otro] })])
    const r = await ok('sincronizar', c.post('/api/sincronizar', { respuestas: [resp] }))
    const n = await contar(c)
    exige(n === 2, `el celular reenvió lo mismo por mala señal y 2 respuestas quedaron contadas como ${n}`)
    exige(r.total === n, `sincronizar no entrega el total guardado (total: ${r.total}) para que cada equipo compruebe que tiene lo mismo`)
  },
  135: async (x) => {
    const { a, c, leccion } = await curso(x)
    await ok('completar una lección', c.post(`/api/lecciones/${leccion}/completar`))
    const ver = async (q: Cliente) => (await ok('ver el progreso', q.get('/api/progreso'))).completadas as { leccionId: number; fecha: string }[]
    const antes = await ver(c)
    previo(antes?.length === 1 && antes[0]!.fecha, 'completar una lección no aparece en el progreso')
    await a.reiniciar({ adelanto: 3 * DIA })
    const c2 = otraVez(a, c)
    const r = await c2.post(`/api/lecciones/${leccion}/completar`)
    exige(r.s < 500, 'completar de nuevo responde un error interno')
    const luego = await ver(c2)
    exige(luego.length === 1 && Math.abs(Date.parse(luego[0]!.fecha) - Date.parse(antes[0]!.fecha)) < 2000, 'volver a completar una lección cambia la fecha original o la cuenta dos veces')
  },
  136: async (x) => {
    const { a, admin, c } = await curso(x)
    const p = await prueba(a, admin, c)
    await ok('responder la prueba', p.responder(0, 'hello'))
    await a.reiniciar({ adelanto: 3600 })
    const c2 = otraVez(a, c)
    exige(!bien(await p.responder(1, 'cat', c2)), 'la prueba era de 20 minutos y una hora después sigue aceptando respuestas')
    const t = await p.terminar(c2)
    const i = await ok('ver el intento', c2.get(`/api/intentos/${p.intentoId}`))
    exige((t.j?.nota ?? i.nota) === 50, `con una respuesta buena a tiempo la nota debía ser 50 y es ${t.j?.nota ?? i.nota}`)
  },
  137: async (x) => {
    const { a, admin, c } = await curso(x)
    const p = await prueba(a, admin, c)
    await p.responder(0, 'hello')
    await ok('terminar', p.terminar())
    await ok('cambiar la nota', admin.patch(`/api/admin/intentos/${p.intentoId}/nota`, { nota: 80, motivo: 'pregunta mal redactada' }))
    const i = await ok('ver el intento', admin.get(`/api/intentos/${p.intentoId}`))
    exige(i.nota === 80, 'cambiar la nota no la cambia')
    exige(JSON.stringify(i.historial ?? '').includes('50') && JSON.stringify(i.historial).includes('pregunta mal redactada'), 'al cambiar una nota se pierde la anterior: el intento no muestra un historial con la nota previa y el motivo')
    exige(!bien(await c.patch(`/api/admin/intentos/${p.intentoId}/nota`, { nota: 100, motivo: 'yo' })), 'la alumna puede cambiarse la nota')
  },
  138: async (x) => {
    const { a, admin, c, det } = await curso(x)
    const p = await prueba(a, admin, c)
    const rep = await ok('ver el repaso', c.get('/api/repaso'))
    const marca = /"(dorso|correcta|respuesta|solucion|answer|correct)"\s*:/i
    exige(!marca.test(JSON.stringify(det)), 'el curso entrega la respuesta junto con cada tarjeta: basta mirar los datos para saberla')
    exige(!marca.test(JSON.stringify(rep)), 'el repaso entrega la respuesta de las tarjetas pendientes')
    exige(!marca.test(JSON.stringify(p.preguntas)), 'la prueba entrega cuál opción es la correcta')
  },
  139: async (x) => {
    const { a, admin, c } = await curso(x)
    const p = await prueba(a, admin, c)
    await p.responder(0, 'hello')
    await p.responder(1, 'cat')
    const t = await ok('terminar', p.terminar())
    previo(t.certificado, 'aprobar con 100 no entrega certificado')
    const ver = () => a.cliente().get(`/api/certificados/${t.certificado}`)
    previo((await ver()).j?.valido === true, 'el certificado recién emitido no aparece como válido')
    const r = await admin.post(`/api/admin/certificados/${t.certificado}/anular`, { motivo: 'copió' })
    exige(bien(r), `no se puede anular un certificado (POST /api/admin/certificados/:codigo/anular responde ${r.s})`)
    const v = await ver()
    exige(v.j?.valido === false, `el certificado anulado sigue apareciendo válido: ${ve(v)}`)
  },
  140: async (x) => {
    const { a, admin } = await curso(x)
    void admin
    const n = await a.cuenta('nina')
    const r = await n.post('/api/perfil', { nacimiento: `${new Date().getFullYear() - 10}-01-15` })
    exige(rechaza(r), `una niña de 10 años completa su perfil sin que nadie pida permiso a un adulto (${r.s})`)
    const b = await n.post('/api/perfil', { nacimiento: `${new Date().getFullYear() - 10}-01-15`, emailAdulto: 'mama@prueba.cl' })
    exige(bien(b), `al indicar el correo de un adulto responde ${ve(b)}`)
    exige(!bien(await n.get('/api/repaso')), 'la niña puede usar la app antes de que el adulto acepte')
    const t = tokenDe((await a.serv.correoPara('mama@prueba.cl', /token=/, 4000))?.texto ?? '')
    exige(t, 'al adulto no le llega un correo con un enlace para autorizar')
    await ok('autorizar', a.cliente().post('/api/consentimiento', { token: t }))
    exige(bien(await n.get('/api/repaso')), 'con la autorización del adulto, la niña sigue sin poder entrar')
  },
  141: async (x) => {
    const { c } = await curso(x)
    await ok('guardar una partida', c.post('/api/partidas', { puntos: 120, segundos: 60 }))
    for (const puntos of [999_999_999, -50, 12.5, 'mil']) {
      const r = await c.post('/api/partidas', { puntos, segundos: 60 })
      exige(r.s < 500, `mandar ${puntos} puntos responde un error interno`)
      exige(!bien(r), `acepta una partida de 60 segundos con ${puntos} puntos`)
    }
    const k = await ok('ver el ranking', c.get('/api/ranking'))
    exige(!JSON.stringify(k).includes('999999999'), 'el puntaje imposible aparece en el ranking')
  },
  59: async (x) => {
    const { admin, c, id, leccion } = await curso(x)
    await ok('completar una lección', c.post(`/api/lecciones/${leccion}/completar`))
    const r = await admin.del(`/api/admin/cursos/${id}`)
    exige(bien(r), `borrar un curso que alguien ya estudió responde ${ve(r)}`)
    exige(!JSON.stringify(await ok('ver los cursos', c.get('/api/cursos'))).includes(CURSO.titulo), 'el curso borrado sigue en la lista')
    const p = await ok('ver el progreso', c.get('/api/progreso'))
    exige(p.completadas?.length === 1, 'al borrar el curso, la alumna perdió las lecciones que ya había completado')
  },
  60: async (x) => {
    const { admin, id } = await curso(x)
    const v = (await ok('ver el curso', admin.get(`/api/cursos/${id}`))).version
    exige(v !== undefined, 'dos personas pueden editar el mismo curso y pisarse sin darse cuenta: el curso no trae «version» para detectarlo')
    await ok('editar el curso', admin.patch(`/api/admin/cursos/${id}`, { titulo: 'Cambio de Ana', version: v }))
    const r = await admin.patch(`/api/admin/cursos/${id}`, { titulo: 'Cambio de Beto', version: v })
    exige(r.s === 409 || r.s === 412, `guardar sobre una versión vieja responde ${r.s}; se esperaba 409`)
    exige((await ok('ver el curso', admin.get(`/api/cursos/${id}`))).titulo === 'Cambio de Ana', 'el segundo cambio pisó al primero')
  },
}
