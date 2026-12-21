import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { deducirArranque, guardarArranque, leerArranque, validarArranque } from '../src/perfiles/arranque'
import { detectar, listar, toml } from '../src/perfiles/detectar'
import { puedeUsarEncierro } from '../src/perfiles/herramientas'
import { copiar, leerPerfil, pedirPerfil, repoDeGitHub, revisarPerfil } from '../src/perfiles/index'
import type { ReglaPerfil } from '../src/perfiles/tipos'
import * as U from '../src/perfiles/universales'

const carpetas: string[] = []
const nueva = (archivos: Record<string, string | Buffer> = {}) => {
  const d = mkdtempSync(join(tmpdir(), 'perfil-'))
  carpetas.push(d)
  for (const [k, v] of Object.entries(archivos)) {
    mkdirSync(dirname(join(d, k)), { recursive: true })
    writeFileSync(join(d, k), v)
  }
  return d
}
afterEach(() => {
  for (const d of carpetas.splice(0)) rmSync(d, { recursive: true, force: true })
})
const m0 = (x: Partial<U.Medidas> = {}): U.Medidas => ({ porQue: {}, ...x })
const est = (r: ReglaPerfil) => r.estado
const PERFIL = { lenguajes: ['javascript'], manifiestos: [], terminal: true, motivo: '', web: false, tipos: [] }
const existe = (d: string) => (rel: string) => listar(d).includes(rel) || listar(d).some((f) => f.startsWith(`${rel}/`))

describe('qué tipo de software es', () => {
  it('reconoce programas de terminal en Go, Rust, Python y Node, y apps web', () => {
    expect(detectar(nueva({ 'go.mod': 'module ejemplo.com/hola\n', 'main.go': 'package main\nfunc main(){}\n' })).terminal).toBe(true)
    expect(detectar(nueva({ 'Cargo.toml': '[package]\nname="x"\n[dependencies]\nclap = "4"\n', 'src/main.rs': 'fn main(){}' })).terminal).toBe(true)
    expect(detectar(nueva({ 'Cargo.toml': '[package]\nname="x"\n[dependencies]\naxum = "0.8"\n', 'src/main.rs': 'fn main(){}' })).terminal).toBe(false)
    expect(detectar(nueva({ 'pyproject.toml': '[project]\nname="x"\n[project.scripts]\nx = "x:main"\n' })).terminal).toBe(true)
    expect(detectar(nueva({ 'package.json': '{"name":"x","bin":"cli.js"}' })).terminal).toBe(true)
    const web = detectar(nueva({ 'package.json': '{"dependencies":{"react":"19","vite":"8"}}', 'src/a.tsx': '' }))
    expect(web).toMatchObject({ terminal: false, web: true, lenguajes: ['typescript'] })
  })
  it('lee TOML simple', () => {
    const t = toml('[package]\nname = "hexyl"\nversion = "0.16.0" # comentario\n[[bin]]\nname = "hx"\n[dependencies]\nclap = { version = "4" }\n')
    expect(t.get('package')![0]).toMatchObject({ name: 'hexyl', version: '0.16.0' })
    expect(t.get('bin')![0]!.name).toBe('hx')
  })
  it('no entra a enlaces ni a carpetas de paquetes', () => {
    const d = nueva({ 'a.py': '', 'node_modules/x/i.js': '', '.git/HEAD': '' })
    symlinkSync('/etc', join(d, 'enlace'))
    expect(listar(d)).toEqual(['a.py'])
  })
})

describe('ficha de arranque', () => {
  it('deduce cómo se instala, compila, prueba y llama en cada lenguaje', () => {
    const rs = deducirArranque(nueva({ 'Cargo.toml': '[package]\nname = "hexyl"\n', 'src/main.rs': '' }))
    expect(rs).toMatchObject({ lenguaje: 'rust', programa: ['target/debug/hexyl'] })
    expect(rs.probar[0]!.cmd).toEqual(['cargo', 'test', '--offline', '--quiet'])
    expect(rs.instalar[0]!.red).toBe(true)
    const go = deducirArranque(nueva({ 'go.mod': 'module github.com/tomnomnom/gron\n', 'main.go': 'package main\n' }))
    expect(go.programa).toEqual(['.puzel-bin/gron'])
    expect(go.compilar.map((p) => p.cmd.join(' '))).toContain('go build -o .puzel-bin/gron .')
    const py = deducirArranque(nueva({ 'pyproject.toml': '[project]\nname = "tabulate"\n[project.scripts]\ntabulate = "tabulate:_main"\n[project.optional-dependencies]\ntest = ["pytest"]\n', 'test/test_api.py': '' }))
    expect(py.programa).toEqual(['.puzel-venv/bin/tabulate'])
    expect(py.instalar.some((p) => p.cmd.includes('.[test]'))).toBe(true)
    expect(py.probar[0]!.cmd.slice(1, 3)).toEqual(['-m', 'pytest'])
    const js = deducirArranque(nueva({ 'package.json': '{"bin":{"x":"./bin/x.js"},"scripts":{"test":"node --test","build":"tsc"}}', 'package-lock.json': '{}' }))
    expect(js).toMatchObject({ programa: ['node', 'bin/x.js'] })
    expect(js.instalar[0]!.cmd.slice(0, 3)).toEqual(['npm', 'ci', '--ignore-scripts'])
    const dc = deducirArranque(nueva({ 'docker-compose.yml': 'services:\n  web:\n    ports: ["8080:80"]\n', 'Makefile': 'test:\n\tgo test\n' }))
    expect(dc).toMatchObject({ puerto: 8080 })
    expect(dc.probar[0]!.cmd).toEqual(['make', 'test'])
  })
  it('se guarda fuera de la app, limpia lo que viene de afuera, y la confirmada manda', () => {
    const raiz = nueva()
    const app = nueva({ 'go.mod': 'module x\n' })
    const f = validarArranque({ probar: [{ cmd: ['go', 'test', '-run', 'X\u0000'] }, { cmd: [] }, 'basura'], programa: [], puerto: 99999, confirmada: true }, deducirArranque(app))
    expect(f.probar).toEqual([{ cmd: ['go', 'test', '-run', 'X'] }])
    expect(f).toMatchObject({ programa: null, puerto: null, confirmada: true })
    guardarArranque(raiz, 'mi-app', f)
    expect(readFileSync(join(raiz, '.puzel', 'arranque', 'mi-app.json'), 'utf8')).toContain('go')
    expect(leerArranque(raiz, 'mi-app')!.probar).toEqual(f.probar)
    expect(leerPerfil(raiz, 'mi-app', app).arranque.probar).toEqual(f.probar)
  })
  it('la copia de trabajo no lleva enlaces, .env reales, .git ni paquetes', () => {
    const d = nueva({ 'a.txt': 'a', '.env': 'CLAVE=secreta', '.env.example': 'CLAVE=', '.git/config': '', 'node_modules/x.js': '' })
    symlinkSync('/etc/passwd', join(d, 'enlace'))
    const destino = join(nueva(), 'copia')
    copiar(d, destino)
    expect(listar(destino).sort()).toEqual(['.env.example', 'a.txt'])
  })
})

describe('reglas universales (cada una falla a propósito)', () => {
  it('UNI-01/02: claves en el código y en el historial (sin mostrar la clave)', () => {
    const h = U.leerGitleaks(JSON.stringify([{ File: 'src/pago.js', StartLine: 3, RuleID: 'stripe-access-token', Secret: 'REDACTED', Match: 'REDACTED' }, { File: 'test/fixtures/a.js', StartLine: 1, RuleID: 'x' }]))
    const r = U.uni01(m0({ claves: h }))
    expect(est(r)).toBe('falta')
    expect(r.donde).toEqual(['src/pago.js, renglón 3 (stripe-access-token)'])
    expect(JSON.stringify(r)).not.toContain('REDACTED')
    expect(est(U.uni01(m0({ claves: [] })))).toBe('cumple')
    expect(est(U.uni02(m0({ historial: [{ archivo: 'viejo.js', linea: 1, tipo: 'aws', commit: 'abc' }] })))).toBe('falta')
    expect(est(U.uni02(m0({ historial: null, porQue: { historial: 'sin git' } })))).toBe('sin-medir')
    expect(() => U.leerGitleaks('')).toThrow()
  })
  it('UNI-03: .env subido, o variables sin ejemplo (solo nombres, nunca valores)', () => {
    const d = nueva({ 'app.py': 'import os\nk = os.environ["STRIPE_KEY"]\np = os.getenv("PATH")\n', '.env': 'STRIPE_KEY=sk_live_valor_real' })
    expect(est(U.uni03(d, listar(d), m0({ enGit: ['.env', 'app.py'] })))).toBe('falta')
    const r = U.uni03(d, listar(d), m0({ enGit: ['app.py'] }))
    expect(r.estado).toBe('falta')
    expect(r.donde).toEqual(['STRIPE_KEY (se lee en app.py)'])
    expect(JSON.stringify(r)).not.toContain('valor_real')
    writeFileSync(join(d, '.env.example'), 'STRIPE_KEY=\n')
    expect(est(U.uni03(d, listar(d), m0({ enGit: ['app.py', '.env.example'] })))).toBe('cumple')
  })
  it('UNI-06: falta la lista exacta de versiones', () => {
    const d = nueva({ 'package.json': '{"dependencies":{"a":"1"}}', 'go.mod': 'module x\nrequire y v1\n' })
    const r = U.uni06(d, listar(d), PERFIL, m0())
    expect(r.estado).toBe('falta')
    expect(r.donde!.length).toBe(2)
    writeFileSync(join(d, 'package-lock.json'), '{}')
    writeFileSync(join(d, 'go.sum'), '')
    expect(est(U.uni06(d, listar(d), PERFIL, m0()))).toBe('cumple')
    expect(est(U.uni06(d, listar(d), PERFIL, m0({ enGit: ['package.json'] })))).toBe('falta')
  })
  it('UNI-08/09/15: lee OSV-Scanner y dice a qué versión subir', () => {
    const osv = JSON.stringify({ results: [{ packages: [
      { package: { name: 'lodash', version: '4.17.15', ecosystem: 'npm' }, licenses: ['MIT'], groups: [{ ids: ['GHSA-1'], max_severity: '9.8' }], vulnerabilities: [{ id: 'GHSA-1', summary: 'inyección', affected: [{ package: { name: 'lodash' }, ranges: [{ events: [{ introduced: '0' }, { fixed: '4.17.21' }] }] }] }] },
      { package: { name: 'raro', version: '1.0.0', ecosystem: 'npm' }, licenses: ['UNKNOWN'] },
      { package: { name: 'gpl', version: '2.0.0', ecosystem: 'PyPI' }, licenses: ['GPL-3.0-only'] },
    ] }] })
    const m = m0({ paquetes: U.leerOsv(osv) })
    expect(est(U.uni08(m))).toBe('falta')
    expect(U.uni09(m).donde).toEqual(['sube lodash de 4.17.15 a 4.17.21 (GHSA-1)'])
    const l = U.uni15(m)
    expect(l.estado).toBe('falta')
    expect(l.donde!.join(' ')).toMatch(/gpl: GPL-3.0-only \(obliga/)
    expect(est(U.uni08(m0({ paquetes: [] })))).toBe('cumple')
    expect(est(U.uni08(m0({ paquetes: null })))).toBe('sin-medir')
  })
  it('UNI-11: paquetes de git o de carpetas de afuera', () => {
    const d = nueva({ 'package.json': '{"dependencies":{"a":"github:x/y","b":"^1.0.0","c":"user/repo#main"}}', 'Cargo.toml': '[dependencies]\nz = { git = "https://g/z", branch = "main" }\n', 'requirements.txt': 'requests==2.0\nfoo @ git+https://github.com/x/foo\n' })
    const r = U.uni11(d, listar(d))
    expect(r.estado).toBe('falta')
    expect(r.donde!.length).toBe(4)
    expect(est(U.uni11(nueva({ 'package.json': '{"dependencies":{"b":"^1.0.0"}}' }), ['package.json']))).toBe('cumple')
  })
  it('UNI-12/30/31: robot de actualizaciones, SECURITY.md y CI con pruebas', () => {
    expect(est(U.uni12(['a.js']))).toBe('falta')
    expect(est(U.uni12(['.github/dependabot.yml']))).toBe('cumple')
    const d = nueva({ 'SECURITY.md': 'Escríbenos.', '.github/workflows/ci.yml': 'on: [push]\njobs:\n  a:\n    steps:\n      - run: echo hola\n' })
    expect(est(U.uni30(d, listar(d)))).toBe('falta')
    expect(est(U.uni31(d, listar(d)))).toBe('falta')
    writeFileSync(join(d, 'SECURITY.md'), 'Escribe a seguridad@ejemplo.cl')
    writeFileSync(join(d, '.github/workflows/ci.yml'), 'on:\n  pull_request:\njobs:\n  a:\n    steps:\n      - run: go test ./...\n')
    expect(est(U.uni30(d, listar(d)))).toBe('cumple')
    expect(est(U.uni31(d, listar(d)))).toBe('cumple')
    expect(est(U.uni31(nueva({ 'a.go': '' }), ['a.go']))).toBe('falta')
  })
  it('UNI-13/14: licencia ausente, rara, o distinta de la del archivo de paquetes', () => {
    expect(est(U.uni13(nueva({ 'a.js': '' }), ['a.js']))).toBe('falta')
    const rara = nueva({ LICENSE: 'Haz lo que quieras pero no me culpes.' })
    expect(U.uni13(rara, listar(rara)).detalle).toMatch(/no la reconozco/)
    const gpl = nueva({ LICENSE: 'GNU GENERAL PUBLIC LICENSE\nVersion 3, 29 June 2007', 'package.json': '{"license":"MIT"}' })
    expect(U.uni13(gpl, listar(gpl)).detalle).toMatch(/copyleft/)
    expect(est(U.uni14(gpl, listar(gpl)))).toBe('falta')
    const dual = nueva({ 'LICENSE-MIT': 'Permission is hereby granted, free of charge, to any person', 'LICENSE-APACHE': 'Apache License\nVersion 2.0, January 2004', 'Cargo.toml': '[package]\nlicense = "MIT OR Apache-2.0"\n' })
    expect(est(U.uni13(dual, listar(dual)))).toBe('cumple')
    expect(est(U.uni14(dual, listar(dual)))).toBe('cumple')
  })
  it('UNI-16: código copiado sin su licencia', () => {
    const d = nueva({ 'third_party/lib/x.c': '', 'a.c': '' })
    expect(est(U.uni16(d, ['third_party'], listar(d)))).toBe('falta')
    writeFileSync(join(d, 'third_party/lib/LICENSE'), 'MIT')
    expect(est(U.uni16(d, ['third_party'], listar(d)))).toBe('cumple')
  })
  it('UNI-17/18/19/23: instala, compila, arranca y sus pruebas pasan', () => {
    const bien = { cmd: ['x'], codigo: 0, vencido: false, ms: 10, cola: '' }
    const mal = { cmd: ['cargo', 'build'], codigo: 101, vencido: false, ms: 10, cola: 'error[E0425]: cannot find value' }
    expect(est(U.uni17(m0({ instalar: [mal] })))).toBe('falta')
    expect(est(U.uni17(m0({ instalar: [{ ...mal, codigo: 127, cola: 'composer: not found' }] })))).toBe('sin-medir')
    expect(est(U.uni18(m0({ instalar: [bien], compilar: [mal] })))).toBe('falta')
    expect(est(U.uni19(PERFIL, m0({ compilar: [bien], ayuda: { ...bien, codigo: 2 } })))).toBe('falta')
    const fallan = U.uni23(m0({ instalar: [bien], compilar: [bien], probar: [{ ...mal, cmd: ['pytest'], codigo: 1, cola: 'FAILED test_a.py::test_x\n1 failed, 9 passed in 0.1s' }] }))
    expect(fallan).toMatchObject({ estado: 'falta' })
    expect(fallan.detalle).toMatch(/9 pasan, 1 fallan/)
    expect(U.contarPruebas('test result: ok. 12 passed; 0 failed; 0 ignored')).toEqual({ pasan: 12, fallan: 0 })
    expect(U.contarPruebas('ok  \tgithub.com/x/a\t0.1s\nFAIL\tgithub.com/x/b\n')).toEqual({ pasan: 1, fallan: 1 })
  })
  it('UNI-22/27/29: sin pruebas, README pobre y enlaces rotos', () => {
    const d = nueva({ 'README.md': '# x\n\n[guía](docs/guia.md) y [bien](LICENSE)\n', LICENSE: 'MIT', 'main.go': '' })
    expect(est(U.uni22(d, listar(d)))).toBe('falta')
    expect(U.uni27(d, listar(d)).detalle).toMatch(/qué es, cómo instalarlo, cómo usarlo, cómo probarlo/)
    const r = U.uni29(d, listar(d), existe(d))
    expect(r.estado).toBe('falta')
    expect(r.donde).toEqual(['README.md, renglón 3: «docs/guia.md» no existe'])
    writeFileSync(join(d, 'main_test.go'), 'func TestA(t *testing.T){}\n')
    writeFileSync(join(d, 'README.md'), '# x\n\nUn programa que convierte archivos de texto en tablas bonitas para la terminal.\n\n## Instalación\n\n```\ngo install x@latest\n```\n\n## Uso\n\nx archivo\n\n## Pruebas\n\ngo test ./...\n')
    expect(est(U.uni22(d, listar(d)))).toBe('cumple')
    expect(est(U.uni27(d, listar(d)))).toBe('cumple')
  })
  it('UNI-32/33/34: workflows peligrosos, con todos los permisos y sin fijar', () => {
    const wf = 'on: pull_request_target\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@v4\n        with:\n          ref: ${{ github.event.pull_request.head.sha }}\n      - run: echo "${{ github.event.issue.title }}"\n'
    const d = nueva({ '.github/workflows/x.yml': wf, Dockerfile: 'FROM node\nRUN x\n' })
    const l = listar(d)
    expect(U.uni32(d, l).donde!.length).toBe(2)
    expect(est(U.uni33(d, l))).toBe('falta')
    expect(U.uni34(d, l).donde!.length).toBe(2)
    const bien = nueva({ '.github/workflows/x.yml': 'on: push\npermissions:\n  contents: read\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@08eba0b27e820071cde6df949e0beb9ba4906955\n      - run: echo "${{ github.sha }}"\n', Dockerfile: 'FROM node:24-slim AS b\nFROM b\nUSER node\n' })
    const lb = listar(bien)
    expect([U.uni32(bien, lb), U.uni33(bien, lb), U.uni34(bien, lb)].map(est)).toEqual(['cumple', 'cumple', 'cumple'])
    expect(est(U.uni33(nueva(), []))).toBe('sin-medir')
  })
  it('UNI-35/36: programas compilados guardados y Dockerfile como administrador', () => {
    const elf = Buffer.from([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1, 0])
    const d = nueva({ 'herramienta': elf, 'lib/x.dll': 'MZ', 'testdata/ok.bin': elf, Dockerfile: 'FROM alpine:3\nENV API_KEY=abc123\nADD https://x.cl/a.tgz /a\n' })
    const leerB = (rel: string) => readFileSync(join(d, rel))
    expect(U.uni35(d, listar(d), m0(), leerB).donde).toEqual(['herramienta (programa compilado)', 'lib/x.dll'])
    expect(U.uni36(d, listar(d)).donde!.length).toBe(3)
  })
  it('UNI-39/40/43/44: versión distinta, sin CHANGELOG, abandonado, puntaje bajo', () => {
    const d = nueva({ 'Cargo.toml': '[package]\nversion = "0.9.0"\n', 'CHANGELOG.md': '## 0.8.0\n' })
    expect(U.uni39(d, m0({ etiqueta: 'v1.0.0', version: 'x 0.9.0' })).estado).toBe('falta')
    expect(U.uni39(d, m0({ version: 'x 0.9.1' })).estado).toBe('falta')
    expect(U.uni39(d, m0({ etiqueta: 'v0.9.0', version: 'x 0.9.0' })).estado).toBe('cumple')
    expect(est(U.uni40(d, listar(d)))).toBe('falta')
    expect(est(U.uni43(m0({ ultimoCambio: Date.now() / 1000 - 200 * 86400 })))).toBe('falta')
    expect(est(U.uni43(m0({ ultimoCambio: Date.now() / 1000, archivado: true })))).toBe('falta')
    expect(est(U.uni44(m0({ scorecard: { puntaje: 3.1, ceros: ['Code-Review'] } })))).toBe('falta')
    expect(repoDeGitHub(nueva({ '.git/config': '[remote "origin"]\n\turl = git@github.com:sharkdp/hexyl.git\n' }))).toBe('sharkdp/hexyl')
  })
})

// Corren de verdad, encerrados (Linux/WSL). Los programas falsos están en test/perfiles/.
describe.runIf(puedeUsarEncierro())('programas de terminal, encerrados', () => {
  const programa = (cual: 'malo' | 'bueno') => {
    const d = nueva()
    copyFileSync(join(__dirname, 'perfiles', `${cual}.py`), join(d, '__main__.py'))
    return revisarPerfil(d, { ficha: { ...deducirArranque(d), programa: ['python3', '__main__.py'] }, sinInternet: true, saltar: ['herramientas'] })
  }
  it('el programa hecho mal falla cada regla de terminal', async () => {
    const r = await programa('malo')
    const t = r.secciones.find((s) => s.id === 'terminal')!
    expect(Object.fromEntries(t.reglas.map((x) => [x.id, x.estado]))).toEqual({ 'TER-01': 'falta', 'TER-06': 'falta', 'TER-07': 'falta', 'TER-08': 'falta', 'TER-10': 'falta', 'TER-11': 'falta', 'TER-13': 'falta', 'TER-14': 'falta', 'TER-15': 'falta', 'TER-17': 'falta', 'TER-26': 'falta', 'TER-28': 'falta' })
  }, 120_000)
  it('el programa hecho bien las cumple todas', async () => {
    const r = await programa('bueno')
    const t = r.secciones.find((s) => s.id === 'terminal')!
    expect(t.reglas.filter((x) => x.estado !== 'cumple').map((x) => `${x.id}: ${x.detalle}`)).toEqual([])
    expect(r.secciones[0]!.reglas.find((x) => x.id === 'UNI-39')!.estado).toBe('cumple')
  }, 120_000)
  it('corre las pruebas de la app sin internet y la ficha guardada manda', async () => {
    const raiz = nueva()
    const app = nueva({ 'test_suma.py': 'import socket\ndef test_suma():\n    assert 1 + 1 == 2\ndef test_red():\n    socket.create_connection(("example.com", 80), timeout=3)\n' })
    guardarArranque(raiz, 'app', { ...deducirArranque(app), instalar: [], probar: [{ cmd: ['python3', '-m', 'unittest'] }, { cmd: ['python3', '-c', 'import test_suma as t; t.test_suma(); t.test_red()'] }], confirmada: true })
    const { resultado } = await pedirPerfil(raiz, 'app', app, {})
    const u23 = resultado!.secciones[0]!.reglas.find((x) => x.id === 'UNI-23')!
    expect(u23.estado).toBe('falta')
    expect(leerPerfil(raiz, 'app', app).resultado!.cuando).toBe(resultado!.cuando)
  }, 120_000)
  it('no revisa carpetas con enlaces', async () => {
    const d = nueva({ 'a.py': '' })
    symlinkSync('/etc', join(d, 'enlace'))
    const r = await revisarPerfil(d, { sinInternet: true })
    expect(r.secciones).toEqual([])
    expect(r.avisos[0]).toMatch(/enlace/)
  })
})

// Baja gitleaks y OSV-Scanner (una vez, a ~/.cache/puzel/herramientas/perfiles). Sin internet, se salta.
describe.runIf(puedeUsarEncierro() && !process.env.PUZEL_SIN_RED)('gitleaks y OSV-Scanner de verdad', () => {
  it('encuentra la clave del código, la del historial y la falla de lodash', async () => {
    const d = nueva({ 'app.js': `const stripe = "${'sk_' + 'live_' + '51H8xY2KZvKYlo2C0aBcDeFgHiJkLmNoPq1234567890'}"\n` })
    const g = (...a: string[]) => execFileSync('git', ['-c', 'user.email=a@b.c', '-c', 'user.name=a', '-c', 'commit.gpgsign=false', ...a], { cwd: d })
    g('init', '-q')
    writeFileSync(join(d, 'viejo.js'), `const k = "${'AK' + 'IAZ3MSJV4WWNKWW5FG'}"\n`)
    g('add', 'viejo.js')
    g('commit', '-qm', 'uno')
    g('rm', '-q', 'viejo.js')
    g('commit', '-qm', 'dos')
    writeFileSync(join(d, 'package.json'), JSON.stringify({ name: 'x', version: '1.0.0', dependencies: { lodash: '4.17.15' } }))
    writeFileSync(join(d, 'package-lock.json'), JSON.stringify({ name: 'x', version: '1.0.0', lockfileVersion: 3, packages: { '': { name: 'x', dependencies: { lodash: '4.17.15' } }, 'node_modules/lodash': { version: '4.17.15', license: 'MIT' } } }))
    const r = await revisarPerfil(d, { sinInternet: true, saltar: ['ficha'] })
    const e = Object.fromEntries(r.secciones[0]!.reglas.map((x) => [x.id, x]))
    if (e['UNI-08']!.estado === 'sin-medir') return // sin internet para bajar las herramientas
    expect(e['UNI-01']!.donde).toEqual(['app.js, renglón 1 (stripe-access-token)'])
    expect(e['UNI-02']!.donde![0]).toMatch(/^viejo\.js, renglón 1, versión \w+ \(aws-access-token\)$/)
    expect(e['UNI-08']!.estado).toBe('falta')
    expect(e['UNI-09']!.donde!.join(' ')).toMatch(/sube lodash de 4\.17\.15 a 4\.\d+/)
    expect(JSON.stringify(r)).not.toContain('sk_live')
  }, 300_000)
})

it('una carpeta de electrónica muestra su sección de reglas que leen el código', async () => {
  const d = nueva({ 'platformio.ini': '[env:esp32]\nplatform = espressif32\nboard = esp32dev\nframework = arduino\n', 'src/main.cpp': '#include <Arduino.h>\nconst char* clave = "miwifi12345";\nvoid setup() { pinMode(6, OUTPUT); }\nvoid loop() { delay(1000); }\n' })
  const r = await revisarPerfil(d, { sinInternet: true, saltar: ['ficha', 'herramientas'] })
  expect(r.perfil.tipos).toContain('electronica')
  const s = r.secciones.find((x) => x.id === 'electronica')
  expect(s?.reglas.length).toBeGreaterThan(5)
  expect(s?.reglas.some((x) => x.estado === 'falta')).toBe(true)
}, 120_000)
