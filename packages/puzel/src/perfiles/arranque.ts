/**
 * «Ficha de arranque» (plan §8.1): cómo se instala, compila, prueba y enciende una app, deducido de sus archivos
 * (package.json, pyproject.toml, go.mod, Cargo.toml, composer.json, Makefile, docker-compose, manage.py, artisan).
 * La persona la puede corregir y confirmar. Se guarda fuera de la app, en <raiz>/.puzel/arranque/<id>.json: la app
 * (ni la IA que trabaja en ella) no la puede cambiar para que Puzel corra otra cosa.
 *
 * Los comandos nunca pasan por un shell y siempre corren encerrados (ver herramientas.ts).
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import YAML from 'yaml'
import { detectar, leer, listar, mainsDeGo, seccion, toml } from './detectar'
import type { FichaArranque, Paso, Perfil, TareaAgente } from './tipos'

const VENV = '.puzel-venv'
const PY = `${VENV}/bin/python`
const PIP = [PY, '-m', 'pip', 'install', '-q', '--disable-pip-version-check', '--no-input']

const vacia = (lenguaje: string): FichaArranque => ({ lenguaje, instalar: [], compilar: [], probar: [], encender: [], programa: null, puerto: null, desde: [], confirmada: false, notas: [] })
const p = (cmd: string[], red = false): Paso => (red ? { cmd, red } : { cmd })

/** El lenguaje principal, según qué archivo de paquetes hay en la raíz. */
export function lenguajePrincipal(lista: string[], perfil?: Perfil): string {
  const hay = (f: string) => lista.includes(f)
  if (hay('Cargo.toml')) return 'rust'
  if (hay('go.mod')) return 'go'
  if (hay('pyproject.toml') || hay('setup.py') || hay('requirements.txt') || hay('Pipfile')) return 'python'
  if (hay('package.json')) return 'javascript'
  if (hay('composer.json')) return 'php'
  if (hay('Gemfile')) return 'ruby'
  if (hay('pom.xml') || hay('build.gradle') || hay('build.gradle.kts')) return 'java'
  if (hay('CMakeLists.txt') || hay('Makefile')) return 'c'
  return perfil?.lenguajes[0] ?? 'desconocido'
}

/** Deduce la ficha de los archivos. No corre nada. */
export function deducirArranque(dir: string, lista = listar(dir), perfil?: Perfil): FichaArranque {
  const lenguaje = lenguajePrincipal(lista, perfil)
  const f = vacia(lenguaje)
  const hay = (x: string) => lista.includes(x)
  const anota = (x: string) => void (f.desde.includes(x) || f.desde.push(x))

  if (lenguaje === 'rust') {
    anota('Cargo.toml')
    const t = toml(leer(dir, 'Cargo.toml') ?? '')
    const nombre = t.get('bin')?.[0]?.name ?? seccion(t, 'package')?.name
    f.instalar.push(p(['cargo', 'fetch', '--quiet'], true))
    f.compilar.push(p(['cargo', 'build', '--offline', '--quiet']))
    f.probar.push(p(['cargo', 'test', '--offline', '--quiet']))
    if (nombre && (t.has('bin') || hay('src/main.rs'))) f.programa = [`target/debug/${nombre}`]
    if (!seccion(t, 'package') && seccion(t, 'workspace')) f.notas.push('Es un espacio de trabajo con varios paquetes: compilo y pruebo todos juntos.')
  } else if (lenguaje === 'go') {
    anota('go.mod')
    const modulo = /^module\s+(\S+)/m.exec(leer(dir, 'go.mod') ?? '')?.[1] ?? 'programa'
    f.instalar.push(p(['go', 'mod', 'download'], true))
    f.compilar.push(p(['go', 'build', './...']))
    f.probar.push(p(['go', 'test', './...']))
    const mains = mainsDeGo(dir, lista)
    const elegido = mains.includes('') ? '' : (mains.find((m) => m === `cmd/${modulo.split('/').pop()}`) ?? mains[0])
    if (elegido !== undefined) {
      const nombre = (elegido ? elegido.split('/').pop()! : modulo.split('/').pop()!).replace(/[^\w.-]/g, '') || 'programa'
      f.compilar.push(p(['go', 'build', '-o', `.puzel-bin/${nombre}`, elegido ? `./${elegido}` : '.']))
      f.programa = [`.puzel-bin/${nombre}`]
    }
  } else if (lenguaje === 'python') {
    const pyproject = leer(dir, 'pyproject.toml') ?? ''
    const instalable = hay('pyproject.toml') || hay('setup.py')
    const reqs = lista.filter((x) => /^(requirements|test-requirements|requirements[-_](dev|test|tests))\.txt$/.test(x))
    f.instalar.push(p(['python3', '-m', 'venv', '--system-site-packages', VENV]))
    if (instalable) {
      anota(hay('pyproject.toml') ? 'pyproject.toml' : 'setup.py')
      const extra = /^\s*(tests?|testing)\s*=\s*\[/m.test(pyproject) ? `.[${/^\s*(tests?|testing)\s*=/m.exec(pyproject)![1]}]` : '.'
      f.instalar.push(p([...PIP, extra], true))
    }
    for (const r of reqs) {
      anota(r)
      f.instalar.push(p([...PIP, '-r', r], true))
    }
    const textos = [pyproject, ...reqs.map((r) => leer(dir, r) ?? ''), leer(dir, 'setup.cfg') ?? '', leer(dir, 'tox.ini') ?? '']
    const conPytest = hay('pytest.ini') || hay('conftest.py') || lista.some((x) => x.endsWith('/conftest.py')) || textos.some((t) => /pytest/.test(t))
    const hayPruebas = lista.some((x) => /(^|\/)(test_[^/]*|[^/]*_test)\.py$/.test(x))
    if (conPytest || hayPruebas) {
      f.instalar.push(p([...PIP, 'pytest'], true))
      f.probar.push(p([PY, '-m', 'pytest', '-q', '-p', 'no:cacheprovider']))
    }
    f.compilar.push(p([PY, '-m', 'compileall', '-q', '-x', '(\\.puzel-venv|\\.puzel-cache|\\.git)/', '.']))
    const scripts = /^\[(?:project|tool\.poetry)\.scripts\]\s*\n\s*"?([\w.-]+)"?\s*=/m.exec(pyproject)?.[1] ?? /console_scripts[^\n]*\n?\s*['"[]*\s*['"]?([\w.-]+)\s*=/.exec(`${leer(dir, 'setup.py') ?? ''}\n${leer(dir, 'setup.cfg') ?? ''}`)?.[1]
    const main = lista.find((x) => /^(src\/)?[\w-]+\/__main__\.py$/.test(x))
    if (scripts && instalable) f.programa = [`${VENV}/bin/${scripts}`]
    else if (main) f.programa = [PY, '-m', main.replace(/^src\//, '').split('/')[0]!]
    if (hay('manage.py')) {
      f.encender.push(p([PY, 'manage.py', 'runserver', '127.0.0.1:8000']))
      f.puerto = 8000
      anota('manage.py')
    }
  } else if (lenguaje === 'javascript') {
    anota('package.json')
    let pkg: { scripts?: Record<string, string>; bin?: string | Record<string, string>; name?: string } = {}
    try {
      pkg = JSON.parse(leer(dir, 'package.json') ?? '{}')
    } catch {}
    const npmCi = hay('package-lock.json') || hay('npm-shrinkwrap.json')
    if (hay('pnpm-lock.yaml') || hay('yarn.lock') || hay('bun.lock') || hay('bun.lockb')) f.notas.push('La app usa otro instalador (pnpm, yarn o bun); por ahora instalo con npm.')
    f.instalar.push(p(['npm', npmCi ? 'ci' : 'install', '--ignore-scripts', '--no-audit', '--no-fund', '--loglevel=error'], true))
    const s = pkg.scripts ?? {}
    if (s.build) f.compilar.push(p(['npm', 'run', 'build']))
    if (s.test && !/no test specified/.test(s.test)) f.probar.push(p(['npm', 'test']))
    const enc = s.start ? 'start' : s.dev ? 'dev' : ''
    if (enc) f.encender.push(p(['npm', 'run', enc]))
    const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin ? Object.values(pkg.bin)[0] : undefined
    if (typeof bin === 'string' && bin) f.programa = ['node', bin.replace(/^\.\//, '')]
  } else if (lenguaje === 'php') {
    anota('composer.json')
    f.instalar.push(p(['composer', 'install', '--no-scripts', '--no-interaction', '--no-progress'], true))
    if (hay('phpunit.xml') || hay('phpunit.xml.dist')) f.probar.push(p(['vendor/bin/phpunit']))
    if (hay('artisan')) {
      f.encender.push(p(['php', 'artisan', 'serve', '--host=127.0.0.1', '--port=8000']))
      f.puerto = 8000
      anota('artisan')
    }
    f.notas.push('Todavía no tengo PHP en la carpeta de herramientas de Puzel.')
  }

  // Makefile: si no hay nada mejor, sus objetivos de siempre
  const make = leer(dir, 'Makefile')
  if (make) {
    const objetivo = (n: string) => new RegExp(`^${n}\\s*:`, 'm').test(make)
    if (!f.compilar.length && objetivo('build')) f.compilar.push(p(['make', 'build']))
    if (!f.probar.length && objetivo('test')) f.probar.push(p(['make', 'test']))
    if (!f.encender.length && objetivo('run')) f.encender.push(p(['make', 'run']))
    if (objetivo('build') || objetivo('test') || objetivo('run')) anota('Makefile')
  }

  // docker compose: cómo se enciende y en qué puerto (no lo enciendo todavía)
  const compose = ['docker-compose.yml', 'docker-compose.yaml', 'compose.yaml', 'compose.yml'].find(hay)
  if (compose) {
    anota(compose)
    try {
      const c = YAML.parse(leer(dir, compose) ?? '') as { services?: Record<string, { ports?: unknown[] }> }
      for (const s of Object.values(c?.services ?? {})) {
        const puerto = (s?.ports ?? []).map((x) => /^(?:[\d.]+:)?(\d+):\d+/.exec(String(x))?.[1]).find(Boolean)
        if (puerto && !f.puerto) f.puerto = Number(puerto)
      }
    } catch {}
    if (!f.encender.length) f.encender.push(p(['docker', 'compose', 'up']))
    f.notas.push('Se enciende con Docker. Por ahora no la enciendo yo: solo anoto cómo se hace.')
  }
  if (!f.desde.length) f.notas.push('No encontré cómo se instala ni cómo se prueba. Puedes escribirlo tú.')
  if ((perfil ?? detectar(dir, lista)).tipos?.includes('agentes')) {
    f.agente = tareaDeAgente(dir, lista, f)
    if (!f.agente) f.notas.push('Es un agente de IA, pero no encontré cómo se le da una tarea. Escríbelo para que pueda probarlo.')
  }
  return f
}

/** Cómo se le da una tarea a un agente, deducido de sus archivos. null si no se sabe. */
export function tareaDeAgente(dir: string, lista: string[], f: FichaArranque): TareaAgente | null {
  if (f.programa) return { modo: 'comando', cmd: [...f.programa, '{tarea}'] }
  if (f.lenguaje === 'python') {
    const py = lista.includes(PY) ? PY : f.instalar.length ? PY : 'python3'
    const entrada = ['main.py', 'agent.py', 'app.py', 'run.py', 'cli.py', 'src/main.py', 'src/agent.py'].find((x) => lista.includes(x) && /__name__\s*==\s*["']__main__["']/.test(leer(dir, x, 256 * 1024) ?? ''))
    return entrada ? { modo: 'comando', cmd: [py, entrada, '{tarea}'] } : null
  }
  if (f.lenguaje === 'javascript') {
    let pkg: { scripts?: Record<string, string> } = {}
    try {
      pkg = JSON.parse(leer(dir, 'package.json') ?? '{}')
    } catch {}
    if (pkg.scripts?.start && !/\b(next|vite|nuxt|astro|react-scripts)\b/.test(pkg.scripts.start)) return { modo: 'comando', cmd: ['npm', 'start', '--silent', '--', '{tarea}'] }
    const entrada = ['index.js', 'main.js', 'agent.js', 'index.mjs', 'main.mjs', 'agent.mjs'].find((x) => lista.includes(x))
    return entrada ? { modo: 'comando', cmd: ['node', entrada, '{tarea}'] } : null
  }
  return null
}

// ---------------------------------------------------------------- guardar y confirmar

export const archivoArranque = (raiz: string, id: string) => join(raiz, '.puzel', 'arranque', `${id}.json`)

const texto = (x: unknown, largo: number) => String(x ?? '').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, largo)
const lista = (x: unknown, largo: number, cuantos: number) => (Array.isArray(x) ? x.slice(0, cuantos).map((y) => texto(y, largo)) : [])
const pasos = (x: unknown): Paso[] =>
  (Array.isArray(x) ? x : [])
    .slice(0, 10)
    .map((y) => {
      const o = (y ?? {}) as { cmd?: unknown; red?: unknown }
      const cmd = lista(o.cmd, 300, 40).filter(Boolean)
      return o.red === true ? { cmd, red: true } : { cmd }
    })
    .filter((y) => y.cmd.length > 0)

/** Limpia una ficha que viene de afuera (la persona la editó o estaba guardada). */
export function validarArranque(x: unknown, base: FichaArranque): FichaArranque {
  const o = (x ?? {}) as Record<string, unknown>
  const programa = lista(o.programa, 300, 40).filter(Boolean)
  const puerto = Number(o.puerto)
  return {
    lenguaje: texto(o.lenguaje, 30) || base.lenguaje,
    instalar: 'instalar' in o ? pasos(o.instalar) : base.instalar,
    compilar: 'compilar' in o ? pasos(o.compilar) : base.compilar,
    probar: 'probar' in o ? pasos(o.probar) : base.probar,
    encender: 'encender' in o ? pasos(o.encender) : base.encender,
    programa: 'programa' in o ? (programa.length ? programa : null) : base.programa,
    puerto: 'puerto' in o ? (Number.isInteger(puerto) && puerto > 0 && puerto < 65536 ? puerto : null) : base.puerto,
    desde: 'desde' in o ? lista(o.desde, 200, 20) : base.desde,
    confirmada: o.confirmada === true,
    notas: 'notas' in o ? lista(o.notas, 300, 10) : base.notas,
    ...('agente' in o ? { agente: validarTarea(o.agente) } : base.agente !== undefined ? { agente: base.agente } : {}),
  }
}
function validarTarea(x: unknown): TareaAgente | null {
  const o = (x ?? {}) as Record<string, unknown>
  if (o.modo === 'comando') {
    const cmd = lista(o.cmd, 300, 40).filter(Boolean)
    return cmd.length ? { modo: 'comando', cmd } : null
  }
  if (o.modo === 'http') {
    const encender = lista(o.encender, 300, 40).filter(Boolean)
    const puerto = Number(o.puerto)
    const ruta = texto(o.ruta, 200)
    const campo = texto(o.campo, 60)
    if (!encender.length || !Number.isInteger(puerto) || puerto < 1 || puerto > 65535 || !ruta.startsWith('/') || !/^[\w.-]+$/.test(campo)) return null
    return { modo: 'http', encender, puerto, ruta, campo }
  }
  return null
}

export function leerArranque(raiz: string, id: string): FichaArranque | null {
  const f = archivoArranque(raiz, id)
  if (!existsSync(f)) return null
  try {
    return validarArranque(JSON.parse(readFileSync(f, 'utf8')), vacia('desconocido'))
  } catch {
    return null
  }
}
export function guardarArranque(raiz: string, id: string, ficha: FichaArranque) {
  const f = archivoArranque(raiz, id)
  mkdirSync(dirname(f), { recursive: true })
  writeFileSync(`${f}.tmp`, JSON.stringify(ficha, null, 2))
  renameSync(`${f}.tmp`, f)
}
/** La guardada si la persona la confirmó; si no, la deducida de nuevo (la app pudo cambiar). */
export function arranqueDe(raiz: string, id: string, dir: string, lista?: string[], perfil?: Perfil): FichaArranque {
  const g = leerArranque(raiz, id)
  return g?.confirmada ? g : deducirArranque(dir, lista, perfil)
}
