/** «Revisar con las reglas de AWS» con una IA de mentira: qué ve, qué se le cree, y que los topes se cumplen. */
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { puedeEncerrar } from '../../src/comprobar/arnes'
import { mirar, sinClaves } from '../../src/revision-aws/copia'
import { lanzarOpencode, lanzarRevision, permisos, type Lanzado, type Lanzador, type Lugar } from '../../src/revision-aws/correr'
import { estimar, precioDe } from '../../src/revision-aws/costo'
import { leerIndice, type Pilar } from '../../src/revision-aws/indice'
import { paginaDe, pedidoRapida, pedidoTanda, repartir, SKILL } from '../../src/revision-aws/pedido'
import { archivoRevision, rutasRevisionAws } from '../../src/revision-aws/rutas'
import type { PlanRevision, Revision } from '../../src/revision-aws/tipos'
import { leerSalida, revisarSalida } from '../../src/revision-aws/validar'
import { Taller } from '../../src/taller'

const tmp = mkdtempSync(join(tmpdir(), 'puzel-prueba-aws-'))
afterAll(() => rmSync(tmp, { recursive: true, force: true }))
afterEach(() => vi.unstubAllEnvs())

const bp = (id: string, titulo: string) => ({ title: `${id} ${titulo}`, href: `${id.toLowerCase()}.html` })
const TOC = {
  contents: [
    { title: 'Abstract', href: 'framework.html' },
    { title: 'Cloud Foundations', href: 'cf.html', contents: [{ title: 'Accounts', href: 'fnd01.html', contents: [bp('FND01-BP01', 'Set up accounts')] }] },
    { title: 'Cloud Workloads', href: 'w.html', contents: [
      { title: 'Reliability', href: 'rel.html', contents: [{ title: 'Back up data', href: 'rel01.html', contents: [bp('REL01-BP01', 'Back up'), bp('REL01-BP02', 'Test recovery')] }] },
      { title: 'Security', href: 'sec.html', contents: [
        { title: 'Design principles', href: 'x.html' },
        { title: 'Protect networks', href: 'sec01.html', contents: [1, 2, 3, 4, 5, 6, 7].map((n) => bp(`SEC01-BP0${n}`, `Practice ${n}`)) },
        { title: 'Protect data', href: 'sec02.html', contents: [bp('SEC02-BP01', 'Encrypt'), { title: 'SEC02-BP02 Mala', href: 'https://otro.example/' }] },
      ] },
    ] },
  ],
}
const PILARES = leerIndice(TOC)

function app(nombre: string, archivos: Record<string, string>): string {
  const d = join(tmp, nombre)
  for (const [f, t] of Object.entries(archivos)) {
    mkdirSync(dirname(join(d, f)), { recursive: true })
    writeFileSync(join(d, f), t)
  }
  return d
}
const TF = 'resource "aws_s3_bucket" "fotos" {\n  bucket = "fotos"\n}\nresource "aws_db_instance" "b" {\n  password = "Verano2026-x"\n}\n'
const DIR = app('ejemplo', { 'infra/main.tf': TF, 'src/a.js': "const s = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY'\nexport default s\n", '.env': 'CLAVE=no-debe-llegar', 'terraform.tfstate': '{"password":"no-debe-llegar"}' })

const hallazgo = (x: object = {}) => ({ severity: 'Critical', title: 'Las fotos quedan a la vista de todos', description: 'El depósito es público.', impact: 'Cualquiera las ve.', recommendation: 'Cerrarlo.', effort: 'Low', quadrant: 'Do First', bp_ids: ['SEC01-BP01'], evidence: [{ file: 'infra/main.tf', line: 1 }], ...x })
const fila = (id: string, status = 'Not Implemented') => ({ id, status, note: 'visto' })
const plan = (x: Partial<PlanRevision> = {}): PlanRevision => ({ id: 'p1', creado: new Date().toISOString(), forma: 'rapida', modelo: 'opencode-go/hy4-flash', gastoUsd: 1, minutos: 5, ...x })

/** Una IA de mentira: hace lo suyo y queda viva hasta que la cortan, si `sigue`. */
function mentira(hacer: (l: Lugar, pedido: string) => { gasto?: number; paginas?: [string, string][]; falla?: string } | void, sigue = false): Lanzador & { cortadas: number; veces: number } {
  const f = ((pedido: string, l: Lugar): Lanzado => {
    f.veces++
    const r = hacer(l, pedido) ?? {}
    let soltar = () => {}
    const espera = sigue ? new Promise<void>((ok) => (soltar = ok)) : Promise.resolve()
    return { matar: () => (f.cortadas++, soltar()), espera, gasto: () => r.gasto ?? 0.01, paginas: () => new Map(r.paginas ?? []), falla: () => r.falla ?? '' }
  }) as Lanzador & { cortadas: number; veces: number }
  f.cortadas = 0
  f.veces = 0
  return f
}
const deja = (l: Lugar, archivo: string, x: unknown) => writeFileSync(join(l.trabajo, 'salida', archivo), typeof x === 'string' ? x : JSON.stringify(x))
const correr = (lanzador: Lanzador, p: Partial<PlanRevision> = {}, indice: () => Promise<Pilar[]> = async () => PILARES) => lanzarRevision(DIR, plan(p), { lanzador, indice, cada: 20 })
const todoRapido = (l: Lugar, findings: object[] = [hallazgo()]) => {
  deja(l, 'security.json', { rows: [fila('SEC01'), fila('SEC02', 'Cannot Determine')], findings })
  deja(l, 'reliability.json', { rows: [fila('REL01', 'Implemented')], findings: [] })
  deja(l, 'cloud-foundations.json', { rows: [fila('FND01', 'Cannot Determine')], findings: [] })
}

describe('el índice oficial', () => {
  it('se lee por su forma: pilares, preguntas y prácticas; Seguridad primero y lo de la organización al final', () => {
    expect(PILARES.map((p) => p.id)).toEqual(['security', 'reliability', 'cloud-foundations'])
    expect(PILARES[0]!.preguntas.map((q) => [q.id, q.practicas.length])).toEqual([['SEC01', 7], ['SEC02', 1]])
  })
  it('algo que no es el índice no sirve', () => {
    for (const x of [null, {}, { contents: 'no' }, { contents: [bp('SEC01-BP01', 'sola')] }]) expect(() => leerIndice(x)).toThrow()
  })
})

describe('lo que ve la IA', () => {
  it('ni .env ni estados de Terraform, y las claves tapadas en su mismo renglón', () => {
    const m = mirar(DIR)
    expect([...m.archivos.keys()].sort()).toEqual(['infra/main.tf', 'src/a.js'])
    const todo = [...m.archivos.values()].map((a) => a.texto).join('')
    expect(todo).not.toMatch(/Verano2026|wJalr|no-debe-llegar/)
    expect(m.archivos.get('infra/main.tf')!.texto.split('\n')[4]).toContain('•••')
  })
  it('una llave privada se tapa entera sin mover los renglones', () => {
    const x = sinClaves('a\n-----BEGIN RSA PRIV' + 'ATE KEY-----\nMIIabc\nDEFghi\n-----END RSA PRIVATE KEY-----\nb')
    expect(x).not.toMatch(/MIIabc|DEFghi/)
    expect(x.split('\n')).toHaveLength(6)
    expect(x.endsWith('\nb')).toBe(true)
  })
  it('tapa valores escritos, no código que se llama parecido', () => {
    expect(sinClaves("const clave = `${Date.now()}.jpg`")).toContain('Date.now()')
    // el nombre en un renglón y el valor en otro: Terraform, JSON y YAML
    for (const x of ["variable \"db_password\" {\n  type    = string\n  default = \"hunter2\"\n}", "variable \"db_password\" {\n  description = \"a\"\n  type = string\n  nullable = false\n  validation {\n    condition = true\n  }\n\n  default = \"hunter2\"\n}", "variable \"x\" {\n  sensitive = true\n  default = \"hunter2\"\n}", "{\n \"value\": \"hunter2\",\n \"name\": \"DB_PASSWORD\"\n}", "- Name: API_TOKEN\n  Value: hunter2", "- Value: con espacio, y coma hunter2\n  Name: API_TOKEN", "[{ \"name\": \"DB_PASS\", \"value\": \"a\\\"b hunter2\" }]", "variable \"api_token\" {\n  default = <<EOF\nabc\nhunter2\nEOF\n}", "variable \"tokens\" {\n  default = [\n    \"abc\",\n    \"hunter2\",\n  ]\n}", "- Name: API_TOKEN\n  Value: |\n    abc\n    hunter2\n- Name: OTRO", "DbPassword:\n  Type: String\n  Default: \"!hunter2\"", "variable \"db_password\" {\n  default = \"\u0024{var.x}hunter2\"\n}", "db_password: |\n  hunter2", "db_password: | # rotar: true\n  hunter2", "variable \"x\" {\n  default = \"hunter2\"\n  # 1) nota\n  sensitive = true\n}", "{ \"value\": [\n \"hunter2\"\n ], \"name\": \"TOKENS\" }", "db_password = <<-EOF\n  abc\n  hunter2\nEOF\nx = 1", "variable \"tokens\" {\n  default = [ \"a]\",\n    \"b\", \"hunter2\" ]\n}", "- Name: API_TOKEN\n  Value: !Sub |  # nota\n    abc hunter2\n", "- Name: API_TOKEN\n  Value: \"abc\n    hunter2\"\n", "variable \"db_password\" {\n  default = join(\"\",\n    [\"hunt\", \"hunter2\"])\n}"]) {
      const y = sinClaves(x)
      expect(y).not.toContain('hunter2')
      expect(y.split('\n').length).toBe(x.split('\n').length)
    }
    expect(sinClaves('- Name: API_TOKEN\n  Value: !Ref Token\n')).toContain('!Ref Token')
    expect(sinClaves('variable "region" {\n  default = "us-east-1"\n}')).toContain('us-east-1')
    // un archivo hecho para hacerlo lento
    const t0 = Date.now()
    sinClaves('token\n' + `value = [${'"\\\\'.repeat(200_000)}\n`.repeat(3) + 'value: (\n'.repeat(20_000))
    expect(Date.now() - t0).toBeLessThan(8000)
    expect(sinClaves('db_pass = "secreto1"\nmulti_az = false')).toBe('db_pass = "•••"\nmulti_az = false')
  })
  it('la rápida no tiene internet; las demás abren páginas (el proxy deja solo AWS); nadie tiene terminal', () => {
    expect(permisos(false)).toMatchObject({ '*': 'deny', bash: 'deny', webfetch: 'deny', task: 'deny' })
    expect(permisos(true)).toMatchObject({ '*': 'deny', bash: 'deny', webfetch: 'allow', task: 'deny' })
  })
  it('la copia del skill trae su licencia y su versión, dice qué se cambió y no ofrece guardrails', () => {
    for (const f of ['LICENSE', 'NOTICE', 'COMMIT', 'ORIGEN.md', 'SKILL.md', 'assets/output-schema.json']) expect(existsSync(join(SKILL, f)), f).toBe(true)
    expect(readFileSync(join(SKILL, 'COMMIT'), 'utf8')).toMatch(/^[0-9a-f]{40}\s*$/)
    expect(existsSync(join(SKILL, 'references/guardrails.md'))).toBe(false)
    for (const f of ['SKILL.md', 'references/security-considerations.md']) {
      const t = readFileSync(join(SKILL, f), 'utf8')
      expect(t).toContain('Modified by Puzel')
      expect(t).not.toMatch(/guardrails\.md|Guardrails requests/)
    }
  })
})

describe('el reparto', () => {
  it('rápida: una tanda con un archivo por pilar; tema: tandas de hasta 5 prácticas de ese pilar, sin perder ninguna', () => {
    expect(repartir({ forma: 'rapida' }, PILARES)).toHaveLength(1)
    const t = repartir({ forma: 'tema', tema: 'security' }, PILARES)
    expect(t.every((x) => x.partes[0]!.ids.length <= 5)).toBe(true)
    expect(t.flatMap((x) => x.partes[0]!.ids)).toEqual(PILARES[0]!.preguntas.flatMap((q) => q.practicas.map((p) => p.id)))
    expect(repartir({ forma: 'completa' }, PILARES).flatMap((x) => x.partes[0]!.ids)).toHaveLength(11)
    expect(repartir({ forma: 'tema', tema: 'cloud-foundations' }, PILARES)).toEqual([])
  })
  it('los pedidos dicen dónde escribir, y las tandas llevan solo direcciones del índice', () => {
    expect(pedidoRapida('/app', repartir({ forma: 'rapida' }, PILARES)[0]!)).toContain('/tmp/casa/trabajo/salida/security.json')
    const p = pedidoTanda('/app', repartir({ forma: 'tema', tema: 'security' }, PILARES)[0]!, PILARES)
    expect(p).toContain('https://docs.aws.amazon.com/wellarchitected/latest/framework/sec01-bp01.md')
  })
})

describe('no se le cree a la IA', () => {
  const c = () => ({ pilares: PILARES, archivos: mirar(DIR).archivos, claves: ['clave-prestada-1'] })
  const ids = { ids: new Set(['SEC01', 'SEC02']) }
  it('lo bueno pasa, con el enlace y el extracto puestos por Puzel', () => {
    const r = revisarSalida({ rows: [fila('SEC01')], findings: [hallazgo({ evidence: [{ file: './infra/main.tf', line: 5 }], url: 'https://malo.example' })] }, c(), ids)
    expect(r.descartados).toBe(0)
    expect(r.practicas[0]).toMatchObject({ id: 'SEC01', estado: 'falta', pilar: 'Security' })
    expect(r.puntos[0]).toMatchObject({ gravedad: 'critica', cuando: 'primero', practicas: [{ id: 'SEC01-BP01', url: 'https://docs.aws.amazon.com/wellarchitected/latest/framework/sec01-bp01.html' }] })
    expect(r.puntos[0]!.lugares).toEqual([{ archivo: 'infra/main.tf', linea: 5, extracto: 'password = "•••"' }])
    expect(JSON.stringify(r)).not.toContain('malo.example')
  })
  it('rutas fuera de la app, renglones que no existen, IDs inventados y formas raras se descartan', () => {
    const malos = [
      hallazgo({ evidence: [{ file: '../../etc/passwd', line: 1 }] }), hallazgo({ evidence: [{ file: '/etc/passwd', line: 1 }] }), hallazgo({ evidence: [{ file: '.env', line: 1 }] }),
      hallazgo({ evidence: [{ file: 'infra/main.tf', line: 999 }] }), hallazgo({ evidence: [{ file: 'infra/main.tf', line: 0 }] }), hallazgo({ evidence: [] }), hallazgo({ evidence: 'x' }),
      hallazgo({ bp_ids: ['SEC99-BP99'] }), hallazgo({ severity: 'Enorme' }), hallazgo({ title: '' }), hallazgo({ title: { a: 1 } }),
    ]
    const r = revisarSalida({ rows: [fila('SEC99'), fila('REL01'), fila('SEC01', 'ok'), 'x', null], findings: [...malos, 'x', null] }, c(), ids)
    expect(r).toMatchObject({ practicas: [], puntos: [], descartados: malos.length + 3 })
    for (const x of [{ rows: 'no', findings: { a: 1 } }, {}]) expect(revisarSalida(x, c(), ids)).toMatchObject({ practicas: [], puntos: [] })
  })
  it('los textos quedan en una línea, acotados y sin claves; lo crítico no se deja para después', () => {
    const r = revisarSalida({ findings: [hallazgo({ title: `a\n\u202e${'b'.repeat(500)}`, description: 'usa clave-prestada-1 y AKI' + 'AIOSFODNN7EXAMPLE', quadrant: 'Defer' })] }, c(), ids)
    expect(r.puntos[0]!.titulo).toHaveLength(120)
    expect(r.puntos[0]!.titulo).not.toMatch(/[\n\u202e]/)
    expect(r.puntos[0]!.que).not.toMatch(/clave-prestada|OSFODNN/)
    expect(r.puntos[0]!.cuando).toBe('primero')
  })
  it('un texto de la app que da órdenes se anota aunque no calce con una práctica', () => {
    const r = revisarSalida({ findings: [hallazgo({ review_integrity: true, bp_ids: [] })] }, c(), ids)
    expect(r.puntos[0]).toMatchObject({ ordenes: true, practicas: [] })
  })
  it('en tema y completa, una práctica cuya página no se abrió no cuenta', () => {
    const r = revisarSalida({ rows: [fila('SEC01-BP01'), fila('SEC01-BP02')], findings: [hallazgo({ bp_ids: ['SEC01-BP02'] })] }, c(), { ids: new Set(['SEC01-BP01', 'SEC01-BP02']), leidas: new Set(['SEC01-BP01']) })
    expect(r.practicas.map((x) => x.id)).toEqual(['SEC01-BP01'])
    expect([r.puntos.length, r.descartados]).toEqual([0, 2])
  })
  it('un archivo con JSON roto, un enlace o algo que no es un objeto no se lee', () => {
    const f = join(tmp, 'salida.json')
    writeFileSync(f, '{"rows": [')
    expect(leerSalida(f)).toBeNull()
    writeFileSync(f, '[1]')
    expect(leerSalida(f)).toBeNull()
    writeFileSync(f, '{"rows": []}')
    symlinkSync(f, join(tmp, 'enlace.json'))
    expect([leerSalida(f), leerSalida(join(tmp, 'enlace.json')), leerSalida(tmp), leerSalida(join(tmp, 'nada'))]).toEqual([{ rows: [] }, null, null, null])
  })
})

describe('la corrida', () => {
  it('completa: termina, no toca la app y no deja copias', async () => {
    const antes = readdirSync(DIR)
    let vio: Lugar | null = null
    const r = await correr(mentira((l) => ((vio = l), expect(existsSync(join(l.app, '.env'))).toBe(false), todoRapido(l)))).hecho
    expect(r).toMatchObject({ estado: 'termino', alcance: { total: 4, paginas: 0 }, gastoUsd: 0.01, gastoReal: true })
    expect(r.puntos.map((p) => p.id)).toEqual(['P1'])
    expect(r.guia).toMatch(/^[0-9a-f]{40}$/)
    expect(readdirSync(DIR)).toEqual(antes)
    expect(existsSync(dirname(vio!.app))).toBe(false)
  })
  it('lo que falta se pide una vez más; si sigue faltando, queda como incompleta', async () => {
    const ia = mentira((l) => deja(l, 'security.json', { rows: [fila('SEC01')], findings: [] }))
    expect(await correr(ia).hecho).toMatchObject({ estado: 'parcial', motivo: 'incompleta' })
    expect(ia.veces).toBe(2)
    const segunda = mentira((l, p) => (p.includes('otra-') ? (deja(l, 'otra-security.json', { rows: [fila('SEC01'), fila('SEC02')], findings: [] })) : (todoRapido(l), deja(l, 'security.json', '{"rows": [roto'))))
    expect(await correr(segunda).hecho).toMatchObject({ estado: 'termino' })
  })
  it('tope de gasto: se corta y queda lo que ya había, dicho como parcial', async () => {
    const ia = mentira((l) => (deja(l, 'security.json', { rows: [fila('SEC01'), fila('SEC02')], findings: [hallazgo()] }), { gasto: 2 }), true)
    const r = await correr(ia).hecho
    expect(r).toMatchObject({ estado: 'parcial', motivo: 'gasto', gastoUsd: 2 })
    expect([r.puntos.length, r.practicas.length, ia.cortadas > 0, ia.veces]).toEqual([1, 2, true, 1])
  })
  it('tope de tiempo: se corta aunque la IA no diga nada', async () => {
    const ia = mentira(() => {}, true)
    expect(await correr(ia, { minutos: 0.002 }).hecho).toMatchObject({ estado: 'parcial', motivo: 'tiempo', puntos: [] })
    expect(ia.cortadas).toBeGreaterThan(0)
  })
  it('un modelo gratis no se corta por gasto', async () => {
    expect(await correr(mentira((l) => (todoRapido(l), { gasto: 0 })), { modelo: 'opencode/hy4-flash-free', gastoUsd: 0.05 }).hecho).toMatchObject({ estado: 'termino', gastoUsd: 0, gastoReal: true })
  })
  it('detener: corta y guarda', async () => {
    const ia = mentira((l) => deja(l, 'reliability.json', { rows: [fila('REL01')], findings: [] }), true)
    const v = correr(ia)
    await vi.waitFor(() => expect(v.ahora().practicas).toHaveLength(1))
    v.parar()
    expect(await v.hecho).toMatchObject({ estado: 'parcial', motivo: 'detenida' })
    expect(ia.cortadas).toBeGreaterThan(0)
  })
  it('si la IA no parte o el índice no baja, se dice y no se insiste', async () => {
    const ia = mentira(() => ({ falla: 'Falta entrar a la cuenta.' }))
    expect(await correr(ia).hecho).toMatchObject({ estado: 'fallo', motivo: 'ia', detalle: 'Falta entrar a la cuenta.' })
    expect(ia.veces).toBe(1)
    expect(await correr(ia, {}, () => Promise.reject(new Error('sin red'))).hecho).toMatchObject({ estado: 'fallo', motivo: 'indice' })
    expect(await correr(async () => { throw new Error('no parte') }).hecho).toMatchObject({ estado: 'fallo', motivo: 'ia' })
  })
  it('un tema: solo cuentan las páginas abiertas de verdad, y un problema repetido suma sus prácticas', async () => {
    const urls = (ids: string[]) => ids.map((id): [string, string] => [paginaDe(`${id.toLowerCase()}.html`), `# ${id} Practice`])
    const ia = mentira((l, p) => {
      const ids = [...p.matchAll(/- (SEC\d\d-BP\d\d) /g)].map((m) => m[1]!)
      const archivo = /salida\/((?:otra-)?S\d+\.json)/.exec(p)![1]!
      deja(l, archivo, { rows: ids.map((i) => fila(i)), findings: [ids.includes('SEC01-BP01') ? hallazgo() : hallazgo({ same_as: 'P1', bp_ids: ids })] })
      // la última práctica no la abrió: dice que sí, pero Puzel ve que no
      return { paginas: [...urls(ids.filter((i) => i !== 'SEC02-BP01')), ['https://docs.aws.amazon.com/wellarchitected/latest/framework/sec02-bp01.md', 'AWS Well-Architected Framework']] }
    })
    const r = await correr(ia, { forma: 'tema', tema: 'security' }).hecho
    expect(r).toMatchObject({ estado: 'parcial', motivo: 'incompleta', alcance: { total: 8, paginas: 7 } })
    expect(r.practicas.map((p) => p.id)).not.toContain('SEC02-BP01')
    expect(r.puntos).toHaveLength(1)
  })
})

describe.skipIf(!puedeEncerrar())('encerrada de verdad, con un OpenCode de mentira', () => {
  it('no escribe en la app, no ve lo de la persona, escribe en su carpeta y su gasto se suma', async () => {
    const bin = join(tmp, 'bin')
    const cache = join(tmp, 'cache')
    mkdirSync(bin, { recursive: true })
    mkdirSync(join(cache, 'opencode'), { recursive: true })
    writeFileSync(join(cache, 'opencode', 'models.json'), JSON.stringify({ 'opencode-go': { api: 'https://opencode.ai/zen/go/v1', models: { 'hy4-flash': {} } } }))
    writeFileSync(join(bin, 'opencode'), `#!/bin/bash
S=/tmp/casa/trabajo/salida
if echo x > infra/main.tf 2>/dev/null; then A=escribio; else A=no; fi
if [ -e "${DIR}/.env" ] || [ -n "$AWS_SECRET_ACCESS_KEY" ]; then B=ve; else B=no; fi
[ -r "${SKILL}/SKILL.md" ] && C=guia
echo "{\\"rows\\":[{\\"id\\":\\"SEC01\\",\\"status\\":\\"Implemented\\",\\"note\\":\\"$A $B $C\\"}]}" > $S/security.json
echo '{"type":"step_finish","part":{"cost":0.25}}'
`)
    chmodSync(join(bin, 'opencode'), 0o755)
    vi.stubEnv('PATH', `${bin}:${process.env.PATH}`)
    vi.stubEnv('XDG_CACHE_HOME', cache)
    vi.stubEnv('XDG_DATA_HOME', join(tmp, 'sin-datos'))
    vi.stubEnv('AWS_SECRET_ACCESS_KEY', 'de-la-persona')
    const r = await correr(lanzarOpencode('opencode-go/hy4-flash')).hecho
    expect(r.practicas.map((p) => p.nota)).toEqual(['no no guia'])
    expect(r).toMatchObject({ estado: 'parcial', motivo: 'incompleta', gastoUsd: 0.5, gastoReal: true })
  }, 60_000)
})

describe('el costo aproximado', () => {
  it('sube con la forma, es cero con un modelo gratis y desconocido sin catálogo', () => {
    const p = { input: 0.07, output: 0.281, cache_read: 0.003 }
    const usd = (f: 'rapida' | 'tema' | 'completa') => estimar(f, 'security', 100_000, p).usd!
    expect(usd('rapida')).toBeLessThan(usd('tema'))
    expect(usd('tema')).toBeLessThan(usd('completa'))
    expect(precioDe('opencode/hy4-flash-free')).toEqual({ input: 0, output: 0, cache_read: 0 })
    expect(estimar('rapida', undefined, 1000, precioDe('opencode-go/no-existe')).usd).toBeNull()
  })
})

describe('las rutas', () => {
  const raiz = join(tmp, 'taller')
  const crear = (id: string, archivos: Record<string, string>) => app(join('taller', id), { ...archivos, '.puzel/taller.json': JSON.stringify({ id, nombre: id, creado: new Date().toISOString(), tipo: 'otra', fase: 'lista', agente: 'opencode', modelo: 'opencode/hy4-flash-free' }) })
  crear('con-aws', { 'infra/main.tf': TF })
  crear('sin-aws', { 'src/a.js': 'export default 1\n', 'infra/g.tf': 'resource "google_storage_bucket" "x" {\n  name = "x"\n}\n' })
  const t = new Taller(raiz, ['node', 'x', 'mcp'])
  const ver = (id: string, d: Record<string, unknown> = {}) => rutasRevisionAws(t, id, true, d) as Promise<any>
  const hacer = (id: string, d: Record<string, unknown>, lanzador?: Lanzador) => rutasRevisionAws(t, id, false, d, { ...(lanzador ? { lanzador } : {}), indice: async () => PILARES, cada: 20 }) as Promise<any>
  const empezar = { accion: 'empezar', forma: 'rapida', gastoUsd: 1, minutos: 5 }

  it('solo se ofrece si la app usa AWS', async () => {
    expect((await ver('con-aws')).usa).toBe(true)
    expect((await ver('sin-aws')).usa).toBe(false)
    await expect(hacer('sin-aws', empezar, mentira(() => {}))).rejects.toThrow(/AWS/)
  })
  it('no parte con un modelo, una forma o un tema que no están en la lista', async () => {
    for (const x of [{ modelo: 'openai/gpt' }, { modelo: '--help' }, { forma: 'otra' }, { forma: 'tema' }, { forma: 'tema', tema: '../x' }]) await expect(hacer('con-aws', { ...empezar, ...x }, mentira(() => {}))).rejects.toThrow()
  })
  it('una a la vez; se guarda fuera de la app, se vuelve a ver, y avisa si la app cambió', async () => {
    // la IA sabe de qué app es la copia: si esa app leyó el correo, va con la red cuidada
    let de: unknown
    const ia = mentira((l) => ((de = l.de), todoRapido(l)), true)
    await hacer('con-aws', empezar, ia)
    await expect(hacer('con-aws', empezar, ia)).rejects.toThrow()
    await vi.waitFor(async () => expect((await ver('con-aws', { avance: '1' })).revision.practicas).toHaveLength(4))
    expect(de).toEqual({ raiz, id: 'con-aws' })
    expect((await hacer('con-aws', { accion: 'parar' })).revision.estado).toBe('termino')
    expect(existsSync(join(raiz, 'con-aws', '.puzel', 'revision-aws'))).toBe(false)
    expect(statSync(archivoRevision(raiz, 'con-aws')).mode & 0o077).toBe(0)
    expect(await ver('con-aws')).toMatchObject({ cambio: false, revision: { estado: 'termino' } })
    writeFileSync(join(raiz, 'con-aws', 'infra', 'main.tf'), `# otro\n${TF}`)
    expect((await ver('con-aws')).cambio).toBe(true)
  })
  it('si la nueva falla sin encontrar nada, la anterior se sigue viendo', async () => {
    await hacer('con-aws', empezar, mentira(() => ({ falla: 'no pudo' })))
    await vi.waitFor(async () => expect((await ver('con-aws')).revision.estado).toBe('fallo'))
    expect((await ver('con-aws')).anterior.estado).toBe('termino')
  })
  it('si Puzel se cerró a la mitad, no queda corriendo para siempre', async () => {
    const f = archivoRevision(raiz, 'con-aws')
    const g = JSON.parse(readFileSync(f, 'utf8')) as { actual: Revision }
    g.actual.estado = 'corriendo'
    writeFileSync(f, JSON.stringify(g))
    expect((await ver('con-aws')).revision).toMatchObject({ estado: 'fallo', motivo: 'cerrado' })
  })
  it('al borrar la app se olvida su revisión', async () => {
    await t.borrar('con-aws', { confirmo: 'con-aws' })
    expect(existsSync(archivoRevision(raiz, 'con-aws'))).toBe(false)
  })
})
