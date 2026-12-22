/**
 * Trabajo en segundo plano, guardado en la base: si se encola dentro de una `transaccion`, queda guardado junto con el
 * cambio (nunca uno sin el otro) y sobrevive a un reinicio. Se reintenta cada vez más lento y con azar; lo que falla
 * siempre queda apartado en estado «muerto» y avisa en el registro. Los datos se guardan cifrados (pueden llevar enlaces o correos).
 */
import { randomUUID } from 'node:crypto'
import { cifrar, descifrar } from './cifrado.ts'
import { correr, migrar, todos, uno } from './db.ts'
import { contar, registro } from './registro.ts'

migrar(
  'base_cola',
  `CREATE TABLE base_trabajos (id INTEGER PRIMARY KEY, tipo TEXT NOT NULL, datos TEXT NOT NULL, clave TEXT UNIQUE, estado TEXT NOT NULL DEFAULT 'pendiente'
     CHECK (estado IN ('pendiente','en_curso','listo','muerto')), intentos INTEGER NOT NULL DEFAULT 0, proximo INTEGER NOT NULL, tomado TEXT, error TEXT, creado INTEGER NOT NULL);
   CREATE INDEX trabajos_proximo ON base_trabajos (estado, proximo);
   CREATE TABLE base_tareas (nombre TEXT PRIMARY KEY, proxima INTEGER NOT NULL, hasta INTEGER NOT NULL DEFAULT 0);`,
)
type Obrero = (datos: any, id: number) => Promise<void> | void
const obreros = new Map<string, Obrero>()
const MAX_INTENTOS = 8
const PLAZO = 60_000
let latido = Date.now()
export const ultimoLatido = () => latido

/** `clave`: el mismo trabajo con la misma clave se guarda una sola vez (p. ej. `correo:pedido:12`). */
export function encolar(tipo: string, datos: unknown, o: { clave?: string; enSegundos?: number } = {}) {
  const ahora = Date.now()
  correr('INSERT INTO base_trabajos (tipo, datos, clave, proximo, creado) VALUES (?, ?, ?, ?, ?) ON CONFLICT (clave) DO NOTHING', tipo, cifrar(JSON.stringify(datos)), o.clave ?? null, ahora + (o.enSegundos ?? 0) * 1000, ahora)
  setTimeout(() => void trabajar(), 5)
}
/** Qué hacer con cada tipo de trabajo. Puede correr más de una vez (si la app se cae a la mitad): que repetirlo no haga daño. */
export const alTrabajar = (tipo: string, f: Obrero) => void obreros.set(tipo, f)

const enCurso = new Set<number>()
async function trabajar() {
  latido = Date.now()
  const ahora = Date.now()
  // lo que quedó «en curso» de una caída vuelve a la fila cuando vence su plazo
  correr("UPDATE base_trabajos SET estado = 'pendiente' WHERE estado = 'en_curso' AND proximo < ?", ahora)
  const tipos = [...obreros.keys()]
  if (!tipos.length) return
  for (const t of todos<{ id: number; tipo: string; datos: string; intentos: number }>(`SELECT id, tipo, datos, intentos FROM base_trabajos WHERE estado = 'pendiente' AND proximo <= ? AND tipo IN (${tipos.map(() => '?').join(',')}) ORDER BY id LIMIT ?`, ahora, ...tipos, 10 - enCurso.size)) {
    if (!correr("UPDATE base_trabajos SET estado = 'en_curso', proximo = ?, tomado = ? WHERE id = ? AND estado = 'pendiente'", ahora + PLAZO, randomUUID(), t.id).cambios) continue
    enCurso.add(t.id)
    void (async () => {
      try {
        await obreros.get(t.tipo)!(JSON.parse(descifrar(t.datos)), t.id)
        correr("UPDATE base_trabajos SET estado = 'listo', datos = '' WHERE id = ?", t.id)
      } catch (e) {
        const n = t.intentos + 1
        const espera = Math.min(2 ** n * 1000, 3_600_000) * (0.5 + Math.random())
        const muerto = n >= MAX_INTENTOS
        correr('UPDATE base_trabajos SET estado = ?, intentos = ?, proximo = ?, error = ? WHERE id = ?', muerto ? 'muerto' : 'pendiente', n, Date.now() + espera, String((e as Error).message).slice(0, 300), t.id)
        if (muerto) contar('trabajos_muertos')
        registro[muerto ? 'error' : 'aviso'](muerto ? 'trabajo_abandonado' : 'trabajo_reintento', { tipo: t.tipo, id: t.id, intento: n, error: e })
      } finally {
        enCurso.delete(t.id)
      }
    })()
  }
}

const programadas: { nombre: string; cada: number; f: () => Promise<void> | void }[] = []
/** Tarea periódica (vencer reservas, conciliar pagos…). Nunca corre dos veces a la vez, ni con dos copias de la app. */
export function cada(segundos: number, nombre: string, f: () => Promise<void> | void) {
  correr('INSERT INTO base_tareas (nombre, proxima) VALUES (?, ?) ON CONFLICT (nombre) DO NOTHING', nombre, Date.now() + Math.min(segundos * 1000, 5000))
  programadas.push({ nombre, cada: segundos, f })
}
async function revisarTareas() {
  for (const t of programadas) {
    const ahora = Date.now()
    if (!correr('UPDATE base_tareas SET hasta = ?, proxima = ? WHERE nombre = ? AND proxima <= ? AND hasta < ?', ahora + 10 * 60_000, ahora + t.cada * 1000, t.nombre, ahora, ahora).cambios) continue
    try {
      await t.f()
    } catch (e) {
      registro.error('tarea_fallida', { tarea: t.nombre, error: e })
    } finally {
      correr('UPDATE base_tareas SET hasta = 0 WHERE nombre = ?', t.nombre)
    }
  }
}
let reloj: NodeJS.Timeout[] = []
export function iniciarCola() {
  cada(86_400, 'limpiar_trabajos', () => void correr("DELETE FROM base_trabajos WHERE estado = 'listo' AND creado < ?", Date.now() - 30 * 86_400_000))
  reloj = [setInterval(() => void trabajar(), 1000), setInterval(() => void revisarTareas(), 1000)]
  void trabajar()
  void revisarTareas()
}
export async function detenerCola() {
  reloj.forEach(clearInterval)
  const fin = Date.now() + 5000
  while (enCurso.size && Date.now() < fin) await new Promise((r) => setTimeout(r, 50))
}
export const abandonados = () => uno<{ n: number }>("SELECT count(*) n FROM base_trabajos WHERE estado = 'muerto'")!.n
