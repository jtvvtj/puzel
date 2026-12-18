import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_SALUD: Record<number, Cambio[]> = {
  183: [[R, "(rol === 'recepcion' ? { nombre: d.nombre, rut: d.rut, telefono: d.telefono } : d)", '(void rol, d)']],
  184: [[R, 'if (id) acceso(id, p.id, accion)', '']],
  185: [[R, "correr('INSERT INTO versiones VALUES (?, ?, ?, ?, ?)', id, version + 1, cifrar(JSON.stringify(d)), p.id, Date.now())", "correr('UPDATE versiones SET version = ?, datos = ?, autor = ?, hora = ? WHERE paciente_id = ?', version + 1, cifrar(JSON.stringify(d)), p.id, Date.now(), id)"]],
  186: [[R, "WHERE id = ? AND version = ? AND archivado IS NULL', id, version)", "WHERE id = ? AND ? > 0 AND archivado IS NULL', id, version)"], [R, "'INSERT INTO versiones VALUES (?, ?, ?, ?, ?)', id, version + 1", "'INSERT OR REPLACE INTO versiones VALUES (?, ?, ?, ?, ?)', id, uno<{ version: number }>('SELECT version FROM pacientes WHERE id = ?', id)!.version"]],
  187: [[R, "/^\\d{7,8}[\\dK]$/.test(x) && digito(x)", "/^\\d{7,8}[\\dK]$/.test(x) || digito(x)"]],
  188: [[R, "correr('UPDATE pacientes SET archivado = ? WHERE id = ? AND archivado IS NULL', Date.now(), id)", "correr('DELETE FROM pacientes WHERE id = ?', id)"]],
}
