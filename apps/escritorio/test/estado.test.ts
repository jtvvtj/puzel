import { masNueva } from '../src/actualizar'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { gira, partirTitulo, programaDe, Seguidor } from '../src/estado'

it('reconoce el programa por el comando', () => {
  expect(['claude', 'claude --resume', 'FOO=1 npx claude', '/home/a/.local/bin/claude -c', 'opencode', 'codex exec x', 'ls -la', 'for i in 1 2', ''].map(programaDe)).toEqual(['claude', 'claude', 'claude', 'claude', 'opencode', 'codex', 'otro', '', ''])
})
it('separa el símbolo que manda Claude Code de su título', () => {
  expect(partirTitulo('✳ Reseñas con estrellas')).toEqual({ simbolo: '✳', titulo: 'Reseñas con estrellas' })
  expect(partirTitulo('⠂ Reseñas')).toEqual({ simbolo: '⠂', titulo: 'Reseñas' })
  expect(partirTitulo('ana@pc: ~/x').simbolo).toBe('')
  expect([gira('✳'), gira('⠂'), gira('◐'), gira('')]).toEqual([false, true, true, false])
})
it('sigue una terminal: parte, trabaja, termina con aviso y vuelve', () => {
  const s = new Seguidor('a', '/x')
  s.empieza('claude')
  expect(s.e).toMatchObject({ programa: 'claude', titulo: 'Claude Code', trabajando: false })
  s.tituloNuevo('⠐ Reseñas', false)
  expect(s.e).toMatchObject({ titulo: 'Reseñas', trabajando: true, aviso: false })
  s.tituloNuevo('✳ Reseñas', false)
  expect(s.e).toMatchObject({ simbolo: '✳', trabajando: false, aviso: true })
  s.mirada()
  s.termina(true)
  expect(s.e).toMatchObject({ programa: '', titulo: 'Terminal', simbolo: '', aviso: false })
  // el título de la propia terminal no cambia el nombre de la pestaña
  expect(s.tituloNuevo('ana@pc: ~/x', true)).toBe(false)
  s.empieza('opencode')
  s.tituloNuevo('OC | Textos de los envíos', true)
  expect(s.e.titulo).toBe('Textos de los envíos')
})
it('las marcas de la terminal dicen qué comando empezó y cuándo terminó', () => {
  const t = execFileSync('bash', ['--rcfile', join(import.meta.dirname, '../recursos/puzel.bashrc'), '-i'], { input: 'true; echo hola\nfalse\nexit 0\n', encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, HOME: '/tmp' } })
  expect(t).toContain('\x1b]633;E;true\x07')
  expect(t).toContain('\x1b]633;E;false\x07')
  expect(t).toContain('\x1b]633;D;1\x07\x1b]633;A\x07')
})
it('sabe qué versión es más nueva', () => {
  expect([masNueva('v0.2.0', '0.1.9'), masNueva('0.1.0', '0.1.0'), masNueva('0.1.0', '0.2.0'), masNueva('1.0.0', '0.9.9'), masNueva('0.10.0', '0.9.0')]).toEqual([true, false, false, true, true])
})
