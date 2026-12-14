import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { agentFixArgs, agentFixEnv, fit, safeFile, fitPrompt, parseTsc, type TsError } from '../src/fit'
import { launchArgs, prepareProject } from '../src/open'

const dirs: string[] = []
function project(files: Record<string, string>) {
  const d = mkdtempSync(join(tmpdir(), 'puzel-fit-'))
  dirs.push(d)
  writeFileSync(join(d, 'package.json'), JSON.stringify({ dependencies: { react: '^19.0.0' }, devDependencies: { typescript: '^5.9.0', vite: '^8.0.0' } }))
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(join(d, p, '..'), { recursive: true })
    writeFileSync(join(d, p), c)
  }
  return d
}
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

const err = (file: string, line: number, code: string, message: string): TsError => ({ file, line, col: 1, code, message })

describe('fit', () => {
  it('lee la salida de tsc', () => {
    const out = "src/a.tsx(3,10): error TS2307: Cannot find module '@/lib/utils' or its corresponding type declarations.\nother line"
    expect(parseTsc(out, '/p')).toEqual([err('src/a.tsx', 3, 'TS2307', "Cannot find module '@/lib/utils' or its corresponding type declarations.")].map((e) => ({ ...e, col: 10 })))
  })

  it('escalón 0: alias @/ sin configurar → imports relativos, y paquetes faltantes → comando de instalación (0 tokens)', () => {
    const d = project({ 'src/components/x/y/y.tsx': 'import { cn } from "@/lib/utils"\nimport { motion } from "motion/react"\nexport const Y = () => cn()\n', 'src/lib/utils.ts': 'export const cn = () => ""\n' })
    let calls = 0
    const r = fit(d, {
      typecheck: () => (calls++ === 0 ? [err('src/components/x/y/y.tsx', 1, 'TS2307', "Cannot find module '@/lib/utils'"), err('src/components/x/y/y.tsx', 2, 'TS2307', "Cannot find module 'motion/react'")] : [err('src/components/x/y/y.tsx', 2, 'TS2307', "Cannot find module 'motion/react'")]),
      runAgent: () => {
        throw new Error('no debería llamar al modelo')
      },
    })
    expect(readFileSync(join(d, 'src/components/x/y/y.tsx'), 'utf8')).toContain('from "../../../lib/utils"')
    expect(r.install).toBe('npm install motion')
    expect(r.steps.map((s) => s.level)).toEqual([0])
    expect(r.errorsAfter).toBe(1)
  })

  it('escalones 1 y 2: barato primero, fuerte solo si sigue fallando; el modelo solo ve el fragmento', () => {
    const body = Array.from({ length: 40 }, (_, i) => `const l${i} = ${i}`).join('\n')
    const d = project({ 'src/a.tsx': body })
    const prompts: { model?: string; prompt: string }[] = []
    let round = 0
    const r = fit(d, {
      agent: 'claude',
      models: { cheap: 'haiku', strong: 'sonnet' },
      typecheck: () => (round++ < 2 ? [err('src/a.tsx', 20, 'TS2322', "Type 'string' is not assignable to type 'number'.")] : []),
      runAgent: (_a, _d, prompt, model) => (prompts.push({ model, prompt }), true),
    })
    expect(prompts.map((p) => p.model)).toEqual(['haiku', 'sonnet'])
    expect(prompts[0]!.prompt).toContain('const l19 = 19')
    expect(prompts[0]!.prompt).not.toContain('const l0 = 0') // fuera del fragmento
    expect(r.errorsAfter).toBe(0)
    expect(r.steps.map((s) => s.level)).toEqual([0, 1, 2])
  })

  it('solo rutas simples dentro del proyecto llegan al permiso de edición', () => {
    const d = project({ 'src/a.tsx': 'x' })
    expect(safeFile(d, 'src/a.tsx')).toBe(true)
    expect(safeFile(d, '../x.ts')).toBe(false)
    expect(safeFile(d, '/etc/passwd')).toBe(false)
    expect(safeFile(d, 'src/a.tsx),Bash(*')).toBe(false)
    expect(safeFile(d, 'src/no-existe.ts')).toBe(false)
  })
  it('sin agente se queda en el escalón 0', () => {
    const d = project({ 'src/a.tsx': 'x' })
    const r = fit(d, { typecheck: () => [err('src/a.tsx', 1, 'TS2304', "Cannot find name 'x'.")], runAgent: () => true })
    expect(r.steps.map((s) => s.level)).toEqual([0])
    expect(fitPrompt(d, 'src/a.tsx', [err('src/a.tsx', 1, 'TS2304', 'x')])).toContain('Edita únicamente ese archivo')
  })

  it('argumentos no interactivos por agente', () => {
    expect(agentFixArgs('claude', 'p', 'haiku', 'src/a.tsx')).toEqual(['-p', 'p', '--setting-sources', 'user', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}', '--allowedTools', 'Read,Edit(./src/a.tsx)', '--disallowedTools', 'Bash,WebFetch,WebSearch', '--model', 'haiku'])
    expect(agentFixArgs('opencode', 'p', 'a/b')).toEqual(['run', '-m', 'a/b', 'p'])
    expect(agentFixArgs('codex', 'p')).toEqual(['exec', '--sandbox', 'workspace-write', '-c', 'approval_policy="never"', '-c', 'sandbox_workspace_write.network_access=false', 'p'])
    // un modelo de puzel.json con opciones disfrazadas no pasa
    expect(agentFixArgs('claude', 'p', '--dangerously-skip-permissions')).not.toContain('--dangerously-skip-permissions')
    expect(JSON.parse(agentFixEnv('opencode').OPENCODE_CONFIG_CONTENT!).permission.bash).toBe('deny')
    expect(agentFixEnv('opencode').OPENCODE_DISABLE_PROJECT_CONFIG).toBe('1')
  })
})

describe('open', () => {
  it('prepara cada agente sin pisar la configuración del usuario', () => {
    const d = project({ '.mcp.json': JSON.stringify({ mcpServers: { otro: { command: 'x' } } }), 'AGENTS.md': '# Mi proyecto\n' })
    const mcp = ['node', '/p/bin/puzel.mjs', 'mcp']
    expect(prepareProject(d, 'claude', mcp)).toEqual(['.mcp.json', '.claude/agents/puzel.md'])
    expect(Object.keys(JSON.parse(readFileSync(join(d, '.mcp.json'), 'utf8')).mcpServers)).toEqual(['otro', 'puzel'])
    prepareProject(d, 'opencode', mcp)
    expect(JSON.parse(readFileSync(join(d, 'opencode.json'), 'utf8')).mcp.puzel.command).toEqual(mcp)
    prepareProject(d, 'codex', mcp)
    prepareProject(d, 'codex', mcp) // idempotente
    const agents = readFileSync(join(d, 'AGENTS.md'), 'utf8')
    expect(agents.startsWith('# Mi proyecto')).toBe(true)
    expect(agents.match(/puzel:start/g)).toHaveLength(1)
    expect(prepareProject(d, 'claude', mcp)).toEqual([])
  })
  it('lanza cada agente con Puzel', () => {
    expect(launchArgs('claude', '/p', ['node', 'b', 'mcp'], 'sonnet')).toEqual(['--agent', 'puzel', '--model', 'sonnet'])
    expect(launchArgs('opencode', '/p', ['node', 'b', 'mcp'])).toEqual(['/p', '--agent', 'puzel'])
    expect(launchArgs('codex', '/p', ['node', 'b', 'mcp'])).toEqual(['-c', 'mcp_servers.puzel.command="node"', '-c', 'mcp_servers.puzel.args=["b","mcp"]'])
  })
})
