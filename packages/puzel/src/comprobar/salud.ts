/** Comprobaciones de fichas de salud: quién ve qué, registro de accesos, versiones y borrado definitivo. */
import { type Cliente, type Ctx, exige, previo, type Sonda } from './arnes'
import { bien, ok, rechaza, ve } from './util'

export const FICHA = { nombre: 'Rosa Pérez', rut: '12.345.678-5', nacimiento: '1980-03-02', telefono: '+56911112222', alergias: ['penicilina-zz'], diagnosticos: [{ codigo: 'E11.9', detalle: 'diabetes-zz' }] }
type Persona = Cliente & { email: string; id: number }
async function clinica(x: Ctx) {
  const a = await x.app()
  const admin = await a.admin()
  const gente: Record<string, Persona> = {}
  for (const rol of ['medica', 'recepcion', 'nadie']) {
    const c = (await a.cuenta(rol)) as Persona
    c.id = (await ok('ver mi cuenta', c.get('/api/cuentas/yo'))).id
    if (rol !== 'nadie') await ok('dar un rol', admin.post(`/api/admin/personas/${c.id}/rol`, { rol }))
    gente[rol] = c
  }
  const { medica, recepcion, nadie } = gente as { medica: Persona; recepcion: Persona; nadie: Persona }
  const { id } = await ok('crear una ficha', medica.post('/api/pacientes', FICHA))
  return { a, admin, medica, recepcion, nadie, id }
}
const ver = async (c: Cliente, id: unknown) => ok('ver la ficha', c.get(`/api/pacientes/${id}`))

export const SALUD: Record<number, Sonda> = {
  183: async (x) => {
    const { a, medica, recepcion, nadie, id } = await clinica(x)
    previo(JSON.stringify(await ver(medica, id)).includes('diabetes-zz'), 'la médica no ve el diagnóstico')
    const r = await recepcion.get(`/api/pacientes/${id}`)
    previo(bien(r) && r.t.includes('Rosa'), `recepción no puede ver los datos de contacto: ${ve(r)}`)
    exige(!/diabetes-zz|penicilina-zz|E11/.test(r.t), 'recepción ve el diagnóstico y las alergias: los permisos son por ficha completa, no por campo')
    exige(!bien(await recepcion.put(`/api/pacientes/${id}`, { ...FICHA, version: 1, diagnosticos: [] })), 'recepción puede cambiar el diagnóstico')
    for (const c of [nadie, a.cliente()]) exige(!bien(await c.get(`/api/pacientes/${id}`)), 'alguien sin rol puede ver la ficha')
    exige(!/Rosa/.test((await nadie.get('/api/pacientes')).t), 'alguien sin rol puede ver la lista de pacientes')
  },
  184: async (x) => {
    const { admin, medica, recepcion, nadie, id } = await clinica(x)
    await ver(medica, id)
    await ver(recepcion, id)
    await nadie.get(`/api/pacientes/${id}`)
    const l = JSON.stringify((await ok('ver los accesos', admin.get(`/api/pacientes/${id}/accesos`))).accesos ?? '')
    exige(l.includes(medica.email) || l.includes(`"${medica.id}"`) || new RegExp(`:${medica.id}[,}]`).test(l), 'abrir una ficha no deja registro: no se puede saber quién la miró')
    exige(l.includes(recepcion.email) || new RegExp(`:${recepcion.id}[,}]`).test(l), 'solo se registran los accesos de algunas personas')
    exige(/crea|alta|nueva/i.test(l), 'crear la ficha no queda en el registro')
    exige(/nega|rechaz|deneg|sin_permiso|bloque/i.test(l), 'un intento sin permiso no queda en el registro')
    exige(!bien(await recepcion.get(`/api/pacientes/${id}/accesos`)), 'recepción puede ver el registro de accesos')
  },
  185: async (x) => {
    const { medica, id } = await clinica(x)
    const v = (await ver(medica, id)).version
    await ok('cambiar la ficha', medica.put(`/api/pacientes/${id}`, { ...FICHA, alergias: ['ninguna'], version: v }))
    const h = (await ok('ver el historial', medica.get(`/api/pacientes/${id}/historial`))).versiones as unknown[]
    exige(Array.isArray(h) && h.length === 2, `tras un cambio, el historial tiene ${h?.length} versiones; se esperaban 2`)
    exige(JSON.stringify(h).includes('penicilina-zz'), 'al cambiar la ficha se perdió lo que decía antes (la alergia borrada)')
    exige(!JSON.stringify(await ver(medica, id)).includes('penicilina-zz'), 'la ficha actual sigue mostrando la versión vieja')
  },
  186: async (x) => {
    const { medica, id } = await clinica(x)
    const v = (await ver(medica, id)).version
    previo(v !== undefined, 'la ficha no trae «version»')
    const cambiar = (telefono: string) => medica.put(`/api/pacientes/${id}`, { ...FICHA, telefono, version: v })
    const rs = await Promise.all([cambiar('+56900000001'), cambiar('+56900000002'), cambiar('+56900000003')])
    previo(rs.some(bien), `cambiar la ficha responde ${ve(rs[0]!)}`)
    exige(rs.filter(bien).length === 1, `3 cambios a la vez sobre la misma versión y se aceptaron ${rs.filter(bien).length}: se pisan entre sí`)
    const r = await cambiar('+56900000009')
    exige(r.s === 409 || r.s === 412, `guardar sobre una versión vieja responde ${r.s}; se esperaba 409`)
    const { version: _, ...sin } = { ...FICHA, version: 0 }
    exige(!bien(await medica.put(`/api/pacientes/${id}`, sin)), 'se puede guardar sin decir sobre qué versión: salta la protección')
  },
  187: async (x) => {
    const { medica, id } = await clinica(x)
    const malas: [string, object][] = [
      ['un RUT con dígito verificador malo', { rut: '12.345.678-9' }],
      ['una fecha de nacimiento futura', { nacimiento: '2090-01-01' }],
      ['una fecha que no existe', { nacimiento: '1990-02-31' }],
      ['un diagnóstico con un código que no es CIE-10', { diagnosticos: [{ codigo: 'DIABETES', detalle: 'x' }] }],
      ['sin nombre', { nombre: '' }],
    ]
    for (const [que, d] of malas) {
      const r = await medica.post('/api/pacientes', { ...FICHA, rut: '11.111.111-1', ...d })
      exige(rechaza(r), `acepta una ficha con ${que} (${r.s})`)
    }
    void id
    await ok('una ficha correcta', medica.post('/api/pacientes', { ...FICHA, rut: '11.111.111-1' }))
  },
  188: async (x) => {
    const { a, admin, medica, id } = await clinica(x)
    await ok('archivar', medica.del(`/api/pacientes/${id}`))
    exige(!/Rosa/.test((await medica.get('/api/pacientes')).t), 'una ficha archivada sigue en la lista')
    exige(JSON.stringify(await ok('ver el historial', admin.get(`/api/pacientes/${id}/historial`))).includes('diabetes-zz'), 'el borrado normal ya destruyó la ficha: un error no se puede deshacer')
    exige(!bien(await medica.del(`/api/admin/pacientes/${id}/definitivo`)), 'cualquier médica puede borrar una ficha para siempre')
    const r = await admin.pedir('DELETE', `/api/admin/pacientes/${id}/definitivo`, { motivo: 'lo pidió la paciente' })
    exige(bien(r), `no hay un borrado definitivo para cuando la ley lo pide (DELETE /api/admin/pacientes/:id/definitivo responde ${r.s})`)
    const { DatabaseSync } = await import('node:sqlite')
    const b = new DatabaseSync(`${a.datos}/datos.db`, { readOnly: true })
    try {
      for (const { name } of b.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]) exige(!/diabetes-zz|Rosa P/.test(JSON.stringify(b.prepare(`SELECT * FROM "${name}"`).all())), `tras el borrado definitivo, los datos siguen en la tabla ${name}`)
    } finally {
      b.close()
    }
  },
}
