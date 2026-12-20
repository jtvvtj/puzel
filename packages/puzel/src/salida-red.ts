/**
 * La única salida a internet del asistente encerrado: un proxy por socket que acepta CONNECT al puerto 443 de direcciones
 * públicas. No llega a este computador ni a la red de la casa u oficina, aunque un nombre público apunte allá: el nombre
 * se resuelve aquí una sola vez y se conecta a esa misma dirección.
 */
import { lookup } from 'node:dns/promises'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { BlockList, connect, isIP, type AddressInfo, type Socket } from 'node:net'
import { networkInterfaces, tmpdir } from 'node:os'
import { join } from 'node:path'

const privadas = new BlockList()
for (const r of ['0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24', '192.88.99.0/24', '192.168.0.0/16', '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/4', '240.0.0.0/4']) {
  const [ip, n] = r.split('/')
  privadas.addSubnet(ip!, Number(n), 'ipv4')
}
for (const [ip, n] of [['2001::', 32], ['2001:db8::', 32], ['2002::', 16]] as const) privadas.addSubnet(ip, n, 'ipv6')
const publicas6 = new BlockList()
publicas6.addSubnet('2000::', 3, 'ipv6')

/** Dirección de internet que no es de este computador. */
export function esPublica(ip: string): boolean {
  const v = isIP(ip)
  if (!v) return false
  // las direcciones de este computador y las de su misma red, aunque sean públicas (pasa siempre con IPv6)
  const cerca = new BlockList()
  for (const x of Object.values(networkInterfaces()).flatMap((l) => l ?? [])) {
    const n = Number(x.cidr?.split('/')[1])
    const familia = x.family === 'IPv4' ? 'ipv4' : 'ipv6'
    if (n > 0) cerca.addSubnet(x.address, n, familia)
    else cerca.addAddress(x.address, familia)
  }
  if (cerca.check(ip, v === 4 ? 'ipv4' : 'ipv6')) return false
  return v === 4 ? !privadas.check(ip, 'ipv4') : publicas6.check(ip, 'ipv6') && !privadas.check(ip, 'ipv6')
}

export interface Salida {
  carpeta: string
  puerto: number
  cerrar: () => void
}
/** `enPuerto`: en vez de un socket en una carpeta, un puerto de este computador (para un navegador). */
export async function abrirSalida(o: { enPuerto?: boolean } = {}): Promise<Salida> {
  const carpeta = mkdtempSync(join(tmpdir(), 'puzel-red-'))
  const abiertas = new Set<Socket>()
  const srv = createServer((_q, r) => void r.writeHead(403).end('Solo https hacia internet.'))
  srv.on('connection', (s: Socket) => void abiertas.add(s.on('close', () => abiertas.delete(s))))
  srv.on('connect', async (q, s: Socket, primero: Buffer) => {
    s.on('error', () => s.destroy())
    const no = (t: string) => s.end(`HTTP/1.1 ${t}\r\n\r\n`)
    const m = /^(\[[0-9a-f:.]+\]|[a-z0-9._-]+):(\d+)$/i.exec(q.url ?? '')
    if (!m || m[2] !== '443') return no('403 Forbidden')
    const ips = await lookup(m[1]!.replace(/^\[|\]$/g, ''), { all: true }).catch(() => [])
    if (!ips.length) return no('502 Bad Gateway')
    if (!ips.every((x) => esPublica(x.address))) return no('403 Forbidden')
    const ip = ips.find((x) => x.family === 4) ?? ips[0]!
    const d = connect({ host: ip.address, port: 443 })
    abiertas.add(d)
    d.setTimeout(20_000, () => d.destroy())
    d.once('connect', () => {
      d.setTimeout(0)
      s.write('HTTP/1.1 200 OK\r\n\r\n')
      if (primero.length) d.write(primero)
      s.pipe(d).pipe(s)
    })
    d.on('error', () => (d.connecting || !d.bytesRead ? no('502 Bad Gateway') : s.destroy()))
    d.on('close', () => (abiertas.delete(d), s.destroy()))
    s.on('close', () => d.destroy())
  })
  await new Promise<void>((ok, mal) => o.enPuerto ? srv.once('error', mal).listen(0, '127.0.0.1', ok) : srv.once('error', mal).listen(join(carpeta, 'red.sock'), ok))
  return {
    carpeta,
    puerto: o.enPuerto ? (srv.address() as AddressInfo).port : 0,
    cerrar: () => {
      srv.close()
      for (const s of abiertas) s.destroy()
      rmSync(carpeta, { recursive: true, force: true })
    },
  }
}
