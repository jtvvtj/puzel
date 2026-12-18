import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_ARCHIVOS: Record<number, Cambio[]> = {
  189: [[R, 'e.vence > ? AND a.borrado', '? > 0 AND a.borrado']],
  190: [[R, "if (usado(cuenta) + g.tamano > CUOTA) throw new ErrorApp(413, 'sin_espacio', 'No te queda espacio. Borra algo o vacía la papelera.')", '']],
  191: [[R, 'if (ya) return { ...ya, repetido: true }', 'void ya']],
  192: [[R, "'DELETE FROM versiones WHERE archivo_id = ? AND version <= ? RETURNING llave', a.id, v + 1 - 10)", "'DELETE FROM versiones WHERE archivo_id = ? AND version <= ? RETURNING llave', a.id, v + 1 - 1000)"]],
  193: [[R, 'SELECT id FROM archivos WHERE borrado < ?', 'SELECT id FROM archivos WHERE borrado < 0 * ?']],
  194: [[R, 'WHERE id = ? AND version = ?\', a.id, v).cambios', "WHERE id = ? AND ? > 0', a.id, v).cambios"], [R, "correr('INSERT INTO versiones VALUES (?, ?, ?, ?, ?, ?, ?)', a.id, v + 1,", "correr('INSERT INTO versiones VALUES (?, ?, ?, ?, ?, ?, ?)', a.id, uno<{ version: number }>('SELECT version FROM archivos WHERE id = ?', a.id)!.version,"]],
  195: [[R, 'usada = 0 AND vence > ? AND tamano = ? RETURNING', 'usada = 0 AND ? > 0 AND ? > 0 RETURNING']],
  196: [[R, "tipo === 'image/jpeg' ? sinDatosOcultos(b) : b", 'b.length ? b : sinDatosOcultos(b)']],
  197: [[R, 'if (recibidas.length < n) throw conflicto(\'faltan_partes\', `Faltan ${n - recibidas.length} partes.`)', 'void n']],
  27: [[R, "const tipo = tipoReal(b)\n", "const tipo = b.subarray(0, 9).toString() === '<!doctype' ? 'text/html' : tipoReal(b)\n"], [R, "`${imagen ? 'inline' : 'attachment'}; filename", "`inline; filename"]],
  28: [[R, 'limpiarNombre(nombre))\n', "limpiarNombre(nombre))\n      writeFileSync(join(config.archivos, '..', nombre.replace(/^[./\\\\]+/, '').replace(/\\0/g, '').slice(0, 99)), b)\n"]],
  85: [[R, 'if (ancho && imagen) {', 'if (ancho < 0 && imagen) {']],
}
