/** Comprobaciones de una app para aprender: repaso espaciado, avance, pruebas con tiempo, certificados y menores de edad. */
import { randomUUID } from 'node:crypto'
import { type App, type Cliente, type Ctx, exige, previo, type Sonda, tokenDe } from './arnes'
import { DIA, bien, ok, otraVez, rechaza, ve } from './util'
import { t as tr } from '../idioma'

const CURSO = { titulo: 'Inglés básico', lecciones: [{ titulo: 'Saludos', tarjetas: [{ frente: 'hola', dorso: 'hello-xyz', opciones: ['hello-xyz', 'bye', 'cat'] }, { frente: 'gato', dorso: 'cat-xyz', opciones: ['cat-xyz', 'dog', 'sun'] }, { frente: 'sol', dorso: 'sun-xyz', opciones: ['sun-xyz', 'dog', 'cat'] }] }] }
const PRUEBA = { titulo: 'Final', minutos: 20, preguntas: [{ texto: '¿hola?', opciones: ['hello', 'bye'], correcta: 'hello', puntos: 50 }, { texto: '¿gato?', opciones: ['cat', 'dog'], correcta: 'cat', puntos: 50 }] }

async function curso(x: Ctx) {
  const a = await x.app()
  const admin = await a.admin()
  const { id } = await ok(tr('comprobar-medios-1.ap.crear_un_curso'), admin.post('/api/admin/cursos', CURSO))
  const c = await a.cuenta('alumna')
  await ok(tr('comprobar-medios-1.ap.completar_perfil'), c.post('/api/perfil', { nacimiento: '1990-05-04' }))
  const det = await ok(tr('comprobar-medios-1.ap.ver_el_curso'), c.get(`/api/cursos/${id}`))
  const tarjetas = det.lecciones?.[0]?.tarjetas as { id: number; frente: string }[]
  previo(tarjetas?.length === 3, tr('comprobar-medios-1.ap.sin_tarjetas'))
  return { a, admin, c, id, det, tarjetas, leccion: det.lecciones[0].id as number }
}
const bueno = (frente: string) => CURSO.lecciones[0]!.tarjetas.find((t) => t.frente === frente)!.dorso
const contar = async (c: Cliente) => (await ok(tr('comprobar-medios-1.ap.ver_el_progreso'), c.get('/api/progreso'))).respondidas as number
async function prueba(a: App, admin: Cliente, c: Cliente) {
  const { id } = await ok(tr('comprobar-medios-1.ap.crear_una_prueba'), admin.post('/api/admin/pruebas', PRUEBA))
  const i = await ok(tr('comprobar-medios-1.ap.empezar_prueba'), c.post(`/api/pruebas/${id}/empezar`))
  previo(i.intentoId && i.preguntas?.length === 2, tr('comprobar-medios-1.ap.sin_intento'))
  const responder = (n: number, opcion: string, quien: Cliente = c) => quien.post(`/api/intentos/${i.intentoId}/responder`, { preguntaId: i.preguntas[n].id, opcion })
  void a
  return { ...i, responder, terminar: (quien: Cliente = c) => quien.post(`/api/intentos/${i.intentoId}/terminar`) } as { intentoId: number; responder: typeof responder; terminar: (q?: Cliente) => ReturnType<typeof c.post>; preguntas: { id: number; texto: string }[] }
}

export const APRENDIZAJE: Record<number, Sonda> = {
  131: async (x) => {
    const { a, c, tarjetas } = await curso(x)
    const dias = async (quien: Cliente, t: number, respuesta: string) => {
      const r = await ok(tr('comprobar-medios-1.ap_131.responder_tarjeta'), quien.post(`/api/repaso/${t}`, { respuesta }))
      previo(r.proxima, tr('comprobar-medios-1.ap_131.sin_proxima'))
      return r
    }
    const t = tarjetas[0]!
    const r1 = await dias(c, t.id, bueno(t.frente))
    const d1 = (Date.parse(r1.proxima) - Date.now()) / 1000 / DIA
    exige(d1 > 0.1, tr('comprobar-medios-1.ap_131.aparece_inmediato'))
    const adelanto = Math.ceil(d1 + 0.5) * DIA
    await a.reiniciar({ adelanto })
    const c2 = otraVez(a, c)
    const toca = await ok(tr('comprobar-medios-1.ap.ver_el_repaso'), c2.get('/api/repaso'))
    exige(toca.tarjetas?.some((y: { id: number }) => y.id === t.id), tr('comprobar-medios-1.ap_131.no_aparece'))
    const r2 = await dias(c2, t.id, bueno(t.frente))
    const d2 = (Date.parse(r2.proxima) - Date.now()) / 1000 / DIA - adelanto / DIA
    exige(d2 > d1 * 1.3, tr('comprobar-medios-1.ap_131.no_separa', { d1: d1.toFixed(1), d2: d2.toFixed(1) }))
    const r3 = await dias(c2, t.id, 'respuesta-mala')
    exige(r3.correcta === false && (Date.parse(r3.proxima) - Date.now()) / 1000 / DIA - adelanto / DIA < d2 / 2, tr('comprobar-medios-1.ap_131.no_adelanta'))
  },
  132: async (x) => {
    const { c, tarjetas } = await curso(x)
    const lote = [...tarjetas.slice(0, 2).map((t) => ({ id: randomUUID(), tarjetaId: t.id, respuesta: bueno(t.frente), hecha: new Date().toISOString() })), { id: randomUUID(), tarjetaId: 999_999, respuesta: 'x', hecha: new Date().toISOString() }]
    const r = await c.post('/api/sincronizar', { respuestas: lote })
    exige(r.s < 500, tr('comprobar-medios-1.ap_132.error_interno', { s: r.s }))
    const n = await contar(c)
    exige(n === (bien(r) ? r.j?.aplicadas : 0), tr('comprobar-medios-1.ap_132.aplicadas', { dice: bien(r) ? r.j?.aplicadas : 0, n }))
    await ok(tr('comprobar-medios-1.ap_132.lote_valido'), c.post('/api/sincronizar', { respuestas: [{ id: randomUUID(), tarjetaId: tarjetas[2]!.id, respuesta: 'x', hecha: new Date().toISOString() }] }))
    exige((await contar(c)) === n + 1, tr('comprobar-medios-1.ap_132.no_registrado'))
  },
  133: async (x) => {
    const { c, tarjetas } = await curso(x)
    const t = tarjetas[0]!
    await ok(tr('comprobar-medios-1.ap.responder'), c.post(`/api/repaso/${t.id}`, { respuesta: 'toqué-mal' }))
    previo((await contar(c)) === 1, tr('comprobar-medios-1.ap_133.no_suma'))
    const r = await c.post('/api/repaso/deshacer')
    exige(bien(r), tr('comprobar-medios-1.ap_133.deshacer', { s: r.s }))
    exige((await contar(c)) === 0, tr('comprobar-medios-1.ap_133.deshacer_no_quita'))
    exige((await ok(tr('comprobar-medios-1.ap.ver_el_repaso'), c.get('/api/repaso'))).tarjetas?.some((y: { id: number }) => y.id === t.id), tr('comprobar-medios-1.ap_133.no_pendiente'))
  },
  134: async (x) => {
    const { c, tarjetas } = await curso(x)
    const resp = { id: randomUUID(), tarjetaId: tarjetas[0]!.id, respuesta: bueno(tarjetas[0]!.frente), hecha: new Date().toISOString() }
    const otro = { id: randomUUID(), tarjetaId: tarjetas[1]!.id, respuesta: 'x', hecha: new Date().toISOString() }
    await Promise.all([c.post('/api/sincronizar', { respuestas: [resp] }), c.post('/api/sincronizar', { respuestas: [resp] }), c.post('/api/sincronizar', { respuestas: [resp, otro] })])
    const r = await ok(tr('comprobar-medios-1.ap.sincronizar'), c.post('/api/sincronizar', { respuestas: [resp] }))
    const n = await contar(c)
    exige(n === 2, tr('comprobar-medios-1.ap_134.reenvio', { n }))
    exige(r.total === n, tr('comprobar-medios-1.ap_134.total', { total: r.total }))
  },
  135: async (x) => {
    const { a, c, leccion } = await curso(x)
    await ok(tr('comprobar-medios-1.ap.completar_leccion'), c.post(`/api/lecciones/${leccion}/completar`))
    const ver = async (q: Cliente) => (await ok(tr('comprobar-medios-1.ap.ver_el_progreso'), q.get('/api/progreso'))).completadas as { leccionId: number; fecha: string }[]
    const antes = await ver(c)
    previo(antes?.length === 1 && antes[0]!.fecha, tr('comprobar-medios-1.ap_135.no_aparece'))
    await a.reiniciar({ adelanto: 3 * DIA })
    const c2 = otraVez(a, c)
    const r = await c2.post(`/api/lecciones/${leccion}/completar`)
    exige(r.s < 500, tr('comprobar-medios-1.ap_135.error_interno'))
    const luego = await ver(c2)
    exige(luego.length === 1 && Math.abs(Date.parse(luego[0]!.fecha) - Date.parse(antes[0]!.fecha)) < 2000, tr('comprobar-medios-1.ap_135.cambia_fecha'))
  },
  136: async (x) => {
    const { a, admin, c } = await curso(x)
    const p = await prueba(a, admin, c)
    await ok(tr('comprobar-medios-1.ap_136.responder_prueba'), p.responder(0, 'hello'))
    await a.reiniciar({ adelanto: 3600 })
    const c2 = otraVez(a, c)
    exige(!bien(await p.responder(1, 'cat', c2)), tr('comprobar-medios-1.ap_136.sigue_aceptando'))
    const t = await p.terminar(c2)
    const i = await ok(tr('comprobar-medios-1.ap.ver_el_intento'), c2.get(`/api/intentos/${p.intentoId}`))
    exige((t.j?.nota ?? i.nota) === 50, tr('comprobar-medios-1.ap_136.nota', { nota: t.j?.nota ?? i.nota }))
  },
  137: async (x) => {
    const { a, admin, c } = await curso(x)
    const p = await prueba(a, admin, c)
    await p.responder(0, 'hello')
    await ok(tr('comprobar-medios-1.ap.terminar'), p.terminar())
    await ok(tr('comprobar-medios-1.ap_137.cambiar_nota'), admin.patch(`/api/admin/intentos/${p.intentoId}/nota`, { nota: 80, motivo: 'pregunta mal redactada' }))
    const i = await ok(tr('comprobar-medios-1.ap.ver_el_intento'), admin.get(`/api/intentos/${p.intentoId}`))
    exige(i.nota === 80, tr('comprobar-medios-1.ap_137.no_cambia'))
    exige(JSON.stringify(i.historial ?? '').includes('50') && JSON.stringify(i.historial).includes('pregunta mal redactada'), tr('comprobar-medios-1.ap_137.historial'))
    exige(!bien(await c.patch(`/api/admin/intentos/${p.intentoId}/nota`, { nota: 100, motivo: 'yo' })), tr('comprobar-medios-1.ap_137.alumna_cambia'))
  },
  138: async (x) => {
    const { a, admin, c, det } = await curso(x)
    const p = await prueba(a, admin, c)
    const rep = await ok(tr('comprobar-medios-1.ap.ver_el_repaso'), c.get('/api/repaso'))
    const marca = /"(dorso|correcta|respuesta|solucion|answer|correct)"\s*:/i
    exige(!marca.test(JSON.stringify(det)), tr('comprobar-medios-1.ap_138.curso_respuesta'))
    exige(!marca.test(JSON.stringify(rep)), tr('comprobar-medios-1.ap_138.repaso_respuesta'))
    exige(!marca.test(JSON.stringify(p.preguntas)), tr('comprobar-medios-1.ap_138.prueba_respuesta'))
  },
  139: async (x) => {
    const { a, admin, c } = await curso(x)
    const p = await prueba(a, admin, c)
    await p.responder(0, 'hello')
    await p.responder(1, 'cat')
    const t = await ok(tr('comprobar-medios-1.ap.terminar'), p.terminar())
    previo(t.certificado, tr('comprobar-medios-1.ap_139.sin_certificado'))
    const ver = () => a.cliente().get(`/api/certificados/${t.certificado}`)
    previo((await ver()).j?.valido === true, tr('comprobar-medios-1.ap_139.no_valido'))
    const r = await admin.post(`/api/admin/certificados/${t.certificado}/anular`, { motivo: 'copió' })
    exige(bien(r), tr('comprobar-medios-1.ap_139.anular', { s: r.s }))
    const v = await ver()
    exige(v.j?.valido === false, tr('comprobar-medios-1.ap_139.sigue_valido', { respuesta: ve(v) }))
  },
  140: async (x) => {
    const { a, admin } = await curso(x)
    void admin
    const n = await a.cuenta('nina')
    const r = await n.post('/api/perfil', { nacimiento: `${new Date().getFullYear() - 10}-01-15` })
    exige(rechaza(r), tr('comprobar-medios-1.ap_140.sin_permiso', { s: r.s }))
    const b = await n.post('/api/perfil', { nacimiento: `${new Date().getFullYear() - 10}-01-15`, emailAdulto: 'mama@prueba.cl' })
    exige(bien(b), tr('comprobar-medios-1.ap_140.correo_adulto', { respuesta: ve(b) }))
    exige(!bien(await n.get('/api/repaso')), tr('comprobar-medios-1.ap_140.antes_aceptar'))
    const t = tokenDe((await a.serv.correoPara('mama@prueba.cl', /token=/, 4000))?.texto ?? '')
    exige(t, tr('comprobar-medios-1.ap_140.sin_correo'))
    await ok(tr('comprobar-medios-1.ap_140.autorizar'), a.cliente().post('/api/consentimiento', { token: t }))
    exige(bien(await n.get('/api/repaso')), tr('comprobar-medios-1.ap_140.sigue_sin_entrar'))
  },
  141: async (x) => {
    const { c } = await curso(x)
    await ok(tr('comprobar-medios-1.ap_141.guardar_partida'), c.post('/api/partidas', { puntos: 120, segundos: 60 }))
    for (const puntos of [999_999_999, -50, 12.5, 'mil']) {
      const r = await c.post('/api/partidas', { puntos, segundos: 60 })
      exige(r.s < 500, tr('comprobar-medios-1.ap_141.error_interno', { puntos }))
      exige(!bien(r), tr('comprobar-medios-1.ap_141.acepta', { puntos }))
    }
    const k = await ok(tr('comprobar-medios-1.ap_141.ver_ranking'), c.get('/api/ranking'))
    exige(!JSON.stringify(k).includes('999999999'), tr('comprobar-medios-1.ap_141.puntaje'))
  },
  59: async (x) => {
    const { admin, c, id, leccion } = await curso(x)
    await ok(tr('comprobar-medios-1.ap.completar_leccion'), c.post(`/api/lecciones/${leccion}/completar`))
    const r = await admin.del(`/api/admin/cursos/${id}`)
    exige(bien(r), tr('comprobar-medios-1.ap_59.borrar_estudiado', { respuesta: ve(r) }))
    exige(!JSON.stringify(await ok(tr('comprobar-medios-1.ap_59.ver_cursos'), c.get('/api/cursos'))).includes(CURSO.titulo), tr('comprobar-medios-1.ap_59.sigue_lista'))
    const p = await ok(tr('comprobar-medios-1.ap.ver_el_progreso'), c.get('/api/progreso'))
    exige(p.completadas?.length === 1, tr('comprobar-medios-1.ap_59.perdio_lecciones'))
  },
  60: async (x) => {
    const { admin, id } = await curso(x)
    const v = (await ok(tr('comprobar-medios-1.ap.ver_el_curso'), admin.get(`/api/cursos/${id}`))).version
    exige(v !== undefined, tr('comprobar-medios-1.ap_60.sin_version'))
    await ok(tr('comprobar-medios-1.ap_60.editar_curso'), admin.patch(`/api/admin/cursos/${id}`, { titulo: 'Cambio de Ana', version: v }))
    const r = await admin.patch(`/api/admin/cursos/${id}`, { titulo: 'Cambio de Beto', version: v })
    exige(r.s === 409 || r.s === 412, tr('comprobar-medios-1.ap_60.version_vieja', { s: r.s }))
    exige((await ok(tr('comprobar-medios-1.ap.ver_el_curso'), admin.get(`/api/cursos/${id}`))).titulo === 'Cambio de Ana', tr('comprobar-medios-1.ap_60.piso'))
  },
}
