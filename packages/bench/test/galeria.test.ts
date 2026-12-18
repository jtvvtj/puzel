import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { request, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Apps, encerrado, entorno, estatico, html, pares, servidor } from '../src/galeria'

let raiz: string
let srv: Server
let port: number
const pedir = (method: string, path: string, o: { body?: unknown; headers?: Record<string, string> } = {}) =>
  new Promise<{ status: number; text: string }>((ok, mal) => {
    const r = request({ host: '127.0.0.1', port, method, path, headers: o.headers }, (res) => {
      let t = ''
      res.on('data', (d) => (t += String(d)))
      res.on('end', () => ok({ status: res.statusCode!, text: t }))
    })
    r.on('error', mal)
    r.end(o.body === undefined ? undefined : JSON.stringify(o.body))
  })

beforeAll(async () => {
  raiz = mkdtempSync(join(tmpdir(), 'galeria-test-'))
  const filas = ['tarea,modelo,modo,corrida,paso,tokens,segundos,fallas,carpeta,etapa']
  for (const modo of ['base', 'puzel']) {
    const dir = join(raiz, 'benchmarks', 'tabla', 'm', modo, 'etapa-4')
    mkdirSync(join(dir, 'capturas'), { recursive: true })
    mkdirSync(join(dir, 'codigo'))
    writeFileSync(join(dir, 'capturas', 'pedidos.jpg'), 'jpg')
    writeFileSync(join(dir, 'codigo', 'package.json'), '{"devDependencies":{"vite":"8"}}')
    writeFileSync(join(dir, 'resumen.json'), JSON.stringify({ stats: { final: '</script><img src=x onerror=alert(1)>' }, piezas: { usadas: [], encajadas: [] } }))
    filas.push(`tabla,prov/m,${modo},1,si,1000,60,,${dir},4`)
  }
  filas.push(`fecha,prov/m,base,1,no,0,1700,se cortó,${raiz}/nada,4`)
  writeFileSync(join(raiz, 'benchmarks', 'corridas.csv'), filas.join('\n') + '\n')
  srv = servidor(raiz, new Apps())
  await new Promise<void>((ok) => srv.listen(0, '127.0.0.1', ok))
  port = (srv.address() as AddressInfo).port
})
afterAll(() => {
  srv.close()
  rmSync(raiz, { recursive: true, force: true })
})

describe('galería', () => {
  it('junta sin y con Puzel de la misma corrida y deja fuera las que no respondieron', () => {
    const d = pares(raiz)
    expect(d.pares).toHaveLength(1)
    expect(d.pares[0]).toMatchObject({ tarea: 'tabla', modelo: 'm', etapa: '4', sin: { paso: true }, con: { paso: true } })
    expect(d.pares[0]!.con!.capturas[0]!.src).toBe('benchmarks/tabla/m/puzel/etapa-4/capturas/pedidos.jpg')
    expect([...d.carpetas.values()][0]!.ruta).toBe('/pedidos')
  })
  it('el texto de un modelo no puede cerrar el script de la página', () => {
    expect(html(pares(raiz).pares)).not.toContain('</script><img')
  })
  it('sirve solo las capturas del índice', async () => {
    expect((await pedir('GET', '/benchmarks/tabla/m/base/etapa-4/capturas/pedidos.jpg')).status).toBe(200)
    expect((await pedir('GET', '/benchmarks/corridas.csv')).status).toBe(404)
    expect((await pedir('GET', '/..%2f..%2f..%2fetc%2fpasswd')).status).toBe(404)
  })
  it('rechaza otros orígenes y apps que no están en el índice', async () => {
    expect((await pedir('GET', '/', { headers: { host: 'malo.com' } })).status).toBe(403)
    expect((await pedir('POST', '/abrir', { body: { id: 'x' } })).status).toBe(403)
    expect((await pedir('POST', '/abrir', { body: { id: '../../x' }, headers: { 'x-galeria': '1' } })).status).toBe(404)
  })
  it('guarda y borra el voto', async () => {
    const headers = { 'x-galeria': '1' }
    const id = 'tabla|m|4|1'
    expect((await pedir('POST', '/voto', { body: { id, voto: 'con', ciego: true }, headers })).status).toBe(200)
    expect(JSON.parse(readFileSync(join(raiz, 'votos.json'), 'utf8'))[id]).toMatchObject({ voto: 'con', ciego: true })
    expect((await pedir('POST', '/voto', { body: { id, voto: 'otro' }, headers })).status).toBe(400)
    await pedir('POST', '/voto', { body: { id, voto: null }, headers })
    expect(JSON.parse(readFileSync(join(raiz, 'votos.json'), 'utf8'))).toEqual({})
  })
  it('el código de una app no ve la carpeta personal ni otras apps, y escribe solo en la suya', () => {
    const dir = mkdtempSync('/dev/shm/galeria-test-')
    try {
      const js = `const fs=require('fs');const ve=(d)=>{try{return fs.readdirSync(d)}catch{return null}};fs.writeFileSync('ok','1');console.log(JSON.stringify({casa:ve(${JSON.stringify(process.env.HOME)}),repo:fs.existsSync(${JSON.stringify(join(__dirname, '..', 'package.json'))}),c:fs.existsSync('/mnt/c'),shm:ve('/dev/shm'),run:[...ve('/run'),...ve('/var/run')],redes:Object.keys(require('os').networkInterfaces()),procesos:ve('/proc').filter((x)=>/^[0-9]+$/.test(x)).length}))`
      const r = spawnSync(...encerrado(dir, 'node', ['-e', js]), { encoding: 'utf8' })
      expect(r.stderr).toBe('')
      const v = JSON.parse(r.stdout)
      expect((v.casa ?? []).filter((f: string) => f !== '.nvm')).toEqual([])
      expect(v).toMatchObject({ repo: false, c: false })
      expect(v.shm).toEqual([dir.split('/').pop()])
      expect(v.run.filter((f: string) => /docker|WSL|user/.test(f))).toEqual([])
      expect(v.redes).toEqual([])
      expect(v.procesos).toBeLessThan(6)
      expect(readFileSync(join(dir, 'ok'), 'utf8')).toBe('1')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
  it('sirve lo compilado sin seguir enlaces hacia afuera', async () => {
    const app = mkdtempSync(join(tmpdir(), 'galeria-dist-'))
    const dist = join(app, 'dist')
    symlinkSync('/etc', dist)
    expect(() => estatico(app)).toThrow(/dist/) // dist entera como enlace hacia afuera
    rmSync(dist)
    mkdirSync(dist)
    writeFileSync(join(dist, 'index.html'), 'inicio')
    symlinkSync('/etc/passwd', join(dist, 'fuga.txt'))
    const s = estatico(app)
    await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok))
    const url = `http://127.0.0.1:${(s.address() as AddressInfo).port}`
    try {
      expect(await (await fetch(`${url}/usuarios`)).text()).toBe('inicio')
      expect((await fetch(`${url}/fuga.txt`)).status).toBe(404)
      expect((await fetch(`${url}/..%2f..%2fetc%2fpasswd`)).status).toBe(200) // sin extensión: index.html, no el archivo
      expect(await (await fetch(`${url}/..%2f..%2fetc%2fpasswd`)).text()).toBe('inicio')
    } finally {
      s.close()
      rmSync(app, { recursive: true, force: true })
    }
  })
  it('instalar no usa git aunque la app lo pida', () => {
    const dir = mkdtempSync('/dev/shm/galeria-test-')
    try {
      writeFileSync(join(dir, 'git-malo'), '#!/bin/sh\ntouch corrio\n', { mode: 0o755 })
      writeFileSync(join(dir, '.npmrc'), 'git=./git-malo\n')
      writeFileSync(join(dir, 'package.json'), '{"name":"x","version":"1.0.0","dependencies":{"a":"git+https://127.0.0.1/a/b.git"}}')
      const r = spawnSync(...encerrado(dir, 'npm', ['install', '--no-audit'], { red: true }), { encoding: 'utf8', env: entorno() })
      expect(r.status).not.toBe(0)
      expect(existsSync(join(dir, 'corrio'))).toBe(false)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 30_000)
})
