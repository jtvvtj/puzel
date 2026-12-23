/**
 * El cuaderno del trabajo de dos IA: qué tareas hay, en qué va cada una y qué pasó de verdad en cada intento. Lo escribe
 * Puzel con lo que mide, nunca la IA. Vive en `<raíz>/.puzel/equipo/<id>.json`, fuera de la carpeta de la app: el encierro
 * no lo deja ver. Se guarda en un archivo nuevo que después toma el nombre del anterior, y con una copia.
 */
import { randomBytes } from 'node:crypto'
import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from 'zod'

/** a: la principal. b: la de repuesto. */
const papel = z.enum(['a', 'b'])
const ia = z.strictObject({ agente: z.enum(['claude', 'opencode', 'codex']), modelo: z.string().min(1).max(200) })
const version = z.string().regex(/^[a-f0-9]{40}$/)
const que = z.enum(['planificar', 'hacer', 'revisar', 'corregir'])
/** Cómo terminó un intento, según lo que midió Puzel. */
const final = z.enum(['bien', 'sin_cambios', 'no_compila', 'empeora', 'toco_prohibido', 'respuesta_mala', 'falla', 'sin_cupo', 'pausa', 'reinicio', 'gasto'])
const medida = z.strictObject({ reglas: z.strictObject({ cumple: z.number(), total: z.number() }).nullable(), detalles: z.number() })
const intento = z.strictObject({
  que,
  quien: papel,
  ia,
  empezo: z.number(),
  termino: z.number(),
  antes: version,
  despues: version,
  /** los que cambiaron entre las dos versiones, no los que dijo la IA */
  archivos: z.array(z.string()),
  /** null: no hizo falta comprobarlo. false: no compila, no se dejó así o no se pudo medir */
  compila: z.boolean().nullable(),
  medida: medida.nullable(),
  costo: z.number(),
  tokens: z.number(),
  final,
  /** el error exacto, para el próximo intento */
  nota: z.string(),
  /** se revisaron varias en el mismo turno: cuáles. El gasto queda anotado solo en la primera */
  grupo: z.array(z.number()).optional(),
})
const tarea = z.strictObject({
  id: z.number().int().positive(),
  titulo: z.string().min(1),
  que: z.string().min(1),
  /** qué cambia, en una frase para la persona: cuando «que» son instrucciones largas para la otra IA */
  resumen: z.string().optional(),
  noTocar: z.array(z.string()),
  comoSeSabe: z.string().min(1),
  /** cuentas, pagos, permisos o datos: espera a la principal */
  delicada: z.boolean(),
  /** las tareas anteriores que tienen que estar hechas */
  necesita: z.array(z.number().int().positive()),
  estado: z.enum(['por_hacer', 'en_curso', 'sin_revisar', 'aprobada', 'devuelta']),
  intentos: z.array(intento),
  /** los intentos de antes ya no cuentan para el máximo: la persona dijo que siguiera */
  perdonados: z.number().int().nonnegative(),
  devoluciones: z.number().int().nonnegative(),
  /** cómo estaba la app antes de esta tarea y cómo quedó al terminarla: lo que se revisa y lo que se deshace */
  desde: version.optional(),
  hasta: version.optional(),
  /** lo mismo por partes: entre una y otra pudieron trabajar otras tareas, y lo de ellas no se revisa ni se deshace con esta */
  tramos: z.array(z.tuple([version, version])).optional(),
  /** quedó a medias y compila: se sigue desde ahí */
  empezada: z.boolean(),
  /** lo de ahora no sirve: a qué versión volver. `siempre`: aunque siga la misma IA */
  rota: z.strictObject({ volver: version, siempre: z.boolean() }).optional(),
  /** lo que la revisión pidió arreglar */
  corregir: z.string().optional(),
  /** la revisión la devolvió: falta quitarla de la app */
  deshacer: z.boolean().optional(),
  /** por qué se devolvió */
  devuelta: z.string().optional(),
  /** la dio por buena la persona */
  porPersona: z.boolean().optional(),
  /** la está haciendo la persona: ninguna IA la toma */
  mia: z.boolean().optional(),
})
const estadoCupo = z.strictObject({
  usado: z.number().optional(),
  /** cuándo vuelve (ms) */
  vuelve: z.number().optional(),
  /** de cuántos minutos es ese cupo: con más de un día, vuelve en días */
  ventana: z.number().optional(),
  agotado: z.boolean(),
  /** cuándo se cortó, si se supo así */
  corte: z.number().optional(),
})
const motivo = z.enum(['persona', 'gasto', 'turnos', 'trabada', 'plan', 'reinicio', 'ocupada', 'te_toca', 'sin_base', 'datos_repuestos', 'error'])
const cuaderno = z.strictObject({
  equipo: z.literal(1),
  app: z.string(),
  pedido: z.string().min(1),
  /** la app se arma desde cero: todavía no había nada que compilara */
  nueva: z.boolean(),
  /** rotacion: se turnan. orquestacion: la principal piensa y revisa, la otra escribe */
  forma: z.enum(['rotacion', 'orquestacion']),
  a: ia,
  b: ia,
  opciones: z.strictObject({ tope: z.number().positive(), delicadasConB: z.boolean(), retomarSola: z.boolean() }),
  estado: z.enum(['planificando', 'por_aprobar', 'trabajando', 'esperando', 'pausada', 'terminada', 'detenida']),
  /** por qué se pausó */
  motivo: z.strictObject({ clave: motivo, tarea: z.number().optional(), nota: z.string().optional() }).nullable(),
  /** la persona pidió seguir con la de repuesto */
  forzada: z.boolean(),
  /** en orquestación: la persona pidió que por ahora escriba la principal */
  conA: z.boolean().optional(),
  tareas: z.array(tarea).max(60),
  /** los intentos de planificar */
  plan: z.array(intento),
  planPerdonados: z.number().int().nonnegative(),
  enCurso: z.strictObject({ que, quien: papel, ia, tarea: z.number().optional(), /** revisando varias a la vez */ tareas: z.array(z.number()).optional(), empezo: z.number(), antes: version, costoAntes: z.number(), tokensAntes: z.number() }).nullable(),
  cupo: z.strictObject({ a: estadoCupo.nullable(), b: estadoCupo.nullable() }),
  /** cuándo volver a intentar (null: no se sabe) */
  espera: z.number().nullable(),
  /** la última medida buena: contra ella se ve si algo empeoró (en una app nueva no: crece por partes) */
  buena: medida,
  costo: z.number().nonnegative(),
  /** hasta qué costo se puede llegar sin preguntar de nuevo */
  hastaCosto: z.number(),
  tokens: z.number().nonnegative(),
  turnos: z.number().int().nonnegative(),
  hastaTurnos: z.number().int(),
  creado: z.number(),
  cambiado: z.number(),
})
export type Papel = z.infer<typeof papel>
export type IA = z.infer<typeof ia>
export type Que = z.infer<typeof que>
export type Final = z.infer<typeof final>
export type Medida = z.infer<typeof medida>
export type Intento = z.infer<typeof intento>
export type Tarea = z.infer<typeof tarea>
export type EstadoCupo = z.infer<typeof estadoCupo>
export type Motivo = z.infer<typeof motivo>
export type Cuaderno = z.infer<typeof cuaderno>

export class CuadernoDanado extends Error {}

const carpeta = (raiz: string) => join(raiz, '.puzel', 'equipo')
export const archivoDe = (raiz: string, id: string) => join(carpeta(raiz), `${id}.json`)
const copiaDe = (raiz: string, id: string) => join(carpeta(raiz), `${id}.copia.json`)

/** Archivo nuevo, al disco y recién ahí el nombre: un corte de luz deja el de antes o el de ahora, nunca la mitad. */
export function escribirSeguro(f: string, x: unknown) {
  mkdirSync(dirname(f), { recursive: true })
  const tmp = `${f}.${process.pid}-${randomBytes(4).toString('hex')}.tmp`
  try {
    const d = openSync(tmp, 'wx', 0o600)
    try {
      writeSync(d, JSON.stringify(x, null, 1))
      fsyncSync(d)
    } finally {
      closeSync(d)
    }
    renameSync(tmp, f)
  } finally {
    rmSync(tmp, { force: true })
  }
}

function abrir(f: string, id: string): Cuaderno | null {
  try {
    const r = cuaderno.safeParse(JSON.parse(readFileSync(f, 'utf8')))
    return r.success && r.data.app === id ? r.data : null
  } catch {
    return null
  }
}
/** null: esta app no tiene un trabajo de dos IA. Si el archivo se dañó se usa la copia; si no hay cómo leerlo, se dice. */
export function leerCuaderno(raiz: string, id: string): Cuaderno | null {
  const [f, c] = [archivoDe(raiz, id), copiaDe(raiz, id)]
  if (!existsSync(f) && !existsSync(c)) return null
  const x = abrir(f, id) ?? abrir(c, id)
  if (!x) throw new CuadernoDanado(f)
  return x
}
export function guardarCuaderno(raiz: string, c: Cuaderno) {
  // si no calza con su propia forma es una falla de Puzel: mejor que se note ahora y no al retomar
  cuaderno.parse(c)
  // el dañado se aparta con otro nombre: nunca se pisa
  const f = archivoDe(raiz, c.app)
  if (existsSync(f) && !abrir(f, c.app)) renameSync(f, join(carpeta(raiz), `${c.app}.danado-${Date.now()}-${randomBytes(2).toString('hex')}.txt`))
  escribirSeguro(f, c)
  escribirSeguro(copiaDe(raiz, c.app), c)
}
export function olvidarCuaderno(raiz: string, id: string) {
  for (const f of [archivoDe(raiz, id), copiaDe(raiz, id)]) rmSync(f, { force: true })
  // con qué comparar lo que no se debe tocar, y lo que se haya apartado (cuidado.ts)
  rmSync(join(carpeta(raiz), id), { recursive: true, force: true })
}

export function nuevoCuaderno(x: { app: string; pedido: string; nueva?: boolean; forma?: Cuaderno['forma']; a: IA; b: IA; opciones: Cuaderno['opciones']; buena: Medida; ahora: number }): Cuaderno {
  return {
    equipo: 1, app: x.app, pedido: x.pedido, nueva: !!x.nueva, forma: x.forma ?? 'rotacion', a: x.a, b: x.b, opciones: x.opciones,
    estado: 'planificando', motivo: null, forzada: false, tareas: [], plan: [], planPerdonados: 0, enCurso: null,
    cupo: { a: null, b: null }, espera: null, buena: x.buena, costo: 0, hastaCosto: x.opciones.tope, tokens: 0, turnos: 0, hastaTurnos: 10,
    creado: x.ahora, cambiado: x.ahora,
  }
}
