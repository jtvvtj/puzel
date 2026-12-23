/**
 * Qué modelos se pueden elegir. Los de OpenCode salen de `opencode models` (los gratis y los del plan OpenCode Go); si eso
 * falla, queda la lista fija de siempre. Los de Claude Code son alias que siempre apuntan al último de cada familia.
 * Seguridad: solo se acepta un modelo que esté en esta lista; nunca se le pasa al programa un nombre cualquiera.
 */
import { execFile } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { t as tr } from './idioma'

export interface Modelo { id: string; titulo: string }

/** Probados con las reglas: van primero, y el primero es el que queda elegido si la persona no cambia nada. */
const PROBADOS = ['muse-ember-1.1', 'hy4-flash']
export const OPENCODE_FIJOS: string[] = [...PROBADOS.map((m) => `opencode/${m}-free`), ...PROBADOS.map((m) => `opencode-go/${m}`)]
export const CLAUDE: Modelo[] = [
  { id: 'haiku', get titulo() { return tr('motor-barrido.modelo.cuenta', { nombre: 'Haiku' }) } },
  { id: 'sonnet', get titulo() { return tr('motor-barrido.modelo.cuenta', { nombre: 'Sonnet' }) } },
  { id: 'opus', get titulo() { return tr('motor-barrido.modelo.cuenta', { nombre: 'Opus' }) } },
]

/** Solo dos formas: los gratis de OpenCode y los del plan Go. Letras, números, punto y guion: nada más. */
const VALIDO = /^(?:opencode\/[a-z0-9][a-z0-9.-]{0,60}-free|opencode-go\/[a-z0-9][a-z0-9.-]{0,60})$/

const MARCAS: Record<string, string> = { deepseek: 'DeepSeek', glm: 'GLM', gpt: 'GPT', mimo: 'MiMo', minimax: 'MiniMax', subq: 'SubQ', longcat: 'LongCat', grok: 'Grok', claude: 'Claude', vl: 'VL', gemini: 'Gemini', qwen: 'Qwen' }
/** «opencode-go/deepseek-v4.1-flash» → «DeepSeek V4.1 Flash» */
export function nombreBonito(id: string): string {
  const m = (id.split('/').pop() ?? id).replace(/-free$/, '')
    // «claude-haiku-5-5» es la 5.5
    .replace(/-(\d{1,2})-(\d{1,2})(?=-|$)/, '-$1.$2')
  return m
    .split('-')
    .map((p) => {
      const [, letras = '', resto = ''] = /^([a-z]*)(.*)$/.exec(p) ?? []
      if (MARCAS[letras]) return MARCAS[letras] + resto
      if (/^[a-z]\d/.test(p)) return p.toUpperCase()
      return p.charAt(0).toUpperCase() + p.slice(1)
    })
    .join(' ')
}
export const tituloDe = (id: string) => tr(id.endsWith('-free') ? 'motor-barrido.modelo.gratis' : 'motor-barrido.modelo.plan', { nombre: nombreBonito(id) })

/** De lo que imprime `opencode models`: solo los ids válidos, gratis primero, los probados antes que el resto. */
export function deLaLista(texto: string): string[] {
  const todos = [...new Set(texto.replace(/\x1b\[[0-9;]*m/g, '').split(/\r?\n/).map((l) => l.trim()).filter((l) => VALIDO.test(l)))]
  // el mismo modelo gratis aparece en los dos: basta uno, para no mostrar dos nombres iguales
  const ids = todos.filter((id) => !(id.startsWith('opencode-go/') && id.endsWith('-free') && todos.includes(id.replace('opencode-go/', 'opencode/'))))
  const orden = (id: string) => {
    const nombre = id.split('/')[1]!.replace(/-free$/, '')
    const p = PROBADOS.indexOf(nombre)
    return [id.endsWith('-free') ? 0 : 1, p < 0 ? PROBADOS.length : p] as const
  }
  return ids.sort((a, b) => {
    const [ga, pa] = orden(a)
    const [gb, pb] = orden(b)
    return ga - gb || pa - pb || a.localeCompare(b)
  })
}

/** Corre `opencode models` sin shell, desde una carpeta vacía propia que después se borra. */
export function listarOpencode(comando = 'opencode', env?: Record<string, string>, tiempo = 20_000): Promise<string[]> {
  return new Promise((ok, no) => {
    const vacia = mkdtempSync(join(tmpdir(), 'puzel-modelos-'))
    execFile(comando, ['models'], { timeout: tiempo, maxBuffer: 1e6, cwd: vacia, ...(env ? { env } : {}) }, (e, t) => {
      rmSync(vacia, { recursive: true, force: true })
      const ids = e ? [] : deLaLista(String(t))
      if (!ids.length) return no(e ?? new Error('OpenCode no dio modelos'))
      ok(ids)
    })
  })
}

/** La lista se recuerda unos minutos; al vencer se pide de nuevo en segundo plano y mientras tanto se usa la anterior. */
const VIGENCIA = 5 * 60_000
const recuerdo = { ids: null as string[] | null, cuando: 0, pidiendo: false }
export function modelosOpencode(env?: () => Record<string, string>): Modelo[] {
  const vencida = Date.now() - recuerdo.cuando > VIGENCIA
  // en las pruebas automáticas hay un opencode de mentira en el PATH: no se le pide la lista a escondidas
  if (vencida && !recuerdo.pidiendo && !process.env.VITEST) void refrescar('opencode', env?.())
  return (recuerdo.ids ?? OPENCODE_FIJOS).map((id) => ({ id, titulo: tituloDe(id) }))
}
/** Pide la lista ya. Si falla, queda la última buena (o la fija). */
export async function refrescar(comando = 'opencode', env?: Record<string, string>): Promise<void> {
  recuerdo.pidiendo = true
  try {
    recuerdo.ids = await listarOpencode(comando, env)
  } catch {
    // se queda la que había
  } finally {
    recuerdo.cuando = Date.now()
    recuerdo.pidiendo = false
  }
}
/** Solo para las pruebas: vuelve a la lista fija. */
export function olvidarLista() {
  Object.assign(recuerdo, { ids: null, cuando: 0, pidiendo: false })
}
