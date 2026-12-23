/**
 * Las apps donde la IA ya leyó el correo de la persona. Lo que la IA escribe en una de ellas se ve enseguida en la vista
 * previa, que corre en el computador de la persona: sin este freno, una foto «https://sitio/?datos» se cargaría sola.
 * Por eso su vista no carga nada de internet, y un enlace no se abre afuera sin mostrar antes la dirección entera.
 * Sin módulos de Node ni de Electron, para poder probarlo.
 */
export interface Marco { url: string; parent?: Marco | null }
const origen = (u: string) => {
  try {
    return new URL(u.replace(/^blob:/, '')).origin
  } catch {
    return ''
  }
}
const servidor = (u: string) => {
  try {
    return new URL(u).hostname.toLowerCase().replace(/\.$/, '')
  } catch {
    return ''
  }
}
export class CorreoLeido {
  /** null: todavía no se sabe (recién partió, o el motor se apagó). Se cuida como si todas estuvieran marcadas */
  private apps: Set<string> | null = null
  /** dirección de cada app que se está mostrando → qué app es */
  private vistas = new Map<string, string>()
  /** servidores a los que de verdad se les pidió algo permitido, desde que cambió lo marcado */
  private pedidos = new Set<string>()
  get hay() {
    return !this.apps || this.apps.size > 0
  }
  olvida() {
    this.apps = null
    this.vistas.clear()
    this.pedidos.clear()
  }
  /** Mira lo que el motor le contesta a la pantalla: qué apps están marcadas y en qué dirección se muestra cada una. true: hay una marca nueva. */
  aprende(json: string): boolean {
    if (!json.includes('"leidas":[') && !json.includes('"vista":{')) return false
    let x: unknown
    try {
      x = JSON.parse(json)
    } catch {
      return false
    }
    const ver = (o: unknown, hondo: number) => {
      if (!o || typeof o !== 'object' || hondo > 3) return
      const { id, vista } = o as { id?: unknown; vista?: { url?: unknown } | null }
      if (typeof id === 'string' && vista && typeof vista.url === 'string') this.vistas.set(origen(vista.url), id)
      for (const v of Object.values(o)) ver(v, hondo + 1)
    }
    ver(x, 0)
    const leidas = (x as { leidas?: unknown } | null)?.leidas
    if (!Array.isArray(leidas)) return false
    const antes = this.apps
    const ahora = new Set(leidas.map((y) => (typeof y === 'string' ? y : String((y as { app?: unknown } | null)?.app))))
    this.apps = ahora
    const nueva = [...ahora].some((a) => !antes?.has(a))
    if (nueva) this.pedidos.clear()
    return nueva
  }
  /** Un pedido que se dejó pasar: su servidor queda permitido en el proxy. */
  permite(url: string) {
    if (this.hay) this.pedidos.add(servidor(url))
  }
  /**
   * Lo que contesta el proxy por cada servidor, antes de buscar su nombre. Una página se puede adelantar a conectar (o
   * una conexión salir por otro lado) sin que ningún pedido pase por `frena`: con una app marcada, solo se llega a donde
   * un pedido permitido ya iba.
   */
  salida(nombre: string): 'libre' | 'si' | 'no' {
    return !this.hay ? 'libre' : nombre && this.pedidos.has(nombre) ? 'si' : 'no'
  }
  /** ¿Este pedido a internet sale de la vista de una app marcada? Si no se sabe de quién es, sí. */
  frena(marco: Marco | null | undefined): boolean {
    if (!this.hay) return false
    if (!marco) return true
    for (let m: Marco | null | undefined = marco; m; m = m.parent) {
      const o = origen(m.url)
      if (!/^http:\/\/127\.0\.0\.1:/.test(o)) continue
      const app = this.vistas.get(o)
      if (app === undefined || !this.apps || this.apps.has(app)) return true
    }
    return false
  }
}
