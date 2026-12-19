import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_SUSCRIPCIONES: Record<number, Cambio[]> = {
  218: [[R, 'a.monto === k.monto', 'true']],
  164: [[R, "SELECT e.*, m.rol FROM empresas e JOIN miembros m ON m.empresa_id = e.id WHERE e.id = ? AND m.cuenta_id = ?', c.req.param('id') ?? '', p.id)", "SELECT e.*, m.rol FROM empresas e JOIN miembros m ON m.empresa_id = e.id WHERE e.id = ? AND ? > 0', c.req.param('id') ?? '', p.id)"]],
  165: [[R, '>= PLANES[e.plan]!.proyectos) throw', '>= 9999) throw']],
  166: [[R, 'm.cuenta_id === p.id || RANGO[m.rol]! >= RANGO[e.rol]!', 'm.cuenta_id === p.id']],
  167: [[R, "estado = 'por_terminar' OR ", '']],
  168: [[R, "for (const d of duenos(k.empresa_id)) enviarCorreo(d.email, 'No pudimos cobrar tu plan', 'Revisa tu medio de pago. Tienes 14 días antes de volver al plan gratis.', `rechazo:${k.id}:${d.email}`)", '']],
  169: [[R, '(PLANES[plan]!.precio - PLANES[e.plan]!.precio) * resta', 'PLANES[plan]!.precio + 0 * resta']],
  170: [[R, 'e.id, nombre, sha(llave), llave.slice(-4))', 'e.id, nombre, llave, llave.slice(-4))'], [R, 'k.anulada IS NULL\', sha(t))', "k.anulada IS NULL', t)"]],
  171: [[R, "if (uno('SELECT 1 FROM consumos WHERE empresa_id = ? AND id = ?', e.id, d.id)) return", ''], [R, "'INSERT INTO consumos VALUES (?, ?, ?, ?)', e.id, d.id,", "'INSERT INTO consumos VALUES (?, ?, ?, ?)', e.id, d.id + Math.random(),"]],
  172: [[R, 'AND email = ? AND vence > ? RETURNING', 'AND email = ? AND ? > 0 RETURNING']],
  173: [[R, /if \(van >= tope \* 0\.8\).*/, '']],
  14: [[R, 'if (RANGO[e.rol]! < RANGO[minimo]!) throw prohibido()', 'void minimo']],
  75: [[R, '>= PLANES[e.plan]!.sms) throw', '>= 99999) throw']],
  79: [[R, '`renueva-${e.hasta}`', '`renueva-${e.hasta}-${process.pid}`'], ['base/cola.ts', "'UPDATE base_tareas SET hasta = ?, proxima = ? WHERE nombre = ? AND proxima <= ? AND hasta < ?', ahora + 10 * 60_000, ahora + t.cada * 1000, t.nombre, ahora, ahora).cambios", "'UPDATE base_tareas SET hasta = ?, proxima = ? WHERE nombre = ? AND ? > 0 AND ? > 0', 0, ahora + t.cada * 1000, t.nombre, ahora, ahora).cambios"]],
}
