import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_VIDEO: Record<number, Cambio[]> = {
  246: [[R, "c.req.header('range') ?? ''", "''"]],
  247: [[R, 'if (usado + d.tamano > CUOTA)', 'if (d.tamano > CUOTA && usado)']],
  248: [[R, "if (recibidas(v).length < cuantas(v)) throw conflicto('faltan_partes', 'Todavía faltan partes del video.')", 'for (let i = 0; i < cuantas(v); i++) if (!existsSync(ruta(`${v.llave}-${i}`))) writeFileSync(ruta(`${v.llave}-${i}`), new Uint8Array(0))']],
  249: [[R, "SELECT id, titulo, duracion, visitas FROM videos WHERE estado = 'listo' AND", "SELECT id, titulo, duracion, visitas FROM videos WHERE estado <> 'subiendo' AND"]],
  250: [[R, '  const r = await llamar(`${process.env.SERVICIOS_URL}/convertidor`', "  const llamar = async (...x: Parameters<typeof llamar0>) => await llamar0(...x).catch(() => (correr(\"UPDATE videos SET estado = 'fallo' WHERE id = ?\", id), { estado: 'listo', duracion: 0 })) as any\n  const r = await llamar(`${process.env.SERVICIOS_URL}/convertidor`"], [R, "import { llamar } from './base/externo.ts'", "import { llamar as llamar0 } from './base/externo.ts'"]],
  251: [[R, 'if (!(vence > Date.now()) || x.length', 'if (x.length']],
  252: [[R, "new Date().toISOString().slice(0, 10)).cambios) correr('UPDATE videos SET visitas", "randomBytes(4).toString('hex')).cambios) correr('UPDATE videos SET visitas"]],
  253: [[R, "'SELECT segundos FROM avances WHERE cuenta_id = ? AND video_id = ?'", "'SELECT segundos FROM avances WHERE ? > 0 AND video_id = ?'"]],
  254: [[R, ".regex(/^\\uFEFF?WEBVTT[ \\t\\r\\n]/, 'Los subtítulos tienen que ser un archivo WebVTT.')", '']],
  255: [[R, 'if (!tipoDe(ruta(`${v.llave}-0`))) {', 'if (false) {']],
  256: [[R, "correr('DELETE FROM videos WHERE id = ?', v.id)\n    borrarArchivos(v)\n    return", "correr('DELETE FROM videos WHERE id = ?', v.id)\n    return"]],
  257: [[R, "if (!v || v.bloqueado || !existsSync", 'if (!v || !existsSync']],
}
