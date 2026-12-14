/**
 * CLI de Puzel: lo mismo que el servidor MCP, para usar a mano o desde clientes sin MCP.
 *
 *   puzel scan [dir]
 *   puzel plan "<pedido>" [--dir d]
 *   puzel find "<búsqueda>" [--dir d] [--category c] [--limit n]
 *   puzel show <id>
 *   puzel add <id...> [--dir d] [--dry-run] [--allow-restricted]
 *   puzel base "<pedido>" [--dir d]
 *   puzel credits [--dir d] [--print]   regenera CREDITS.md (o lo muestra)
 *   puzel mcp [--http puerto --root carpeta [--allow-host host-del-túnel]]
 *   puzel agents [--out carpeta]       escribe agente/config para Claude Code, OpenCode, AGENTS.md y ChatGPT
 *   puzel build-index                   regenera el índice desde el registry
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { agentFiles } from './agent'
import { Puzel } from './index'

const argv = process.argv.slice(2)
const [cmd, ...rest] = argv
const flag = (k: string) => {
  const i = rest.indexOf(`--${k}`)
  return i >= 0 ? (rest[i + 1] && !rest[i + 1]!.startsWith('--') ? rest[i + 1]! : 'true') : undefined
}
const positional = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1]!.startsWith('--') && !['--dry-run', '--allow-restricted', '--print'].includes(rest[i - 1]!)))

const USAGE = `puzel — arma tu app con piezas de la biblioteca de tgh

  puzel scan [dir]                     huella del proyecto
  puzel plan "<pedido>" [--dir d]      ve la app como un puzzle y propone piezas
  puzel find "<búsqueda>" [--dir d]    busca piezas (--category, --limit)
  puzel show <id>                      ficha de una pieza
  puzel add <id...> [--dir d]          encaja piezas (--dry-run, --allow-restricted)
  puzel base "<pedido>"                apps del catálogo para partir
  puzel credits [--dir d] [--print]    regenera CREDITS.md con autor, licencia y enlace de cada pieza
  puzel mcp [--http 8787 --root dir]   servidor MCP (stdio por defecto; --allow-host para un túnel)
  puzel agents [--out dir]             agente y config para Claude Code, OpenCode, AGENTS.md y ChatGPT
  puzel build-index                    regenera el índice`

async function main() {
  if (!cmd || cmd === 'help' || cmd === '--help') return console.log(USAGE)
  if (cmd === 'build-index') return void (await import('../scripts/build-index'))
  if (cmd === 'mcp') {
    const { serveHttp, serveStdio } = await import('./mcp')
    const http = flag('http')
    if (!http) return void (await serveStdio())
    const root = flag('root')
    if (!root) throw new Error('En modo HTTP indica --root <carpeta>: Puzel solo escribirá dentro de ella.')
    const allow = rest.flatMap((a, i) => (rest[i - 1] === '--allow-host' ? [a] : []))
    return void (await serveHttp(Number(http === 'true' ? 8787 : http), root, { allowHosts: allow }))
  }
  if (cmd === 'agents') {
    const out = resolve(flag('out') ?? '.')
    const bin = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'puzel.mjs')
    const files = agentFiles(['node', bin, 'mcp'])
    for (const [p, c] of Object.entries(files)) {
      mkdirSync(dirname(join(out, p)), { recursive: true })
      writeFileSync(join(out, p), c)
    }
    return console.log(`Escribí ${Object.keys(files).length} archivos en ${out}:\n  ${Object.keys(files).join('\n  ')}`)
  }
  const pz = new Puzel()
  const dir = flag('dir')
  switch (cmd) {
    case 'scan':
      return console.log(pz.scanText(positional[0] ?? dir ?? '.'))
    case 'plan':
      return console.log(pz.planText(positional.join(' '), dir ?? '.'))
    case 'find':
      return console.log(pz.findText(positional.join(' '), { dir: dir ?? '.', category: flag('category'), limit: flag('limit') ? Number(flag('limit')) : undefined, allowRestricted: !!flag('allow-restricted') }))
    case 'show':
      return console.log(pz.showText(positional[0] ?? ''))
    case 'base':
      return console.log(pz.baseText(positional.join(' '), dir))
    case 'credits':
      return console.log(pz.creditsText(dir ?? '.', { write: !flag('print') }))
    case 'add':
      return console.log(await pz.addText(positional, dir ?? '.', { write: !flag('dry-run'), allowRestricted: !!flag('allow-restricted') }))
    default:
      console.error(`Comando desconocido: ${cmd}\n\n${USAGE}`)
      process.exitCode = 2
  }
}

main().catch((e: unknown) => {
  console.error(`✖ ${e instanceof Error ? e.message : String(e)}`)
  process.exitCode = 1
})
