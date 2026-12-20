/** Una terminal dibujada: xterm con la tarjeta gráfica, unida a la que vive en el programa. Va por fuera de React. */
import { FitAddon } from '@xterm/addon-fit'
import { SearchAddon } from '@xterm/addon-search'
import { Unicode11Addon } from '@xterm/addon-unicode11'
import { WebLinksAddon } from '@xterm/addon-web-links'
import { WebglAddon } from '@xterm/addon-webgl'
import { Terminal } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import { alSerDe, pe } from './conexion'

const TEMA = {
  background: '#0c0d0e', foreground: '#d5d9db', cursor: '#62b4d8', cursorAccent: '#0c0d0e', selectionBackground: '#3994bc66',
  black: '#1c1d1f', red: '#f0857c', green: '#7fcf9b', yellow: '#e8be74', blue: '#62b4d8', magenta: '#c9a2e8', cyan: '#7fc6e6', white: '#d5d9db',
  brightBlack: '#85898c', brightRed: '#ff9e95', brightGreen: '#9be0b3', brightYellow: '#f5d391', brightBlue: '#8fcdec', brightMagenta: '#ddbcf5', brightCyan: '#a6d5e9', brightWhite: '#ffffff',
}
export const letra = { tamano: 14 }
/** Teclas que son de Puzel y no de la terminal. */
let deLaVentana: (e: KeyboardEvent) => boolean = () => false
export const alTeclear = (f: typeof deLaVentana) => (deLaVentana = f)

export class Vista {
  readonly caja = document.createElement('div')
  readonly term: Terminal
  readonly busca = new SearchAddon()
  private ajusta = new FitAddon()
  private suelta: (() => void) | null = null
  private mira = new ResizeObserver(() => this.calza())
  private abierta = false
  id: string | null = null
  constructor() {
    this.caja.className = 'size-full'
    this.term = new Terminal({ allowProposedApi: true, theme: TEMA, fontFamily: '"JetBrains Mono Variable", "Cascadia Mono", Consolas, monospace', fontSize: letra.tamano, lineHeight: 1.25, cursorBlink: true, cursorStyle: 'bar', cursorWidth: 2, scrollback: 10_000, ...(pe().windows ? { windowsPty: { backend: 'conpty' as const, buildNumber: pe().windows } } : {}), smoothScrollDuration: 0, macOptionIsMeta: true, minimumContrastRatio: 4.5, rescaleOverlappingGlyphs: true })
    for (const a of [this.ajusta, this.busca, new WebLinksAddon((_, u) => pe().abrirEnlace(u)), new Unicode11Addon()]) this.term.loadAddon(a)
    this.term.unicode.activeVersion = '11'
    this.term.onData((d) => this.id && pe().enviar({ t: 'escribir', id: this.id, d }))
    this.term.onBinary((d) => this.id && pe().enviar({ t: 'escribir', id: this.id, d }))
    this.term.attachCustomKeyEventHandler((e) => this.tecla(e))
    this.caja.addEventListener('contextmenu', (e) => {
      e.preventDefault()
      // como en Windows: con algo marcado copia, sin nada pega
      if (this.term.hasSelection()) this.copia()
      else void this.pega()
    })
  }
  private copia() {
    pe().copiar(this.term.getSelection())
    this.term.clearSelection()
  }
  private async pega() {
    const t = await pe().pegar()
    if (t) this.term.paste(t)
  }
  private tecla(e: KeyboardEvent): boolean {
    if (deLaVentana(e)) return false
    if (e.type !== 'keydown') return true
    const k = e.key.toLowerCase()
    if (e.ctrlKey && k === 'c' && (e.shiftKey || this.term.hasSelection())) return this.copia(), e.preventDefault(), false
    if ((e.ctrlKey && k === 'v') || (e.shiftKey && k === 'insert')) return e.preventDefault(), void this.pega(), false
    // Mayús + Enter: renglón nuevo sin enviar (Claude Code y OpenCode lo entienden así)
    if (k === 'enter' && e.shiftKey && this.id) return pe().enviar({ t: 'escribir', id: this.id, d: '\x1b\r' }), e.preventDefault(), false
    return true
  }
  /** La pone dentro de un elemento. La primera vez la dibuja. */
  monta(en: HTMLElement) {
    en.append(this.caja)
    if (!this.abierta) {
      this.abierta = true
      this.term.open(this.caja)
      try {
        const g = new WebglAddon()
        g.onContextLoss(() => g.dispose())
        this.term.loadAddon(g)
      } catch {
        // sin tarjeta gráfica se dibuja igual, más lento
      }
    }
    this.mira.observe(this.caja)
    this.calza()
  }
  medida() {
    const d = this.ajusta.proposeDimensions()
    return { cols: Math.max(20, d?.cols || 100), filas: Math.max(5, d?.rows || 28) }
  }
  /** Esperando en la bodega no manda su tamaño: cada cambio de tamaño hace que Windows repinte todo. */
  private puesta = () => !!this.caja.closest('[data-hueco]')
  private calza() {
    if ((this.id && !this.puesta()) || !this.caja.isConnected || this.caja.clientWidth < 40 || this.caja.clientHeight < 30) return
    const { cols, filas } = this.medida()
    if (cols === this.term.cols && filas === this.term.rows) return
    this.term.resize(cols, filas)
    if (this.id) pe().enviar({ t: 'tamano', id: this.id, cols, filas })
  }
  /** Se une a una terminal que ya vive: primero lo que tenía en pantalla, después lo que va saliendo. */
  une(id: string) {
    this.id = id
    this.suelta?.()
    this.suelta = alSerDe(id, (m) => {
      if (m.t === 'foto') {
        this.term.reset()
        this.term.resize(m.cols, m.filas)
        this.term.write(m.d, () => this.calza())
      } else if (m.t === 'datos') this.term.write(m.d, () => pe().enviar({ t: 'leido', id, n: m.d.length }))
    })
    pe().enviar({ t: 'ver', id, ...(this.puesta() ? this.medida() : { cols: 0, filas: 0 }) })
  }
  agranda(n: number) {
    this.term.options.fontSize = n
    this.calza()
  }
  tira() {
    if (this.id) pe().enviar({ t: 'dejar', id: this.id })
    this.suelta?.()
    this.mira.disconnect()
    this.caja.remove()
    this.term.dispose()
  }
}
/** Una siempre dibujada y a la espera, para que abrir no tenga que esperar a la tarjeta gráfica. */
let lista: Vista | null = null
const bodega = () => document.getElementById('terminales-bodega') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'terminales-bodega', style: 'position:fixed;left:-3000px;top:0;width:800px;height:440px;visibility:hidden', ariaHidden: 'true' }))
export function preparar() {
  if (lista) return
  lista = new Vista()
  lista.monta(bodega())
}
export function tomar(): Vista {
  const v = lista ?? new Vista()
  lista = null
  setTimeout(preparar, 600)
  return v
}
