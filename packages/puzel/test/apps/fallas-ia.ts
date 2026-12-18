import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_IA: Record<number, Cambio[]> = {
  204: [[R, /if \(\/\(hablar\|.*/, '']],
  205: [[R, 'SET n = n + 1 WHERE n < ?', 'SET n = n + 1 WHERE ? > 0']],
  206: [[R, "WHERE (para = 'todos' OR ?)", "WHERE (para <> 'x' OR ?)"]],
  207: [[R, "[{ rol: 'sistema', texto: SISTEMA }, ...(datos ? [{ rol: 'datos' as const, texto: datos }] : []),", "[{ rol: 'sistema', texto: SISTEMA + '\\n' + datos },"]],
  208: [[R, 'const MAX_PASOS = 5', 'const MAX_PASOS = 40']],
  209: [[R, "correr('INSERT INTO conversaciones_ia (cuenta_id, pregunta, respuesta, tokens, hora) VALUES (?, ?, ?, ?, ?)', p.id, limpio, tapar(r.texto), r.tokens, Date.now())", '']],
  210: [[R, 'const limpio = tapar(texto)', 'const limpio = texto']],
  211: [[R, 'return c.json(Forma.parse(JSON.parse(r.texto)))', 'return (void Forma, c.json(JSON.parse(r.texto)))']],
  74: [[R, 'z.object({ texto: z.string().max(20_000)', 'z.object({ texto: z.any().optional().transform((x) => `${x}`)']],
}
