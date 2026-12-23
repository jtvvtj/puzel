/**
 * Un correo de mentira para las pruebas: IMAP y SMTP con cifrado, en 127.0.0.1 y con un certificado que se crea en el
 * momento. Entiende lo justo de lo que pide Puzel y anota cada orden que recibe, para revisar que no se le pidió más.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer, type Server, type TLSSocket } from 'node:tls'

export interface Parte { tipo: string; nombre?: string; cuerpo: string | Buffer; /** el tamaño que dice el servidor, si miente */ dice?: number }
export interface Falso { uid: number; de: string; nombre?: string; asunto: string; partes: Parte[]; leido?: boolean }

export function certificado(nombres: string[]): { key: string; cert: string } {
  const d = mkdtempSync(join(tmpdir(), 'puzel-cert-'))
  try {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-subj', '/CN=puzel-prueba', '-addext', `subjectAltName=${nombres.map((n) => `DNS:${n}`).join(',')}`, '-keyout', join(d, 'k'), '-out', join(d, 'c')], { stdio: 'ignore' })
    return { key: readFileSync(join(d, 'k'), 'utf8'), cert: readFileSync(join(d, 'c'), 'utf8') }
  } finally {
    rmSync(d, { recursive: true, force: true })
  }
}
const q = (x: string) => `"${x.replace(/[\\"]/g, '\\$&')}"`
/** un texto con tildes va como lo mandan los programas de correo */
const palabra = (x: string) => (/^[\x20-\x7e]*$/.test(x) ? q(x) : q(`=?UTF-8?B?${Buffer.from(x).toString('base64')}?=`))
const b64 = (x: string | Buffer) => (typeof x === 'string' ? Buffer.from(x) : x).toString('base64').replace(/.{76}/g, '$&\r\n')

export async function correoFalso(cert: { key: string; cert: string }, o: { usuario: string; clave: string }) {
  const st = { usuario: o.usuario, clave: o.clave, correos: [] as Falso[], ordenes: [] as string[], agregados: [] as { carpeta: string; crudo: string }[], enviados: [] as { de: string; para: string[]; crudo: string }[], rechaza: '' }
  const hechas = new Map<Parte, string>()
  const enB64 = (p: Parte) => hechas.get(p) ?? (hechas.set(p, b64(p.cuerpo)), hechas.get(p)!)
  const partes = (m: Falso) => m.partes.map((p) => ({ ...p, b: enB64(p) }))
  const forma = (m: Falso) => {
    const una = (p: ReturnType<typeof partes>[number]) => {
      const [t, s] = p.tipo.split('/') as [string, string]
      return `(${q(t)} ${q(s)} ("charset" "utf-8"${p.nombre ? ` "name" ${palabra(p.nombre)}` : ''}) NIL NIL "base64" ${p.dice ?? p.b.length}${t === 'text' ? ' 1' : ''} NIL ${p.nombre ? `("attachment" ("filename" ${palabra(p.nombre)}))` : 'NIL'} NIL NIL)`
    }
    const ps = partes(m)
    return ps.length === 1 ? una(ps[0]!) : `(${ps.map(una).join('')} "mixed" ("boundary" "x") NIL NIL NIL)`
  }
  const imap = createServer(cert, (s: TLSSocket) => {
    let resto = Buffer.alloc(0)
    let caja = ''
    let espera: { tag: string; carpeta: string; n: number } | null = null
    let sasl = ''
    const di = (x: string) => s.write(`${x}\r\n`)
    s.on('error', () => {})
    di('* OK [CAPABILITY IMAP4rev1 AUTH=PLAIN SASL-IR] listo')
    const entrar = (tag: string, u: string, c: string) => di(u === st.usuario && c === st.clave ? `${tag} OK [CAPABILITY IMAP4rev1] adentro` : `${tag} NO [AUTHENTICATIONFAILED] mala clave ${c}`)
    const orden = (l: string) => {
      if (sasl) {
        const [, u, c] = Buffer.from(l, 'base64').toString().split('\0')
        const t = sasl
        sasl = ''
        return entrar(t, u!, c!)
      }
      const [tag = '', ...r] = l.split(' ')
      const todo = r.join(' ')
      const cmd = todo.toUpperCase()
      st.ordenes.push(/^(LOGIN|AUTHENTICATE)/.test(cmd) ? r[0]! : todo)
      if (cmd.startsWith('AUTHENTICATE PLAIN')) {
        const x = r[2]
        if (!x) return ((sasl = tag), di('+ '))
        const [, u, c] = Buffer.from(x, 'base64').toString().split('\0')
        return entrar(tag, u!, c!)
      }
      if (cmd.startsWith('LOGIN')) return entrar(tag, ...(todo.slice(6).split(' ').map((x) => x.replace(/^"|"$/g, '')) as [string, string]))
      if (cmd.startsWith('CAPABILITY')) return (di('* CAPABILITY IMAP4rev1'), di(`${tag} OK`))
      if (/^(LIST|LSUB)/.test(cmd)) {
        if (cmd.endsWith('"" ""')) return (di('* LIST (\\Noselect) "/" ""'), di(`${tag} OK`))
        for (const [n, f] of [['INBOX', ''], ['Borradores', '\\Drafts'], ['Enviados', '\\Sent']]) di(`* ${cmd.slice(0, 4)} (${f}) "/" ${q(n!)}`)
        return di(`${tag} OK`)
      }
      if (/^(SELECT|EXAMINE)/.test(cmd)) {
        caja = r[1]!.replace(/"/g, '')
        const n = caja === 'INBOX' ? st.correos.length : 0
        for (const x of ['* FLAGS (\\Seen \\Draft)', `* ${n} EXISTS`, '* 0 RECENT', '* OK [UIDVALIDITY 77] .', '* OK [UIDNEXT 999] .']) di(x)
        return di(`${tag} OK [${cmd.startsWith('EXAMINE') ? 'READ-ONLY' : 'READ-WRITE'}] abierta`)
      }
      if (cmd.startsWith('UID SEARCH')) {
        const de = /FROM "?([^" )]+)/i.exec(todo)?.[1]
        const hallados = caja === 'INBOX' && !/HEADER/i.test(cmd) ? st.correos.filter((m) => !de || m.de.includes(de)) : []
        return (di(`* SEARCH ${hallados.map((m) => m.uid).join(' ')}`.trimEnd()), di(`${tag} OK`))
      }
      if (cmd.startsWith('UID FETCH')) {
        const pedidos = new Set(r[2]!.split(',').flatMap((x) => { const [a, b = a] = x.split(':').map(Number); return Array.from({ length: b! - a! + 1 }, (_, k) => a! + k) }))
        st.correos.forEach((m, k) => {
          if (!pedidos.has(m.uid)) return
          const trozos: Buffer[] = [Buffer.from(`* ${k + 1} FETCH (UID ${m.uid}`)]
          const [local, dom] = m.de.split('@') as [string, string]
          const dir = `((${m.nombre ? palabra(m.nombre) : 'NIL'} NIL ${q(local)} ${q(dom)}))`
          if (cmd.includes('ENVELOPE')) trozos.push(Buffer.from(` ENVELOPE ("Mon, 21 Dec 2026 10:00:00 +0000" ${palabra(m.asunto)} ${dir} ${dir} ${dir} (("Ana" NIL "ana" "gmail.com")) NIL NIL NIL "<m${m.uid}@falso>")`))
          if (cmd.includes('BODYSTRUCTURE')) trozos.push(Buffer.from(` BODYSTRUCTURE ${forma(m)}`))
          if (cmd.includes('FLAGS')) trozos.push(Buffer.from(` FLAGS (${m.leido ? '\\Seen' : ''})`))
          for (const [, seccion, desde, largo] of todo.matchAll(/BODY(?:\.PEEK)?\[([^\]]*)\](?:<(\d+)\.(\d+)>)?/gi)) {
            const sec = seccion!.toUpperCase()
            const p = partes(m)[/^\d/.test(sec) ? parseInt(sec) - 1 : 0]!
            let b = Buffer.from(/MIME|HEADER/.test(sec) ? `Content-Type: ${p.tipo}; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n` : p.b)
            if (desde !== undefined) b = b.subarray(Number(desde), Number(desde) + Number(largo))
            trozos.push(Buffer.from(` BODY[${sec}]${desde !== undefined ? `<${desde}>` : ''} {${b.length}}\r\n`), b)
          }
          s.write(Buffer.concat([...trozos, Buffer.from(')\r\n')]))
        })
        return di(`${tag} OK`)
      }
      const a = /^APPEND "?([^" ]+)"? .*\{(\d+)\+?\}$/i.exec(todo)
      if (a) return ((espera = { tag, carpeta: a[1]!, n: Number(a[2]) }), di('+ dale'))
      if (cmd.startsWith('LOGOUT')) return (di('* BYE'), di(`${tag} OK`), void s.end())
      if (/^(NOOP|CLOSE|UNSELECT)/.test(cmd)) return di(`${tag} OK`)
      di(`${tag} BAD no entiendo`)
    }
    s.on('data', (d) => {
      resto = Buffer.concat([resto, d as Buffer])
      for (;;) {
        if (espera) {
          if (resto.length < espera.n + 2) return
          st.agregados.push({ carpeta: espera.carpeta, crudo: resto.subarray(0, espera.n).toString() })
          resto = resto.subarray(espera.n + 2)
          di(`${espera.tag} OK`)
          espera = null
        }
        const i = resto.indexOf('\r\n')
        if (i < 0) return
        const l = resto.subarray(0, i).toString()
        resto = resto.subarray(i + 2)
        orden(l)
      }
    })
  })
  const smtp = createServer(cert, (s: TLSSocket) => {
    let resto = ''
    let datos: string | null = null
    let m = { de: '', para: [] as string[], crudo: '' }
    let adentro = false
    const di = (x: string) => s.write(`${x}\r\n`)
    s.on('error', () => {})
    di('220 falso ESMTP')
    s.on('data', (d) => {
      resto += d.toString('latin1')
      for (let i = resto.indexOf('\r\n'); i >= 0; i = resto.indexOf('\r\n')) {
        const l = resto.slice(0, i)
        resto = resto.slice(i + 2)
        if (datos !== null) {
          if (l === '.') {
            st.enviados.push({ ...m, crudo: Buffer.from(datos, 'latin1').toString() })
            datos = null
            m = { de: '', para: [], crudo: '' }
            di('250 ok')
          } else datos += `${l.replace(/^\./, '')}\r\n`
          continue
        }
        const c = l.toUpperCase()
        st.ordenes.push(c.startsWith('AUTH') ? 'smtp AUTH' : `smtp ${l}`)
        if (c.startsWith('EHLO')) s.write('250-falso\r\n250 AUTH PLAIN\r\n')
        else if (c.startsWith('AUTH PLAIN')) {
          const [, u, k] = Buffer.from(l.slice(11), 'base64').toString().split('\0')
          adentro = u === o.usuario && k === st.clave
          di(adentro ? '235 ok' : `535 mala clave ${k}`)
        } else if (!adentro && /^(MAIL|RCPT|DATA)/.test(c)) di('530 falta entrar')
        else if (c.startsWith('MAIL FROM')) ((m.de = /<(.*?)>/.exec(l)![1]!), di('250 ok'))
        else if (c.startsWith('RCPT TO')) {
          const a = /<(.*?)>/.exec(l)![1]!
          if (a === st.rechaza) di('550 no existe')
          else (m.para.push(a), di('250 ok'))
        } else if (c === 'DATA') ((datos = ''), di('354 dale'))
        else if (c === 'QUIT') (di('221 chao'), s.end())
        else di('250 ok')
      }
    })
  })
  const oir = (s: Server) => new Promise<number>((ok) => s.listen(0, '127.0.0.1', () => ok((s.address() as AddressInfo).port)))
  const [pi, ps] = [await oir(imap), await oir(smtp)]
  return { st, prueba: { ca: cert.cert, imap: pi, smtp: ps }, cerrar: () => (imap.close(), smtp.close()) }
}
