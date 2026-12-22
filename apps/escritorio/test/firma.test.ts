import { createHash, createPublicKey, generateKeyPairSync, sign } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { comprobarFirma, firmaBuena, leerLista, LLAVE_PUBLICA } from '../src/firma'

const huella = (t: string) => createHash('sha256').update(t).digest('hex')
const par = () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  return { privada: privateKey, pem: publicKey.export({ type: 'spki', format: 'pem' }).toString() }
}
// como cosign sign-blob: base64 de la firma ECDSA (DER) sobre el SHA-256 del archivo
const firmar = (datos: Buffer, privada: ReturnType<typeof par>['privada']) => sign('sha256', datos, { key: privada, dsaEncoding: 'der' }).toString('base64')

const { privada, pem } = par()
const lista = Buffer.from(`# Puzel v0.6.0\n${huella('exe')}  Puzel-Instalador.exe\n${huella('appimage')}  Puzel-x86_64.AppImage\n`)
const firma = firmar(lista, privada)
const base = { lista, firma, pem, etiqueta: 'v0.6.0', nombre: 'Puzel-x86_64.AppImage', huella: huella('appimage') }

describe('firma de las versiones', () => {
  it('la llave pública que trae Puzel está puesta, es P-256 y no es la privada', () => {
    expect(LLAVE_PUBLICA).toMatch(/^-----BEGIN PUBLIC KEY-----\n[\s\S]+\n-----END PUBLIC KEY-----$/)
    expect(createPublicKey(LLAVE_PUBLICA).asymmetricKeyDetails?.namedCurve).toBe('prime256v1')
  })
  it('acepta la lista firmada con la llave de Puzel', () => {
    expect(comprobarFirma(base)).toBeNull()
    expect(comprobarFirma({ ...base, firma: `${firma}\n`, etiqueta: '0.6.0' })).toBeNull()
  })
  it('rechaza una firma de otra llave', () => {
    expect(comprobarFirma({ ...base, firma: firmar(lista, par().privada) })).toMatch(/firma/)
  })
  it('rechaza una firma rota o vacía', () => {
    expect(comprobarFirma({ ...base, firma: '' })).toMatch(/firma/)
    expect(comprobarFirma({ ...base, firma: 'no es base64 !!' })).toMatch(/firma/)
    expect(comprobarFirma({ ...base, firma: Buffer.from(firma, 'base64').subarray(0, 20).toString('base64') })).toMatch(/firma/)
  })
  it('rechaza la lista si alguien la cambió después de firmarla', () => {
    const cambiada = Buffer.from(lista.toString().replace(huella('appimage'), huella('otro')))
    expect(comprobarFirma({ ...base, lista: cambiada, huella: huella('otro') })).toMatch(/firma/)
  })
  it('rechaza un instalador cuya huella no está en la lista firmada', () => {
    expect(comprobarFirma({ ...base, huella: huella('otro') })).toMatch(/huella/)
    expect(comprobarFirma({ ...base, nombre: 'Puzel-amd64.deb', huella: huella('appimage') })).toMatch(/huella/)
  })
  it('rechaza una lista firmada de otra versión (no se puede volver a una vieja con otra etiqueta)', () => {
    expect(comprobarFirma({ ...base, etiqueta: 'v9.9.9' })).toMatch(/otra versión/)
    const sinVersion = Buffer.from(lista.toString().split('\n').slice(1).join('\n'))
    expect(comprobarFirma({ ...base, lista: sinVersion, firma: firmar(sinVersion, privada) })).toMatch(/otra versión/)
  })
  it('no acepta llaves que no sean P-256', () => {
    const { privateKey, publicKey } = generateKeyPairSync('ed25519')
    expect(firmaBuena(lista, sign(null, lista, privateKey).toString('base64'), publicKey.export({ type: 'spki', format: 'pem' }).toString())).toBe(false)
    expect(firmaBuena(lista, firma, 'no es una llave')).toBe(false)
  })
  it('lee la lista como la deja sha256sum (con o sin asterisco, fin de línea de Windows)', () => {
    const l = leerLista(`# Puzel v1.2.3\r\n${huella('a')} *Puzel-Mac-Intel.dmg\r\nbasura\n`)
    expect(l.version).toBe('1.2.3')
    expect(l.huellas.get('Puzel-Mac-Intel.dmg')).toBe(huella('a'))
    expect(l.huellas.size).toBe(1)
  })
  it('entiende una firma hecha de verdad con cosign 3.1.7 (sign-blob --key, sin registro público)', () => {
    // par de prueba generado con «cosign generate-key-pair» y borrado después; solo queda la llave pública
    const pemCosign = '-----BEGIN PUBLIC KEY-----\nMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEa58+MqQ+8cq2NYl8TcQz0ST5BCGy\newV5mwQ9UlpeT/gvLQoMTWP2oGrbKblcr9sk/swXMjffLyfHAhAAn5LGug==\n-----END PUBLIC KEY-----\n'
    const listaCosign = Buffer.from(`# Puzel v0.6.0\n${huella('appimage')}  Puzel-x86_64.AppImage\n`)
    const firmaCosign = 'MEQCIF+Kbhqjv/MBSJ6c14PjNvptdqsZ0dGAD6cjHL8VmT8IAiA/pzNSW/2Qd5wn8qQdHMyQtNaJNgNPEUBobkAS2XeW/A=='
    expect(comprobarFirma({ ...base, lista: listaCosign, firma: firmaCosign, pem: pemCosign })).toBeNull()
    expect(comprobarFirma({ ...base, lista: listaCosign, firma: firmaCosign, pem })).toMatch(/firma/)
  })
})
