import { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { delimiter, join } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { Chats } from '../../src/chat'
import * as D from '../../src/mis-reglas/datos'
import { Taller } from '../../src/taller'
import { carpeta, ponerApp } from './app'

const tmp = carpeta('ia')
const raiz = join(tmp, 'apps')
const PATH = process.env.PATH
const registro = join(tmp, 'args.log')
const bin = join(tmp, 'bin')
mkdirSync(bin)
// Claude Code de mentira: anota con qué se abrió y contesta
writeFileSync(join(bin, 'claude'), `#!/usr/bin/env node
require('node:fs').appendFileSync(${JSON.stringify(registro)}, JSON.stringify(process.argv.slice(2)) + '\\n')
if (!process.argv.includes('stream-json')) process.exit(0)
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n')
require('node:readline').createInterface({ input: process.stdin }).on('line', (l) => {
  if (JSON.parse(l).type !== 'user') return
  out({ type: 'system', subtype: 'init', session_id: 'ses-1' })
  out({ type: 'result', subtype: 'success', total_cost_usd: 0.01 })
})
`)
writeFileSync(join(bin, 'opencode'), `#!/usr/bin/env node
require('node:fs').appendFileSync(${JSON.stringify(registro)}, JSON.stringify([process.env.OPENCODE_CONFIG_CONTENT ?? '']) + '\\n')
`)
for (const f of ['claude', 'opencode']) chmodSync(join(bin, f), 0o755)
process.env.PATH = `${bin}${delimiter}${PATH}`
process.env.PUZEL_SIN_ENCIERRO = '1'
afterAll(() => {
  process.env.PATH = PATH
  delete process.env.PUZEL_SIN_ENCIERRO
  rmSync(tmp, { recursive: true, force: true })
})
const abiertos = () => readFileSync(registro, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as string[])
const sistema = (a: string[]) => a[a.indexOf('--append-system-prompt') + 1]!

it('el chat recibe las reglas, y si cambian se abre de nuevo siguiendo la misma conversación', async () => {
  const d = ponerApp(raiz, 'una')
  mkdirSync(join(d, 'src'))
  const c = new Chats(new Taller(raiz), {})
  const conv = c.nueva('una', { agente: 'claude', modelo: c.programas().find((p) => p.agente === 'claude')!.modelo }) as { id: string }
  const decir = async (n: number) => {
    await c.enviar('una', conv.id, { texto: 'hola' })
    for (let i = 0; i < 100 && c.ver('una', conv.id).eventos.filter((e) => e.tipo === 'fin').length < n; i++) await new Promise((ok) => setTimeout(ok, 50))
  }
  try {
    await decir(1)
    const q = D.quienEs(raiz, 'una')
    const antes = sistema(abiertos()[0]!)
    // cómo responder y el menú de Puzel; de reglas, todavía nada
    expect(antes).toMatch(/^Responde en el idioma.*por qué\.\n\nConversas dentro de Puzel.*resuélvelo aquí\.$/)
    await decir(2)
    expect(abiertos()).toHaveLength(1)
    D.crear(raiz, q, { texto: 'todo en pesos', modo: 'ia', alcance: 'siempre' })
    await decir(3)
    const [, dos] = abiertos()
    expect(sistema(dos!)).toBe(`${antes}\n\n${D.misReglasPara(raiz, 'una')}`)
    expect(dos!.slice(-2)).toEqual(['--resume', 'ses-1'])
  } finally {
    c.cerrar()
  }
}, 30_000)
it('puzel open en una app: también; en otra carpeta, como siempre', () => {
  const correr = (agente: string, dir: string) => {
    rmSync(registro, { force: true })
    const r = spawnSync(process.execPath, [join(import.meta.dirname, '..', '..', 'bin', 'puzel.mjs'), 'open', agente, '--dir', dir], { env: { ...process.env, PUZEL_TALLER: raiz, OPENCODE_CONFIG_CONTENT: '' }, encoding: 'utf8', timeout: 60_000 })
    expect([r.status, r.stderr]).toEqual([0, ''])
    return abiertos().at(-1)!
  }
  expect(sistema(correr('claude', join(raiz, 'una')))).toContain('«todo en pesos»')
  const { instructions } = JSON.parse(correr('opencode', join(raiz, 'una'))[0]!) as { instructions: string[] }
  expect(readFileSync(instructions[0]!, 'utf8')).toContain('«todo en pesos»')
  const otra = join(tmp, 'otra')
  mkdirSync(otra)
  expect(correr('claude', otra)).not.toContain('--append-system-prompt')
}, 60_000)
