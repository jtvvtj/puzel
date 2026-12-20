/** Qué programa corre en una terminal y si está trabajando, por lo que manda a la pantalla. Sin dependencias: se prueba solo. */
import type { EstadoT } from '../../studio/src/escritorio/protocolo'

const PROGRAMA: [RegExp, EstadoT['programa']][] = [[/^claude(\.exe|\.cmd)?$/, 'claude'], [/^opencode(\.exe|\.cmd)?$/, 'opencode'], [/^codex(\.exe|\.cmd)?$/, 'codex']]
/** «FOO=1 sudo npx claude --resume» → claude */
/** La palabra que importa de un comando: en «sudo apt update», apt. */
export const palabraDe = (comando: string) => {
  const ps = comando.trim().split(/\s+/).filter((p) => !/^\w+=/.test(p) && !/^(sudo|npx|bunx|exec|command|env|time|nohup)$/.test(p) && !p.startsWith('-'))
  return ps[0]?.replace(/^["']|["']$/g, '').split(/[\\/]/).pop() ?? ''
}
export function programaDe(comando: string): EstadoT['programa'] {
  const b = palabraDe(comando)
  // for, while… es la propia terminal trabajando
  if (/^(for|while|until|if|case|function|\{|\(|\[\[?|\.|source|cd|export|alias|set)$/.test(b)) return ''
  return PROGRAMA.find(([re]) => re.test(b))?.[1] ?? (b ? 'otro' : '')
}
/** Separa el símbolo que algunos programas ponen delante de su título: «✳ Reseñas con estrellas». */
export function partirTitulo(t: string): { simbolo: string; titulo: string } {
  const m = /^([^\p{L}\p{N}\s~/\\([{"'«.$-]{1,2}\uFE0F?)\s+(\S.*)$/u.exec(t.trim())
  return m ? { simbolo: m[1]!, titulo: m[2]!.trim() } : { simbolo: '', titulo: t.trim() }
}
/** Claude Code deja ✳ cuando espera, y otro símbolo (que gira) mientras trabaja. */
export const gira = (simbolo: string) => simbolo !== '' && !/^[✳✱✻*●○]/u.test(simbolo)
const NOMBRE = { '': 'Terminal', claude: 'Claude Code', opencode: 'OpenCode', codex: 'Codex', otro: '' } as const

export class Seguidor {
  e: EstadoT
  private comando = ''
  constructor(id: string, carpeta: string) {
    this.e = { id, programa: '', titulo: 'Terminal', simbolo: '', trabajando: false, aviso: false, carpeta }
  }
  /** Devuelve true si cambió algo que se ve. */
  private pon(x: Partial<EstadoT>): boolean {
    const antes = JSON.stringify(this.e)
    Object.assign(this.e, x)
    return JSON.stringify(this.e) !== antes
  }
  empieza(comando: string): boolean {
    this.comando = comando
    const programa = programaDe(comando)
    return this.pon({ programa, simbolo: '', titulo: NOMBRE[programa] || palabraDe(comando).slice(0, 40), trabajando: false, aviso: false })
  }
  /** Volvió el cursor de la terminal: ya no corre nada. */
  termina(visto: boolean): boolean {
    const habia = this.e.programa !== ''
    this.comando = ''
    return this.pon({ programa: '', simbolo: '', titulo: 'Terminal', trabajando: false, aviso: this.e.aviso || (habia && !visto) })
  }
  tituloNuevo(t: string, visto: boolean): boolean {
    let p = this.e.programa
    // en una terminal de Windows no hay marcas: se reconoce por el título
    if (!this.comando && /claude code|^[✳✱✻]\s/iu.test(t)) p = 'claude'
    else if (!this.comando && /^(OC \| |OpenCode$)/.test(t)) p = 'opencode'
    if (p !== 'claude' && p !== 'opencode') return false
    const { simbolo, titulo } = partirTitulo(t)
    const nombre = p === 'opencode' ? titulo.replace(/^OC \| /, '') : titulo
    const trabajando = p === 'claude' && gira(simbolo)
    return this.pon({ programa: p, simbolo: p === 'claude' ? simbolo : '', titulo: nombre.slice(0, 80) || NOMBRE[p], trabajando, aviso: this.e.aviso || (this.e.trabajando && !trabajando && !visto) })
  }
  mirada(): boolean {
    return this.pon({ aviso: false })
  }
}
