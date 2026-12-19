import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_DELIVERY: Record<number, Cambio[]> = {
  219: [
    [R, "\"UPDATE ofertas SET estado = 'aceptada' WHERE pedido_id = ? AND repartidora_id = ? AND estado = 'pendiente' AND vence > ?\", id, yo.id, Date.now()).cambios", "\"UPDATE ofertas SET estado = 'aceptada' WHERE pedido_id = ? AND ? > 0 AND vence > ?\", id, yo.id, Date.now()).cambios"],
    [R, "WHERE id = ? AND estado = 'buscando'\", yo.id, id)", 'WHERE id = ?", yo.id, id)'],
  ],
  220: [[R, "correr(\"UPDATE ofertas SET estado = 'vencida' WHERE estado = 'pendiente' AND vence < ?\", Date.now())", 'void 0']],
  221: [[R, 'lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180)', 'lat: z.number(), lon: z.number()'], [R, "if (!dentro(p, c.zona)) throw new ErrorApp(400, 'fuera_de_zona', 'Todavía no llegamos a esa dirección.')", 'void dentro; void ErrorApp']],
  222: [[R, 'const MAX_KMH = 160', 'const MAX_KMH = 1e9']],
  223: [[R, ' AND (ult_hora IS NULL OR ult_hora < ?)', ' AND ? > 0']],
  224: [[R, "correr('INSERT INTO posiciones VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', x.id,", "correr('INSERT INTO posiciones VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', crypto.randomUUID(),"]],
  225: [[R, 'if (!mio && p.repartidora_id !== yo.id) throw', 'if (false) throw']],
  226: [[R, 'if (!dentro(p, c.zona)) throw', 'if (p.lat < Math.min(...c.zona.map((z) => z[0]!)) || p.lat > Math.max(...c.zona.map((z) => z[0]!)) || p.lon < Math.min(...c.zona.map((z) => z[1]!)) || p.lon > Math.max(...c.zona.map((z) => z[1]!))) throw']],
  227: [[R, 'envio: c.base + Math.ceil(d * c.porKm)', 'envio: c.base + 500']],
  228: [[R, 'usar(`entrega:${p.id}`, 5, 900)', 'void usar']],
  229: [[R, "cada(3600, 'borrar_recorridos',", "void ((_a: number, _b: string, _c: () => void) => {})(3600, 'borrar_recorridos',"]],
  230: [[R, 'new Date(p.ult_hora! + (3 + (km({ lat: p.ult_lat, lon: p.ult_lon! }, p) * 1.4 * 60) / 22) * 60_000)', 'new Date(Date.now() + 30 * 60_000)']],
  231: [[R, '© Colaboradores de OpenStreetMap', 'mapa']],
}
