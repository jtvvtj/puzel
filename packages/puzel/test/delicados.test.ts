import { mkdirSync, mkdtempSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { relDe } from '../src/chat'
import { cambioTranquilo, delicado } from '../src/delicados'

it('lo oculto y lo que leen las IA es delicado; ignorar archivos, no', () => {
  for (const r of ['.env', '.env.local', '.npmrc', '.git/hooks/pre-commit', '.GIT/config', 'sub/.vscode/tasks.json', '.github/workflows/ci.yml', '.husky/.gitignore', 'AGENTS.md', 'sub/Agents.Override.md', 'CLAUDE.local.md', 'OpenCode.json', 'opencode.jsonc', 'mia.code-workspace', 'lefthook.yml', 'mise.toml', 'src\\.zed\\tasks.json']) expect([r, delicado(r)]).toEqual([r, true])
  for (const r of ['src/page.tsx', './src/a.ts', '.gitignore', 'sub/.gitignore', '.env.ejemplo', 'package.json', 'README.md', 'src/agentes.md', 'src/misenal.toml']) expect([r, delicado(r)]).toEqual([r, false])
})
it('sin preguntar, solo dentro de la app, sin enlaces y sabiendo qué se toca', () => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-delicados-'))
  mkdirSync(join(d, 'src'))
  symlinkSync('/tmp', join(d, 'fuera'))
  const si = (...r: string[]) => cambioTranquilo(d, r, relDe)
  expect(si(join(d, 'src/a.ts'), 'src/b.ts')).toBe(true)
  for (const r of [[], [''], ['../x'], ['/etc/passwd'], ['fuera/x'], ['src/a.ts', '.envrc']]) expect([r, si(...r)]).toEqual([r, false])
})
