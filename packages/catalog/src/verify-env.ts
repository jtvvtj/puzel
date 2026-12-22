/**
 * Implementación real de `VerifyEnv` (procesos, disco, git). Separada de verify.ts para que
 * la lógica se testee con mocks sin tocar el sistema.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { copyFileSync, existsSync, readdirSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { cloneAt, type CloneOpts } from './clone'
import type { ExecFn, VerifyEnv } from './verify'

/** Variables del host que sí se pasan a docker/escáneres (nunca tokens ni secretos). */
const HOST_ENV_KEYS = ['PATH', 'HOME', 'DOCKER_HOST', 'DOCKER_CONFIG', 'DOCKER_CONTEXT', 'XDG_RUNTIME_DIR', 'TMPDIR', 'LANG']

export function minimalHostEnv(src: NodeJS.ProcessEnv = process.env): Record<string, string> {
  const out: Record<string, string> = {}
  for (const k of HOST_ENV_KEYS) if (src[k]) out[k] = src[k]!
  return out
}

export const realExec: ExecFn = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, {
    cwd: opts.cwd,
    encoding: 'utf8',
    timeout: (opts.timeoutSec ?? 600) * 1000,
    maxBuffer: 256 * 1024 * 1024,
    env: opts.env ?? minimalHostEnv(),
  })
  const timedOut = (r.error as NodeJS.ErrnoException | undefined)?.code === 'ETIMEDOUT' || (r.signal === 'SIGTERM' && r.status === null)
  return { status: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}`, stdout: r.stdout ?? '', timedOut }
}

export function realVerifyEnv(cloneOpts: CloneOpts = {}, log: (m: string) => void = console.log): VerifyEnv {
  return {
    exec: realExec,
    which: (bin) => /^[a-z0-9._-]+$/i.test(bin) && spawnSync('sh', ['-c', `command -v ${bin}`], { stdio: 'ignore' }).status === 0,
    listDir: (dir) => readdirSync(dir),
    readText: (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null),
    mkdir: (p) => void mkdirSync(p, { recursive: true }),
    writePrivateTemp: (name, text) => {
      const tmp = mkdtempSync(join(tmpdir(), 'puzel-verify-'))
      const path = join(tmp, name)
      writeFileSync(path, text, { mode: 0o600, flag: 'wx' })
      return { path, cleanup: () => rmSync(tmp, { recursive: true, force: true }) }
    },
    lexists: (p) => {
      try {
        lstatSync(p)
        return true
      } catch {
        return false
      }
    },
    realPath: (p) => {
      try {
        return realpathSync(p)
      } catch {
        return null
      }
    },
    exists: existsSync,
    copyFile: copyFileSync,
    clone: (t) => cloneAt(t, { log, ...cloneOpts }),
    uidGid: () => `${execFileSync('id', ['-u'], { encoding: 'utf8' }).trim()}:${execFileSync('id', ['-g'], { encoding: 'utf8' }).trim()}`,
    now: () => Date.now(),
    log,
    hostEnv: minimalHostEnv(),
  }
}
