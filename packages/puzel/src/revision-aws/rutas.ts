/**
 * Las rutas del taller para «Revisar con las reglas de AWS»:
 *   GET  /apps/:id/revision-aws            ¿usa AWS?, la última revisión, la anterior, costos aproximados
 *   GET  /apps/:id/revision-aws?avance=1   solo la que corre (la pantalla pregunta cada pocos segundos)
 *   POST /apps/:id/revision-aws            { accion: 'empezar', forma, tema, modelo, gastoUsd, minutos } | { accion: 'parar' }
 * Se guarda en <taller>/.puzel/revision-aws/<app>.json, fuera de la carpeta de la app: ninguna IA encerrada la ve ni la
 * cambia, y no termina en el Git de la app (dice por dónde es débil).
 */
import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { arquitectura } from '../arquitectura/index'
import type { Arquitectura } from '../arquitectura/tipos'
import { MODELO_DEFECTO, MODELO_VALIDO } from '../ciber/enjambre'
import { puedeEncerrar } from '../comprobar/arnes'
import { noAisla } from '../encierro-agente'
import { t as tr } from '../idioma'
import { Aviso, type Taller } from '../taller'
import { mirar, type Mirada } from './copia'
import { lanzarRevision, type OpcionesRevision, type RevisionViva } from './correr'
import { estimar, precioDe, TEMAS, type Estimado } from './costo'
import type { Forma, PlanRevision, Revision } from './tipos'

/** Los mismos que ofrece Ciberseguridad. */
export const MODELOS = [MODELO_DEFECTO, 'opencode-go/glm-5.3-flash', 'opencode/hy4-flash-free', 'opencode/muse-ember-1.1-free']
const FORMAS: Forma[] = ['rapida', 'tema', 'completa']

interface Guardado { actual: Revision | null; anterior: Revision | null }
const vivas = new Map<string, RevisionViva>()

export const archivoRevision = (raiz: string, id: string) => join(raiz, '.puzel', 'revision-aws', `${id}.json`)
function leer(raiz: string, id: string): Guardado {
  try {
    const j = JSON.parse(readFileSync(archivoRevision(raiz, id), 'utf8')) as Guardado
    const sirve = (r: Revision | null | undefined) => (r?.version === 1 ? r : null)
    return { actual: sirve(j.actual), anterior: sirve(j.anterior) }
  } catch {
    return { actual: null, anterior: null }
  }
}
function guardar(raiz: string, id: string, g: Guardado) {
  const f = archivoRevision(raiz, id)
  mkdirSync(join(f, '..'), { recursive: true, mode: 0o700 })
  writeFileSync(`${f}.tmp`, JSON.stringify(g), { mode: 0o600 })
  renameSync(`${f}.tmp`, f)
}
const andando = (r: Revision | null) => r?.estado === 'preparando' || r?.estado === 'corriendo'
const conAlgo = (r: Revision | null) => !!r && r.practicas.length + r.puntos.length > 0
const clave = (raiz: string, id: string) => `${raiz}\0${id}`

/** La última. Si decía que corría y ya nadie la corre (se cerró Puzel), quedó a medias. */
function ultima(raiz: string, id: string): Guardado {
  const g = leer(raiz, id)
  const viva = vivas.get(clave(raiz, id))
  if (viva) return { ...g, actual: viva.ahora() }
  if (g.actual && andando(g.actual)) g.actual = { ...g.actual, estado: conAlgo(g.actual) ? 'parcial' : 'fallo', motivo: 'cerrado' }
  return g
}

/** ¿Usa AWS? Lo que vio «Arquitectura», y la infraestructura escrita en el repo. Lo que solo recomienda Puzel no cuenta. */
export function usaAws(a: Arquitectura, m: Mirada): boolean {
  if (a.componentes.some((c) => c.origen !== 'recomendado' && (c.id.startsWith('aws:') || c.proveedor?.id === 'aws'))) return true
  if (a.despliegue.origen === 'config' && a.despliegue.unidades.some((u) => u.proveedor === 'aws')) return true
  for (const x of m.archivos.values()) if (/\bresource\s+"aws_|\baws-cdk-lib\b|["'\s]AWS::[A-Z]\w+::|\barn:aws/.test(x.texto)) return true
  return false
}

const numero = (x: unknown, min: number, max: number, defecto: number) => {
  const n = Number(x)
  return Number.isFinite(n) && n >= min && n <= max ? n : defecto
}

export async function rutasRevisionAws(t: Taller, id: string, GET: boolean, datos: Record<string, unknown>, o: OpcionesRevision = {}): Promise<unknown> {
  const v = t.ver(id)
  const g = ultima(t.raiz, id)
  if (GET && datos.avance) return { revision: g.actual }
  if (!GET && datos.accion === 'parar') {
    const viva = vivas.get(clave(t.raiz, id))
    viva?.parar()
    return { revision: viva ? await viva.hecho : g.actual }
  }
  const m = mirar(v.carpeta)
  const usa = usaAws(arquitectura(v.carpeta, { id, nombre: v.nombre, abierta: t.esAbierta(id) }), m)
  if (GET) {
    const costos: Record<string, Record<string, Estimado>> = {}
    for (const x of MODELOS) {
      const p = precioDe(x)
      costos[x] = { rapida: estimar('rapida', undefined, m.letras, p), completa: estimar('completa', undefined, m.letras, p), ...Object.fromEntries(TEMAS.map((k) => [k, estimar('tema', k, m.letras, p)])) }
    }
    const cambio = (r: Revision | null) => conAlgo(r) && !andando(r) && r!.app.huella !== m.huella
    return { usa, revision: g.actual, anterior: conAlgo(g.actual) || !conAlgo(g.anterior) ? null : g.anterior, cambio: cambio(conAlgo(g.actual) ? g.actual : g.anterior), temas: TEMAS, costos }
  }
  if (datos.accion !== 'empezar') throw new Aviso(tr('taller.aviso.no_existe'))
  if (!usa) throw new Aviso(tr('revision-aws.aviso.no_usa'))
  if (vivas.has(clave(t.raiz, id))) throw new Aviso(tr('revision-aws.aviso.ya_corre'))
  const modelo = String(datos.modelo ?? MODELO_DEFECTO)
  if (!MODELO_VALIDO.test(modelo)) throw new Aviso(tr('ciber.aviso.modelo'))
  const forma = FORMAS.find((f) => f === datos.forma)
  const tema = TEMAS.find((x) => x === datos.tema)
  if (!forma || (forma === 'tema' && !tema)) throw new Aviso(tr('revision-aws.aviso.forma'))
  // sin aislar no se corre, ni con PUZEL_SIN_ENCIERRO
  if (!o.lanzador && !puedeEncerrar()) throw new Aviso(noAisla())
  const plan: PlanRevision = { id: randomBytes(4).toString('hex'), creado: new Date().toISOString(), forma, ...(forma === 'tema' ? { tema } : {}), modelo, gastoUsd: numero(datos.gastoUsd, 0.05, 20, 0.5), minutos: numero(datos.minutos, 1, 480, 20) }
  const anterior = conAlgo(g.actual) ? g.actual : g.anterior
  let viva: RevisionViva
  try {
    viva = lanzarRevision(v.carpeta, plan, {
      ...o,
      app: { raiz: t.raiz, id },
      alCambiar: (r) => {
        try {
          guardar(t.raiz, id, { actual: r, anterior })
        } catch {} // sin espacio no se guarda, pero la revisión sigue y se puede ver
      },
    })
  } catch (e) {
    // no se sabe a qué servidor va ese modelo: no se parte, y se dice por qué
    throw new Aviso(e instanceof Error ? e.message : String(e))
  }
  vivas.set(clave(t.raiz, id), viva)
  void viva.hecho.catch(() => {}).finally(() => vivas.delete(clave(t.raiz, id)))
  return { revision: viva.ahora() }
}

/** Cuando la persona borra la app. */
export async function olvidarRevision(raiz: string, id: string): Promise<void> {
  await pararRevisiones(raiz, id)
  rmSync(archivoRevision(raiz, id), { force: true })
}

/** Al cerrar Puzel (o borrar la app): se detienen y alcanzan a guardar lo que encontraron. */
export async function pararRevisiones(raiz: string, id?: string): Promise<void> {
  const mias = [...vivas].filter(([k]) => (id ? k === clave(raiz, id) : k.startsWith(`${raiz}\0`))).map(([, v]) => v)
  for (const v of mias) v.parar()
  await Promise.all(mias.map((v) => v.hecho.catch(() => {})))
}
