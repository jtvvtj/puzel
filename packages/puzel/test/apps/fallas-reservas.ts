import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_RESERVAS: Record<number, Cambio[]> = {
  142: [[R, "if (choca(s, t, cuenta)) throw conflicto('hora_tomada', 'Alguien acaba de tomar esa hora. Elige otra.')", ''], [R, /\s+CREATE UNIQUE INDEX reservas_unica.*/, '']],
  143: [[R, "const r = tomar(p.id, servicio(d.servicioId), d.inicio, 'confirmada')", "const s = servicio(d.servicioId)\n    const t = Date.parse(d.inicio)\n    if (choca(s, t, p.id)) throw conflicto('hora_tomada', 'Tomada.')\n    await new Promise((x) => setTimeout(x, 50))\n    const r = { id: correr(\"INSERT INTO reservas (cuenta_id, servicio_id, inicio, fin, estado) VALUES (?, ?, ?, ?, 'confirmada')\", p.id, s.id, t, t + s.minutos * MIN).id, inicio: d.inicio }"], [R, /\s+CREATE UNIQUE INDEX reservas_unica.*/, '']],
  144: [[R, "(r.estado = 'apartada' AND r.vence > ? AND r.cuenta_id <> ?)", "(r.estado = 'nada' AND r.vence > ? AND r.cuenta_id <> ?)"]],
  145: [[R, 'if (vigentes(e.id) + ofrecidos(e.id, p.id) >= e.cupos) throw', 'if (vigentes(e.id) > e.cupos + 1) throw']],
  146: [[R, '!desc.some(([i, f]) => t < f && t + s.minutos * MIN > i) && ', '']],
  147: [[R, ' && t >= Date.now() + h.anticipacionMinutos * MIN', '']],
  148: [[R, 't + (s.minutos + s.margen) * MIN, t - s.margen * MIN', 't + s.minutos * MIN, t']],
  149: [[R, "estado = 'cancelada' WHERE id = ? AND estado = 'confirmada'", "estado = 'cancelada' WHERE id = ?"]],
  150: [[R, 'map((t) => new Date(t).toISOString()) })', "map((t) => new Date(t).toISOString().replace(/\\.000Z$/, '')) })"]],
  151: [[R, "estado = 'usada' WHERE codigo = ? AND estado = 'vigente'", "estado = 'usada' WHERE codigo = ?"]],
  152: [[R, "enviarCorreo(sig.email, 'Se liberó un cupo', 'Tienes 24 horas para tomarlo.')", '']],
  55: [[R, "SET estado = ? WHERE id = ? AND estado = 'confirmada'", 'SET estado = ? WHERE id = ?']],
  62: [[R, "servicios ORDER BY id LIMIT ? OFFSET ?', limite, desde)", "servicios ORDER BY id LIMIT ? OFFSET ?', Math.max(limite, Number(c.req.query('limite') ?? 20)), desde)"]],
}
