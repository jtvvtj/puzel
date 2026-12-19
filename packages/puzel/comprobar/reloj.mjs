/**
 * Reloj adelantado para las comprobaciones: se carga con `node --import` en la app que se prueba, nunca en producción.
 * Con PUZEL_ADELANTO=<segundos>: Date y las funciones de fecha de SQLite responden esa cantidad de segundos en el
 * futuro, y las esperas largas (tareas cada minuto, cada hora…) corren a los pocos milisegundos. Así se prueba que algo
 * vence, se libera o se limpia sin esperar el plazo de verdad.
 */
/** Con PUZEL_CUENTA_SQL=<archivo> anota cuántas consultas lleva la app (para ver si pregunta de a una por fila). */
if (process.env.PUZEL_CUENTA_SQL) {
  const { renameSync, writeFileSync } = await import('node:fs')
  const { StatementSync } = await import('node:sqlite')
  let n = 0
  const f = process.env.PUZEL_CUENTA_SQL
  const anotar = () => {
    writeFileSync(`${f}.tmp`, String(n))
    renameSync(`${f}.tmp`, f)
  }
  anotar()
  // `npm start` también carga este archivo: solo anota quien hace consultas
  for (const m of ['all', 'get', 'iterate']) {
    const real = StatementSync.prototype[m]
    StatementSync.prototype[m] = function (...a) {
      // lo que la app hace sola cada cierto rato (cola, tareas) no cuenta
      if (!/base_(trabajos|tareas)/.test(this.sourceSQL ?? '')) n++
      return real.apply(this, a)
    }
  }
  setInterval(() => n && anotar(), 40).unref()
}
const seg = Number(process.env.PUZEL_ADELANTO || 0)
if (seg) {
  const Real = Date
  const ms = seg * 1000
  class Adelantada extends Real {
    constructor(...a) {
      if (a.length) super(...a)
      else super(Real.now() + ms)
    }
    static now() {
      return Real.now() + ms
    }
  }
  globalThis.Date = Adelantada

  // una tarea «cada 10 minutos» corre casi enseguida; los plazos cortos (hasta 10 s, p. ej. el de una llamada) no cambian
  const corta = (t) => (t > 10_000 ? 300 : t)
  const { setTimeout: st, setInterval: si } = globalThis
  globalThis.setTimeout = (f, t, ...a) => st(f, corta(t), ...a)
  globalThis.setInterval = (f, t, ...a) => si(f, corta(t), ...a)

  try {
    const { DatabaseSync } = await import('node:sqlite')
    const { prepare, exec } = DatabaseSync.prototype
    const limpia = new DatabaseSync(':memory:')
    const mas = `+${seg} seconds`
    const listas = new WeakSet([limpia])
    const enganchar = (db) => {
      if (listas.has(db)) return
      listas.add(db)
      const sql = (f, args) => Object.values(prepare.call(limpia, `select ${f}(${args.map(() => '?').join(',')})`).get(...args))[0]
      const ahora = (t) => t === undefined || String(t).toLowerCase() === 'now'
      // SQLite elige por cantidad de argumentos: hay que registrar cada una
      const conArgs = (n, f) => [() => f([]), (a) => f([a]), (a, b) => f([a, b]), (a, b, c) => f([a, b, c]), (a, b, c, d) => f([a, b, c, d])][n]
      for (const f of ['datetime', 'date', 'time', 'unixepoch', 'julianday'])
        for (let n = 0; n <= 4; n++) db.function(f, conArgs(n, (x) => sql(f, ahora(x[0]) ? ['now', mas, ...x.slice(1)] : x)))
      for (let n = 1; n <= 4; n++) db.function('strftime', conArgs(n, (x) => sql('strftime', ahora(x[1]) ? [x[0], 'now', mas, ...x.slice(2)] : x)))
      db.function('current_timestamp', () => sql('datetime', ['now', mas]))
      db.function('current_date', () => sql('date', ['now', mas]))
      db.function('current_time', () => sql('time', ['now', mas]))
    }
    DatabaseSync.prototype.prepare = function (...a) {
      enganchar(this)
      return prepare.apply(this, a)
    }
    DatabaseSync.prototype.exec = function (...a) {
      enganchar(this)
      return exec.apply(this, a)
    }
  } catch {
    // sin node:sqlite: solo se adelanta Date
  }
}
