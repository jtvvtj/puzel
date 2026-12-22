import { homedir } from 'node:os'
import { expect, it } from 'vitest'
import { elFinal, esGenerico, explicarFalla, LARGO_DETALLE, sinSecretos, sumarRegistro } from '../src/falla-asistente'
import { t } from '../src/idioma'

const error = 'Unexpected server error. Check server logs for details.'
const renglon = (causa: string, ref = 'err_9a3cdcb0') => `timestamp=2026-12-22T23:05:28.604Z level=ERROR run=74fd7d0f message=failed ref=${ref} error=${JSON.stringify(causa)} cause=${JSON.stringify(`${causa}\n    at <anonymous> (/$bunfs/root/chunk-asxe09sd.js:439:94601)`)}`
// lo que escribe OpenCode 1.18.35 cuando no puede bajar su lista de modelos (copiado de una corrida real)
const SIN_LISTA = [
  'timestamp=2026-12-22T23:05:27.649Z level=ERROR run=74fd7d0f message="Failed to fetch models.dev" cause="Cause([Fail(HttpClientError: StatusCode: non 2xx status code (403 GET https://models.opencode.ai/api.json))])"',
  'timestamp=2026-12-22T23:05:28.589Z level=ERROR run=74fd7d0f message="share subscriber failed" type=message.updated cause="Cause([Fail(ProviderModelNotFoundError: Model not found: opencode-go/hy4-flash.)])"',
  renglon('ProviderModelNotFoundError: Model not found: opencode-go/hy4-flash. Did you mean: deepseek-v4-flash?'),
].join('\n')

it('reconoce el error que no dice nada, y no toca los que sí dicen', () => {
  for (const x of [error, 'UnknownError', 'Internal server error']) expect(esGenerico(x), x).toBe(true)
  for (const x of ['Overloaded', 'se cayó', 'Model not found: x/y']) expect(esGenerico(x), x).toBe(false)
  expect(explicarFalla({ error: 'se cayó', registro: SIN_LISTA }).texto).toBe('se cayó')
})
it('saca la causa del registro y la dice en simple', () => {
  const de = (registro: string, ref?: string) => explicarFalla({ error, ref, registro }).texto
  expect(de(SIN_LISTA, 'err_9a3cdcb0')).toBe(t('taller.aviso.falla_red'))
  expect(de(renglon('ProviderModelNotFoundError: Model not found: a/b'))).toBe(t('taller.aviso.falla_modelo'))
  expect(de(renglon('Error: ENOSPC: no space left on device, write'))).toBe(t('taller.aviso.falla_disco'))
  expect(de(renglon('AI_APICallError: Unauthorized'))).toBe(t('taller.aviso.falla_sesion'))
  expect(de(renglon('AI_APICallError: Service Unavailable'))).toBe(t('taller.aviso.falla_ocupado'))
  expect(de(renglon('TypeError: x is not a function'))).toBe(t('taller.aviso.falla_con_causa', { causa: 'TypeError: x is not a function' }))
  expect(de('')).toBe(t('taller.aviso.falla_sin_causa'))
  // manda el renglón con la misma referencia, no el último
  expect(de(`${renglon('Error: ENOSPC', 'err_1')}\n${renglon('Unauthorized', 'err_2')}`, 'err_1')).toBe(t('taller.aviso.falla_disco'))
  // el modelo chico que pone títulos no cuenta
  expect(de('level=ERROR message="stream error" small=true error.error="Unauthorized"')).toBe(t('taller.aviso.falla_sin_causa'))
  // si se cerró callado y no se entiende por qué, no agrega nada
  expect(explicarFalla({ error: '', registro: 'algo raro' })).toEqual({ texto: '', detalle: 'algo raro' })
})
it('quita claves, sesiones, correos y rutas, y deja lo que ayuda', () => {
  const x = sinSecretos(`clave-prestada Bearer abc.def-123 apiKey="qwerty12" "token":"zxcvb" authorization: Bearer hola99 sk-ant-abcdef123 eyJhbGciOi.eyJzdWIi.firma ses_d6006804effe yo@correo.cl ${homedir()}/Puzel/mi-app/x.ts:12 /home/otra/cosa C:\\Users\\Ana\\x https://u:p4ss@sitio.com/a?key=1234 AbCdEf0123456789AbCdEf0123456789`, ['clave-prestada'])
  for (const s of ['clave-prestada', 'abc.def', 'qwerty12', 'zxcvb', 'hola99', 'ant-abcdef', 'eyJ', 'd6006804', 'correo.cl', homedir(), 'mi-app', 'otra', 'Ana', 'p4ss', '1234', 'AbCdEf']) expect(x, s).not.toContain(s)
  expect(x).toContain('https://sitio.com/a')
  const util = 'ProviderModelNotFoundError: Model not found: opencode-go/hy4-flash. Did you mean: deepseek-v4-flash-vision-exp? (403 GET https://models.opencode.ai/api.json)'
  expect(sinSecretos(util)).toBe(util)
})
it('lo que se guarda tiene un largo máximo', () => {
  let r = ''
  for (let i = 0; i < 200; i++) r = sumarRegistro(r, renglon(`falla ${i} ${'palabra '.repeat(900)}`))
  expect(r.length).toBeLessThanOrEqual(12_000)
  expect(explicarFalla({ error, registro: r }).detalle.length).toBeLessThanOrEqual(LARGO_DETALLE)
})
it('no se vuelve lento con lo que escriba el asistente', () => {
  const t0 = Date.now()
  for (const x of ['token', 'a', 'https://', 'a@', 'sk-', '"', 'x="', 'a.', ' :', '\\n ']) {
    const largo = x.repeat(Math.ceil(60_000 / x.length))
    sinSecretos(largo)
    explicarFalla({ error, registro: `level=ERROR error="${largo.slice(0, 11_000)}` })
  }
  expect(Date.now() - t0).toBeLessThan(2000)
})
it('una clave cortada por el tope no queda a medias', () => {
  expect(elFinal(`clave-secreta-larga\n${'x'.repeat(90)}\n`, 100)).toBe(`${'x'.repeat(90)}\n`)
  expect(elFinal('corto', 100)).toBe('corto')
})
it('más datos ajenos que no deben verse, y números que sí', () => {
  const x = sinSecretos(String.raw`C:\Users\Ana Perez\secreto \\wsl.localhost\Ubuntu\home\ana\x npm_abcdef12 gsk_abcdef12 ${'AKIA' + 'ABCDEFGH'.repeat(2)} {"key":"valor9"} tokens: 210000` + '\nCookie: a=b1; sesion=zzz')
  for (const s of ['Perez', 'secreto', 'ana', 'abcdef12', 'ABCDEFGH', 'valor9', 'b1', 'zzz']) expect(x, s).not.toContain(s)
  expect(x).toContain('tokens: 210000')
  expect(sinSecretos('token: 123456')).not.toContain('123456')
})
it('un servicio de este computador que no contesta no es falta de internet', () => {
  expect(explicarFalla({ error, registro: renglon('Error: connect ECONNREFUSED 127.0.0.1:4100') }).texto).not.toBe(t('taller.aviso.falla_red'))
  expect(explicarFalla({ error, registro: renglon('Error: connect ECONNREFUSED 104.18.2.2:443') }).texto).toBe(t('taller.aviso.falla_red'))
})
