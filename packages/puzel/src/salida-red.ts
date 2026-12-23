/**
 * La única salida a internet del asistente encerrado: un proxy por socket que acepta CONNECT al puerto 443 de direcciones
 * públicas. No llega a este computador ni a la red de la casa u oficina, aunque un nombre público apunte allá: el nombre
 * se resuelve aquí una sola vez y se conecta a esa misma dirección.
 *
 * Con `solo`, además, se llega únicamente a esos servidores, por su nombre exacto (los agentes de Ciberseguridad: solo el
 * modelo). El nombre se revisa dos veces: en el pedido y en el saludo TLS, porque detrás de una misma dirección
 * (Cloudflare, por ejemplo) viven miles de sitios y el nombre del saludo es el que elige a cuál se entra.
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
  /** corta lo que salió como «libre» y lo que estaba por salir así: lo que venga después pregunta de nuevo */
  cortarLibres: () => void
  /** corta todo, también lo permitido y lo que estaba por salir */
  cortarTodo: () => void
  cerrar: () => void
}

/** «OpenCode.ai.» → «opencode.ai»; null si no es un nombre de servidor (una dirección IP tampoco lo es). */
export function nombreServidor(x: string): string | null {
  const n = x.toLowerCase().replace(/\.$/, '')
  if (n.length > 253 || !/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(n)) return null
  // «127.0.0.1», «0x7f.1»: terminan en número, y ningún dominio de verdad lo hace
  return /(^|\.)(\d+|0x[0-9a-f]*)$/.test(n) ? null : n
}

/**
 * El servidor que nombra un saludo TLS (ClientHello), que viaja sin cifrar. `falta`: todavía no llega entero.
 * `null`: no es un saludo TLS que se pueda leer, no nombra a nadie o esconde el nombre (ECH).
 */
export function servidorDelSaludo(b: Buffer): string | null | 'falta' {
  if (b.length && b[0] !== 22) return null
  if (b.length < 5) return 'falta'
  const fin = 5 + b.readUInt16BE(3)
  if (fin > 5 + 16_384) return null
  if (b.length < fin) return 'falta'
  try {
    // tiene que venir entero en el primer registro: así lo mandan todos los programas de verdad
    if (b[5] !== 1 || 9 + b.readUIntBE(6, 3) !== fin) return null
    let p = 9 + 2 + 32
    p += 1 + b.readUInt8(p)
    p += 2 + b.readUInt16BE(p)
    p += 1 + b.readUInt8(p)
    if (p + 2 + b.readUInt16BE(p) !== fin) return null
    p += 2
    let nombre: string | null = null
    while (p < fin) {
      const tipo = b.readUInt16BE(p)
      const hasta = p + 4 + b.readUInt16BE(p + 2)
      if (hasta > fin || tipo === 0xfe0d) return null
      if (tipo === 0) {
        const largo = b.readUInt16BE(p + 7)
        // un solo nombre, y una sola vez
        if (nombre !== null || b[p + 6] !== 0 || b.readUInt16BE(p + 4) !== 3 + largo || p + 9 + largo !== hasta) return null
        nombre = nombreServidor(b.toString('latin1', p + 9, hasta))
        if (!nombre) return null
      }
      p = hasta
    }
    return nombre
  } catch {
    return null
  }
}

const fallaNombre = (x: string): never => {
  throw new Error(`«${x}» no es un nombre de servidor.`)
}

export interface OpcionesSalida {
  /** en vez de un socket en una carpeta, un puerto de este computador (para un navegador) */
  enPuerto?: boolean
  /** los únicos servidores a los que se llega, por nombre exacto (vacío: a ninguno) */
  solo?: string[]
  /**
   * con `solo`: lo que se pidió y no se dejó pasar. Solo letras, números, puntos, guiones, «:» y corchetes (o «?» si
   * ni eso era): se puede anotar tal cual
   */
  alCortar?: (servidor: string) => void
  /**
   * se pregunta por cada servidor antes de resolver su nombre: «libre» pasa como siempre, «si» pasa revisando además que
   * el saludo TLS vaya a ese mismo, y «no» no sale (puente-servicios.ts, después de que la IA leyó un correo)
   */
  vigila?: (servidor: string) => Promise<'libre' | 'si' | 'no'>
}

export async function abrirSalida(o: OpcionesSalida = {}): Promise<Salida> {
  const solo = o.solo && new Set(o.solo.map((x) => nombreServidor(x) ?? fallaNombre(x)))
  const carpeta = mkdtempSync(join(tmpdir(), 'puzel-red-'))
  const abiertas = new Set<Socket>()
  const libres = new Set<Socket>()
  const permitidas = new Set<Socket>()
  let cortes = 0
  let cortesTodo = 0
  const cortar = (pedido: string) => {
    if (!solo) return
    const x = pedido.toLowerCase().slice(0, 260).replace(/:443$/, '').replace(/\.$/, '')
    o.alCortar?.(/^[a-z0-9._:[\]-]+$/.test(x) ? x : '?')
  }
  const srv = createServer((q, r) => {
    cortar(/^https?:\/\/(?:[^/@?#]*@)?([^/?#]+)/i.exec(q.url ?? '')?.[1] ?? '?')
    r.writeHead(403).end('Solo https hacia internet.')
  })
  srv.on('connection', (s: Socket) => void abiertas.add(s.on('close', () => abiertas.delete(s))))
  srv.on('connect', async (q, s: Socket, primero: Buffer) => {
    s.on('error', () => s.destroy())
    const no = (t: string) => s.end(`HTTP/1.1 ${t}\r\n\r\n`)
    const m = /^(\[[0-9a-f:.]+\]|[a-z0-9._-]+):(\d+)$/i.exec(q.url ?? '')
    const pedido = m?.[1]?.replace(/^\[|\]$/g, '')
    const nombre = solo ? nombreServidor(pedido ?? '') : (pedido ?? null)
    // con `solo`, el no va antes de resolver el nombre: preguntar por él en el DNS ya sería una forma de sacar datos
    if (!nombre || m?.[2] !== '443' || (solo && !solo.has(nombre))) return cortar(q.url ?? ''), no('403 Forbidden')
    const antes = cortes
    const antesTodo = cortesTodo
    const que = o.vigila ? await o.vigila(nombreServidor(nombre) ?? '').catch(() => 'no' as const) : 'libre'
    if (que === 'no') return no('403 Forbidden')
    // contestó justo antes de un corte: ya no vale
    const vencio = () => (que === 'libre' && antes !== cortes) || antesTodo !== cortesTodo
    if (vencio()) return no('403 Forbidden')
    const suyas = que === 'libre' ? libres : permitidas
    suyas.add(s.on('close', () => suyas.delete(s)))
    const revisa = !!solo || que === 'si'
    const ips = await lookup(nombre, { all: true }).catch(() => [])
    if (!ips.length) return no('502 Bad Gateway')
    if (!ips.every((x) => esPublica(x.address))) return no('403 Forbidden')
    if (s.destroyed || vencio()) return s.destroy()
    const ip = ips.find((x) => x.family === 4) ?? ips[0]!
    const d = connect({ host: ip.address, port: 443 })
    abiertas.add(d)
    d.setTimeout(20_000, () => d.destroy())
    d.once('connect', () => {
      s.write('HTTP/1.1 200 OK\r\n\r\n')
      const pasar = (b: Buffer) => {
        d.setTimeout(0)
        if (b.length) d.write(b)
        s.pipe(d).pipe(s)
      }
      if (!revisa) return pasar(primero)
      let junto = primero
      const mirar = () => {
        const quien = servidorDelSaludo(junto)
        if (quien === 'falta') return
        s.off('data', llega).pause()
        if (quien === nombreServidor(nombre)) return pasar(junto)
        cortar(quien ?? '?')
        s.destroy()
      }
      const llega = (x: Buffer) => {
        junto = Buffer.concat([junto, x])
        mirar()
      }
      s.on('data', llega)
      mirar()
    })
    d.on('error', () => (d.connecting || !d.bytesRead ? no('502 Bad Gateway') : s.destroy()))
    d.on('close', () => (abiertas.delete(d), s.destroy()))
    s.on('close', () => d.destroy())
  })
  await new Promise<void>((ok, mal) => o.enPuerto ? srv.once('error', mal).listen(0, '127.0.0.1', ok) : srv.once('error', mal).listen(join(carpeta, 'red.sock'), ok))
  return {
    carpeta,
    puerto: o.enPuerto ? (srv.address() as AddressInfo).port : 0,
    cortarLibres: () => {
      cortes++
      // al cerrarse este lado se cierra también el que va a internet
      for (const s of libres) s.destroy()
    },
    cortarTodo: () => {
      cortesTodo++
      for (const s of [...libres, ...permitidas]) s.destroy()
    },
    cerrar: () => {
      srv.close()
      for (const s of abiertas) s.destroy()
      rmSync(carpeta, { recursive: true, force: true })
    },
  }
}
