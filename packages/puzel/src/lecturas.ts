/**
 * Qué conversaciones leyeron algo de una cuenta de Google. Sus condiciones para herramientas de IA
 * (workspace.google.com/terms/ai-tools) piden no quedarse con los datos cuando la persona la desconecta, y lo leído queda
 * en la conversación guardada. Al desconectar se ofrece borrarlas: decide la persona, Puzel no borra nada solo.
 *
 * Se anota en <raíz>/.puzel/servicios/lecturas.json antes de entregar lo leído. Solo quién leyó, nunca qué.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { conversacionDe } from './abiertas'
import { AGENTS, type AgentName } from './open'
import { carpetaSegura, escribirSeguro } from './servicios-cuentas'

export interface Lectura {
  /** el id de la cuenta y su dirección */
  cuenta: string
  apodo: string
  app: string
  conv: string
  agente: AgentName
}
const archivo = (raiz: string) => join(raiz, '.puzel', 'servicios', 'lecturas.json')
const ID = /^[a-z0-9][a-z0-9-]{0,60}$/
function lecturas(raiz: string): Lectura[] {
  const f = archivo(raiz)
  if (!existsSync(f)) return []
  const x: unknown = JSON.parse(readFileSync(f, 'utf8'))
  if (!Array.isArray(x)) throw new Error('lecturas')
  return (x as Lectura[]).filter((l) => l && typeof l.cuenta === 'string' && ID.test(String(l.app)) && /^[\w-]{1,80}$/.test(String(l.conv)) && AGENTS.includes(l.agente))
}
const guardar = (raiz: string, l: Lectura[]) => (carpetaSegura(join(raiz, '.puzel', 'servicios')), escribirSeguro(archivo(raiz), JSON.stringify(l)))
/** Si no se puede anotar, falla: quien llama no entrega lo leído. */
export function anotarLectura(raiz: string, l: Lectura): void {
  const todas = lecturas(raiz)
  if (todas.some((y) => y.cuenta === l.cuenta && y.app === l.app && y.conv === l.conv && y.agente === l.agente)) return
  guardar(raiz, [...todas, l])
}
export interface PorBorrar { cuenta: string; apodo: string; apps: string[]; chats: number }
/** Lo que queda de cuentas que ya no están. `conectadas`: los ids y las direcciones de las que sí. Lo que ya se borró por otro lado no cuenta. */
export function porBorrar(raiz: string, conectadas: string[]): PorBorrar[] {
  const r = new Map<string, PorBorrar>()
  let todas: Lectura[] = []
  try {
    todas = lecturas(raiz)
  } catch {}
  for (const l of todas) {
    const chat = existsSync(join(raiz, '.puzel', 'chats', l.app, `${l.conv}.json`))
    if (conectadas.includes(l.cuenta) || conectadas.includes(l.apodo) || (!chat && !existsSync(conversacionDe(raiz, l.app, l.agente)))) continue
    const p = r.get(l.cuenta) ?? { cuenta: l.cuenta, apodo: l.apodo, apps: [], chats: 0 }
    if (!p.apps.includes(l.app)) p.apps.push(l.app)
    if (chat) p.chats++
    r.set(l.cuenta, p)
  }
  return [...r.values()]
}
export interface Borrador {
  /** deja quieta la app, o falla si no se puede */
  preparar: (app: string) => Promise<void>
  /** falla si algo se abrió en ella */
  quieta: (app: string) => void
  /** sus chats y lo que guardó cada asistente ahí */
  borrar: (app: string, convs: string[], agentes: AgentName[]) => void
}
/**
 * Borra lo de una cuenta que ya no está conectada. Si en una de sus apps hay algo abierto no se borra en ninguna, y queda
 * anotado para intentarlo de nuevo.
 */
export async function borrarLoLeido(raiz: string, cuenta: string, b: Borrador): Promise<void> {
  const apps = () => [...new Set(lecturas(raiz).filter((l) => l.cuenta === cuenta).map((l) => l.app))]
  for (const app of apps()) await b.preparar(app)
  // desde aquí todo va seguido. Se mira otra vez: algo se pudo abrir mientras se cerraba lo demás
  const todas = apps()
  todas.forEach((app) => b.quieta(app))
  for (const app of todas) {
    const suyas = lecturas(raiz).filter((l) => l.app === app && l.cuenta === cuenta)
    b.borrar(app, [...new Set(suyas.map((l) => l.conv))], [...new Set(suyas.map((l) => l.agente))])
    guardar(raiz, lecturas(raiz).filter((l) => !(l.app === app && l.cuenta === cuenta)))
  }
}
