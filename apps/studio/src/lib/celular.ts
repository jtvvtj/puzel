/** Lo que el motor cuenta del canal de Telegram (packages/puzel/src/celular). La clave del bot nunca llega aquí. */
export interface PedidoCelular { n: number; que: 'mensaje' | 'detener' | 'deshacer' | 'archivo'; app: string; nombre: string; conv: string; texto: string }
export interface Celular {
  bot: { nombre: string; usuario: string } | null
  encendido: boolean
  persona: { nombre: string; usuario: string; desde: string } | null
  estado: 'sin_bot' | 'apagado' | 'sin_persona' | 'conectando' | 'escuchando' | 'red' | 'clave' | 'otro' | 'otra_copia' | 'disco'
  /** `vence` en segundos */
  codigo: { texto: string; vence: number; fallos: number } | null
  ultimo: string | null
  pedido: PedidoCelular | null
  trabajando: boolean
}
/** Abrir en el chat de «Archivos» la conversación que se lleva desde el celular. */
export const EVENTO_VER_CHAT = 'puzel-ver-chat'
export const claveChat = (app: string) => `puzel-chat-${app}`
export function dejarChatALaVista(app: string, conv: string) {
  try {
    localStorage.setItem(claveChat(app), conv)
    const k = 'puzel-ia-panel:archivos'
    const x = JSON.parse(localStorage.getItem(k) ?? 'null') as { ancho?: number } | null
    localStorage.setItem(k, JSON.stringify({ abierto: true, ancho: typeof x?.ancho === 'number' ? x.ancho : 400 }))
  } catch {}
  window.dispatchEvent(new CustomEvent(EVENTO_VER_CHAT, { detail: { app, conv } }))
}
