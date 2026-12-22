import { describe, expect, it } from 'vitest'
import { watchdogLimit, watchdogScript } from '../src/disk-watchdog'

const GiB = 1024 ** 3

describe('vigía de disco', () => {
  it('límite: mitad del mínimo, nunca menos de 2 GiB', () => {
    expect(watchdogLimit(6 * GiB)).toBe(3 * GiB)
    expect(watchdogLimit(2 * GiB)).toBe(2 * GiB)
  })
  it('solo mata contenedores puzel-verify-* y vigila el disco más lleno', () => {
    const s = watchdogScript(['/home/v', '/mnt/c'], 3 * GiB)
    expect(s).toContain("df --output=avail -B1 '/home/v' '/mnt/c'")
    expect(s).toContain('sort -n | head -1')
    expect(s).toContain("--filter 'name=^puzel-verify-'")
    expect(s).toContain(`limit=${3 * GiB}`)
    expect(s).not.toMatch(/docker (system|image|volume) prune/)
  })
  it('cita rutas con comillas simples', () => {
    expect(watchdogScript(["/a'b"], GiB)).toContain(`'/a'\\''b'`)
  })
  it('el script es bash válido', async () => {
    const { spawnSync } = await import('node:child_process')
    expect(spawnSync('bash', ['-n', '-c', watchdogScript(['/tmp'], GiB)]).status).toBe(0)
  })
})
