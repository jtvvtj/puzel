// Abre Claude Code y OpenCode encerrados en una app y prueba que no ven otros archivos. Sin gastar: no le pide nada a la IA.
//   node prueba/encierro.mjs <carpeta Puzel> <app> [claude|opencode]
import headless from '@xterm/headless'
import { spawn, spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { join } from 'node:path'
const [raiz, app, solo] = process.argv.slice(2)
const puzel = join(import.meta.dirname, '../../../packages/puzel/bin/puzel.mjs')
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
let mal = 0
for (const ag of solo ? [solo] : ['claude', 'opencode']) {
  const t = new headless.Terminal({ cols: 120, rows: 36, allowProposedApi: true })
  const ti = performance.now()
  const h = spawn('script', ['-qfec', `stty cols 120 rows 36; exec '${process.execPath}' '${puzel}' dentro ${ag} --dir '${join(raiz, app)}'`, '/dev/null'], { env: { ...process.env, PUZEL_TALLER: raiz, TERM: 'xterm-256color' } })
  const p = { write: (d) => h.stdin.write(d), kill: () => h.kill('SIGKILL') }
  h.stdout.on('data', (d) => t.write(d)); t.onData((d) => p.write(d)); t.onTitleChange((x) => (t.titulo = x))
  let fin = false; h.on('exit', () => (fin = true))
  const ver = () => Array.from({ length: 36 }, (_, i) => t.buffer.active.getLine(t.buffer.active.viewportY + i)?.translateToString(true) ?? '').join('\n')
  for (let i = 0; i < 80 && !fin && !/\? for shortcuts|shift\+tab|Ask anything|❯/.test(ver()); i++) await espera(250)
  console.log(`== ${ag}: ${Math.round(performance.now() - ti)} ms, título: ${t.titulo}\n${ver().replace(/\n{3,}/g, '\n\n')}`)
  // en Claude Code el «!» hace contestar a la IA (gasta de la cuenta): ahí solo se prueba que abre. El encierro es el mismo
  if (!fin && ag === 'opencode') {
    await espera(1500)
    p.write('!'); await espera(400)
    p.write(`ls ${homedir()} /mnt/c 2>&1 | head -5; echo VEO=$(ls -A ${homedir()} 2>/dev/null | grep -c bashrc); ls package.json`); await espera(600); p.write('\r'); await espera(5000)
    const v = ver(); console.log(v.replace(/\n{3,}/g, '\n\n'))
    const bien = /VEO=0/.test(v) && /package\.json\s*$/m.test(v)
    console.log(ag, bien ? 'ENCERRADO: no ve tu carpeta' : 'MAL'); mal += !bien
  }
  p.kill(); await espera(1500)
  const quedan = spawnSync('pgrep', ['-f', `encierro-agente.sh ${join(raiz, app)} `], { encoding: 'utf8' }).stdout.trim()
  console.log(quedan ? `MAL: quedó encendido ${quedan}` : 'no queda nada encendido'); mal += !!quedan
}
process.exit(mal)
