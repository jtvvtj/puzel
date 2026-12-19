/** Juego por turnos de referencia: batalla naval de 5×5 con 3 barcos de una casilla. */
import { randomInt } from 'node:crypto'
import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { cada } from './base/cola.ts'
import { exigirPersona } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { ErrorApp, conflicto, noExiste, validar } from './base/errores.ts'
import { usar } from './base/seguridad.ts'

migrar('juego_1', `
  CREATE TABLE espera (cuenta_id INTEGER PRIMARY KEY REFERENCES cuentas(id) ON DELETE CASCADE, desde INTEGER NOT NULL);
  CREATE TABLE partidas (id INTEGER PRIMARY KEY AUTOINCREMENT, a INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, barcos_a TEXT NOT NULL, barcos_b TEXT NOT NULL, turno INTEGER NOT NULL, version INTEGER NOT NULL DEFAULT 0, termina INTEGER NOT NULL, estado TEXT NOT NULL DEFAULT 'jugando' CHECK (estado IN ('jugando','terminada')), ganador INTEGER, CHECK (a <> b));
  CREATE UNIQUE INDEX partidas_a ON partidas (a) WHERE estado = 'jugando'; CREATE UNIQUE INDEX partidas_b ON partidas (b) WHERE estado = 'jugando'; CREATE INDEX partidas_reloj ON partidas (estado, termina);
  CREATE INDEX partidas_todas_a ON partidas (a); CREATE INDEX partidas_todas_b ON partidas (b);
  CREATE TABLE tiros (partida_id INTEGER NOT NULL REFERENCES partidas(id) ON DELETE CASCADE, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, fila INTEGER NOT NULL, columna INTEGER NOT NULL, acierto INTEGER NOT NULL, PRIMARY KEY (partida_id, cuenta_id, fila, columna));
  CREATE INDEX tiros_cuenta ON tiros (cuenta_id);
  CREATE TABLE puntajes (cuenta_id INTEGER PRIMARY KEY REFERENCES cuentas(id) ON DELETE CASCADE, puntos INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX puntajes_orden ON puntajes (puntos);
  CREATE TABLE monedas (id INTEGER PRIMARY KEY, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, cantidad INTEGER NOT NULL, motivo TEXT NOT NULL, clave TEXT NOT NULL UNIQUE, hora INTEGER NOT NULL);
  CREATE INDEX monedas_cuenta ON monedas (cuenta_id);
  CREATE TABLE articulos (cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, articulo TEXT NOT NULL, hora INTEGER NOT NULL);
  CREATE INDEX articulos_cuenta ON articulos (cuenta_id);`)
interface Partida { id: number; a: number; b: number; barcos_a: string; barcos_b: string; turno: number; version: number; termina: number; estado: string; ganador: number | null }
const TURNO = 30_000
const PRECIOS: Record<string, number> = { sombrero: 20, bandera: 50 }
function barcos(): [number, number][] {
  const s = new Set<number>()
  while (s.size < 3) s.add(randomInt(25))
  return [...s].map((n) => [Math.floor(n / 5), n % 5])
}
const saldo = (cuenta: number) => uno<{ n: number }>('SELECT coalesce(sum(cantidad), 0) n FROM monedas WHERE cuenta_id = ?', cuenta)!.n
/** Cada movimiento tiene una clave única: repetirlo no paga dos veces. */
const mover = (cuenta: number, cantidad: number, motivo: string, clave: string) => correr('INSERT INTO monedas (cuenta_id, cantidad, motivo, clave, hora) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', cuenta, cantidad, motivo, clave, Date.now()).cambios === 1
/** Cierra la partida una sola vez y reparte puntos y monedas en la misma transacción. */
const terminar = (p: Partida, ganador: number): boolean => {
  if (!correr("UPDATE partidas SET estado = 'terminada', ganador = ?, version = version + 1 WHERE id = ? AND estado = 'jugando'", ganador, p.id).cambios) return false
  correr('INSERT INTO puntajes VALUES (?, 3) ON CONFLICT DO UPDATE SET puntos = puntos + 3', ganador)
  mover(ganador, 10, 'Ganaste una partida', `partida:${p.id}`)
  return true
}
const rival = (p: Partida, yo: number) => (p.a === yo ? p.b : p.a)
const vencidas = () => transaccion(() => {
  for (const p of todos<Partida>("SELECT * FROM partidas WHERE estado = 'jugando' AND termina < ? LIMIT 200", Date.now())) terminar(p, rival(p, p.turno))
})
function mia(c: Context): { p: Partida; yo: number } {
  const yo = exigirPersona(c).id
  const p = uno<Partida>('SELECT * FROM partidas WHERE id = ? AND (a = ? OR b = ?)', c.req.param('id') ?? '', yo, yo)
  if (!p) throw noExiste('La partida')
  return { p, yo }
}
const actual = (yo: number) => uno<{ id: number }>("SELECT id FROM partidas WHERE (a = ? OR b = ?) AND estado = 'jugando'", yo, yo)?.id ?? null

export function rutas(app: Hono) {
  cada(1, 'reloj', vencidas)
  app.post('/api/partidas/buscar', (c) => {
    const yo = exigirPersona(c).id
    const id = transaccion(() => {
      const ya = actual(yo)
      if (ya) return ya
      const otra = uno<{ cuenta_id: number }>('SELECT cuenta_id FROM espera WHERE cuenta_id <> ? AND desde > ? ORDER BY desde LIMIT 1', yo, Date.now() - 120_000)
      if (!otra) {
        correr('INSERT INTO espera VALUES (?, ?) ON CONFLICT DO UPDATE SET desde = excluded.desde', yo, Date.now())
        return null
      }
      correr('DELETE FROM espera WHERE cuenta_id IN (?, ?)', yo, otra.cuenta_id)
      return correr('INSERT INTO partidas (a, b, barcos_a, barcos_b, turno, termina) VALUES (?, ?, ?, ?, ?, ?)', otra.cuenta_id, yo, JSON.stringify(barcos()), JSON.stringify(barcos()), randomInt(2) ? yo : otra.cuenta_id, Date.now() + TURNO).id
    })
    return c.json({ partidaId: id })
  })
  app.post('/api/partidas/cancelar-busqueda', (c) => {
    correr('DELETE FROM espera WHERE cuenta_id = ?', exigirPersona(c).id)
    return c.json({ ok: true })
  })
  app.get('/api/partidas/actual', (c) => c.json({ partida: actual(exigirPersona(c).id) }))
  app.get('/api/partidas/:id', (c) => {
    const { p, yo } = mia(c)
    const tiros = todos<{ cuenta_id: number; fila: number; columna: number; acierto: number }>('SELECT * FROM tiros WHERE partida_id = ?', p.id)
    const de = (quien: number) => tiros.filter((t) => t.cuenta_id === quien).map((t) => ({ fila: t.fila, columna: t.columna, acierto: !!t.acierto }))
    return c.json({ id: p.id, estado: p.estado, turno: p.turno, version: p.version, termina: new Date(p.termina).toISOString(), ganador: p.ganador, misBarcos: JSON.parse(p.a === yo ? p.barcos_a : p.barcos_b), misTiros: de(yo), tirosRival: de(rival(p, yo)) })
  })
  app.post('/api/partidas/:id/tirar', async (c) => {
    const { p: antes, yo } = mia(c)
    usar(`tirar:${yo}`, 60, 10)
    const celda = z.int().min(0).max(4)
    const d = await validar(c, z.object({ fila: celda, columna: celda, version: z.int().min(0) }))
    return transaccion(() => {
      const p = uno<Partida>('SELECT * FROM partidas WHERE id = ?', antes.id)!
      if (p.estado !== 'jugando' || p.termina < Date.now()) throw conflicto('terminada', 'La partida ya terminó o se acabó tu tiempo.')
      if (p.turno !== yo) throw conflicto('no_es_tu_turno', 'Le toca a la otra persona.')
      if (p.version !== d.version) throw conflicto('tablero_antiguo', 'El tablero cambió. Míralo de nuevo.')
      const suyos = JSON.parse(p.a === yo ? p.barcos_b : p.barcos_a) as [number, number][]
      const acierto = suyos.some(([f, k]) => f === d.fila && k === d.columna)
      if (!correr('INSERT INTO tiros VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', p.id, yo, d.fila, d.columna, acierto ? 1 : 0).cambios) throw new ErrorApp(400, 'casilla_repetida', 'Ya tiraste ahí.')
      correr('UPDATE partidas SET turno = ?, version = version + 1, termina = ? WHERE id = ?', rival(p, yo), Date.now() + TURNO, p.id)
      const gano = uno<{ n: number }>('SELECT count(*) n FROM tiros WHERE partida_id = ? AND cuenta_id = ? AND acierto = 1', p.id, yo)!.n === 3
      if (gano) terminar(p, yo)
      return c.json({ acierto, version: p.version + (gano ? 2 : 1), ganaste: gano })
    })
  })
  app.post('/api/partidas/:id/rendirse', (c) => {
    const { p, yo } = mia(c)
    if (!transaccion(() => terminar(p, rival(p, yo)))) throw conflicto('terminada', 'La partida ya terminó.')
    return c.json({ estado: 'terminada' })
  })
  app.get('/api/ranking', (c) => c.json({ ranking: todos('SELECT u.nombre, p.puntos FROM puntajes p JOIN cuentas u ON u.id = p.cuenta_id ORDER BY p.puntos DESC LIMIT 50') }))
  app.get('/api/monedero', (c) => {
    const yo = exigirPersona(c).id
    return c.json({ saldo: saldo(yo), movimientos: todos('SELECT motivo, cantidad, hora FROM monedas WHERE cuenta_id = ? ORDER BY id DESC LIMIT 100', yo) })
  })
  app.post('/api/tienda/comprar', async (c) => {
    const yo = exigirPersona(c).id
    const { articulo } = await validar(c, z.strictObject({ articulo: z.enum(['sombrero', 'bandera']) }))
    return transaccion(() => {
      if (saldo(yo) < PRECIOS[articulo]!) throw conflicto('sin_monedas', 'No te alcanzan las monedas.')
      const { id } = correr('INSERT INTO articulos VALUES (?, ?, ?)', yo, articulo, Date.now())
      mover(yo, -PRECIOS[articulo]!, `Compraste: ${articulo}`, `compra:${id}`)
      return c.json({ articulo, saldo: saldo(yo) }, 201)
    })
  })
  app.post('/api/premio-diario', (c) => {
    const yo = exigirPersona(c).id
    const dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date())
    if (!mover(yo, 5, 'Premio del día', `premio:${yo}:${dia}`)) throw conflicto('ya_recibido', 'Ya recibiste el premio de hoy.')
    return c.json({ cantidad: 5 }, 201)
  })
}
