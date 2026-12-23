import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { clavesCodex, configCodex, deLaListaCodex, entradaCodex, fallaCodex, programaCodex } from '../src/codex'
import { t } from '../src/idioma'

const tmp = mkdtempSync(join(tmpdir(), 'puzel-codex-t-'))
/** Un pase inventado: vence en `horas`. */
const pase = (horas: number, quien = 'a') => ['x', Buffer.from(JSON.stringify({ exp: Date.now() / 1000 + horas * 3600, quien, 'https://api.openai.com/auth': { chatgpt_plan_type: 'free' } })).toString('base64url'), 'y'].join('.')
const sesion = (nombre: string, a: object | null, renueva?: string) => {
  const casa = join(tmp, nombre)
  mkdirSync(join(casa, 'bin'), { recursive: true })
  if (a) writeFileSync(join(casa, 'auth.json'), JSON.stringify(a))
  // un Codex de mentira: al pedirle que renueve, deja el pase nuevo en su archivo
  writeFileSync(join(casa, 'bin', 'codex'), `#!${process.execPath}
const fs = require('node:fs')
require('node:readline').createInterface({ input: process.stdin }).on('line', (l) => {
  const m = JSON.parse(l)
  const nuevo = ${JSON.stringify(renueva ?? null)}
  if (m.method === 'account/read' && m.params.refreshToken && nuevo) { const f = process.env.CODEX_HOME + '/auth.json', a = JSON.parse(fs.readFileSync(f)); a.tokens.access_token = nuevo; fs.writeFileSync(f, JSON.stringify(a)) }
  if (m.id !== undefined) console.log(JSON.stringify({ id: m.id, result: {} }))
})
`)
  chmodSync(join(casa, 'bin', 'codex'), 0o755)
  return { CODEX_HOME: casa, PATH: join(casa, 'bin'), HOME: casa } as NodeJS.ProcessEnv
}

it('entra solo con el pase corto: el que renueva la sesión no sale', async () => {
  const p = pase(100)
  const env = sesion('buena', { tokens: { access_token: p, refresh_token: 'renovador-1', id_token: 'identidad-1', account_id: 'cuenta-1' } })
  const e = await entradaCodex(false, env)
  expect(e).toEqual({ type: 'chatgptAuthTokens', accessToken: p, chatgptAccountId: 'cuenta-1', chatgptPlanType: 'free' })
  expect(JSON.stringify(e)).not.toContain('renovador')
  expect(clavesCodex(env)).toEqual([p, 'renovador-1', 'identidad-1'])
})
it('un pase por vencer, o que no sirvió, lo renueva el Codex de la persona', async () => {
  const nuevo = pase(200, 'nuevo')
  for (const [n, horas, renovar] of [['vencido', -1, false], ['por-vencer', 1, false], ['no-sirvio', 100, true]] as const)
    expect(await entradaCodex(renovar, sesion(n, { tokens: { access_token: pase(horas), account_id: 'c' } }, nuevo)), n).toMatchObject({ accessToken: nuevo })
})
it('sin sesión, o si no se pudo renovar, lo dice; con clave de API no entra', async () => {
  await expect(entradaCodex(false, sesion('nada', null))).rejects.toThrow(t('chat.codex.sin_sesion'))
  await expect(entradaCodex(false, sesion('muerta', { tokens: { access_token: pase(-5) } }))).rejects.toThrow(t('chat.codex.sin_sesion'))
  await expect(entradaCodex(true, sesion('igual', { tokens: { access_token: pase(100) } }))).rejects.toThrow(t('chat.codex.sin_sesion'))
  await expect(entradaCodex(false, sesion('api', { OPENAI_API_KEY: 'clave-de-api' }))).rejects.toThrow(t('chat.codex.solo_cuenta'))
})
it('sin internet no dice que falta la sesión; un pase que todavía sirve se usa igual', async () => {
  const roto = (n: string, horas: number, dice: string) => {
    const env = sesion(n, { tokens: { access_token: pase(horas), account_id: 'c' } })
    writeFileSync(join(env.CODEX_HOME!, 'bin', 'codex'), `#!${process.execPath}\nrequire('node:readline').createInterface({ input: process.stdin }).on('line', (l) => { const m = JSON.parse(l); if (m.id !== undefined) console.log(JSON.stringify(m.method === 'account/read' ? { id: m.id, error: { message: ${JSON.stringify(dice)} } } : { id: m.id, result: {} })) })\n`)
    return entradaCodex(false, env)
  }
  await expect(roto('sin-red', -1, 'error sending request for url')).rejects.toThrow(t('taller.aviso.falla_red'))
  await expect(roto('revocada', -1, 'refresh token was revoked')).rejects.toThrow(t('chat.codex.sin_sesion'))
  expect(await roto('por-vencer-sin-red', 1, 'error sending request for url')).toMatchObject({ type: 'chatgptAuthTokens' })
})
it('dos pedidos a la vez renuevan una sola vez', async () => {
  const env = sesion('juntos', { tokens: { access_token: pase(-1), account_id: 'c' } }, pase(90, 'nuevo'))
  const f = join(env.CODEX_HOME!, 'bin', 'codex')
  writeFileSync(f, readFileSync(f, 'utf8').replace("const fs = require('node:fs')", "const fs = require('node:fs'); fs.appendFileSync(process.env.CODEX_HOME + '/veces', 'x')"))
  const [a, b] = await Promise.all([entradaCodex(false, env), entradaCodex(false, env)])
  expect([a.accessToken === b.accessToken, readFileSync(join(env.CODEX_HOME!, 'veces'), 'utf8')]).toEqual([true, 'x'])
})
it('encuentra el programa de verdad detrás del guion de npm', () => {
  const m = join(tmp, 'npm', 'node_modules', '@openai')
  const v = join(m, `codex-linux-${process.arch}`, 'vendor', `${process.arch === 'arm64' ? 'aarch64' : 'x86_64'}-unknown-linux-musl`)
  mkdirSync(join(v, 'bin'), { recursive: true })
  mkdirSync(join(m, 'codex', 'bin'), { recursive: true })
  writeFileSync(join(m, `codex-linux-${process.arch}`, 'package.json'), '{}')
  for (const f of [join(v, 'bin', 'codex'), join(m, 'codex', 'bin', 'codex')]) (writeFileSync(f, ''), chmodSync(f, 0o755))
  expect(programaCodex(`/no/esta:${join(m, 'codex', 'bin')}`)).toEqual({ exe: join(v, 'bin', 'codex'), carpeta: v })
  expect(programaCodex(sesion('suelto', null).PATH)?.exe).toBe(join(tmp, 'suelto', 'bin', 'codex'))
  expect(programaCodex('/no/esta')).toBeNull()
  // pnpm: un guion de shell que llama al otro
  const pn = join(tmp, 'pnpm')
  mkdirSync(pn)
  writeFileSync(join(m, 'codex', 'bin', 'codex.js'), '')
  writeFileSync(join(pn, 'codex'), '#!/bin/sh\nbasedir=$(dirname "$0")\nexec node  "$basedir/../npm/node_modules/@openai/codex/bin/codex.js" "$@"\n')
  chmodSync(join(pn, 'codex'), 0o755)
  expect(programaCodex(pn)).toEqual({ exe: join(v, 'bin', 'codex'), carpeta: v })
})
it('la lista de modelos: el elegido primero, sin ocultos ni nombres raros', () => {
  expect(deLaListaCodex([{ id: 'b', displayName: 'B' }, { id: 'a-1', displayName: 'A <1>', isDefault: true }, { id: 'c', hidden: true }, { id: '--mal' }, null])).toEqual([{ id: 'a-1', nombre: 'A 1' }, { id: 'b', nombre: 'B' }])
  expect(deLaListaCodex([{ id: 'gpt-6-luna', displayName: 'GPT-6-Luna' }, { id: 'gpt-5.6-luna', displayName: 'GPT-5.6 Luna' }]).map((m) => m.nombre)).toEqual(['GPT-6 Luna', 'GPT-5.6 Luna'])
  expect(deLaListaCodex(undefined)).toEqual([])
})
it('los errores que Codex nombra se dicen en simple', () => {
  expect(fallaCodex({ codexErrorInfo: 'usageLimitExceeded' })).toBe(t('chat.codex.sin_cupo'))
  expect(fallaCodex({ codexErrorInfo: 'unauthorized' })).toBe(t('chat.codex.sin_sesion'))
  expect(fallaCodex({ codexErrorInfo: { httpConnectionFailed: { httpStatusCode: 503 } } })).toBe(t('taller.aviso.falla_red'))
  expect([fallaCodex({ message: 'otra cosa', codexErrorInfo: 'other' }), fallaCodex(null)]).toEqual(['', ''])
})
it('la configuración no obedece a la carpeta ni guarda la clave', () => {
  const c = configCodex('/home/ana/Puzel/mi "app"')
  for (const x of ['project_doc_max_bytes = 0', 'cli_auth_credentials_store = "ephemeral"', '[projects."/home/ana/Puzel/mi \\"app\\""]\ntrust_level = "untrusted"']) expect(c).toContain(x)
})
