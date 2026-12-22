import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { countLoc, parseClaudeStream, totalTokens } from '../src/metrics'
import { markdown, median, summarize } from '../src/report'
import { claudeArgs, type RunRecord } from '../src/run'
import { TASKS } from '../src/tasks'

describe('tareas', () => {
  it('ids únicos, todos los tipos y cada tarea con al menos una prueba que no sea solo compilar', () => {
    expect(new Set(TASKS.map((t) => t.id)).size).toBe(TASKS.length)
    expect(new Set(TASKS.map((t) => t.kind))).toEqual(new Set(['nueva-app', 'funcionalidad', 'micro', 'control', 'herramienta']))
    for (const t of TASKS) expect(t.checks.some((c) => c.kind !== 'build')).toBe(true)
  })
  it('los pedidos no mencionan Puzel (el agente base no debe saber de ellos)', () => {
    for (const t of TASKS) expect(t.prompt).not.toMatch(/tgh|puzel/i)
  })
})

describe('métricas', () => {
  it('lee el stream de Claude Code: herramientas y uso final', () => {
    const out = [
      JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write' }, { type: 'tool_use', name: 'mcp__puzel__puzel_add' }] } }),
      'basura',
      JSON.stringify({ type: 'result', subtype: 'success', is_error: false, num_turns: 7, duration_ms: 1000, total_cost_usd: 0.42, usage: { input_tokens: 10, output_tokens: 20, cache_creation_input_tokens: 30, cache_read_input_tokens: 40 }, result: 'listo' }),
    ].join('\n')
    const s = parseClaudeStream(out)
    expect(s.toolCalls).toEqual({ Write: 1, mcp__puzel__puzel_add: 1 })
    expect(totalTokens(s.usage)).toBe(100)
    expect(s.isError).toBe(false)
    expect(parseClaudeStream('').isError).toBe(true)
  })
  it('arma el paso a paso: un turno por mensaje, con sus tokens, acciones y el peso de los resultados', () => {
    const usage = { input_tokens: 5, cache_creation_input_tokens: 100, cache_read_input_tokens: 2000, output_tokens: 50 }
    const out = [
      JSON.stringify({ type: 'assistant', message: { id: 'm1', usage, content: [{ type: 'tool_use', id: 't1', name: 'mcp__puzel__puzel_plan', input: { request: 'landing', dir: '/x', add: true } }] } }),
      JSON.stringify({ type: 'assistant', message: { id: 'm1', usage, content: [{ type: 'tool_use', id: 't2', name: 'Bash', input: { command: 'npm install' } }] } }),
      JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't1', content: 'x'.repeat(400) }] } }),
      JSON.stringify({ type: 'assistant', message: { id: 'm2', usage: { ...usage, output_tokens: 900 }, content: [{ type: 'tool_use', id: 't3', name: 'Write', input: { file_path: '/dev/shm/puzel-bench-saas-puzel-abc/src/App.tsx', content: 'y'.repeat(800) } }] } }),
    ].join('\n')
    const steps = parseClaudeStream(out).steps!
    expect(steps).toHaveLength(2)
    expect(steps[0]).toMatchObject({ actions: ['puzel_plan {"request":"landing","add":true}', 'Bash: npm install'], cacheRead: 2000, fresh: 105, output: 50, resultTokens: 100 })
    expect(steps[1]!.actions).toEqual(['Write src/App.tsx (~200 tok)'])
    expect(steps[1]!.output).toBe(900)
  })
  it('separa líneas instaladas por Puzel de las escritas', () => {
    const d = mkdtempSync(join(tmpdir(), 'bench-loc-'))
    mkdirSync(join(d, 'src/components/shadcn/button'), { recursive: true })
    writeFileSync(join(d, 'src/components/shadcn/button/button.tsx'), 'a\nb\nc')
    writeFileSync(join(d, 'src/App.tsx'), 'x\ny')
    writeFileSync(join(d, 'puzel.json'), JSON.stringify({ pieces: ['shadcn/button'] }))
    expect(countLoc(d)).toEqual({ total: 5, installed: 3, written: 2 })
    rmSync(d, { recursive: true, force: true })
  })
})

describe('runner y reporte', () => {
  it('base sin MCP ni instrucciones; puzel con sus herramientas e instrucciones', () => {
    const t = TASKS[0]!
    const base = claudeArgs(t, 'base', 'sonnet', '/tmp/x.json', false)
    const pz = claudeArgs(t, 'puzel', 'sonnet', '/tmp/x.json', false)
    expect(base).toContain('--strict-mcp-config')
    expect(base).not.toContain('--append-system-prompt')
    expect(base.join(' ')).not.toContain('mcp__puzel')
    expect(pz).toContain('--append-system-prompt')
    expect(pz.join(' ')).toContain('mcp__puzel__puzel_add')
  })
  it('ahorro solo con corridas que pasaron', () => {
    const rec = (mode: 'base' | 'puzel', tokens: number, passed = true) => ({ task: 'saas', kind: 'nueva-app', mode, tokens, passed, stats: { costUsd: tokens / 1e6, turns: 10 }, loc: { written: 100, installed: 0 } }) as unknown as RunRecord
    const rows = summarize([rec('base', 1000), rec('base', 3000), rec('puzel', 500), rec('puzel', 99, false)])
    expect(rows[0]!.base!.tokens).toBe(2000)
    expect(rows[0]!.puzel!.tokens).toBe(500)
    expect(rows[0]!.tokenSaving).toBeCloseTo(0.75)
    expect(markdown(rows)).toContain('−75 %')
    expect(median([3, 1, 2])).toBe(2)
  })
})

describe('OpenCode', () => {
  it('lee los eventos de `opencode run --format json` (tokens, costo, turnos, herramientas y mensaje final)', async () => {
    const { readFileSync } = await import('node:fs')
    const { parseOpencodeJson } = await import('../src/metrics')
    const s = parseOpencodeJson(readFileSync(new URL('./fixtures/opencode-eventos.jsonl', import.meta.url), 'utf8'))
    expect(s.turns).toBe(3)
    expect(s.toolCalls).toEqual({ write: 1, bash: 1 })
    expect(s.usage.input).toBeGreaterThan(16_000)
    expect(s.usage.cacheRead).toBeGreaterThan(16_000)
    expect(s.costUsd).toBeGreaterThan(0)
    expect(s.isError).toBe(false)
    expect(s.final).toContain('hola')
    expect(s.steps![0]!.actions[0]).toMatch(/^Write .*hola\.txt/)
  })
  it('las herramientas de Puzel por MCP quedan con el mismo nombre que en Claude Code', async () => {
    const { parseOpencodeJson } = await import('../src/metrics')
    const ev = (o: object) => JSON.stringify(o)
    const out = [
      ev({ type: 'step_start', timestamp: 1, part: {} }),
      ev({ type: 'tool_use', timestamp: 2, part: { tool: 'puzel_puzel_plan', state: { input: { request: 'landing', dir: '/x' }, output: 'ok' } } }),
      ev({ type: 'step_finish', timestamp: 3, part: { tokens: { input: 10, output: 5, reasoning: 1, cache: { read: 0, write: 0 } }, cost: 0 } }),
    ].join('\n')
    const s = parseOpencodeJson(out)
    expect(s.toolCalls).toEqual({ mcp__puzel__puzel_plan: 1 })
    expect(s.steps![0]!.actions[0]).toBe('puzel_plan {"request":"landing"}')
    expect(s.usage.output).toBe(6)
  })
})

describe('comprobaciones nuevas', () => {
  it('file: algún archivo (también en carpetas ocultas) contiene todo lo pedido; final: el mensaje del agente', async () => {
    const { acceptance, finalChecks } = await import('../src/accept')
    const d = mkdtempSync(join(tmpdir(), 'bench-checks-'))
    mkdirSync(join(d, '.puzel', 'activar'), { recursive: true })
    writeFileSync(join(d, 'package.json'), '{}')
    // una guía por servicio: los textos pedidos están repartidos en dos archivos
    writeFileSync(join(d, '.puzel', 'activar', 'svc-redis.md'), 'Abre Upstash y copia REDIS_URL.')
    writeFileSync(join(d, '.puzel', 'activar', 'svc-email.md'), 'Crea la clave RESEND_API_KEY.')
    writeFileSync(join(d, 'BASE.md'), 'Partí de https://github.com/a/b (MIT).')
    const ok = await acceptance(d, [
      { kind: 'file', name: 'pasos', path: '\\.md$', patterns: ['Redis|Upstash', 'RESEND_API_KEY'] },
      { kind: 'file', name: 'base', path: '^BASE\\.md$', patterns: ['github\\.com/', 'MIT|Apache|BSD'] },
      { kind: 'file', name: 'no está', path: '^NADA\\.md$', patterns: ['x'] },
      { kind: 'file', name: 'falta texto', path: '^BASE\\.md$', patterns: ['GPL'] },
    ], 4999)
    expect(ok.map((r) => [r.name, r.ok])).toEqual([['pasos', true], ['base', true], ['no está', false], ['falta texto', false]])
    // sin build ni páginas no instala dependencias
    expect(existsSync(join(d, 'node_modules'))).toBe(false)
    const fin = finalChecks([{ kind: 'final', name: 'falta', patterns: ['carrito', 'checkout|pago'] }, { kind: 'build' }], 'Le falta el Carrito y el pago.')
    expect(fin).toEqual([{ name: 'falta', ok: true, detail: undefined }])
    expect(finalChecks([{ kind: 'final', name: 'falta', patterns: ['carrito', 'checkout'] }], 'Le falta el carrito.')[0]!.ok).toBe(false)
    rmSync(d, { recursive: true, force: true })
  })
})

describe('etapas', () => {
  it('migra un corridas.csv viejo agregando etapa y versión (filas previas = etapa 1)', async () => {
    const { migrateCsv } = await import('../src/run')
    const old = 'fecha,tarea,modo\n2026,a,base\n2026,b,puzel\n'
    expect(migrateCsv(old, 'abc')).toBe('fecha,tarea,modo,etapa,version\n2026,a,base,1,abc\n2026,b,puzel,1,abc\n')
    // ya migrado: no cambia
    expect(migrateCsv(migrateCsv(old, 'abc'), 'abc')).toBe(migrateCsv(old, 'abc'))
  })
})

describe('medición (etapa 3 → 4)', () => {
  it('el mensaje final es el último turno con texto, entero (no los últimos 1.500 caracteres)', async () => {
    const { parseOpencodeJson } = await import('../src/metrics')
    const { finalChecks } = await import('../src/accept')
    const ev = (o: object) => JSON.stringify(o)
    const largo = 'Precios en USD/mes para tres escalas.\n' + 'fila de la tabla | $10 | $20\n'.repeat(120)
    const out = [
      ev({ type: 'step_start', timestamp: 1, part: {} }),
      ev({ type: 'text', timestamp: 2, part: { text: 'Primero reviso la carpeta.' } }),
      ev({ type: 'step_finish', timestamp: 3, part: { tokens: { input: 1, output: 1 } } }),
      ev({ type: 'step_start', timestamp: 4, part: {} }),
      ev({ type: 'text', timestamp: 5, part: { text: largo } }),
      ev({ type: 'text', timestamp: 6, part: { text: 'Opción 1: Render.' } }),
      ev({ type: 'step_finish', timestamp: 7, part: { tokens: { input: 1, output: 1 } } }),
    ].join('\n')
    const s = parseOpencodeJson(out)
    expect(s.final.length).toBeGreaterThan(1500)
    expect(s.final).toMatch(/^Precios en USD/)
    expect(s.final).toContain('Opción 1: Render.')
    expect(s.final).not.toContain('Primero reviso')
    const [c] = finalChecks([{ kind: 'final', name: 'hosting y precio', patterns: ['Render|Vercel', 'US\\$|USD'] }], s.final)
    expect(c!.ok).toBe(true)
  })

  it('piezas usadas: cuenta el código fuera de src/ (Expo: app/) y no el de las piezas copiadas', async () => {
    const { piecesUsed } = await import('../src/run')
    const d = mkdtempSync(join(tmpdir(), 'bench-piezas-'))
    writeFileSync(join(d, 'puzel.json'), JSON.stringify({ pieces: ['puzel-mobile/profile', 'puzel-mobile/settings'] }))
    mkdirSync(join(d, 'app'), { recursive: true })
    writeFileSync(join(d, 'app', 'perfil.tsx'), `import { Profile } from '../components/puzel-mobile/profile/profile'\nexport default () => <Profile name="Ana" />\n`)
    // una dependencia arrastrada (con cabecera Origen:) que importa otra pieza no cuenta como uso del agente
    mkdirSync(join(d, 'components', 'puzel-mobile', 'kit'), { recursive: true })
    writeFileSync(join(d, 'components', 'puzel-mobile', 'kit', 'kit.tsx'), `/*\n * Origen: Puzel Mobile — Kit · Puzel\n */\nimport '../settings/settings'\nexport const x = 'components/puzel-mobile/settings/'\n`)
    mkdirSync(join(d, 'node_modules', 'x'), { recursive: true })
    writeFileSync(join(d, 'node_modules', 'x', 'i.js'), `require('components/puzel-mobile/settings/settings')`)
    expect(piecesUsed(d)).toEqual({ encajadas: ['puzel-mobile/profile', 'puzel-mobile/settings'], usadas: ['puzel-mobile/profile'] })
    rmSync(d, { recursive: true, force: true })
  })

  it('marca las corridas que salieron de la carpeta del proyecto', async () => {
    const { salioDeCarpeta } = await import('../src/metrics')
    expect(salioDeCarpeta([{ actions: ['Bash: ls -la', 'Read src/App.tsx', 'puzel_plan {"request":"x"}'] }])).toBe(false)
    expect(salioDeCarpeta([{ actions: ['Read /dev/shm/puzel-etapas-1000/etapa-3/packages/puzel/src/plan.ts'] }])).toBe(true)
    expect(salioDeCarpeta([{ actions: ['Bash: grep -n enlaces /home/ana/tgh/packages/bench/src/tasks.ts'] }])).toBe(true)
    expect(salioDeCarpeta([{ actions: ['Bash: cat /dev/shm/bench-tmp/puzel-bench-cfg-epHLJD/config/opencode/opencode.json'] }])).toBe(true)
    expect(salioDeCarpeta(undefined)).toBe(false)
  })

  it('la guardia no se cuenta a sí misma como runner activo', async () => {
    const { runnersActivos } = await import('../src/guardia')
    expect(runnersActivos()).not.toContain(process.pid)
  })
})

describe('pruebas que rechazaban arreglos válidos (etapa 4)', () => {
  const tarea = (id: string) => TASKS.find((t) => t.id === id)!
  const filePatterns = (id: string, name: string) =>
    (tarea(id).checks.find((c) => c.kind === 'file' && c.name === name) as { patterns: string[] }).patterns
  const calza = (patterns: string[], texto: string) => patterns.every((p) => new RegExp(p, 'i').test(texto))
  const fixture = readFileSync(join(__dirname, '..', 'fixtures', 'app-con-huecos', 'src', 'components', 'Galeria.tsx'), 'utf8')

  it('galería: quitar el listener (grilla CSS) cuenta como arreglo; dejarlo sin limpiar, no', () => {
    const p = filePatterns('huecos', 'galería corregida')
    expect(calza(p, fixture)).toBe(false)
    expect(calza(p, fixture.replace('<img key={src} src={src}', '<img key={src} src={src} alt="Foto"'))).toBe(false)
    const sinListener = `export function Galeria({ fotos }: { fotos: string[] }) {
  return <div className="grid sm:grid-cols-2">{fotos.map((src, i) => <img key={src} src={src} alt={\`Foto \${i + 1}\`} />)}</div>
}`
    expect(calza(p, sinListener)).toBe(true)
    const conLimpieza = `useEffect(() => { window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
<img alt="x" />`
    expect(calza(p, conLimpieza)).toBe(true)
  })

  it('publicar: AWS u otro proveedor conocido y precios como «$34/mes» cuentan', () => {
    const p = (tarea('publicar').checks.find((c) => c.kind === 'final') as { patterns: string[] }).patterns
    expect(calza(p, 'Recomendación: Elastic Beanstalk + RDS. Prototipo: ~$34/mes; con 25.000 visitas ~$41/mes')).toBe(true)
    expect(calza(p, 'Recomiendo AWS (Lambda + RDS): ~US$ 7,33/mes')).toBe(true)
    expect(calza(p, 'Render: US$7 al mes')).toBe(true)
    expect(calza(p, 'Recomiendo Render, es barato')).toBe(false)
    expect(calza(p, 'Cuesta $34 al mes en algún lado')).toBe(false)
  })
})
