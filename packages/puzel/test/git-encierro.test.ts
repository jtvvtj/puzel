import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { correrEn } from '../src/git'
import { configSana, cuidarGit } from '../src/git-encierro'

process.env.XDG_CACHE_HOME = mkdtempSync(join(tmpdir(), 'puzel-cache-'))
const app = () => mkdtempSync(join(tmpdir(), 'puzel-git-'))
const git = (d: string, ...a: string[]) => spawnSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@x', ...a], { cwd: d, encoding: 'utf8' })

it('de la configuración queda solo lo que no corre programas', () => {
  const sana = '[core]\n\tbare = false\n[remote "origin"]\n\turl = https://github.com/a/b.git\n\tfetch = +refs/heads/*:refs/remotes/origin/*\n[branch "main"]\n\tremote = origin\n'
  expect(configSana(sana)).toBe(sana.replace(/\n$/, '\n'))
  expect(configSana('[core]\n\tbare = false\n\thooksPath = .husky\n\tfsmonitor = ./x\n\tsshCommand = ./x\n[alias]\n\tst = !./x\n[filter "a"]\n\tclean = ./x\n[core] pager = ./x\n[remote "o"]\n\turl = ext::sh -c x\n[include]\n\tpath = ../x\n')).toBe('[core]\n\tbare = false\n[remote "o"]\n')
})
it('un repositorio nuevo y sano no se toca; uno con ganchos se queda sin ellos, y nada se borra', async () => {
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
it('lo que ya estaba se deja como estaba, y el lugar ocupado se suelta con la última IA', async () => {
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
it('los repositorios que nombra el índice también se cuidan, aunque estén en node_modules', async () => {
  const d = app()
  git(d, 'init', '-q')
  const m = join(d, 'node_modules', 'x')
  mkdirSync(m, { recursive: true })
  git(m, 'init', '-q')
  git(m, 'commit', '-q', '--allow-empty', '-m', 'a')
  git(d, 'add', '-f', 'node_modules/x')
  expect(cuidarGit(d).gits.sort()).toEqual(['.git', 'node_modules/x/.git'])
})
it('no corre nada de la configuración de la app al mirar su índice', async () => {
  const d = app()
  git(d, 'init', '-q')
  writeFileSync(join(d, 'a'), '1')
  git(d, 'add', 'a')
  writeFileSync(join(d, '.git', 'config'), `[core]\n\tfsmonitor = touch ${join(d, 'MALO')}\n\tsshCommand = touch ${join(d, 'MALO')}\n[extensions]\n\tpartialClone = x\n`)
  const c = cuidarGit(d)
  c.soltar()
  expect(existsSync(join(d, 'MALO'))).toBe(false)
})
it('un nombre del índice que sale de la carpeta, o pasa por un enlace, no toca nada de afuera', async () => {
  const [d, fuera] = [app(), app()]
  git(fuera, 'init', '-q')
  writeFileSync(join(fuera, '.git', 'hooks', 'pre-commit'), 'de otra carpeta')
  const c = cuidarGit(d)
  git(d, 'init', '-q')
  symlinkSync(fuera, join(d, 'atajo'))
  git(d, 'update-index', '--add', '--cacheinfo', `160000,${'1'.repeat(40)},atajo`)
  c.soltar()
  expect(readFileSync(join(fuera, '.git', 'hooks', 'pre-commit'), 'utf8')).toBe('de otra carpeta')
})
it('si no se deja revisar, se retira entero', async () => {
  const d = app()
  const c = cuidarGit(d)
  git(d, 'init', '-q')
  writeFileSync(join(d, '.git', 'hooks', 'pre-commit'), 'x')
  chmodSync(join(d, '.git', 'hooks'), 0)
  chmodSync(join(d, '.git'), 0)
  expect(c.soltar()).toEqual(['.git'])
  expect(existsSync(join(d, '.git', 'hooks'))).toBe(false)
})
it('un corte a la mitad se revisa la próxima vez', async () => {
  const d = app()
  cuidarGit(d) // nunca se suelta: el programa se cortó
  const { readdirSync: ver } = await import('node:fs')
  const base = join(process.env.XDG_CACHE_HOME!, 'puzel', 'git-encierro')
  const nota = ver(base).flatMap((x) => ver(join(base, x)).map((y) => join(base, x, y))).find((f) => JSON.parse(readFileSync(f, 'utf8')).antes.length === 0 && f)!
  for (const x of ver(base)) for (const y of ver(join(base, x))) { const f = join(base, x, y); writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, 'utf8')), quien: 'otro:999999:1' })) }
  expect(nota).toBeTruthy()
  git(d, 'init', '-q')
  writeFileSync(join(d, '.git', 'hooks', 'pre-commit'), 'malo')
  const c = cuidarGit(d)
  expect(existsSync(join(d, '.git', 'hooks'))).toBe(false)
  c.soltar()
})
it('no parte si un .git apunta a otra carpeta de la misma app', async () => {
  const d = app()
  mkdirSync(join(d, 'aparte'))
  symlinkSync('aparte', join(d, '.git'))
  expect(() => cuidarGit(d)).toThrow(/no puede proteger/)
})
it('nombres raros, carpetas cerradas y repositorios dentro de repositorios también se revisan', () => {
  const d = app()
  const c = cuidarGit(d)
  const malo = (x: string | Buffer) => {
    const p = Buffer.concat([Buffer.from(`${d}/`), Buffer.from(x)])
    for (const y of ['', '/.git', '/.git/hooks']) if (!existsSync(Buffer.concat([p, Buffer.from(y)]))) mkdirSync(Buffer.concat([p, Buffer.from(y)]))
    writeFileSync(Buffer.concat([p, Buffer.from('/.git/hooks/pre-commit')]), 'x')
  }
  malo('..rara')
  malo(Buffer.from([0x61, 0xff]))
  mkdirSync(join(d, 'cerrada'))
  malo('cerrada/sub')
  chmodSync(join(d, 'cerrada'), 0)
  mkdirSync(join(d, 'uno'))
  git(join(d, 'uno'), 'init', '-q')
  mkdirSync(join(d, 'uno', 'node_modules'))
  malo('uno/node_modules/dos')
  git(join(d, 'uno'), 'update-index', '--add', '--cacheinfo', `160000,${'1'.repeat(40)},node_modules/dos`)
  // uno que no se llama .git, pero lo es
  git(d, 'init', '-q', '--bare', 'pelado')
  writeFileSync(join(d, 'pelado', 'hooks', 'post-checkout'), 'x')
  expect(c.soltar().length).toBe(5)
})
it('con dos a la vez, revisa la última, contra lo que había antes de las dos', () => {
  const d = app()
  const a = cuidarGit(d)
  git(d, 'init', '-q')
  writeFileSync(join(d, '.git', 'hooks', 'pre-commit'), 'x')
  const b = cuidarGit(d)
  expect(b.gits).toEqual(['.git'])
  expect(a.soltar()).toEqual([])
  expect(existsSync(join(d, '.git', 'hooks', 'pre-commit'))).toBe(true)
  expect(b.soltar()).toEqual(['.git'])
  expect(existsSync(join(d, '.git', 'hooks'))).toBe(false)
})
it('una tubería en lugar del índice no deja a Puzel esperando', () => {
  const d = app()
  const c = cuidarGit(d)
  git(d, 'init', '-q')
  writeFileSync(join(d, '.git', 'hooks', 'pre-commit'), 'x')
  spawnSync('mkfifo', [join(d, '.git', 'index')])
  expect(c.soltar()).toEqual(['.git'])
}, 10_000)
it('la carpeta de la app no puede quedar convertida en repositorio', () => {
  const d = app()
  const c = cuidarGit(d)
  git(d, 'init', '-q', '--bare', '.')
  chmodSync(d, 0o555)
  expect(c.soltar()).toEqual(['HEAD'])
  expect(git(d, 'rev-parse', '--git-dir').status).not.toBe(0)
})

it('Puzel consulta las versiones justo cuando se quita commondir: lo pide de nuevo, y otra falla no se repite', () => {
  const d = app()
  git(d, 'init', '-q')
  git(d, 'commit', '-q', '--allow-empty', '-m', 'a')
  const bin = app()
  const real = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim()
  // falla las primeras veces con el mensaje de Git, y anota cuántas veces lo llamaron
  const falso = (dice: string, veces: number) =>
    writeFileSync(join(bin, 'git'), `#!/bin/sh\necho x >> ${bin}/veces\nif [ "$(wc -l < ${bin}/veces)" -le ${veces} ]; then echo '${dice}' >&2; exit 128; fi\nexec ${real} "$@"\n`, { mode: 0o755 })
  const antes = process.env.PATH
  const pide = () => {
    rmSync(join(bin, 'veces'), { force: true })
    try {
      const r = correrEn(d, join(d, '.git'), ['log', '--format=%s'], { aunqueFalle: true })
      return [r.ok, r.out.trim(), readFileSync(join(bin, 'veces'), 'utf8').trim().split('\n').length]
    } finally {
      process.env.PATH = antes
    }
  }
  const mira = (dice: string, veces: number) => {
    falso(dice, veces)
    process.env.PATH = `${bin}:${antes}`
    return pide()
  }
  const suyo = `fatal: failed to read ${d}/.git/commondir: No such file or directory`
  expect(mira(suyo, 2)).toEqual([true, 'a', 3])
  expect(mira(suyo, 99)).toEqual([false, '', 5])
  expect(mira('fatal: bad object HEAD', 2)).toEqual([false, '', 1])
})
