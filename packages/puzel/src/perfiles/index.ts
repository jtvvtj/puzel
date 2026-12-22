/**
 * Reglas de Puzel para cualquier software (plan §8, partes 1 y 3, y el perfil «programas de terminal»).
 *
 * Cómo se conecta (taller.ts):
 *   - GET  /apps/:id/perfil → `leerPerfil(raiz, id, carpeta)`: el último resultado y la ficha de arranque.
 *   - POST /apps/:id/perfil → `pedirPerfil(raiz, id, carpeta, cuerpo)`:
 *       { arranque: {...} } guarda la ficha que la persona corrigió y confirmó;
 *       { } (o { revisar: true }) revisa de nuevo. La primera vez baja herramientas gratis (gitleaks, OSV-Scanner y,
 *       si la app las necesita, Go o Rust) a ~/.cache/puzel/herramientas/perfiles.
 *
 * La carpeta de la app nunca se cambia: se mira donde está (solo lectura, sin seguir enlaces) y lo que hay que correr
 * (instalar, compilar, sus pruebas, el programa) corre en una copia nueva y encerrada, que se borra al terminar.
 */
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync, writeFileSync as fsWrite, closeSync, openSync, readSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { sinEnlaces } from '../comprobar/codigo'
import { t } from '../idioma'
import { arranqueDe, deducirArranque, guardarArranque, leerArranque, validarArranque } from './arranque'
import { detectar, leer, listar } from './detectar'
import { borrarTrabajo, carpetaDeTrabajo, encerrado, herramienta, puedeUsarEncierro, raizPerfiles, sinEncierro, SinHerramienta, type OpcEncierro, type Salida } from './herramientas'
import { reglasAgentes } from './agentes'
import { correrAgente } from './falsos/correr'
import { buscar } from './herramientas'
import { reglasTerminal, type Correr, type CorrerBash, type Muestras } from './terminal'
import { tituloDeSeccion, type FichaArranque, type Paso, type ResultadoPerfil, type ReglaPerfil, type SeccionPerfil, type TipoSoftware } from './tipos'
import { ES_EJEMPLO, SECRETO_ARCHIVO, leerGitleaks, leerOsv, reglasUniversales, type Medidas, type PasoCorrido } from './universales'

export type { FichaArranque, ResultadoPerfil, ReglaPerfil, SeccionPerfil } from './tipos'
export { deducirArranque } from './arranque'
export { detectar } from './detectar'

/** Lo que no se copia a la carpeta de trabajo: paquetes bajados, compilados, historial y archivos de claves reales. */
const NO_COPIAR = new Set(['.git', 'node_modules', 'target', '.venv', 'venv', '__pycache__', '.puzel', '.puzel-venv', '.puzel-cache', '.puzel-bin', '.puzel-muestras', '.next', '.tox', '.mypy_cache', '.pytest_cache', '.ruff_cache'])
const ENV_REAL = /^\.env(\.(?!example$|sample$|template$|dist$|defaults?$)[\w.-]+)?$/i
const MIN = 60_000

const puntaje = (rs: ReglaPerfil[]) => ({ cumple: rs.filter((x) => x.estado === 'cumple').length, total: rs.filter((x) => x.estado !== 'sin-medir').length })
const seccion = (id: SeccionPerfil['id'], titulo: string, reglas: ReglaPerfil[]): SeccionPerfil => ({ id, titulo, reglas, puntaje: puntaje(reglas) })
const textoSeguro = (s: string, n = 1500) => s.replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, '').replace(/\r/g, '').slice(-n).trim()
const paso = (cmd: string[], x: Salida): PasoCorrido => ({ cmd, codigo: x.codigo, vencido: x.vencido, ms: x.ms, cola: textoSeguro(`${x.salida}\n${x.error}`) })
const comillas = (a: string) => (/^[\w./=:-]+$/.test(a) ? a : `'${a.replace(/'/g, `'\\''`)}'`)

/** Copia la app a una carpeta de trabajo, sin enlaces ni archivos .env reales. */
export function copiar(dir: string, destino: string) {
  cpSync(dir, destino, {
    recursive: true,
    errorOnExist: false,
    filter: (src) => {
      const nombre = src.slice(src.lastIndexOf('/') + 1)
      if (src === dir) return true
      try {
        if (lstatSync(src).isSymbolicLink()) return false
      } catch {
        return false
      }
      // tampoco claves ni credenciales: la copia puede correr con red mientras instala
      return !NO_COPIAR.has(nombre) && !ENV_REAL.test(nombre) && !(SECRETO_ARCHIVO.test(nombre) && !ES_EJEMPLO.test(nombre))
    },
  })
}

/** Archivos de muestra para probar programas de terminal. */
function muestras(copia: string): Muestras {
  const d = join(copia, '.puzel-muestras')
  // lo que corrió antes en la copia pudo dejar algo con este nombre (un enlace a otra parte): se borra y se crea de cero,
  // y cada archivo se abre como nuevo, sin seguir enlaces
  rmSync(d, { recursive: true, force: true })
  mkdirSync(d)
  mkdirSync(join(d, 'escribe'))
  const writeFileSync = (f: string, t: string) => fsWrite(f, t, { flag: 'wx' })
  writeFileSync(join(d, 'chico.txt'), 'hola mundo\nsegunda línea, con ñ y acentos\n{"nombre": "Ana", "edad": 30}\n')
  const lineas: string[] = []
  for (let i = 0; i < 120_000; i++) lineas.push(`línea ${i}: el zorro marrón salta sobre el perro, 0123456789`)
  writeFileSync(join(d, 'grande.txt'), `${lineas.join('\n')}\n`)
  writeFileSync(join(d, 'chico.json'), JSON.stringify({ nombre: 'Ana', edad: 30, ciudades: ['Santiago', 'Valparaíso'] }))
  writeFileSync(join(d, 'grande.json'), JSON.stringify(Array.from({ length: 20_000 }, (_, i) => ({ n: i, texto: `el zorro marrón ${i}`, ok: i % 2 === 0 }))))
  writeFileSync(join(d, 'escribe', 'a.txt'), 'primer archivo\n')
  writeFileSync(join(d, 'escribe', 'b.txt'), 'segundo archivo\n')
  return { chico: '.puzel-muestras/chico.txt', grande: '.puzel-muestras/grande.txt', chicoJson: '.puzel-muestras/chico.json', grandeJson: '.puzel-muestras/grande.json', escribibles: ['.puzel-muestras/escribe/a.txt', '.puzel-muestras/escribe/b.txt'], leer: (rel) => leer(copia, rel) }
}

/** Entorno para compilar y probar dentro de la copia: cachés propias, sin descargar compiladores, sin telemetría. */
function entornoDe(copia: string): Record<string, string> {
  const c = join(copia, '.puzel-cache')
  return {
    CARGO_HOME: join(c, 'cargo'), CARGO_TERM_COLOR: 'never', GOPATH: join(c, 'go'), GOMODCACHE: join(c, 'go', 'mod'), GOCACHE: join(c, 'gocache'), GOFLAGS: '-modcacherw', GOTOOLCHAIN: 'local', GOTELEMETRY: 'off',
    PIP_CACHE_DIR: join(c, 'pip'), SETUPTOOLS_SCM_PRETEND_VERSION: '0.0.0', PYTHONDONTWRITEBYTECODE: '1', npm_config_cache: join(c, 'npm'), npm_config_update_notifier: 'false',
  }
}

export interface OpcPerfil {
  ficha?: FichaArranque
  /** Para pruebas: no consulta servicios de internet (Scorecard) ni baja herramientas. */
  sinInternet?: boolean
  /** Para pruebas: saltar partes. */
  saltar?: ('herramientas' | 'ficha' | 'terminal' | 'agentes' | 'bibliotecas' | 'empresa')[]
}

/** Revisa una carpeta con las reglas universales y, si es programa de terminal, con las de terminal. */
export async function revisarPerfil(dir: string, o: OpcPerfil = {}): Promise<ResultadoPerfil> {
  const t0 = Date.now()
  const tiempos: Record<string, number> = {}
  const marca = (n: string, desde: number) => void (tiempos[n] = Math.round((Date.now() - desde) / 100) / 10)
  const avisos: string[] = []
  const lista = listar(dir)
  const perfil = detectar(dir, lista)
  const ficha = o.ficha ?? deducirArranque(dir, lista, perfil)
  try {
    sinEnlaces(dir)
  } catch (e) {
    return { cuando: new Date().toISOString(), perfil, arranque: ficha, secciones: [], avisos: [e instanceof Error ? e.message : String(e)], tiempos }
  }
  const m: Medidas = { porQue: {} }
  const saltar = new Set(o.saltar ?? [])
  const encierro = puedeUsarEncierro()
  const sinPoder = (claves: (keyof Medidas)[], motivo: string) => {
    for (const k of claves) {
      if (m[k] === undefined) (m as unknown as Record<string, unknown>)[k] = null
      m.porQue[k] = m.porQue[k] ?? motivo
    }
  }
  if (!encierro) {
    avisos.push(sinEncierro())
    sinPoder(['claves', 'historial', 'paquetes', 'enGit', 'ultimoCambio', 'instalar', 'compilar', 'probar', 'ayuda'], sinEncierro())
  }
  const git = existsSync(join(dir, '.git')) && !lstatSync(join(dir, '.git')).isSymbolicLink()
  const trabajo = encierro ? carpetaDeTrabajo() : ''
  let terminal: ReglaPerfil[] | null = null
  /** Reglas de cada tipo de software que se pudieron revisar. */
  const porTipo: Partial<Record<TipoSoftware, ReglaPerfil[]>> = {}
  let compilado = false
  try {
    const raiz = raizPerfiles()
    const enc = (d: string, cmd: string[], x: OpcEncierro = {}) => encerrado(d, cmd, x)
    // ---- git (encerrado y sin red: la configuración del repo podría pedir correr programas)
    if (encierro && git) {
      const tiempo = Date.now()
      const gitEnv = { GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_TERMINAL_PROMPT: '0' }
      const [ls, log, tag] = await Promise.all([
        enc(dir, ['git', '-c', 'core.fsmonitor=false', 'ls-files', '-z'], { env: gitEnv, timeout: MIN, tope: 32 * 1024 * 1024 }),
        enc(dir, ['git', 'log', '-1', '--format=%ct', '--no-show-signature'], { env: gitEnv, timeout: MIN }),
        enc(dir, ['git', 'describe', '--tags', '--abbrev=0'], { env: gitEnv, timeout: MIN }),
      ])
      m.enGit = ls.codigo === 0 ? ls.salida.split('\0').filter(Boolean) : null
      m.ultimoCambio = log.codigo === 0 && /^\d+$/.test(log.salida.trim()) ? Number(log.salida.trim()) : null
      m.etiqueta = tag.codigo === 0 ? tag.salida.trim().split('\n')[0]!.slice(0, 60) : null
      if (m.ultimoCambio == null) m.porQue.ultimoCambio = t('perfiles-universales.index.porque.ultimo_cambio.git_sin_versiones')
      marca('git', tiempo)
    } else if (!git) {
      m.enGit = null
      m.ultimoCambio = null
      m.porQue.ultimoCambio = t('perfiles-universales.porque.ultimo_cambio')
      m.historial = null
      m.porQue.historial = t('perfiles-universales.index.porque.historial.sin_git')
    }

    const copia = join(trabajo, 'app')
    if (encierro) copiar(dir, copia)

    // ---- herramientas: claves (gitleaks) y paquetes (OSV-Scanner)
    if (encierro && !saltar.has('herramientas')) {
      const tiempo = Date.now()
      mkdirSync(join(raiz, 'vacio'), { recursive: true })
      const cfgGitleaks = join(raiz, 'gitleaks.toml')
      if (!existsSync(cfgGitleaks)) writeFileSync(cfgGitleaks, '# Reglas de siempre de gitleaks; no se usa la configuración de la app\n[extend]\nuseDefault = true\n')
      const cfgOsv = join(raiz, 'osv-scanner.toml')
      if (!existsSync(cfgOsv)) writeFileSync(cfgOsv, '# Sin excepciones: no se usa la configuración de la app\n')
      const [gl, osv] = await Promise.all([herramienta('gitleaks').catch((e: Error) => e), herramienta('osv-scanner').catch((e: Error) => e)])
      if (typeof gl === 'string') {
        const comun = ['--redact', '--no-banner', '--report-format', 'json', '--report-path', '-', '--config', cfgGitleaks, '--gitleaks-ignore-path', join(raiz, 'vacio'), '--exit-code', '0', '--log-level', 'error']
        const [d, h] = await Promise.all([
          enc(copia, [gl, 'dir', '.', ...comun], { timeout: 5 * MIN, tope: 32 * 1024 * 1024 }),
          git ? enc(dir, [gl, 'git', '.', ...comun], { timeout: 5 * MIN, tope: 32 * 1024 * 1024, env: { GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' } }) : Promise.resolve(null),
        ])
        try {
          if (d.codigo !== 0) throw new Error(d.error)
          m.claves = leerGitleaks(d.salida)
        } catch {
          sinPoder(['claves'], d.vencido ? t('perfiles-universales.index.porque.claves.tiempo') : t('perfiles-universales.index.porque.claves.lectura'))
        }
        if (h) {
          try {
            if (h.codigo !== 0) throw new Error(h.error)
            m.historial = leerGitleaks(h.salida)
          } catch {
            sinPoder(['historial'], h.vencido ? t('perfiles-universales.index.porque.historial.tiempo') : t('perfiles-universales.index.porque.historial.lectura'))
          }
        }
      } else sinPoder(['claves', 'historial'], gl.message)
      if (typeof osv === 'string') {
        const x = await enc(copia, [osv, 'scan', 'source', '-r', '--format', 'json', '--licenses', '--config', cfgOsv, '.'], { red: true, timeout: 5 * MIN, tope: 64 * 1024 * 1024 })
        if (x.codigo === 128) {
          if (perfil.manifiestos.length) sinPoder(['paquetes'], t('perfiles-universales.index.porque.paquetes.sin_lista'))
          else m.paquetes = []
        } else {
          try {
            m.paquetes = leerOsv(x.salida)
          } catch {
            sinPoder(['paquetes'], x.vencido ? t('perfiles-universales.index.porque.paquetes.tiempo') : t('perfiles-universales.index.porque.paquetes.internet'))
          }
        }
      } else sinPoder(['paquetes'], osv.message)
      marca('herramientas', tiempo)
    } else if (saltar.has('herramientas')) sinPoder(['claves', 'historial', 'paquetes'], t('perfiles-universales.index.porque.no_revisado'))

    // ---- ficha de arranque: instalar, compilar y sus pruebas, en la copia encerrada
    const prestada = ficha.lenguaje === 'javascript' || ficha.lenguaje === 'typescript' ? 'node' : 'herramientas'
    const env = encierro ? entornoDe(copia) : {}
    if (encierro && !saltar.has('ficha')) {
      const necesita = [...ficha.instalar, ...ficha.compilar, ...ficha.probar].map((p) => p.cmd[0])
      for (const [prog, h] of [['go', 'go'], ['cargo', 'rust']] as const) {
        if (!necesita.includes(prog)) continue
        try {
          await herramienta(h)
        } catch (e) {
          avisos.push(e instanceof SinHerramienta ? e.message : t('perfiles-universales.index.aviso.preparar', { herramienta: h }))
        }
      }
      const correrPasos = async (ps: Paso[], tope: number): Promise<PasoCorrido[]> => {
        const fuera: PasoCorrido[] = []
        for (const p of ps) {
          const x = await enc(copia, p.cmd, { red: p.red === true, env, prestada, timeout: tope })
          fuera.push(paso(p.cmd, x))
          if (x.codigo !== 0) break
        }
        return fuera
      }
      let tiempo = Date.now()
      m.instalar = await correrPasos(ficha.instalar, 10 * MIN)
      marca('instalar', tiempo)
      const instalo = m.instalar.every((p) => p.codigo === 0)
      tiempo = Date.now()
      m.compilar = instalo ? await correrPasos(ficha.compilar, 10 * MIN) : null
      if (!instalo) m.porQue.compilar = t('perfiles-universales.index.porque.compilar.sin_instalar')
      marca('compilar', tiempo)
      const compilo = instalo && (m.compilar ?? []).every((p) => p.codigo === 0)
      compilado = compilo
      tiempo = Date.now()
      m.probar = compilo ? await correrPasos(ficha.probar, 10 * MIN) : null
      marca('probar', tiempo)

      // ---- programa de terminal
      if (perfil.terminal && ficha.programa && compilo && !saltar.has('terminal')) {
        tiempo = Date.now()
        const prog = ficha.programa
        const mu = muestras(copia)
        const base: OpcEncierro = { env, prestada }
        const correr: Correr = (args, x = {}) =>
          x.terminal
            ? enc(copia, ['script', '-qefc', [...prog, ...args].map(comillas).join(' '), '/dev/null'], { ...base, env: { ...env, SHELL: '/bin/sh', ...x.env }, timeout: x.timeout, entrada: x.entrada })
            : enc(copia, [...prog, ...args], { ...base, env: { ...env, ...x.env }, timeout: x.timeout, entrada: x.entrada })
        const bash: CorrerBash = (script, args, x = {}) => enc(copia, ['/bin/bash', '-c', script, 'bash', ...prog, ...args], { ...base, env: { ...env, ...x.env }, timeout: x.timeout, entrada: x.entrada })
        const nombre = (prog.length > 2 && prog[1] === '-m' ? prog[2]! : prog[prog.length - 1]!).split('/').pop()!
        const r = await reglasTerminal(correr, bash, mu, nombre)
        terminal = r.reglas
        m.ayuda = paso([nombre, '--help'], r.corridas.ayuda)
        m.version = r.corridas.version.codigo === 0 ? (r.corridas.version.salida || r.corridas.version.error).trim().slice(0, 200) : null
        marca('terminal', tiempo)
      } else if (perfil.terminal) {
        m.porQue.ayuda = !ficha.programa ? t('perfiles-universales.porque.ayuda') : t('perfiles-universales.index.porque.ayuda.no_compilo')
      }
    } else if (saltar.has('ficha')) sinPoder(['instalar', 'compilar', 'probar', 'ayuda'], t('perfiles-universales.index.porque.no_corrido'))

    // ---- agentes de IA: se corren en la copia ya instalada, con la IA y los servicios de mentira
    if (perfil.tipos.includes('agentes') && !saltar.has('agentes')) {
      const tiempo = Date.now()
      const prestada = ficha.lenguaje === 'javascript' || ficha.lenguaje === 'typescript' ? 'node' : 'herramientas'
      const puede = encierro && !!ficha.agente && compilado
      const sinCorrer = !encierro ? sinEncierro() : !ficha.agente ? t('perfiles-universales.index.sincorrer.agente') : saltar.has('ficha') ? t('perfiles-universales.index.porque.no_corrido') : t('perfiles-universales.index.sincorrer.no_compilo')
      porTipo.agentes = await reglasAgentes({
        dir, lista, probar: m.probar ?? null, sinCorrer,
        correr: puede ? (g, x) => correrAgente(copia, ficha.agente!, g, { ...x, env: entornoDe(copia), prestada }) : undefined,
        buscar: encierro ? (p, l) => buscar(dir, p, l) : undefined,
      }).catch((e: Error) => (avisos.push(e instanceof SinHerramienta ? e.message : t('perfiles-universales.index.aviso.agente', { error: e.message })), null)) ?? undefined
      marca('agentes', tiempo)
    }

    // ---- bibliotecas: se arman e instalan en un proyecto limpio, en la copia (encerrado)
    if (perfil.tipos.includes('bibliotecas') && !saltar.has('bibliotecas')) {
      const tiempo = Date.now()
      const { reglasBibliotecas } = await import('./bibliotecas')
      porTipo.bibliotecas = await reglasBibliotecas(copia, { sinInternet: o.sinInternet, ...(encierro ? {} : { correr: false as const }) })
        .catch((e: Error) => (avisos.push(t('perfiles-universales.index.aviso.biblioteca', { error: e.message })), null)) ?? undefined
      marca('bibliotecas', tiempo)
    }

    // ---- Scorecard (solo repos públicos de GitHub)
    if (!o.sinInternet) {
      const tiempo = Date.now()
      await scorecard(dir, m)
      marca('scorecard', tiempo)
    } else m.porQue.scorecard = t('perfiles-universales.index.porque.scorecard.no_consultado')
  } finally {
    if (trabajo) borrarTrabajo(trabajo)
  }

  const vendidas = ['third_party', 'third-party', 'external', 'deps', 'vendor'].filter((c) => {
    try {
      if (!lstatSync(join(dir, c)).isDirectory()) return false
    } catch {
      return false
    }
    return !(c === 'vendor' && (existsSync(join(dir, 'vendor', 'modules.txt')) || existsSync(join(dir, 'composer.json')) || existsSync(join(dir, 'Gemfile'))))
  })
  const conVendidas = [...lista, ...vendidas.filter((c) => !lista.some((f) => f.startsWith(`${c}/`))).flatMap((c) => listar(join(dir, c), 5000).map((f) => `${c}/${f}`))]
  const universales = reglasUniversales({
    dir, lista, perfil, ficha, m, vendidas, listaVendidas: conVendidas,
    existe: (rel) => {
      try {
        lstatSync(join(dir, rel))
        return true
      } catch {
        return false
      }
    },
    primeros: (rel) => primerosBytes(join(dir, rel)),
  })
  const secciones = [seccion('universal', t('perfiles-universales.index.seccion.universal'), universales)]
  if (terminal) secciones.push(seccion('terminal', tituloDeSeccion('terminal'), terminal))
  else if (perfil.terminal) secciones.push(seccion('terminal', tituloDeSeccion('terminal'), []))
  // una sección por tipo detectado (los que todavía no tienen reglas, sin sección)
  for (const tipo of perfil.tipos) {
    let rs = porTipo[tipo] ?? (await reglasEstaticas(tipo, dir, lista))
    // sistema de empresa: además, con la app encendida (Docker, imagen oficial, sin internet adentro)
    if (tipo === 'empresa' && rs) {
      const tiempo = Date.now()
      rs = await empresaEnVivo(dir, lista, rs, { saltar: saltar.has('empresa'), sinInternet: o.sinInternet, avisos })
      marca('empresa', tiempo)
    }
    if (rs) secciones.push(seccion(tipo, tituloDeSeccion(tipo), rs))
  }
  marca('total', t0)
  return { cuando: new Date().toISOString(), perfil, arranque: ficha, secciones, avisos: [...new Set(avisos)], tiempos }
}

/** Suma a las reglas que leen el código las que se miden con la app encendida (perfiles/empresa). Nunca lanza. */
async function empresaEnVivo(dir: string, lista: string[], estaticas: ReglaPerfil[], o: { saltar: boolean; sinInternet?: boolean; avisos: string[] }): Promise<ReglaPerfil[]> {
  const vivo = await import('./empresa')
  const visto = vivo.sistemaDe(dir, lista)
  const motivo = o.saltar ? t('perfiles-universales.index.motivo.no_encendida') : o.sinInternet ? t('perfiles-universales.index.motivo.no_encendida_sin_internet') : !visto ? t('perfiles-universales.index.motivo.no_se_encender') : ''
  // sin encenderla: solo se suman, «sin medir», las que no tienen parte leyendo el código
  if (motivo) return vivo.juntar(estaticas, vivo.sinMedirVivo(motivo).filter((x) => !estaticas.some((e) => e.id === x.id)))
  const r = await vivo.empresaEnVivo(dir, lista, { visto }).catch((e: Error) => ({ reglas: vivo.sinMedirVivo(t('perfiles-universales.index.motivo.no_pude_encender', { error: e.message })), avisos: [], sistema: null }))
  o.avisos.push(...r.avisos)
  return vivo.juntar(estaticas, r.reglas)
}

/**
 * Las reglas que solo leen el código, de los tipos que escriben otros (bibliotecas.ts y estaticas/*.ts). null si ese
 * tipo todavía no tiene reglas.
 */
async function reglasEstaticas(tipo: TipoSoftware, dir: string, _lista: string[]): Promise<ReglaPerfil[] | null> {
  if (tipo === 'electronica') return (await import('./estaticas/electronica')).reglasElectronica(dir)
  if (tipo === 'juegos') return (await import('./estaticas/juegos')).reglasJuegos(dir)
  if (tipo === 'inversa') return (await import('./estaticas/inversa')).reglasInversa(dir)
  if (tipo === 'empresa') return (await import('./estaticas/empresa')).reglasEmpresa(dir)
  return null
}

function primerosBytes(p: string): Buffer | null {
  try {
    if (!lstatSync(p).isFile()) return null
    const fd = openSync(p, 'r')
    try {
      const b = Buffer.alloc(512)
      const n = readSync(fd, b, 0, 512, 0)
      return b.subarray(0, n)
    } finally {
      closeSync(fd)
    }
  } catch {
    return null
  }
}

/** El repo de GitHub de la carpeta (de .git/config, sin correr git). */
export function repoDeGitHub(dir: string): string | null {
  const c = leer(dir, '.git/config', 64 * 1024) ?? ''
  const m = /url\s*=\s*(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?\s*$/m.exec(c)
  return m ? `${m[1]}/${m[2]}` : null
}
async function scorecard(dir: string, m: Medidas) {
  const repo = repoDeGitHub(dir)
  if (!repo) return void (m.porQue.scorecard = t('perfiles-universales.index.scorecard.no_github'))
  // primero se pregunta a GitHub si es público: el nombre de un repo privado no sale a otro servicio
  const gh = await fetch(`https://api.github.com/repos/${repo}`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'puzel' }, signal: AbortSignal.timeout(10_000) }).catch(() => null)
  if (!gh?.ok) return void (m.porQue.scorecard = gh?.status === 404 ? t('perfiles-universales.index.scorecard.privado_no_existe') : gh?.status === 403 || gh?.status === 429 ? t('perfiles-universales.index.scorecard.muchas_consultas') : t('perfiles-universales.index.scorecard.no_consulte'))
  const info = (await gh.json().catch(() => ({}))) as { private?: boolean; archived?: boolean }
  if (info.private) return void (m.porQue.scorecard = t('perfiles-universales.index.scorecard.privado'))
  if (info.archived) m.archivado = true
  const sc = await fetch(`https://api.securityscorecards.dev/projects/github.com/${repo}`, { signal: AbortSignal.timeout(10_000) }).catch(() => null)
  if (!sc?.ok) return void (m.porQue.scorecard = t('perfiles-universales.index.scorecard.openssf_sin_revisar'))
  const j = (await sc.json().catch(() => null)) as { score?: number; checks?: { name?: string; score?: number }[] } | null
  if (typeof j?.score !== 'number') return void (m.porQue.scorecard = t('perfiles-universales.index.scorecard.openssf_sin_puntaje'))
  m.scorecard = { puntaje: Math.round(j.score * 10) / 10, ceros: (j.checks ?? []).filter((c) => c.score === 0).map((c) => String(c.name)) }
}

// ---------------------------------------------------------------- guardar (fuera de la app) y lo que pide el taller

export const archivoPerfil = (raiz: string, id: string) => join(raiz, '.puzel', 'perfil', `${id}.json`)
export interface DatosPerfil {
  resultado: ResultadoPerfil | null
  arranque: FichaArranque
}
export function leerPerfil(raiz: string, id: string, dir: string): DatosPerfil {
  let resultado: ResultadoPerfil | null = null
  try {
    resultado = JSON.parse(readFileSync(archivoPerfil(raiz, id), 'utf8')) as ResultadoPerfil
  } catch {}
  return { resultado, arranque: arranqueDe(raiz, id, dir) }
}
const ocupados = new Set<string>()
export async function pedirPerfil(raiz: string, id: string, dir: string, x: Record<string, unknown>): Promise<DatosPerfil> {
  if (x.arranque !== undefined) {
    const base = leerArranque(raiz, id) ?? deducirArranque(dir)
    guardarArranque(raiz, id, { ...validarArranque(x.arranque, base), confirmada: x.arranque !== null })
    return leerPerfil(raiz, id, dir)
  }
  if (ocupados.has(id)) throw new Error(t('perfiles-universales.index.error.ocupado'))
  ocupados.add(id)
  try {
    const resultado = await revisarPerfil(dir, { ficha: arranqueDe(raiz, id, dir) })
    const f = archivoPerfil(raiz, id)
    mkdirSync(dirname(f), { recursive: true })
    writeFileSync(`${f}.tmp`, JSON.stringify(resultado))
    renameSync(`${f}.tmp`, f)
    return { resultado, arranque: arranqueDe(raiz, id, dir) }
  } finally {
    ocupados.delete(id)
  }
}
