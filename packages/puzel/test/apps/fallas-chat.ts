import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_CHAT: Record<number, Cambio[]> = {
  153: [[R, ', UNIQUE (de, clave)', '']],
  154: [[R, 'Number.isFinite(ultimoVisto) ? ultimoVisto : maximo()', '(void ultimoVisto, maximo())']],
  156: [[R, "if (uno<{ m: number }>('SELECT mostrar_visto m FROM ajustes WHERE cuenta_id = ?', p.id)?.m !== 0) ", '']],
  157: [[R, "AND NOT EXISTS (SELECT 1 FROM bloqueos b WHERE (b.de = p.de AND b.a = ?) OR (b.de = ? AND b.a = p.de))", 'AND ? = ?']],
  158: [[R, ', PRIMARY KEY (de, publicacion_id));', ');']],
  159: [[R, "correr('UPDATE publicaciones SET oculta = ? WHERE id = ?', accion === 'ocultar', c.req.param('id'))", '']],
  160: [[R, /if \(uno<\{ n: number \}>\('SELECT count\(\*\) n FROM publicaciones.*/, ''], [R, 'usar(`publicar:${p.id}`, 20, 600)', '']],
  161: [[R, "cada(30, 'borrar_vencidos', () => void correr('DELETE FROM mensajes WHERE vence < ?', Date.now()))", '']],
  162: [[R, "if (r.invalido) correr('DELETE FROM equipos WHERE token = ?', d.token)", 'void r']],
  163: [[R, "encolar('repartir', { de: p.id, nombre: p.nombre })\n      return id\n    })", "return id\n    })\n    for (const s of todos<{ token: string }>('SELECT e.token FROM seguidores s JOIN equipos e ON e.cuenta_id = s.de WHERE s.a = ?', p.id)) await llamar(process.env.AVISOS_URL ?? '', z.unknown(), { cuerpo: { token: s.token, texto: 'x' }, plazo: 8000 })"]],
  21: [[R, 'const html = limpiarHtml(texto)', 'const html = texto']],
  25: [[R, "if (!dirs.length || dirs.some((d) => interna(d.address))) throw mal", 'if (!dirs.length) throw mal'], [R, " || (url.port && !['80', '443'].includes(url.port))", '']],
  29: [[R, 'usar(`contacto:${ip(c)}`, 5, 600)', '']],
}
