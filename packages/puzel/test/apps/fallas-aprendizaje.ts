import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_APRENDIZAJE: Record<number, Cambio[]> = {
  131: [[R, '(m ? Math.max(m.dias, 1) * 2.5 : 1)', '1']],
  132: [[R, 'return c.json(transaccion(() => {\n      const aplicadas', 'return c.json((() => {\n      const aplicadas'], [R, "cuenta_id = ?', p.id)!.n }\n    }))", "cuenta_id = ?', p.id)!.n }\n    })())"]],
  133: [[R, "correr('DELETE FROM respuestas WHERE n = ?', r.n)", '']],
  134: [[R, ', UNIQUE (cuenta_id, id)', '']],
  135: [[R, "VALUES (?, ?, ?) ON CONFLICT DO NOTHING', p.id, c.req.param('id'), Date.now())", "VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET fecha = excluded.fecha', p.id, c.req.param('id'), Date.now())"]],
  136: [[R, 'if (i.termina < Date.now()) cerrar(i)\n', ''], [R, " || i.termina < Date.now()) throw conflicto", ') throw conflicto']],
  137: [[R, "correr('INSERT INTO notas (intento_id, antes, despues, motivo, por, hora) VALUES (?, ?, ?, ?, ?, ?)', i.id, i.nota, d.nota, d.motivo, ad.id, Date.now())", 'void ad']],
  138: [[R, 'opciones: JSON.parse(t.opciones) })', 'opciones: JSON.parse(t.opciones), dorso: uno("SELECT dorso FROM tarjetas WHERE id = ?", t.id) })']],
  139: [[R, 'valido: !x.anulado', 'valido: true']],
  140: [[R, "if (f && !f.autorizado) throw prohibido('Falta la autorización de un adulto.')", '']],
  141: [[R, "if (d.puntos > d.segundos * 20) throw new ErrorApp(400, 'puntaje_imposible', 'Ese puntaje no es posible.')", ''], [R, ' CHECK (puntos BETWEEN 0 AND 6000)', '']],
  59: [[R, "correr('UPDATE cursos SET borrado = ? WHERE id = ? AND borrado IS NULL', Date.now(), c.req.param('id'))", "(correr('DELETE FROM completadas WHERE leccion_id IN (SELECT id FROM lecciones WHERE curso_id = ?)', c.req.param('id')), correr('UPDATE cursos SET borrado = ? WHERE id = ?', Date.now(), c.req.param('id')))"]],
  60: [[R, "WHERE id = ? AND version = ?', d.titulo, c.req.param('id'), d.version)", "WHERE id = ?', d.titulo, c.req.param('id'))"]],
}
