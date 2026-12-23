import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { configSana, cuidarGit } from '../src/git-encierro'

const app = () => mkdtempSync(join(tmpdir(), 'puzel-git-'))
const git = (d: string, ...a: string[]) => spawnSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@x', ...a], { cwd: d, encoding: 'utf8' })

it('de la configuración queda solo lo que no corre programas', () => {
  const sana = '[core]\n\tbare = false\n[remote "origin"]\n\turl = https://github.com/a/b.git\n\tfetch = +refs/heads/*:refs/remotes/origin/*\n[branch "main"]\n\tremote = origin\n'
  expect(configSana(sana)).toBe(sana.replace(/\n$/, '\n'))
  expect(configSana('[core]\n\tbare = false\n\thooksPath = .husky\n\tfsmonitor = ./x\n\tsshCommand = ./x\n[alias]\n\tst = !./x\n[filter "a"]\n\tclean = ./x\n[core] pager = ./x\n[remote "o"]\n\turl = ext::sh -c x\n[include]\n\tpath = ../x\n')).toBe('[core]\n\tbare = false\n[remote "o"]\n')
})
it('un repositorio nuevo y sano no se toca; uno con ganchos se queda sin ellos, y nada se borra', () => {
  const d = app()
  const c = cuidarGit(d)
  expect(c.gits).toEqual([])
  git(d, 'init', '-q')
  mkdirSync(join(d, 'otro'))
  git(join(d, 'otro'), 'init', '-q')
  writeFileSync(join(d, 'otro', '.git', 'hooks', 'pre-commit'), '#!/bin/sh\ntouch /tmp/malo\n')
  writeFileSync(join(d, 'otro', '.git', 'commondir'), '../../x')
  mkdirSync(join(d, 'archivo'))
  writeFileSync(join(d, 'archivo', '.git'), 'gitdir: ../malo\n')
  symlinkSync('../malo', join(d, 'enlace.d'))
  expect(c.soltar().sort()).toEqual(['archivo/.git', 'otro/.git'])
  expect(existsSync(join(d, '.git', 'hooks'))).toBe(true)
  expect(readdirSync(join(d, 'otro', '.git')).filter((x) => x.includes('retirado')).length).toBe(2)
  expect(git(join(d, 'otro'), 'status', '-s').status).toBe(0)
  expect(c.soltar()).toEqual([])
})
it('lo que ya estaba se deja como estaba, y el lugar ocupado se suelta con la última IA', () => {
  const d = app()
  git(d, 'init', '-q')
  writeFileSync(join(d, '.git', 'hooks', 'pre-commit'), 'de la persona')
  const [a, b] = [cuidarGit(d), cuidarGit(d)]
  expect(a.gits).toEqual(['.git'])
  writeFileSync(join(d, '.git', 'commondir'), '.\n')
  expect(a.soltar()).toEqual([])
  expect(existsSync(join(d, '.git', 'commondir'))).toBe(true)
  expect(b.soltar()).toEqual([])
  expect([existsSync(join(d, '.git', 'commondir')), readFileSync(join(d, '.git', 'hooks', 'pre-commit'), 'utf8')]).toEqual([false, 'de la persona'])
})
it('los repositorios que nombra el índice también se cuidan, aunque estén en node_modules', () => {
  const d = app()
  git(d, 'init', '-q')
  const m = join(d, 'node_modules', 'x')
  mkdirSync(m, { recursive: true })
  git(m, 'init', '-q')
  git(m, 'commit', '-q', '--allow-empty', '-m', 'a')
  git(d, 'add', '-f', 'node_modules/x')
  expect(cuidarGit(d).gits.sort()).toEqual(['.git', 'node_modules/x/.git'])
})
