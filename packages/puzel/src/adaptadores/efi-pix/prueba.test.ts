import { mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { configEfi, consultarCobro, crearCobroPix, opcionesTls, primeraVez, registrarAviso, verificarAviso } from './modulo'

describe('adaptador Efí Pix', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => {
    s.cerrar()
    rmSync(f.carpeta, { recursive: true, force: true })
  })

  it('seguridad: ambiente explícito obligatorio (las credenciales no dicen de cuál son) y dirección de prueba solo local', () => {
    const { EFI_AMBIENTE: _, ...sinAmbiente } = f.env
    expect(() => configEfi(sinAmbiente)).toThrow(/falta EFI_AMBIENTE/)
    expect(() => configEfi({ ...f.env, EFI_AMBIENTE: 'homologação' })).toThrow(/sin tildes/)
    expect(() => configEfi({ ...f.env, EFI_CLIENT_SECRET: '' })).toThrow(/EFI_CLIENT_SECRET.*Homologação/)
    expect(() => configEfi({ ...f.env, EFI_CHAVE_PIX: '' })).toThrow(/EFI_CHAVE_PIX/)
    expect(configEfi({ ...f.env, EFI_AMBIENTE: 'produccion' }).url).toBe('https://pix.api.efipay.com.br')
    expect(configEfi({ ...f.env, EFI_URL: 'https://otro.example' }).url).toBe('https://pix-h.api.efipay.com.br')
  })

  it('el certificado: .p12 como pfx; .pem con certificado y llave juntos; nada de otros archivos', () => {
    expect(opcionesTls(f.env)).toEqual({ pfx: Buffer.from('certificado-de-mentira'), passphrase: '' })
    const pem = join(f.carpeta, 'cert.pem')
    writeFileSync(pem, '-----BEGIN CERTIFICATE-----\nAAA\n-----END CERTIFICATE-----\n-----BEGIN ' + 'PRIVATE KEY-----\nBBB\n-----END PRIVATE KEY-----\n')
    expect(opcionesTls({ EFI_CERTIFICADO: pem })).toMatchObject({ cert: expect.any(Buffer), key: expect.any(Buffer) })
    const soloCert = join(f.carpeta, 'solo.pem')
    writeFileSync(soloCert, '-----BEGIN CERTIFICATE-----\nAAA\n-----END CERTIFICATE-----\n')
    expect(() => opcionesTls({ EFI_CERTIFICADO: soloCert })).toThrow(/-nodes/)
    expect(() => opcionesTls({ EFI_CERTIFICADO: join(f.carpeta, 'no-existe.p12') })).toThrow(/no encuentro/)
    expect(() => opcionesTls({ EFI_CERTIFICADO: '/etc/passwd' })).toThrow(/\.p12/)
    expect(() => opcionesTls({ EFI_CERTIFICADO: f.carpeta + '.p12' })).toThrow(/no encuentro|no es un certificado/)
    expect(() => opcionesTls({})).toThrow(/Meus Certificados/)
  })

  it('seguridad: EFI_CERTIFICADO puede ser un enlace, pero se revisa el archivo final y no se muestra su ruta', () => {
    const destino = join(f.carpeta, 'secreto-destino')
    mkdirSync(destino, { recursive: true })
    // enlace a un certificado de verdad: funciona
    const real = join(destino, 'homologacion.p12')
    writeFileSync(real, 'certificado-por-enlace')
    const bueno = join(f.carpeta, 'enlace-bueno.p12')
    symlinkSync(real, bueno)
    expect(opcionesTls({ EFI_CERTIFICADO: bueno })).toEqual({ pfx: Buffer.from('certificado-por-enlace'), passphrase: '' })
    // enlace con nombre .p12 a un archivo que no es certificado: se rechaza por la extensión del archivo final
    const otro = join(destino, 'contraseñas.txt')
    writeFileSync(otro, 'no-es-un-certificado')
    const malo = join(f.carpeta, 'enlace-malo.p12')
    symlinkSync(otro, malo)
    const e1 = (() => { try { opcionesTls({ EFI_CERTIFICADO: malo }); return null } catch (e) { return e as Error } })()
    expect(e1?.message).toMatch(/enlace/)
    // enlace a un .p12 demasiado grande: se revisa el tamaño del archivo final
    const grande = join(destino, 'grande.p12')
    writeFileSync(grande, Buffer.alloc(200_000, 1))
    const aGrande = join(f.carpeta, 'enlace-grande.p12')
    symlinkSync(grande, aGrande)
    const e2 = (() => { try { opcionesTls({ EFI_CERTIFICADO: aGrande }); return null } catch (e) { return e as Error } })()
    expect(e2?.message).toMatch(/no es un certificado/)
    // enlace roto
    const roto = join(f.carpeta, 'enlace-roto.p12')
    symlinkSync(join(destino, 'no-existe.p12'), roto)
    const e3 = (() => { try { opcionesTls({ EFI_CERTIFICADO: roto }); return null } catch (e) { return e as Error } })()
    expect(e3?.message).toMatch(/no encuentro/)
    for (const e of [e1, e2, e3]) {
      expect(e).toBeInstanceOf(Error)
      expect(e!.message).not.toContain(destino)
      expect(e!.message).not.toContain('secreto-destino')
    }
  })

  it('crea el cobro Pix con token Basic → Bearer, monto en texto con dos decimales y la clave Pix', async () => {
    const c = await crearCobroPix({ monto: 4990, mensaje: 'Pedido 12', pagador: { documento: '529.982.247-25', nombre: 'Maria Souza' } }, f.env)
    expect(c).toMatchObject({ estado: 'ATIVA', copiaYPega: expect.stringMatching(/^000201/), expiraEn: 3600, pruebas: true })
    expect(c.txid).toMatch(/^[a-zA-Z0-9]{32}$/)
    const tok = s.llamadas.find((l) => l.ruta === '/oauth/token')!
    expect(tok.h.authorization).toBe(`Basic ${Buffer.from('Client_Id_falso:Client_Secret_falso').toString('base64')}`)
    expect(tok.cuerpo).toEqual({ grant_type: 'client_credentials' })
    const ll = s.llamadas.at(-1)!
    expect([ll.metodo, ll.ruta, ll.h.authorization]).toEqual(['PUT', `/v2/cob/${c.txid}`, 'Bearer token-falso-de-acceso'])
    expect(ll.cuerpo).toEqual({ calendario: { expiracao: 3600 }, devedor: { cpf: '52998224725', nome: 'Maria Souza' }, valor: { original: '49.90' }, chave: f.env.EFI_CHAVE_PIX, solicitacaoPagador: 'Pedido 12' })
    // el token se reusa mientras no vence
    await crearCobroPix({ monto: 5 }, f.env)
    expect(s.llamadas.filter((l) => l.ruta === '/oauth/token')).toHaveLength(1)
    expect((s.llamadas.at(-1)!.cuerpo as { valor: unknown }).valor).toEqual({ original: '0.05' })
  })

  it('pago completo: aviso con hmac, una sola vez, y cobro confirmado con el monto esperado', async () => {
    const c = await crearCobroPix({ monto: 4990 }, f.env)
    expect(await consultarCobro(c.txid, { monto: 4990 }, f.env)).toMatchObject({ pagado: false, estado: 'ATIVA' })
    const ev = f.pagar(c.txid)
    const a = verificarAviso(ev.crudo, ev.hmac, f.env)
    expect(a.pagos).toHaveLength(1)
    const p = a.pagos[0]!
    expect(p).toMatchObject({ txid: c.txid, monto: 4990 })
    expect(primeraVez(p.clave)).toBe(true)
    expect(primeraVez(p.clave)).toBe(false)
    expect(await consultarCobro(p.txid!, { monto: 4990 }, f.env)).toEqual({ pagado: true, estado: 'CONCLUIDA', txid: c.txid, monto: 4990, pagadoMonto: 4990, pagos: [p.endToEndId], pruebas: true, clave: `efi:${c.txid}` })
  })

  it('seguridad: avisos inventados con otros endToEndId para un cobro ya pagado no entregan dos veces', async () => {
    const c = await crearCobroPix({ monto: 4990 }, f.env)
    const ev = f.pagar(c.txid)
    const real = JSON.parse(ev.crudo).pix[0]
    let entregas = 0
    // sin mTLS ni hmac, cualquiera puede mandar avisos con el txid de un cobro pagado y endToEndId inventados
    for (const e2e of [real.endToEndId, 'E000000000000000000000000001', 'E000000000000000000000000002']) {
      const a = verificarAviso(JSON.stringify({ pix: [{ ...real, endToEndId: e2e }] }), ev.hmac, f.env)
      for (const p of a.pagos) {
        const r = await consultarCobro(p.txid!, { monto: 4990 }, f.env)
        expect(r.clave).toBe(`efi:${c.txid}`)
        if (r.pagado && primeraVez(r.clave)) entregas++
      }
    }
    expect(entregas).toBe(1)
  })

  it('seguridad: pago por menos, otro monto esperado, aviso sin hmac o con otro: no se da por pagado', async () => {
    const c = await crearCobroPix({ monto: 4990 }, f.env)
    f.pagar(c.txid, '1.00')
    expect((await consultarCobro(c.txid, {}, f.env)).pagado).toBe(false)
    await expect(consultarCobro(c.txid, { monto: 100 }, f.env)).rejects.toThrow(/no es el del pedido/)
    const ev = f.pagar(c.txid)
    expect(() => verificarAviso(ev.crudo, null, f.env)).toThrow(/hmac/)
    expect(() => verificarAviso(ev.crudo, 'otro-hmac-cualquiera-de-largo', f.env)).toThrow(/hmac/)
    expect(() => verificarAviso('{"nada":1}', ev.hmac, f.env)).toThrow(/forma esperada/)
    expect(() => verificarAviso(ev.crudo, 'x', { ...f.env, EFI_AVISO_HMAC: 'corto' })).toThrow(/muy corto/)
  })

  it('registra el aviso con ?hmac= y ?ignorar= (para que Efí no agregue /pix); solo https', async () => {
    expect(await registrarAviso('https://mi.app/efi/aviso', f.env)).toEqual({ webhookUrl: `https://mi.app/efi/aviso?hmac=${f.env.EFI_AVISO_HMAC}&ignorar=` })
    expect(s.llamadas.at(-1)!.ruta).toBe(`/v2/webhook/${f.env.EFI_CHAVE_PIX}`)
    await expect(registrarAviso('http://mi.app/aviso', f.env)).rejects.toThrow(/https/)
  })

  it('validaciones y errores sin mostrar las credenciales', async () => {
    const n = s.llamadas.length
    await expect(crearCobroPix({ monto: 49.9 }, f.env)).rejects.toThrow(/centavos/)
    await expect(crearCobroPix({ monto: 100, txid: 'con-guiones-no-vale-1234567890' }, f.env)).rejects.toThrow(/26 a 35/)
    await expect(crearCobroPix({ monto: 100, mensaje: 'x'.repeat(141) }, f.env)).rejects.toThrow(/140/)
    await expect(consultarCobro('../../oauth/token', {}, f.env)).rejects.toThrow(/26 a 35/)
    expect(s.llamadas.length).toBe(n)
    const e = await crearCobroPix({ monto: 100 }, { ...f.env, EFI_CLIENT_SECRET: 'secreto-equivocado' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó EFI_CLIENT_ID y EFI_CLIENT_SECRET/)
    expect(String(e)).not.toContain('secreto-equivocado')
    await expect(consultarCobro('a'.repeat(32), {}, f.env)).rejects.toThrow(/no encontró ese cobro/)
    await expect(crearCobroPix({ monto: 100 }, { ...f.env, EFI_CHAVE_PIX: 'otra-clave@correo.com' })).rejects.toThrow(/chave informada/)
    s.modo.v2 = 'falla'
    await expect(consultarCobro('a'.repeat(32), {}, f.env)).rejects.toThrow(/503/)
    s.modo.v2 = 'normal'
  })
})
