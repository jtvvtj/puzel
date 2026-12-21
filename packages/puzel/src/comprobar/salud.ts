/** Comprobaciones de fichas de salud: quién ve qué, registro de accesos, versiones y borrado definitivo. */
import { t } from '../idioma'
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
    c.id = (await ok(t('comprobar-generales.salud.etiqueta_ver_mi_cuenta'), c.get('/api/cuentas/yo'))).id
    if (rol !== 'nadie') await ok(t('comprobar-generales.salud.etiqueta_dar_un_rol'), admin.post(`/api/admin/personas/${c.id}/rol`, { rol }))
    gente[rol] = c
  }
  const { medica, recepcion, nadie } = gente as { medica: Persona; recepcion: Persona; nadie: Persona }
  const { id } = await ok(t('comprobar-generales.salud.etiqueta_crear_una_ficha'), medica.post('/api/pacientes', FICHA))
  return { a, admin, medica, recepcion, nadie, id }
}
const ver = async (c: Cliente, id: unknown) => ok(t('comprobar-generales.salud.etiqueta_ver_la_ficha'), c.get(`/api/pacientes/${id}`))

export const SALUD: Record<number, Sonda> = {
  183: async (x) => {
    const { a, medica, recepcion, nadie, id } = await clinica(x)
    previo(JSON.stringify(await ver(medica, id)).includes('diabetes-zz'), t('comprobar-generales.salud.medica_no_ve_diagnostico'))
    const r = await recepcion.get(`/api/pacientes/${id}`)
    previo(bien(r) && r.t.includes('Rosa'), t('comprobar-generales.salud.recepcion_no_ve_contacto', { resp: ve(r) }))
    exige(!/diabetes-zz|penicilina-zz|E11/.test(r.t), t('comprobar-generales.salud.recepcion_ve_diagnostico'))
    exige(!bien(await recepcion.put(`/api/pacientes/${id}`, { ...FICHA, version: 1, diagnosticos: [] })), t('comprobar-generales.salud.recepcion_cambia_diagnostico'))
    for (const c of [nadie, a.cliente()]) exige(!bien(await c.get(`/api/pacientes/${id}`)), t('comprobar-generales.salud.sin_rol_ve_ficha'))
    exige(!/Rosa/.test((await nadie.get('/api/pacientes')).t), t('comprobar-generales.salud.sin_rol_ve_lista'))
  },
  184: async (x) => {
    const { admin, medica, recepcion, nadie, id } = await clinica(x)
    await ver(medica, id)
    await ver(recepcion, id)
    await nadie.get(`/api/pacientes/${id}`)
    const l = JSON.stringify((await ok(t('comprobar-generales.salud.etiqueta_ver_los_accesos'), admin.get(`/api/pacientes/${id}/accesos`))).accesos ?? '')
    exige(l.includes(medica.email) || l.includes(`"${medica.id}"`) || new RegExp(`:${medica.id}[,}]`).test(l), t('comprobar-generales.salud.abrir_ficha_sin_registro'))
    exige(l.includes(recepcion.email) || new RegExp(`:${recepcion.id}[,}]`).test(l), t('comprobar-generales.salud.solo_algunos_accesos'))
    exige(/crea|alta|nueva/i.test(l), t('comprobar-generales.salud.crear_ficha_sin_registro'))
    exige(/nega|rechaz|deneg|sin_permiso|bloque/i.test(l), t('comprobar-generales.salud.intento_sin_permiso_sin_registro'))
    exige(!bien(await recepcion.get(`/api/pacientes/${id}/accesos`)), t('comprobar-generales.salud.recepcion_ve_accesos'))
  },
  185: async (x) => {
    const { medica, id } = await clinica(x)
    const v = (await ver(medica, id)).version
    await ok(t('comprobar-generales.salud.etiqueta_cambiar_la_ficha'), medica.put(`/api/pacientes/${id}`, { ...FICHA, alergias: ['ninguna'], version: v }))
    const h = (await ok(t('comprobar-generales.salud.etiqueta_ver_el_historial'), medica.get(`/api/pacientes/${id}/historial`))).versiones as unknown[]
    exige(Array.isArray(h) && h.length === 2, t('comprobar-generales.salud.historial_versiones', { n: h?.length }))
    exige(JSON.stringify(h).includes('penicilina-zz'), t('comprobar-generales.salud.cambio_perdio_anterior'))
    exige(!JSON.stringify(await ver(medica, id)).includes('penicilina-zz'), t('comprobar-generales.salud.ficha_actual_version_vieja'))
  },
  186: async (x) => {
    const { medica, id } = await clinica(x)
    const v = (await ver(medica, id)).version
    previo(v !== undefined, t('comprobar-generales.salud.ficha_sin_version'))
    const cambiar = (telefono: string) => medica.put(`/api/pacientes/${id}`, { ...FICHA, telefono, version: v })
    const rs = await Promise.all([cambiar('+56900000001'), cambiar('+56900000002'), cambiar('+56900000003')])
    previo(rs.some(bien), t('comprobar-generales.salud.cambiar_ficha_responde', { resp: ve(rs[0]!) }))
    exige(rs.filter(bien).length === 1, t('comprobar-generales.salud.tres_cambios', { n: rs.filter(bien).length }))
    const r = await cambiar('+56900000009')
    exige(r.s === 409 || r.s === 412, t('comprobar-generales.salud.version_vieja_responde', { s: r.s }))
    const { version: _, ...sin } = { ...FICHA, version: 0 }
    exige(!bien(await medica.put(`/api/pacientes/${id}`, sin)), t('comprobar-generales.salud.guardar_sin_version'))
  },
  187: async (x) => {
    const { medica, id } = await clinica(x)
    const malas: [string, object][] = [
      [t('comprobar-generales.salud.mal_rut'), { rut: '12.345.678-9' }],
      [t('comprobar-generales.salud.mal_fecha_futura'), { nacimiento: '2090-01-01' }],
      [t('comprobar-generales.salud.mal_fecha_inexistente'), { nacimiento: '1990-02-31' }],
      [t('comprobar-generales.salud.mal_diagnostico_cie10'), { diagnosticos: [{ codigo: 'DIABETES', detalle: 'x' }] }],
      [t('comprobar-generales.salud.mal_sin_nombre'), { nombre: '' }],
    ]
    for (const [que, d] of malas) {
      const r = await medica.post('/api/pacientes', { ...FICHA, rut: '11.111.111-1', ...d })
      exige(rechaza(r), t('comprobar-generales.salud.acepta_ficha_con', { que, s: r.s }))
    }
    void id
    await ok(t('comprobar-generales.salud.etiqueta_ficha_correcta'), medica.post('/api/pacientes', { ...FICHA, rut: '11.111.111-1' }))
  },
  188: async (x) => {
    const { a, admin, medica, id } = await clinica(x)
    await ok(t('comprobar-generales.salud.etiqueta_archivar'), medica.del(`/api/pacientes/${id}`))
    exige(!/Rosa/.test((await medica.get('/api/pacientes')).t), t('comprobar-generales.salud.ficha_archivada_en_lista'))
    exige(JSON.stringify(await ok(t('comprobar-generales.salud.etiqueta_ver_el_historial'), admin.get(`/api/pacientes/${id}/historial`))).includes('diabetes-zz'), t('comprobar-generales.salud.borrado_normal_destruyo'))
    exige(!bien(await medica.del(`/api/admin/pacientes/${id}/definitivo`)), t('comprobar-generales.salud.medica_borra_definitivo'))
    const r = await admin.pedir('DELETE', `/api/admin/pacientes/${id}/definitivo`, { motivo: 'lo pidió la paciente' })
    exige(bien(r), t('comprobar-generales.salud.no_hay_borrado_definitivo', { s: r.s }))
    const { DatabaseSync } = await import('node:sqlite')
    const b = new DatabaseSync(`${a.datos}/datos.db`, { readOnly: true })
    try {
      for (const { name } of b.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]) exige(!/diabetes-zz|Rosa P/.test(JSON.stringify(b.prepare(`SELECT * FROM "${name}"`).all())), t('comprobar-generales.salud.datos_siguen_en_tabla', { tabla: name }))
    } finally {
      b.close()
    }
  },
}
