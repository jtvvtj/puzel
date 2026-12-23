import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { archivosDeVersion, archivosEntre, cambio, diferenciaEntre, fotoDe, guardarVersion, versiones, volverA } from '../src/versiones'

it('guarda, compara y vuelve atrás sin tocar los datos ni las claves', () => {
  const r = mkdtempSync(join(tmpdir(), 'puzel-versiones-'))
  const d = join(r, 'tienda')
  const pon = (f: string, t: string) => (mkdirSync(join(d, f, '..'), { recursive: true }), writeFileSync(join(d, f), t))
  pon('package.json', '{}')
  pon('src/page.tsx', 'uno')
  pon('.gitignore', 'src/\n') // la app no puede dejar algo fuera de las versiones
  pon('.env', 'CLAVE=1')
  pon('datos/app.db', 'pedidos 1')
  pon('node_modules/x/index.js', 'x')
  pon('.puzel/taller.json', '{"fase":"a"}')
  const fotos = mkdtempSync(join(tmpdir(), 'puzel-fotos-'))
  writeFileSync(join(fotos, 'computador.png'), 'foto')
  const a = guardarVersion(r, 'tienda', 'La tienda quedó lista', fotos)
  expect(a).toMatchObject({ texto: 'La tienda quedó lista', foto: true })
  expect(guardarVersion(r, 'tienda', 'igual').id).toBe(a.id)
  expect(cambio(r, 'tienda', a.id)).toBe(false)
  pon('src/page.tsx', 'dos')
  pon('src/nuevo.tsx', 'n')
  pon('datos/app.db', 'pedidos 1 y 2')
  pon('.puzel/taller.json', '{"fase":"b"}')
  expect(cambio(r, 'tienda', a.id)).toBe(true)
  guardarVersion(r, 'tienda', 'Con favoritos')
  expect(volverA(r, 'tienda', a.id)).toEqual({ paquetes: false, configIA: [] })
  expect(readFileSync(join(d, 'src/page.tsx'), 'utf8')).toBe('uno')
  expect(existsSync(join(d, 'src/nuevo.tsx'))).toBe(false)
  expect(readFileSync(join(d, 'datos/app.db'), 'utf8')).toBe('pedidos 1 y 2')
  expect(readFileSync(join(d, '.env'), 'utf8')).toBe('CLAVE=1')
  expect(readFileSync(join(d, '.puzel/taller.json'), 'utf8')).toContain('"b"')
  expect(versiones(r, 'tienda').map((v) => v.texto)).toEqual(['Volví a: La tienda quedó lista', 'Con favoritos', 'La tienda quedó lista'])
  expect(String(fotoDe(r, 'tienda', versiones(r, 'tienda')[0]!.id))).toBe('foto')
  expect(() => volverA(r, 'tienda', 'f'.repeat(40))).toThrow('no existe')
  expect(() => volverA(r, 'tienda', '--help')).toThrow('no existe')
  // un repositorio escondido, con una orden propia en su configuración, no llega a correr
  const malo = join(r, 'corrio')
  mkdirSync(join(d, 'src/sub'))
  spawnSync('git', ['init', '-q', join(d, 'src/sub')])
  writeFileSync(join(d, 'src/sub/.git/config'), `[core]\n\trepositoryformatversion = 0\n\tfsmonitor = "touch ${malo}"\n`)
  expect(() => guardarVersion(r, 'tienda', 'x')).toThrow('escondido')
  expect(() => cambio(r, 'tienda', a.id)).toThrow('escondido')
  expect(existsSync(malo)).toBe(false)
  rmSync(join(d, 'src/sub'), { recursive: true })
  symlinkSync('/etc/passwd', join(d, 'src/enlace'))
  expect(() => guardarVersion(r, 'tienda', 'x')).toThrow('enlace')
  rmSync(r, { recursive: true })
})

it('un «usa este en vez de aquel» que deje una IA en el Git de la app no esconde lo que cambió', () => {
  const r = mkdtempSync(join(tmpdir(), 'puzel-versiones-'))
  const d = join(r, 'tienda')
  mkdirSync(d)
  writeFileSync(join(d, 'a.txt'), 'bueno\n')
  writeFileSync(join(d, '.env'), 'CLAVE=1')
  const a = guardarVersion(r, 'tienda', 'uno').id
  writeFileSync(join(d, 'a.txt'), 'malo\n')
  const b = guardarVersion(r, 'tienda', 'dos').id
  const git = (...x: string[]) => spawnSync('git', ['-C', d, ...x], { encoding: 'utf8' }).stdout.trim()
  git('replace', git('rev-parse', `${b}:a.txt`), git('rev-parse', `${a}:a.txt`))
  git('replace', b, a)
  // un Git cualquiera sí se lo cree
  expect(git('diff', a, b)).toBe('')
  expect(diferenciaEntre(r, 'tienda', a, b)).toContain('+malo')
  expect(archivosEntre(r, 'tienda', a, b)).toEqual(['a.txt'])
  expect([...archivosDeVersion(r, 'tienda', b)]).toEqual(['a.txt'])
  rmSync(r, { recursive: true })
})
