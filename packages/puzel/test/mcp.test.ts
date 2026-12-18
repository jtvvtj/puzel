import { existsSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { createPuzelServer } from '../src/mcp'
import { Puzel } from '../src/index'

describe('servidor MCP', () => {
  it('expone las 10 herramientas, el prompt y respuestas compactas', async () => {
    const pz = new Puzel()
    const server = createPuzelServer(pz, { root: process.cwd() })
    const [a, b] = InMemoryTransport.createLinkedPair()
    const client = new Client({ name: 'test', version: '0' })
    await Promise.all([server.connect(a), client.connect(b)])
    const tools = (await client.listTools()).tools.map((t) => t.name).sort()
    expect(tools).toEqual(['puzel_add', 'puzel_analizar', 'puzel_base', 'puzel_find', 'puzel_fit', 'puzel_infra', 'puzel_mapa', 'puzel_plan', 'puzel_reglas', 'puzel_scan', 'puzel_show'])
    // las de uso diario se cargan desde el inicio (sin un turno de búsqueda de herramientas); las demás, no
    const always = (await client.listTools()).tools.filter((t) => t._meta?.['anthropic/alwaysLoad'] === true).map((t) => t.name).sort()
    expect(always).toEqual(['puzel_add', 'puzel_find', 'puzel_plan', 'puzel_reglas', 'puzel_show'])
    const plan = await client.callTool({ name: 'puzel_plan', arguments: { request: 'landing con precios y testimonios' } })
    const txt = (plan.content as { text: string }[])[0]!.text
    expect(txt).toContain('Precios')
    expect(txt.length).toBeLessThan(6200)
    const out = await client.callTool({ name: 'puzel_scan', arguments: { dir: '/etc' } })
    expect(out.isError).toBe(true) // fuera de la raíz permitida
    expect((await client.listPrompts()).prompts.map((p) => p.name)).toEqual(['puzel'])
    expect(client.getInstructions()).toContain('Puzel')
    await client.close()
  })

  it('no sale de la raíz por un enlace simbólico (ni para crear un proyecto nuevo)', async () => {
    const root = mkdtempSync(join(tmpdir(), 'puzel-root-'))
    const outside = mkdtempSync(join(tmpdir(), 'puzel-out-'))
    symlinkSync(outside, join(root, 'link'))
    const server = createPuzelServer(new Puzel(), { root })
    const [a, b] = InMemoryTransport.createLinkedPair()
    const client = new Client({ name: 'test', version: '0' })
    await Promise.all([server.connect(a), client.connect(b)])
    const out = await client.callTool({ name: 'puzel_plan', arguments: { request: 'landing con precios', dir: join(root, 'link', 'nueva'), add: true } })
    expect(out.isError).toBe(true)
    expect(existsSync(join(outside, 'nueva'))).toBe(false)
    await client.close()
    rmSync(root, { recursive: true, force: true })
    rmSync(outside, { recursive: true, force: true })
  })
})

describe('raíz del servidor MCP', () => {
  it('con raíz, la carpeta por defecto es la raíz (no la de quien lanzó el servidor) y no escribe fuera', async () => {
    const { mkdtempSync } = await import('node:fs')
    const { tmpdir } = await import('node:os')
    const { join } = await import('node:path')
    const root = mkdtempSync(join(tmpdir(), 'puzel-root-'))
    const server = createPuzelServer(new Puzel(), { root })
    const [a, b] = InMemoryTransport.createLinkedPair()
    const client = new Client({ name: 'test', version: '0' })
    await Promise.all([server.connect(a), client.connect(b)])
    const scan = (await client.callTool({ name: 'puzel_scan', arguments: {} })).content as { text: string }[]
    expect(scan[0]!.text).toContain(root)
    const out = await client.callTool({ name: 'puzel_add', arguments: { ids: ['shadcn/button'], dir: '/tmp' } })
    expect(JSON.stringify(out)).toMatch(/fuera de la raíz permitida/)
  })
})
