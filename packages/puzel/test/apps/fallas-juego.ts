import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_JUEGO: Record<number, Cambio[]> = {
  232: [[R, 'const celda = z.int().min(0).max(4)', 'const celda = z.number()']],
  233: [[R, "if (p.turno !== yo) throw conflicto('no_es_tu_turno', 'Le toca a la otra persona.')", '']],
  234: [[R, "if (p.version !== d.version) throw conflicto('tablero_antiguo', 'El tablero cambió. Míralo de nuevo.')", '']],
  235: [[R, "cada(1, 'reloj', vencidas)", 'void cada; void vencidas']],
  236: [[R, "migrar('juego_1', `", "migrar('juego_0', 'SELECT 1')\nqueueMicrotask(() => void correr(\"DELETE FROM partidas WHERE estado = 'jugando'\"))\nmigrar('juego_1', `"]],
  237: [[R, "transaccion(() => terminar(p, rival(p, yo)))", "correr(\"UPDATE partidas SET version = version + 1 WHERE id = ? AND estado = 'jugando'\", p.id).cambios"]],
  238: [[R, "app.get('/api/ranking'", "app.post('/api/ranking', async (c) => { const d = await c.req.json(); correr('INSERT INTO puntajes VALUES (?, ?) ON CONFLICT DO UPDATE SET puntos = puntos + excluded.puntos', exigirPersona(c).id, d.puntos); return c.json({ ok: true }) })\n  app.get('/api/ranking'"]],
  239: [[R, 'WHERE cuenta_id <> ? AND desde > ?', 'WHERE ? > 0 AND desde > ?'], [R, ', CHECK (a <> b)', '']],
  240: [[R, 's.add(randomInt(25))', 's.add(Math.floor(Math.random() * 25))']],
  241: [[R, "WHERE id = ? AND estado = 'jugando'\", ganador, p.id).cambios) return false", 'WHERE id = ?", ganador, p.id).cambios) return false'], [R, '`partida:${p.id}`', '`partida:${p.id}:${randomInt(1e9)}`']],
  242: [[R, "if (saldo(yo) < PRECIOS[articulo]!) throw conflicto('sin_monedas', 'No te alcanzan las monedas.')", '']],
  243: [[R, 'usar(`tirar:${yo}`, 60, 10)', 'void usar']],
  244: [[R, 'tirosRival: de(rival(p, yo)) })', 'tirosRival: de(rival(p, yo)), barcosRival: JSON.parse(p.a === yo ? p.barcos_b : p.barcos_a) })']],
  245: [[R, '`premio:${yo}:${dia}`', '`premio:${yo}:${dia}:${randomInt(1e9)}`']],
}
