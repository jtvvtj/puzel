/**
 * Capa de datos: motor de base (Postgres, MySQL, SQLite, MongoDB, Supabase, Firebase…), ORM (Prisma, Drizzle, TypeORM,
 * Sequelize, Mongoose, Knex, SQLAlchemy, Django, ActiveRecord, Eloquent, SQL crudo), tablas con campos, relaciones e
 * índices, y quién la lee o escribe.
 */
import { logo } from './catalogo'
import { buscar, evArchivo, evidencia, todas, type Archivo } from './leer'
import { evEnv, type Ctx } from './contexto'
import type { Modelo } from './modelo'
import type { Evidencia, Tabla } from './tipos'

export interface Datos { base: string | null; motor: string | null; orm: string | null; tablas: Tabla[]; esServerless: boolean }

const MOTOR_ID: Record<string, string> = { Postgres: 'postgres', MySQL: 'mysql', SQLite: 'sqlite', MongoDB: 'mongodb', 'SQL Server': 'sqlserver', CockroachDB: 'postgres', Supabase: 'supabase', Firebase: 'firestore', DynamoDB: 'dynamodb', Redis: 'redis', D1: 'd1', Turso: 'sqlite', Neon: 'postgres', PlanetScale: 'mysql' }
const PRISMA: Record<string, string> = { sqlite: 'SQLite', postgresql: 'Postgres', postgres: 'Postgres', mysql: 'MySQL', mongodb: 'MongoDB', sqlserver: 'SQL Server', cockroachdb: 'CockroachDB' }

export function datos(ctx: Ctx, m: Modelo): Datos {
  const tablas = new Map<string, Tabla>()
  const evMotor: Evidencia[] = []
  const motores: { motor: string; ev: Evidencia; conf: number; proveedor?: string }[] = []
  const pon = (t: Tabla) => {
    const k = t.nombre.toLowerCase()
    const ya = tablas.get(k)
    if (!ya) tablas.set(k, t)
    else {
      ya.campos = [...new Set([...ya.campos, ...t.campos])].slice(0, 30)
      ya.indices = [...new Set([...ya.indices, ...t.indices])]
      for (const r of t.relaciones) if (!ya.relaciones.some((x) => x.a === r.a && x.campo === r.campo)) ya.relaciones.push(r)
    }
  }
  const orms: { nombre: string; ev: Evidencia }[] = []
  const orm = (nombre: string, ev: Evidencia) => !orms.some((o) => o.nombre === nombre) && orms.push({ nombre, ev })

  // ---------- Prisma
  const prismas = ctx.archivos.filter((a) => a.ruta.endsWith('.prisma'))
  const conPrisma = prismas.some((a) => /^\s*model\s+\w+\s*\{/m.test(a.texto))
  for (const a of prismas) {
    const ds = /datasource\s+\w+\s*\{[^}]*provider\s*=\s*["'](\w+)["']/.exec(a.texto)
    if (ds && PRISMA[ds[1]!]) motores.push({ motor: PRISMA[ds[1]!]!, ev: evidencia(a, ds.index + ds[0].indexOf('provider')), conf: 3 })
    const modelos = todas(a, /^\s*model\s+(\w+)\s*\{([\s\S]*?)^\s*\}/m)
    const nombres = new Set(modelos.map((x) => x[1]!))
    for (const x of modelos) {
      const cuerpo = x[2]!
      const campos: string[] = []
      const rel: Tabla['relaciones'] = []
      const idx: string[] = []
      const map = /@@map\(\s*["'](\w+)["']/.exec(cuerpo)?.[1]
      for (const f of cuerpo.matchAll(/^\s*(\w+)\s+(\w+)(\[\])?(\?)?([^\n]*)$/gm)) {
        if (f[1]!.startsWith('@@')) continue
        const [, campo, tipo, lista, , resto] = f
        if (nombres.has(tipo!)) {
          const fk = /@relation\([^)]*fields:\s*\[(\w+)/.exec(resto!)?.[1]
          rel.push({ a: tipo!, tipo: lista ? '1-n' : fk ? 'n-1' : '1-1', ...(fk ? { campo: fk } : {}) })
        } else campos.push(campo!)
        if (/@unique|@id/.test(resto!)) idx.push(campo!)
      }
      for (const i of cuerpo.matchAll(/@@(?:index|unique|id)\(\s*(?:fields:\s*)?\[([^\]]+)\]/g)) idx.push(i[1]!.split(',').map((s) => s.trim().replace(/\(.*$/, '')).join('+'))
      pon({ nombre: map ?? x[1]!, campos: campos.slice(0, 30), relaciones: rel, indices: idx, evidencia: evidencia(a, x.index! + x[0].indexOf('model')) })
    }
    if (modelos.length) orm('Prisma', evidencia(a, modelos[0]!.index!))
  }

  // ---------- Drizzle
  for (const a of ctx.codigo) {
    for (const x of todas(a, /(?:export\s+const\s+(\w+)\s*=\s*)?\b(pg|sqlite|mysql)Table\(\s*['"`](\w+)['"`]\s*,\s*(?:\(\s*\w*\s*\)\s*=>\s*\(?)?\{/)) {
      orm('Drizzle', evidencia(a, x.index!))
      motores.push({ motor: x[2] === 'pg' ? 'Postgres' : x[2] === 'mysql' ? 'MySQL' : 'SQLite', ev: evidencia(a, x.index!), conf: 2 })
      const cuerpo = bloque(a.texto, x.index! + x[0].length - 1)
      const campos = [...cuerpo.matchAll(/^\s*(\w+)\s*:\s*\w+\(/gm)].map((y) => y[1]!)
      const rel = [...cuerpo.matchAll(/(\w+)\s*:[^\n]*\.references\(\s*\(\)\s*(?::\s*\w+\s*)?=>\s*(\w+)\.\w+/g)].map((y) => ({ a: y[2]!, tipo: 'n-1' as const, campo: y[1] }))
      const resto = a.texto.slice(x.index! + x[0].length - 1 + cuerpo.length, x.index! + x[0].length + cuerpo.length + 800)
      const idx = [...cuerpo.matchAll(/^\s*(\w+)\s*:[^\n]*\.(primaryKey|unique)\(/gm)].map((y) => y[1]!).concat([...(/^\s*,?\s*\(\s*\w+\s*\)\s*=>/.test(resto) ? resto.matchAll(/(?:index|uniqueIndex)\([^)]*\)\.on\(([^)]*)\)/g) : [])].map((y) => y[1]!.replace(/\w+\./g, '').replace(/\s/g, '').replace(/,/g, '+')))
      pon({ nombre: x[3]!, campos, relaciones: rel, indices: idx, evidencia: evidencia(a, x.index!) })
    }
  }
  // relaciones de Drizzle apuntan a la variable (users) y no al nombre de la tabla: se traducen
  const varTabla = new Map<string, string>()
  for (const a of ctx.codigo) for (const x of todas(a, /export\s+const\s+(\w+)\s*=\s*(?:pg|sqlite|mysql)Table\(\s*['"`](\w+)['"`]/)) varTabla.set(x[1]!, x[2]!)
  for (const t of tablas.values()) for (const r of t.relaciones) r.a = varTabla.get(r.a) ?? r.a

  // ---------- TypeORM
  for (const a of ctx.codigo.filter((x) => /@Entity\(/.test(x.texto))) {
    orm('TypeORM', buscar(a, /@Entity\(/)!)
    for (const x of todas(a, /@Entity\(\s*(?:['"`](\w+)['"`])?[^)]*\)\s*(?:export\s+)?class\s+(\w+)/)) {
      const cuerpo = a.texto.slice(x.index!, x.index! + 6000)
      const campos = [...cuerpo.matchAll(/@(?:Primary\w*Column|Column|CreateDateColumn|UpdateDateColumn)\([^)]*\)\s*(\w+)/g)].map((y) => y[1]!)
      const rel = [...cuerpo.matchAll(/@(ManyToOne|OneToMany|OneToOne|ManyToMany)\(\s*\(\)\s*=>\s*(\w+)[^)]*\)\s*(?:@\w+\([^)]*\)\s*)*(\w+)/g)].map((y) => ({ a: y[2]!, tipo: ({ ManyToOne: 'n-1', OneToMany: '1-n', OneToOne: '1-1', ManyToMany: 'n-n' } as const)[y[1] as 'ManyToOne'], campo: y[3] }))
      const idx = [...cuerpo.matchAll(/@Index\([^)]*\)\s*(?:@\w+\([^)]*\)\s*)*(\w+)/g)].map((y) => y[1]!)
      pon({ nombre: x[1] ?? x[2]!, campos, relaciones: rel, indices: idx, evidencia: evidencia(a, x.index!) })
    }
  }
  // ---------- Sequelize
  for (const a of ctx.codigo.filter((x) => /sequelize\.define\(|extends\s+Model\b[\s\S]*\.init\(/.test(x.texto))) {
    orm('Sequelize', buscar(a, /sequelize\.define\(|\.init\(/)!)
    for (const x of todas(a, /\.define\(\s*['"`](\w+)['"`]\s*,\s*\{/)) pon({ nombre: x[1]!, campos: [...bloque(a.texto, x.index! + x[0].length - 1).matchAll(/^\s*(\w+)\s*:/gm)].map((y) => y[1]!).slice(0, 30), relaciones: [], indices: [], evidencia: evidencia(a, x.index!) })
    for (const x of todas(a, /class\s+(\w+)\s+extends\s+Model\b/)) pon({ nombre: /tableName\s*:\s*['"`](\w+)/.exec(a.texto)?.[1] ?? x[1]!, campos: [], relaciones: [], indices: [], evidencia: evidencia(a, x.index!) })
  }
  for (const a of ctx.codigo) for (const x of todas(a, /\b(\w+)\.(hasMany|belongsTo|hasOne|belongsToMany)\(\s*(?:models\.)?(\w+)/)) {
    const t = [...tablas.values()].find((y) => y.nombre.toLowerCase() === x[1]!.toLowerCase())
    if (t && !/^(this|self)$/.test(x[1]!)) t.relaciones.push({ a: x[3]!, tipo: ({ hasMany: '1-n', belongsTo: 'n-1', hasOne: '1-1', belongsToMany: 'n-n' } as const)[x[2] as 'hasMany'] })
  }
  // ---------- Mongoose
  for (const a of ctx.codigo.filter((x) => /new\s+(?:mongoose\.)?Schema\(|mongoose\.model\(|\bmodel\(\s*['"`]/.test(x.texto) && /mongoose/.test(x.texto))) {
    orm('Mongoose', buscar(a, /new\s+(?:mongoose\.)?Schema\(|model\(/)!)
    for (const x of todas(a, /(?:mongoose\.)?model\s*(?:<[^>]*>)?\(\s*['"`](\w+)['"`]/)) {
      const sch = /new\s+(?:mongoose\.)?Schema\s*(?:<[^>]*>)?\(\s*\{/.exec(a.texto)
      const cuerpo = sch ? bloque(a.texto, sch.index + sch[0].length - 1) : ''
      pon({ nombre: x[1]!, campos: [...cuerpo.matchAll(/^\s{2,4}(\w+)\s*:/gm)].map((y) => y[1]!).slice(0, 30), relaciones: [...cuerpo.matchAll(/(\w+)\s*:\s*\{[^}]*ref\s*:\s*['"`](\w+)['"`]/g)].map((y) => ({ a: y[2]!, tipo: 'n-1' as const, campo: y[1] })), indices: [...cuerpo.matchAll(/(\w+)\s*:\s*\{[^}]*(?:unique|index)\s*:\s*true/g)].map((y) => y[1]!), evidencia: evidencia(a, x.index!) })
    }
    motores.push({ motor: 'MongoDB', ev: buscar(a, /mongoose/)!, conf: 2 })
  }
  // ---------- Knex / SQL crudo (CREATE TABLE en .sql y en código, migraciones)
  for (const a of ctx.archivos.filter((x) => /\.(sql|ts|js|mjs|cjs|py|go|rb|php)$/.test(x.ruta) && !(conPrisma && /(^|\/)prisma\/migrations\//.test(x.ruta)))) {
    for (const x of todas(a, /CREATE\s+(?:VIRTUAL\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:["`[]?\w+["`\]]?\.)?["`[]?(\w+)["`\]]?\s*\(/i)) {
      if (/^(new_|_prisma|sqlite_)/i.test(x[1]!)) continue
      const cuerpo = parentesis(a.texto, x.index! + x[0].length - 1)
      const campos: string[] = []
      const rel: Tabla['relaciones'] = []
      const idx: string[] = []
      for (const l of cuerpo.split(/,(?![^(]*\))/)) {
        const c = /^\s*["`[]?(\w+)["`\]]?\s+\w+/.exec(l)
        if (c && !/^(PRIMARY|FOREIGN|UNIQUE|CONSTRAINT|CHECK|INDEX|KEY)$/i.test(c[1]!)) campos.push(c[1]!)
        const fk = /(?:FOREIGN\s+KEY\s*\(\s*["`]?(\w+)["`]?\s*\)\s*)?REFERENCES\s+["`]?(\w+)["`]?/i.exec(l)
        if (fk) rel.push({ a: fk[2]!, tipo: 'n-1', campo: fk[1] ?? c?.[1] })
        if (/PRIMARY\s+KEY|UNIQUE/i.test(l) && c) idx.push(c[1]!)
      }
      pon({ nombre: x[1]!, campos: campos.slice(0, 30), relaciones: rel, indices: idx, evidencia: evidencia(a, x.index!) })
    }
    for (const x of todas(a, /CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?\S+\s+ON\s+["`]?(\w+)["`]?\s*(?:USING\s+\w+\s*)?\(([^)]+)\)/i)) {
      const t = tablas.get(x[1]!.toLowerCase())
      if (t) t.indices.push(x[2]!.replace(/["`\s]/g, '').replace(/,/g, '+'))
    }
    for (const x of todas(a, /\.createTable\(\s*['"`](\w+)['"`]\s*,\s*(?:function\s*)?\(?\s*(\w+)\s*\)?\s*(?:=>)?\s*\{/)) {
      orm('Knex', evidencia(a, x.index!))
      const cuerpo = bloque(a.texto, x.index! + x[0].length - 1)
      const v = x[2]!
      pon({ nombre: x[1]!, campos: [...cuerpo.matchAll(new RegExp(`${v}\\.\\w+\\(\\s*['"\`](\\w+)['"\`]`, 'g'))].map((y) => y[1]!).filter((y, i, xs) => xs.indexOf(y) === i).slice(0, 30), relaciones: [...cuerpo.matchAll(/['"`](\w+)['"`]\s*\)[^;\n]*\.references\(\s*['"`](?:(\w+)\.)?\w+['"`]\s*\)(?:\.inTable\(\s*['"`](\w+)['"`])?/g)].map((y) => ({ a: (y[3] ?? y[2])!, tipo: 'n-1' as const, campo: y[1] })).filter((r) => r.a), indices: [...cuerpo.matchAll(/\.(?:index|unique|primary)\(\s*\[?\s*['"`](\w+)['"`]/g)].map((y) => y[1]!), evidencia: evidencia(a, x.index!) })
    }
  }
  // ---------- SQLAlchemy / SQLModel / Django
  for (const a of ctx.codigo.filter((x) => x.ruta.endsWith('.py'))) {
    for (const x of todas(a, /^class\s+(\w+)\(([^)]*)\)\s*:/m)) {
      const cuerpo = a.texto.slice(x.index!, nextClass(a.texto, x.index! + 1))
      const tn = /__tablename__\s*=\s*['"](\w+)['"]/.exec(cuerpo)?.[1]
      if (tn || /table\s*=\s*True/.test(x[2]!)) {
        orm(/SQLModel/.test(x[2]!) ? 'SQLModel' : 'SQLAlchemy', evidencia(a, x.index!))
        pon({ nombre: tn ?? x[1]!.toLowerCase(), campos: [...cuerpo.matchAll(/^\s+(\w+)\s*(?::\s*[^=\n]+)?=\s*(?:Column|mapped_column|Field)\(/gm)].map((y) => y[1]!).concat([...cuerpo.matchAll(/^\s+(\w+)\s*:\s*(?:Mapped\[)?[\w\[\] |]+\]?\s*$/gm)].map((y) => y[1]!)).slice(0, 30), relaciones: [...cuerpo.matchAll(/(\w+)[^\n]*ForeignKey\(\s*['"](\w+)\.\w+['"]/g)].map((y) => ({ a: y[2]!, tipo: 'n-1' as const, campo: y[1] })), indices: [...cuerpo.matchAll(/^\s+(\w+)[^\n]*(?:index|unique|primary_key)\s*=\s*True/gm)].map((y) => y[1]!), evidencia: evidencia(a, x.index!) })
      } else if (/models\.Model\b/.test(x[2]!)) {
        orm('Django ORM', evidencia(a, x.index!))
        const app = a.ruta.split('/').slice(-2, -1)[0] ?? ''
        pon({ nombre: x[1]!, campos: [...cuerpo.matchAll(/^\s+(\w+)\s*=\s*models\.\w+Field\(/gm)].map((y) => y[1]!).slice(0, 30), relaciones: [...cuerpo.matchAll(/^\s+(\w+)\s*=\s*models\.(ForeignKey|OneToOneField|ManyToManyField)\(\s*['"]?([\w.]+)/gm)].map((y) => ({ a: y[3]!.split('.').pop()!, tipo: (y[2] === 'ForeignKey' ? 'n-1' : y[2] === 'OneToOneField' ? '1-1' : 'n-n') as Tabla['relaciones'][number]['tipo'], campo: y[1] })), indices: [...cuerpo.matchAll(/^\s+(\w+)\s*=\s*models\.\w+\([^\n]*(?:db_index|unique)\s*=\s*True/gm)].map((y) => y[1]!), evidencia: evidencia(a, x.index!) })
        void app
      }
    }
    if (/DATABASES\s*=\s*\{/.test(a.texto)) {
      const eng = /ENGINE['"]\s*:\s*['"]django\.db\.backends\.(\w+)/.exec(a.texto)
      if (eng) motores.push({ motor: { postgresql: 'Postgres', mysql: 'MySQL', sqlite3: 'SQLite' }[eng[1]!] ?? eng[1]!, ev: evidencia(a, eng.index), conf: 3 })
    }
  }
  // ---------- Rails / Laravel
  const schema = ctx.porRuta.get('db/schema.rb')
  if (schema) {
    orm('ActiveRecord', evArchivo(schema.ruta))
    for (const x of todas(schema, /create_table\s+"(\w+)"[^\n]*do\s*\|t\|([\s\S]*?)\n\s*end/)) pon({ nombre: x[1]!, campos: [...x[2]!.matchAll(/t\.\w+\s+"(\w+)"/g)].map((y) => y[1]!).slice(0, 30), relaciones: [], indices: [...x[2]!.matchAll(/t\.index\s+\[?"(\w+)"/g)].map((y) => y[1]!), evidencia: evidencia(schema, x.index!) })
    for (const x of todas(schema, /add_foreign_key\s+"(\w+)",\s*"(\w+)"/)) tablas.get(x[1]!.toLowerCase())?.relaciones.push({ a: x[2]!, tipo: 'n-1' })
    for (const x of todas(schema, /add_index\s+"(\w+)",\s*\[?"(\w+)"/)) tablas.get(x[1]!.toLowerCase())?.indices.push(x[2]!)
    const ad = /adapter:\s*(\w+)/.exec(ctx.porRuta.get('config/database.yml')?.texto ?? '')
    if (ad) motores.push({ motor: { postgresql: 'Postgres', mysql2: 'MySQL', sqlite3: 'SQLite', trilogy: 'MySQL' }[ad[1]!] ?? ad[1]!, ev: buscar(ctx.porRuta.get('config/database.yml')!, /adapter:/)!, conf: 3 })
  }
  for (const a of ctx.archivos.filter((x) => /database\/migrations\/.*\.php$/.test(x.ruta))) {
    orm('Eloquent', evArchivo(a.ruta))
    for (const x of todas(a, /Schema::create\(\s*['"](\w+)['"]\s*,\s*function\s*\(\s*Blueprint\s+\$(\w+)\s*\)\s*\{/)) {
      const cuerpo = bloque(a.texto, x.index! + x[0].length - 1)
      pon({ nombre: x[1]!, campos: [...cuerpo.matchAll(/\$\w+->\w+\(\s*['"](\w+)['"]/g)].map((y) => y[1]!).slice(0, 30), relaciones: [...cuerpo.matchAll(/foreignId\(\s*['"](\w+)['"]\s*\)->constrained\(\s*(?:['"](\w+)['"])?/g)].map((y) => ({ a: y[2] ?? `${y[1]!.replace(/_id$/, '')}s`, tipo: 'n-1' as const, campo: y[1] })), indices: [...cuerpo.matchAll(/['"](\w+)['"]\s*\)(?:->\w+\([^)]*\))*->(?:unique|index)\(/g)].map((y) => y[1]!), evidencia: evidencia(a, x.index!) })
    }
  }

  // ---------- motores por paquete, URL y compose
  const DEP_MOTOR: [RegExp, string][] = [[/^(pg|postgres|@vercel\/postgres|psycopg2(-binary)?|psycopg|asyncpg|github\.com\/(jackc\/pgx|lib\/pq)|pg-promise|slonik)(\/|$)/, 'Postgres'], [/^@neondatabase\/serverless$/, 'Neon'], [/^(mysql2?|@planetscale\/database|pymysql|mysqlclient|github\.com\/go-sql-driver\/mysql)$/, 'MySQL'], [/^(better-sqlite3|sqlite3|sqlite|@libsql\/client|bun:sqlite|aiosqlite|github\.com\/mattn\/go-sqlite3|modernc\.org\/sqlite)$/, 'SQLite'], [/^(mongodb|mongoose|pymongo|motor|go\.mongodb\.org\/mongo-driver)$/, 'MongoDB'], [/^@supabase\/supabase-js$|^supabase$/, 'Supabase'], [/^(firebase|firebase-admin|firebase_admin)$/, 'Firebase'], [/^@aws-sdk\/(client-dynamodb|lib-dynamodb)$/, 'DynamoDB']]
  for (const [re, motor] of DEP_MOTOR) for (const d of ctx.depsQue(re)) motores.push({ motor, ev: d.ev, conf: 1, ...(motor === 'Neon' ? { proveedor: 'neon' } : {}) })
  const sqliteNode = ctx.codigo.find((a) => /from\s+['"](node:sqlite|bun:sqlite)['"]/.test(a.texto))
  if (sqliteNode) motores.push({ motor: 'SQLite', ev: buscar(sqliteNode, /(node|bun):sqlite/)!, conf: 2 })
  for (const n of ['DATABASE_URL', 'POSTGRES_URL', 'MYSQL_URL', 'MONGODB_URI', 'MONGO_URL']) {
    const ev = ctx.envEjemplo.get(n)
    if (!ev) continue
    const url = ev.extracto.split('=').slice(1).join('=')
    const motor = /postgres(ql)?:/.test(url) ? 'Postgres' : /mysql:/.test(url) ? 'MySQL' : /mongodb(\+srv)?:/.test(url) ? 'MongoDB' : /file:|sqlite/.test(url) ? 'SQLite' : n.startsWith('MONGO') ? 'MongoDB' : n.startsWith('POSTGRES') ? 'Postgres' : n.startsWith('MYSQL') ? 'MySQL' : null
    if (motor) motores.push({ motor, ev, conf: 1 })
  }
  // Prisma/Drizzle mandan; luego configuración explícita; luego paquetes
  motores.sort((a, b) => b.conf - a.conf)
  let motor = motores.find((x) => !['Supabase', 'Firebase', 'DynamoDB', 'Neon'].includes(x.motor))?.motor ?? motores[0]?.motor ?? null
  if (motor === 'Neon') motor = 'Postgres'
  const neon = motores.find((x) => x.motor === 'Neon')
  const supabase = motores.find((x) => x.motor === 'Supabase')
  const firebase = motores.find((x) => x.motor === 'Firebase')
  // con Supabase como cliente y sin otro motor, la base ES el Postgres de Supabase
  const usaSupabaseDb = supabase && ctx.codigo.some((a) => /\.from\(\s*['"`]\w+['"`]\s*\)\s*\.\s*(select|insert|update|upsert|delete)\(/.test(a.texto))
  const usaFirestore = firebase && ctx.codigo.some((a) => /getFirestore\(|firestore\(\)|collection\(\s*\w+\s*,\s*['"`]|\.collection\(\s*['"`]/.test(a.texto))
  const huboTablas = tablas.size > 0 || ctx.deApp
  // Cloudflare D1 (binding en wrangler o recurso en Terraform)
  const d1 = ctx.archivos.find((a) => (/wrangler\.(toml|jsonc?)$/.test(a.ruta) && /d1_databases/.test(a.texto)) || (/\.tf$/.test(a.ruta) && /resource\s+"cloudflare_d1_database"/.test(a.texto)))
  if (!motor && d1) { motor = 'D1'; evMotor.push(buscar(d1, /d1_databases|cloudflare_d1_database/, 'config')!) }
  // Laravel/otros: DB_CONNECTION=mysql en el ejemplo
  const conexion = ctx.envEjemplo.get('DB_CONNECTION')
  if (!motor && conexion) { const x = /=\s*["']?(\w+)/.exec(conexion.extracto)?.[1]; const mm = x && ({ mysql: 'MySQL', mariadb: 'MySQL', pgsql: 'Postgres', postgres: 'Postgres', sqlite: 'SQLite', sqlsrv: 'SQL Server' } as Record<string, string>)[x]; if (mm) { motor = mm; evMotor.push(conexion) } }
  if (!motor && usaSupabaseDb) motor = 'Postgres'
  if (!motor && usaFirestore) motor = 'Firestore'
  if (!motor && !huboTablas) return { base: null, motor: null, orm: orms[0]?.nombre ?? null, tablas: [], esServerless: false }
  motor ??= ctx.deApp ? 'SQLite' : 'SQL'
  if (!evMotor.length && tablas.size) evMotor.push(...[...tablas.values()].slice(0, 2).map((t) => t.evidencia))
  // tablas que usa supabase-js / Firestore
  if (usaSupabaseDb || usaFirestore) for (const a of ctx.codigo) for (const x of todas(a, /\.from\(\s*['"`](\w+)['"`]\s*\)\s*\.\s*(?:select|insert|update|upsert|delete)\(|collection\(\s*(?:\w+\s*,\s*)?['"`](\w+)['"`]/)) if (!tablas.has((x[1] ?? x[2])!.toLowerCase())) pon({ nombre: (x[1] ?? x[2])!, campos: [], relaciones: [], indices: [], evidencia: evidencia(a, x.index!) })
  // tablas propias de Puzel (servidor/base) no se cuentan como del negocio
  const lista = [...tablas.values()].filter((t) => !(ctx.deApp && /^(base_|migraciones$|bitacora$)/.test(t.nombre)))

  const esD1 = motor === 'D1'
  const proveedor = usaSupabaseDb && (!motores.some((x) => x.conf >= 2 && x.motor !== 'Supabase') || supabase) ? 'supabase' : neon ? 'neon' : usaFirestore && motor === 'Firestore' ? 'firebase' : undefined
  const id = proveedor === 'supabase' ? 'datos:supabase' : proveedor === 'firebase' ? 'datos:firestore' : `datos:${MOTOR_ID[motor] ?? motor.toLowerCase().replace(/\W+/g, '')}`
  const ormNombre = orms[0]?.nombre ?? (proveedor === 'supabase' ? 'supabase-js' : null)
  for (const x of motores.filter((y) => y.motor === motor || (proveedor && y.motor.toLowerCase() === proveedor))) evMotor.push(x.ev)
  const secretos = ['DATABASE_URL', 'POSTGRES_URL', 'MYSQL_URL', 'MONGODB_URI', 'MONGO_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'TURSO_DATABASE_URL', 'TURSO_AUTH_TOKEN'].filter((k) => ctx.envCodigo.has(k) || ctx.envEjemplo.has(k))
  m.comp({
    id,
    capa: 'datos',
    tipo: 'base',
    nombre: proveedor === 'supabase' ? 'Supabase Postgres' : proveedor === 'firebase' ? 'Firestore' : esD1 ? 'Cloudflare D1' : motor,
    ...(esD1 && !proveedor ? { proveedor: { id: 'cloudflare', nombre: 'Cloudflare', servicio: 'D1', logo: null } } : {}),
    tecnologia: [ormNombre, proveedor === 'neon' ? 'Neon Postgres' : motor].filter(Boolean).join(' → '),
    ...(proveedor ? { proveedor: { id: proveedor, nombre: proveedor === 'supabase' ? 'Supabase' : proveedor === 'neon' ? 'Neon' : 'Firebase', logo: logo(proveedor) } } : {}),
    evidencia: [...evMotor, ...orms.map((o) => o.ev), ...secretos.flatMap((k) => evEnv(ctx, k).slice(0, 1))],
    confianza: evMotor.length || orms.length ? 'alta' : 'media',
    detalle: { tablas: lista.slice(0, 60) },
    ...(secretos.length ? { secretos } : {}),
  })
  return { base: id, motor, orm: ormNombre, tablas: lista, esServerless: !!neon || ctx.tieneDep(/^@planetscale\/database$|^@libsql\/client$|^@vercel\/postgres$/) !== undefined }
}

/** Uso de la base en un pedazo de código: lecturas y escrituras con su evidencia. */
export const RE_DB_ESCRIBE = /\b(prisma|db|tx|ctx\.db|database|knex|supabase|this\.\w+Repository|\w+Repository|\w+Model|[A-Z]\w+)\s*(?:\.\s*\w+)?\s*\.\s*(create|createMany|update|updateMany|upsert|delete|deleteMany|insert|insertOne|insertMany|updateOne|deleteOne|save|destroy|bulkCreate|findOneAndUpdate|findByIdAndUpdate|findByIdAndDelete|findOneAndDelete|remove|add|set)\s*\(|\b(INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|insert\s+into|update\s+\w+\s+set|delete\s+from)\b|\.objects\.(create|update|bulk_create|get_or_create|update_or_create)\(|session\.(add|commit|delete)\(|\.(insert|update|delete)\(\s*\w+\s*\)\.(values|set|where)\(/
export const RE_DB_LEE = /\b(prisma|db|tx|ctx\.db|knex|supabase|\w+Repository|\w+Model|[A-Z]\w+)\s*(?:\.\s*\w+)?\s*\.\s*(findMany|findUnique|findFirst|findOne|findAll|find|findById|findByPk|count|aggregate|select|get|all|where|query)\s*\(|\b(?:SELECT|select)\s+[\w*,.\s()]+\s+(?:FROM|from)\b|\.objects\.(all|filter|get|exclude)\(|session\.(query|execute|exec|scalars?)\(|session\.get\(\s*[A-Z]\w*\s*,|\bdb\.select\(\)?|\.prepare\(\s*[`'"](?:SELECT|select)/

function bloque(t: string, abre: number): string {
  let n = 0
  for (let i = abre; i < Math.min(t.length, abre + 20000); i++) {
    const c = t[i]
    if (c === '{') n++
    else if (c === '}' && --n === 0) return t.slice(abre, i + 1)
  }
  return t.slice(abre, abre + 4000)
}
function parentesis(t: string, abre: number): string {
  let n = 0
  for (let i = abre; i < Math.min(t.length, abre + 20000); i++) {
    const c = t[i]
    if (c === '(') n++
    else if (c === ')' && --n === 0) return t.slice(abre + 1, i)
  }
  return t.slice(abre + 1, abre + 4000)
}
const nextClass = (t: string, desde: number) => {
  const i = t.slice(desde).search(/^class\s/m)
  return i < 0 ? t.length : desde + i
}
export { bloque }
export type { Archivo }
