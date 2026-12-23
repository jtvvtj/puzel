/** Lo que se dicen la ventana (xterm) y el proceso que tiene las terminales (apps/escritorio/src/terminales.ts). */
export type Que = 'claude' | 'opencode' | 'codex' | 'vacia' | 'seguir' | 'windows'
export interface EstadoT {
  id: string
  /** lo que está corriendo ahora; '' = esperando un comando */
  programa: '' | 'claude' | 'opencode' | 'codex' | 'otro'
  titulo: string
  /** símbolo que manda el propio programa en su título (Claude Code); '' si no manda */
  simbolo: string
  trabajando: boolean
  /** terminó mientras nadie la miraba */
  aviso: boolean
  carpeta: string
}
export type AlProceso =
  /** libre: la IA ve todo el computador en vez de solo la app */
  | { t: 'abrir'; pide: number; que: Que; libre?: boolean; carpeta?: string; cols: number; filas: number; conversacion?: string }
  | { t: 'ver'; id: string; cols: number; filas: number }
  | { t: 'dejar'; id: string }
  | { t: 'escribir'; id: string; d: string }
  | { t: 'tamano'; id: string; cols: number; filas: number }
  | { t: 'leido'; id: string; n: number }
  | { t: 'cerrar'; id: string }
  | { t: 'lista' }
  /** con qué app se trabaja: la terminal que espera parte en su carpeta */
  | { t: 'carpeta'; id: string | null }
export type DelProceso =
  | { t: 'abierta'; pide: number; id: string }
  | { t: 'fallo'; pide: number; error: string }
  /** todo lo que tenía en pantalla, para dibujarla igual en otra ventana */
  | { t: 'foto'; id: string; d: string; cols: number; filas: number }
  | { t: 'datos'; id: string; d: string }
  | { t: 'estados'; lista: EstadoT[] }
  | { t: 'fin'; id: string; codigo: number }

export interface Escritorio {
  /** versión de Windows (0 en otros): xterm la usa para acomodar el texto igual que el sistema */
  windows: number
  enviar: (m: AlProceso) => void
  alRecibir: (f: (m: DelProceso) => void) => () => void
  /** esconder = seguir trabajando sin ventana; salir = detener todo */
  ventana: (que: 'minimizar' | 'agrandar' | 'cerrar' | 'esconder' | 'salir') => void
  /** lo que está trabajando ahora: si hay algo, cerrar pregunta antes */
  ocupado: (que: string[]) => void
  /** true: el computador no se duerme solo. Se suelta con false, y también si la página se va */
  despierto: (si: boolean) => void
  alCerrar: (f: (que: string[]) => void) => () => void
  /** aviso del sistema, solo si Puzel no está a la vista */
  avisar: (t: string) => void
  zoom: (k: number) => void
  abrirCarpeta: () => void
  /** buscar: dice si hay una versión nueva. poner: la baja, la comprueba, abre su instalador y cierra Puzel. */
  actualizar: (que: 'buscar' | 'poner') => Promise<{ nueva: string | null } | null>
  /** muestra una letra o un ícono en la app abierta, sin cambiarla. Devuelve qué botón se usó de ejemplo. */
  pintar: (x: { letra: { nombre: string; datos: string } | null; icono: string | null }) => Promise<string>
  sacar: (ids: string[], donde: { x: number; y: number; w: number; h: number }) => void
  devolver: (ids: string[]) => void
  alDevolver: (f: (ids: string[]) => void) => () => void
  copiar: (t: string) => void
  pegar: () => Promise<string>
  abrirEnlace: (u: string) => void
  /** el selector de carpetas de Windows; null si no eligió */
  elegirCarpeta: () => Promise<string | null>
  /** la ruta de una carpeta arrastrada a la ventana, como la ve Linux; null si no se puede */
  rutaArrastrada: (f: File) => string | null
}
declare global {
  interface Window {
    puzelEscritorio?: Escritorio
  }
}
