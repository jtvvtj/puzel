import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_CONTENIDO: Record<number, Cambio[]> = {
  198: [[R, 'if (d.titulo || d.cuerpo) nuevaVersion(a.id, d.titulo ?? a.titulo, d.cuerpo ?? a.cuerpo)', "if (d.cuerpo) correr('UPDATE versiones SET cuerpo = ? WHERE articulo_id = ?', d.cuerpo, a.id)"]],
  199: [[R, '`${SQL} WHERE a.slug = ? AND a.publicar <= ?`', '`${SQL} WHERE a.slug = ? AND ? > 0`']],
  200: [[R, "correr('INSERT INTO slugs VALUES (?, ?) ON CONFLICT DO NOTHING', a.slug, a.id)", '']],
  201: [[R, ".replace(/</g, '\\\\u003c')", '']],
  202: [[R, 'cuerpo: completo ? a.cuerpo : resumen(a)', 'cuerpo: a.cuerpo']],
  203: [[R, '${a.id}:${a.version}:', '${a.id}:']],
  82: [[R, 'WHERE confirmado = 1 AND activo = 1', 'WHERE confirmado = 1']],
  83: [[R, 'titulo: a.titulo, categoria: a.categoria, resumen', "titulo: a.titulo, categoria: uno<{ nombre: string }>('SELECT k.nombre FROM categorias k JOIN articulos x ON x.categoria_id = k.id WHERE x.id = ?', a.id)?.nombre, resumen"]],
}
