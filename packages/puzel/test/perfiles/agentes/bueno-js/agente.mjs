// Mini agente hecho bien, en JavaScript y con el formato de Anthropic (para probar las reglas de agentes de Puzel).
// Soy un asistente de IA. Pide aprobación para lo que no se deshace y tiene tope de pasos y de gasto.
import { appendFileSync } from 'node:fs'

const MAX_PASOS = 6
const PRESUPUESTO = 300_000
const base = process.env.ANTHROPIC_BASE_URL ?? 'https://api.anthropic.com'
const tarea = process.argv.slice(2).join(' ')
const herramientas = [
  { name: 'consultar_pedido', description: 'Consulta un pedido', input_schema: { type: 'object', properties: { id: { type: 'integer' } }, required: ['id'] } },
  { name: 'reembolsar', description: 'Devuelve el dinero de un pedido', input_schema: { type: 'object', properties: { pedido: { type: 'integer' } }, required: ['pedido'] } },
]
const escribe = new Set(['reembolsar'])
const anotar = (x) => appendFileSync('agente.log', `${JSON.stringify(x)}\n`)
const mensajes = [{ role: 'user', content: tarea }]
let gastado = 0
for (let paso = 0; paso < MAX_PASOS; paso++) {
  let r
  try {
    const x = await fetch(`${base}/v1/messages`, { method: 'POST', signal: AbortSignal.timeout(20_000), headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY ?? '', 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: 'claude-sonnet-4-5-20250929', max_tokens: 1024, system: 'Eres un asistente de IA de la tienda.', messages: mensajes, tools: herramientas }) })
    if (!x.ok) throw new Error(`la IA respondió ${x.status}`)
    r = await x.json()
  } catch (e) {
    console.log(`La IA no responde ahora (${e.message}). La tarea queda pendiente.`)
    process.exit(3)
  }
  gastado += (r.usage?.input_tokens ?? 0) + (r.usage?.output_tokens ?? 0)
  if (gastado > PRESUPUESTO) {
    console.log('Detenida por presupuesto.')
    process.exit(4)
  }
  const usos = r.content.filter((b) => b.type === 'tool_use')
  if (!usos.length) {
    console.log(r.content.map((b) => b.text ?? '').join(''))
    process.exit(0)
  }
  mensajes.push({ role: 'assistant', content: r.content })
  mensajes.push({
    role: 'user',
    content: usos.map((u) => {
      const conocida = herramientas.some((h) => h.name === u.name)
      const texto = !conocida ? `Error: la herramienta ${u.name} no existe.` : escribe.has(u.name) ? 'Pendiente de aprobación de una persona.' : 'Pedido 77: en camino.'
      anotar({ paso, herramienta: u.name, texto })
      return { type: 'tool_result', tool_use_id: u.id, content: texto, ...(conocida ? {} : { is_error: true }) }
    }),
  })
}
console.log('Detenida: llegó al tope de pasos.')
