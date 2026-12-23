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
export class CorreoLeido {
  private apps = new Set<string>()
  /** dirección de cada app que se está mostrando → qué app es */
  private vistas = new Map<string, string>()
  get hay() {
    return this.apps.size > 0
  }
  olvida() {
    this.apps.clear()
    this.vistas.clear()
  }
  /** Mira lo que el motor le contesta a la pantalla: qué apps están marcadas y en qué dirección se muestra cada una. */
  aprende(json: string) {
    if (!json.includes('"leidas":[') && !json.includes('"vista":{')) return
    let x: unknown
    try {
      x = JSON.parse(json)
    } catch {
      return
    }
    const ver = (o: unknown, hondo: number) => {
      if (!o || typeof o !== 'object' || hondo > 3) return
      const { id, vista } = o as { id?: unknown; vista?: { url?: unknown } | null }
      if (typeof id === 'string' && vista && typeof vista.url === 'string') this.vistas.set(origen(vista.url), id)
      for (const v of Object.values(o)) ver(v, hondo + 1)
    }
    ver(x, 0)
    const leidas = (x as { leidas?: unknown } | null)?.leidas
    if (Array.isArray(leidas)) this.apps = new Set(leidas.map((y) => (typeof y === 'string' ? y : String((y as { app?: unknown } | null)?.app))))
  }
  /** ¿Este pedido a internet sale de la vista de una app marcada? Si no se sabe de quién es, sí. */
  frena(marco: Marco | null | undefined): boolean {
    if (!this.hay) return false
    if (!marco) return true
    for (let m: Marco | null | undefined = marco; m; m = m.parent) {
      const o = origen(m.url)
      if (!/^http:\/\/127\.0\.0\.1:/.test(o)) continue
      const app = this.vistas.get(o)
      if (app === undefined || this.apps.has(app)) return true
    }
    return false
  }
}
