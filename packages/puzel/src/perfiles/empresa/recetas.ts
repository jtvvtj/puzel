/**
 * Recetas para encender, con imágenes oficiales y versión fija, cada sistema que tiene adaptador. Cada receta:
 * enciende desde cero (base vacía), crea el primer administrador sin pantalla, devuelve el adaptador y sabe respaldar y
 * restaurar (borrando todo y encendiendo una instalación limpia).
 *
 * Si la app es un módulo del sistema (un módulo de Dolibarr u Odoo), se monta en solo lectura para que las pruebas lo
 * incluyan.
 */
import { t } from '../../idioma'
import { pedir, type Adaptador } from './adaptador'
import type { Arranque } from './reglas'
import { clave, docker, esperar, ETIQUETA, Instancia } from './docker'
import { adaptadorDolibarr, CONSOLA_PHP, MODULOS_DOLIBARR, type OpcDolibarr } from './dolibarr'
import { adaptadorInventree, type OpcInventree } from './inventree'
import { adaptadorOdoo, cambiarClaveAdmin, type OpcOdoo } from './odoo'
import { adaptadorTwenty, primerAdminTwenty, type OpcTwenty } from './twenty'
import { adaptadorErpnext, configurarErpnext, type OpcErpnext } from './erpnext'

export type { Sistema } from './sistema'
import type { Sistema } from './sistema'

export interface Encendido {
  arranque: Arranque
  adaptador: Adaptador | null
}
export interface Receta {
  sistema: Sistema
  nombre: string
  version: string
  /** Imágenes oficiales con versión fija y su tamaño aproximado ya extraídas (MB). */
  imagenes: [string, number][]
  /** Enciende todo y devuelve el adaptador. `modulo`: carpeta de un módulo de la app para montar en solo lectura. */
  encender(m: Instancia, o: { modulo?: { dir: string; nombre: string } }): Promise<Encendido>
}

const seg = (ms: number) => `${Math.round(ms / 1000)} s`

// ---------------------------------------------------------------- Dolibarr

const DOLIBARR = 'dolibarr/dolibarr:22.0.5'
const MARIADB = 'mariadb:11.8.10'

export const RECETA_DOLIBARR: Receta = {
  sistema: 'dolibarr',
  nombre: 'Dolibarr',
  version: '22.0.5',
  imagenes: [
    [DOLIBARR, 1000],
    [MARIADB, 340],
  ],
  async encender(m, o) {
    const db = { usuario: 'doli', clave: clave(), base: 'dolidb' }
    const admin = { login: 'admin', clave: clave() }
    await m.crearRed()
    const t0 = Date.now()
    const encenderDb = async () => {
      await m.volumen('db')
      await m.correr('db', MARIADB, ['-v', `${m.nombre('db')}:/var/lib/mysql`, '-e', `MARIADB_ROOT_PASSWORD=${db.clave}`, '-e', `MARIADB_DATABASE=${db.base}`, '-e', `MARIADB_USER=${db.usuario}`, '-e', `MARIADB_PASSWORD=${db.clave}`])
      for (let i = 0; i < 90; i++) {
        // por TCP: mientras la imagen prepara la base corre sin red, así que esto solo responde cuando ya terminó
        if ((await m.ejecutar('db', ['mariadb', '-h127.0.0.1', '--protocol=tcp', '-uroot', `-p${db.clave}`, '-e', 'select 1', db.base], { timeout: 10_000 })).codigo === 0) return
        await new Promise((s) => setTimeout(s, 2000))
      }
      throw new Error(t('perfiles-empresa.recetas.base_no_encendio'))
    }
    const encenderApp = async () => {
      await m.volumen('docs')
      const montar = o.modulo ? ['-v', `${o.modulo.dir}:/var/www/html/custom/${o.modulo.nombre}:ro`] : []
      await m.correr('app', DOLIBARR, ['-v', `${m.nombre('docs')}:/var/www/documents`, ...montar, '-e', 'DOLI_DB_HOST=db', '-e', `DOLI_DB_USER=${db.usuario}`, '-e', `DOLI_DB_PASSWORD=${db.clave}`, '-e', `DOLI_DB_NAME=${db.base}`, '-e', `DOLI_ADMIN_LOGIN=${admin.login}`, '-e', `DOLI_ADMIN_PASSWORD=${admin.clave}`, '-e', 'DOLI_URL_ROOT=http://localhost'])
      const base = `http://${await m.ip('app')}`
      const ms = await esperar(`${base}/`, { vivo: () => m.vivo('app'), ok: (e) => e === 200 })
      return { base, ms }
    }
    await encenderDb()
    const { base, ms } = await encenderApp()
    const consola = async (args: string[]) => {
      const x = await m.ejecutar('app', ['php', '--', ...args], { entrada: CONSOLA_PHP, usuario: 'www-data', timeout: 120_000 })
      return x.salida.toString()
    }
    const como = t('perfiles-empresa.recetas.como_dolibarr')
    const adminComo = t('perfiles-empresa.recetas.admin_dolibarr')
    if (ms === null) return { arranque: { ok: false, ms: Date.now() - t0, como: `${como}; ${await m.registro('app', 5)}`, admin: adminComo }, adaptador: null }
    if ((await consola(['modulos', ...MODULOS_DOLIBARR])).trim() !== 'ok') throw new Error(t('perfiles-empresa.recetas.modulos_dolibarr'))
    // respaldo: la base con mariadb-dump y los documentos con tar; restaurar = borrar todo y encender limpio
    let copia: { sql: Buffer; docs: Buffer } | null = null
    const opc: OpcDolibarr = {
      base,
      admin,
      version: '22.0.5',
      consola,
      respaldo: {
        async respaldar() {
          const sql = await m.ejecutar('db', ['mariadb-dump', '-uroot', `-p${db.clave}`, '--single-transaction', db.base], { timeout: 300_000 })
          const docs = await m.ejecutar('app', ['tar', '-C', '/var/www/documents', '-cf', '-', '.'], { timeout: 300_000 })
          if (sql.codigo !== 0 || !sql.salida.length || docs.codigo !== 0) throw new Error(t('perfiles-empresa.recetas.respaldo_no_termino'))
          copia = { sql: sql.salida, docs: docs.salida }
        },
        async restaurar() {
          if (!copia) throw new Error(t('perfiles-empresa.recetas.no_hay_respaldo'))
          for (const p of ['app', 'db']) await m.quitar(p)
          for (const p of ['db', 'docs']) await m.quitarVolumen(p)
          await encenderDb()
          const x = await m.ejecutar('db', ['mariadb', '-uroot', `-p${db.clave}`, db.base], { entrada: copia.sql, timeout: 300_000 })
          if (x.codigo !== 0) throw new Error(t('perfiles-empresa.recetas.no_cargar_respaldo', { error: x.error.slice(-200) }))
          await m.volumen('docs')
          const r = await docker(['run', '--rm', '-i', '--network', 'none', '--label', ETIQUETA, '--entrypoint', 'tar', '-v', `${m.nombre('docs')}:/var/www/documents`, DOLIBARR, '-C', '/var/www/documents', '-xf', '-'], { entrada: copia.docs, timeout: 300_000 })
          if (r.codigo !== 0) throw new Error(t('perfiles-empresa.recetas.no_devolver_documentos', { error: r.error.slice(-200) }))
          const nuevo = await encenderApp()
          if (nuevo.ms === null) throw new Error(t('perfiles-empresa.recetas.instalacion_no_encendio'))
          // la dirección puede cambiar al encender de nuevo: el adaptador la lee de aquí en cada pedido
          opc.base = nuevo.base
          ad.base = nuevo.base
        },
      },
    }
    const ad = adaptadorDolibarr(opc)
    return { arranque: { ok: true, ms, como: `${como}${t('perfiles-empresa.recetas.en_segundos', { seg: seg(ms) })}`, admin: adminComo }, adaptador: ad }
  },
}

// ---------------------------------------------------------------- PostgreSQL (lo usan InvenTree, Odoo y Twenty)

export const POSTGRES = 'postgres:16-alpine'
export interface Pg {
  usuario: string
  clave: string
  base: string
}
/** Enciende PostgreSQL vacío en el contenedor «db» y espera a que acepte conexiones de verdad (por TCP). */
export async function encenderPg(m: Instancia, pg: Pg, imagen = POSTGRES) {
  await m.volumen('db')
  await m.correr('db', imagen, ['-v', `${m.nombre('db')}:/var/lib/postgresql/data`, '-e', `POSTGRES_USER=${pg.usuario}`, '-e', `POSTGRES_PASSWORD=${pg.clave}`, '-e', `POSTGRES_DB=${pg.base}`])
  for (let i = 0; i < 90; i++) {
    // mientras la imagen prepara la base escucha solo por socket: por TCP responde cuando ya terminó
    if ((await m.ejecutar('db', ['psql', '-h', '127.0.0.1', '-U', pg.usuario, '-d', pg.base, '-c', 'select 1'], { timeout: 10_000 })).codigo === 0) return
    await new Promise((r) => setTimeout(r, 2000))
  }
  throw new Error(t('perfiles-empresa.recetas.base_no_encendio'))
}
export async function respaldarPg(m: Instancia, pg: Pg): Promise<Buffer> {
  const x = await m.ejecutar('db', ['pg_dump', '-h', '127.0.0.1', '-U', pg.usuario, '-d', pg.base, '--no-owner'], { timeout: 600_000 })
  if (x.codigo !== 0 || !x.salida.length) throw new Error(t('perfiles-empresa.recetas.respaldo_base_no_termino', { error: x.error.slice(-200) }))
  return x.salida
}
export async function cargarPg(m: Instancia, pg: Pg, sql: Buffer) {
  const x = await m.ejecutar('db', ['psql', '-h', '127.0.0.1', '-v', 'ON_ERROR_STOP=1', '-q', '-U', pg.usuario, '-d', pg.base], { entrada: sql, timeout: 600_000 })
  if (x.codigo !== 0) throw new Error(t('perfiles-empresa.recetas.no_cargar_respaldo', { error: x.error.slice(-300) }))
}
/** Copia una carpeta de un contenedor (tar) y la devuelve a un volumen nuevo, con la misma imagen y sin red. */
export async function respaldarCarpeta(m: Instancia, parte: string, carpeta: string, excluir: string[] = []): Promise<Buffer> {
  const x = await m.ejecutar(parte, ['tar', '-C', carpeta, ...excluir.map((e) => `--exclude=./${e}`), '-cf', '-', '.'], { timeout: 600_000 })
  if (x.codigo !== 0) throw new Error(t('perfiles-empresa.recetas.no_respaldar_carpeta', { carpeta, error: x.error.slice(-200) }))
  return x.salida
}
export async function devolverCarpeta(m: Instancia, volumen: string, imagen: string, carpeta: string, tar: Buffer, usuario?: string) {
  const v = await m.volumen(volumen)
  const r = await docker(['run', '--rm', '-i', '--network', 'none', '--label', ETIQUETA, ...(usuario ? ['-u', usuario] : []), '--entrypoint', 'tar', '-v', `${v}:${carpeta}`, imagen, '-C', carpeta, '-xf', '-'], { entrada: tar, timeout: 600_000 })
  if (r.codigo !== 0) throw new Error(t('perfiles-empresa.recetas.no_devolver_carpeta', { carpeta, error: r.error.slice(-200) }))
}

// ---------------------------------------------------------------- InvenTree

const INVENTREE = 'inventree/inventree:1.7.7'

export const RECETA_INVENTREE: Receta = {
  sistema: 'inventree',
  nombre: 'InvenTree',
  version: '1.7.7',
  imagenes: [
    [INVENTREE, 1400],
    [POSTGRES, 280],
  ],
  async encender(m) {
    const pg: Pg = { usuario: 'inventree', clave: clave(), base: 'inventree' }
    const admin = { login: 'admin', clave: clave() }
    await m.crearRed()
    const t0 = Date.now()
    const encenderApp = async () => {
      await m.volumen('datos')
      await m.correr('app', INVENTREE, ['-v', `${m.nombre('datos')}:/home/inventree/data`, '-e', 'INVENTREE_DB_ENGINE=postgresql', '-e', 'INVENTREE_DB_HOST=db', '-e', 'INVENTREE_DB_PORT=5432', '-e', `INVENTREE_DB_NAME=${pg.base}`, '-e', `INVENTREE_DB_USER=${pg.usuario}`, '-e', `INVENTREE_DB_PASSWORD=${pg.clave}`, '-e', 'INVENTREE_AUTO_UPDATE=True', '-e', `INVENTREE_ADMIN_USER=${admin.login}`, '-e', `INVENTREE_ADMIN_PASSWORD=${admin.clave}`, '-e', 'INVENTREE_ADMIN_EMAIL=admin@example.com', '-e', 'INVENTREE_SITE_URL=http://localhost:8000', '-e', 'INVENTREE_ALLOWED_HOSTS=*', '-e', 'INVENTREE_PLUGINS_ENABLED=False'])
      const base = `http://${await m.ip('app')}:8000`
      const ms = await esperar(`${base}/api/`, { hasta: 8 * 60_000, vivo: () => m.vivo('app'), ok: (e) => e === 200 })
      if (ms === null) return { base, ms }
      // la entrada responde antes de que termine de crear el administrador: se espera a poder entrar con él
      const basica = `Basic ${Buffer.from(`${admin.login}:${admin.clave}`).toString('base64')}`
      for (let i = 0; i < 60; i++) {
        if ((await pedir(base, 'GET', '/api/user/me/', { cabeceras: { authorization: basica }, timeout: 10_000 })).estado === 200) return { base, ms }
        await new Promise((r) => setTimeout(r, 3000))
      }
      return { base, ms: null }
    }
    await encenderPg(m, pg)
    const { base, ms } = await encenderApp()
    const como = t('perfiles-empresa.recetas.como_inventree')
    const adminComo = t('perfiles-empresa.recetas.admin_inventree')
    if (ms === null) return { arranque: { ok: false, ms: Date.now() - t0, como: `${como}; ${await m.registro('app', 5)}`, admin: adminComo }, adaptador: null }
    let copia: { sql: Buffer; datos: Buffer } | null = null
    const opc: OpcInventree = {
      base,
      admin,
      version: '1.7.7',
      respaldo: {
        async respaldar() {
          // la base y la carpeta de datos (archivos subidos, configuración y la llave secreta), sin lo que se regenera
          copia = { sql: await respaldarPg(m, pg), datos: await respaldarCarpeta(m, 'app', '/home/inventree/data', ['static']) }
        },
        async restaurar() {
          if (!copia) throw new Error(t('perfiles-empresa.recetas.no_hay_respaldo'))
          for (const p of ['app', 'db']) await m.quitar(p)
          for (const p of ['db', 'datos']) await m.quitarVolumen(p)
          await encenderPg(m, pg)
          await cargarPg(m, pg, copia.sql)
          await devolverCarpeta(m, 'datos', INVENTREE, '/home/inventree/data', copia.datos)
          const nuevo = await encenderApp()
          if (nuevo.ms === null) throw new Error(t('perfiles-empresa.recetas.instalacion_no_encendio'))
          opc.base = nuevo.base
          ad.base = nuevo.base
        },
      },
    }
    const ad = adaptadorInventree(opc)
    return { arranque: { ok: true, ms, como: `${como}${t('perfiles-empresa.recetas.en_segundos', { seg: seg(ms) })}`, admin: adminComo }, adaptador: ad }
  },
}

// ---------------------------------------------------------------- Odoo

const ODOO = 'odoo:19.0-20261215'

export const RECETA_ODOO: Receta = {
  sistema: 'odoo',
  nombre: 'Odoo',
  version: '19.0 (20261215)',
  imagenes: [
    [ODOO, 2300],
    [POSTGRES, 280],
  ],
  async encender(m, o) {
    const pg: Pg = { usuario: 'odoo', clave: clave(), base: 'postgres' }
    const db = 'puzel'
    const admin = { login: 'admin', clave: clave() }
    const env = ['-e', 'HOST=db', '-e', `USER=${pg.usuario}`, '-e', `PASSWORD=${pg.clave}`]
    const montar = o.modulo ? ['-v', `${o.modulo.dir}:/mnt/extra-addons/${o.modulo.nombre}:ro`] : []
    const modulos = ['account', 'stock', ...(o.modulo ? [o.modulo.nombre] : [])].join(',')
    await m.crearRed()
    const t0 = Date.now()
    await encenderPg(m, pg)
    await m.volumen('datos')
    const datos = ['-v', `${m.nombre('datos')}:/var/lib/odoo`]
    const como = t('perfiles-empresa.recetas.como_odoo', { modulos })
    const adminComo = t('perfiles-empresa.recetas.admin_odoo')
    // crear la base e instalar los módulos, sin pantalla
    const init = await m.tarea('init', ODOO, [...env, ...datos, ...montar], ['odoo', '-d', db, '-i', modulos, '--without-demo', '--stop-after-init', '--log-level=warn'])
    if (init.codigo !== 0) return { arranque: { ok: false, ms: Date.now() - t0, como: `${como}; ${init.error.slice(-300)}`, admin: adminComo }, adaptador: null }
    const encenderApp = async () => {
      await m.correr('app', ODOO, [...env, ...datos, ...montar], ['odoo', '-d', db, `--db-filter=^${db}$`, '--no-database-list'])
      const base = `http://${await m.ip('app')}:8069`
      return { base, ms: await esperar(`${base}/web/login`, { vivo: () => m.vivo('app'), ok: (e) => e === 200 }) }
    }
    const { base, ms } = await encenderApp()
    if (ms === null) return { arranque: { ok: false, ms: Date.now() - t0, como: `${como}; ${await m.registro('app', 5)}`, admin: adminComo }, adaptador: null }
    const total = Date.now() - t0
    if (!(await cambiarClaveAdmin(base, db, admin.clave))) throw new Error(t('perfiles-empresa.recetas.clave_admin_odoo'))
    let copia: { sql: Buffer; datos: Buffer } | null = null
    const pgApp: Pg = { ...pg, base: db }
    const opc: OpcOdoo = {
      base,
      db,
      admin,
      version: '19.0',
      respaldo: {
        async respaldar() {
          // la base y los archivos (filestore)
          copia = { sql: await respaldarPg(m, pgApp), datos: await respaldarCarpeta(m, 'app', '/var/lib/odoo') }
        },
        async restaurar() {
          if (!copia) throw new Error(t('perfiles-empresa.recetas.no_hay_respaldo'))
          for (const p of ['app', 'db']) await m.quitar(p)
          for (const p of ['db', 'datos']) await m.quitarVolumen(p)
          await encenderPg(m, pg)
          const c = await m.ejecutar('db', ['createdb', '-h', '127.0.0.1', '-U', pg.usuario, db])
          if (c.codigo !== 0) throw new Error(t('perfiles-empresa.recetas.no_crear_base', { error: c.error.slice(-200) }))
          await cargarPg(m, pgApp, copia.sql)
          await devolverCarpeta(m, 'datos', ODOO, '/var/lib/odoo', copia.datos, 'odoo')
          const nuevo = await encenderApp()
          if (nuevo.ms === null) throw new Error(t('perfiles-empresa.recetas.instalacion_no_encendio'))
          opc.base = nuevo.base
          ad.base = nuevo.base
        },
      },
    }
    const ad = adaptadorOdoo(opc)
    return { arranque: { ok: true, ms: total, como: `${como}${t('perfiles-empresa.recetas.en_segundos', { seg: seg(total) })}`, admin: adminComo }, adaptador: ad }
  },
}

// ---------------------------------------------------------------- Twenty

const TWENTY = 'twentycrm/twenty:v2.74.0'
const REDIS = 'redis:7-alpine'

export const RECETA_TWENTY: Receta = {
  sistema: 'twenty',
  nombre: 'Twenty',
  version: '2.74.0',
  imagenes: [
    [TWENTY, 1200],
    [POSTGRES, 280],
    [REDIS, 50],
  ],
  async encender(m) {
    const pg: Pg = { usuario: 'twenty', clave: clave(), base: 'default' }
    const admin = { email: 'admin@example.com', clave: `Pz-${clave()}` }
    const secreto = clave() + clave()
    const env = ['-e', `PG_DATABASE_URL=postgres://${pg.usuario}:${pg.clave}@db:5432/${pg.base}`, '-e', 'REDIS_URL=redis://redis:6379', '-e', `APP_SECRET=${secreto}`, '-e', 'SERVER_URL=http://localhost:3000', '-e', 'IS_MULTIWORKSPACE_ENABLED=true', '-e', 'IS_WORKSPACE_CREATION_LIMITED_TO_SERVER_ADMINS=false', '-e', 'DISABLE_CRON_JOBS_REGISTRATION=true', '-e', 'TELEMETRY_ENABLED=false']
    await m.crearRed()
    const t0 = Date.now()
    await encenderPg(m, pg)
    await m.correr('redis', REDIS, [])
    const encenderApp = async () => {
      await m.volumen('archivos')
      const archivos = ['-v', `${m.nombre('archivos')}:/app/packages/twenty-server/.local-storage`]
      await m.correr('app', TWENTY, [...env, ...archivos])
      const base = `http://${await m.ip('app')}:3000`
      const ms = await esperar(`${base}/healthz`, { hasta: 8 * 60_000, vivo: () => m.vivo('app'), ok: (e) => e === 200 })
      // el proceso de fondo (línea de tiempo, historial): sin migrar, la app ya lo hizo
      if (ms !== null) await m.correr('worker', TWENTY, [...env, ...archivos, '-e', 'DISABLE_DB_MIGRATIONS=true'], ['yarn', 'worker:prod'])
      return { base, ms }
    }
    const { base, ms } = await encenderApp()
    const como = t('perfiles-empresa.recetas.como_twenty')
    const adminComo = t('perfiles-empresa.recetas.admin_twenty')
    if (ms === null) return { arranque: { ok: false, ms: Date.now() - t0, como: `${como}; ${await m.registro('app', 5)}`, admin: adminComo }, adaptador: null }
    const total = Date.now() - t0
    await primerAdminTwenty(base, admin.email, admin.clave, 'Empresa A')
    let copia: { sql: Buffer; archivos: Buffer } | null = null
    const opc: OpcTwenty = {
      base,
      admin,
      version: '2.74.0',
      respaldo: {
        async respaldar() {
          copia = { sql: await respaldarPg(m, pg), archivos: await respaldarCarpeta(m, 'app', '/app/packages/twenty-server/.local-storage') }
        },
        async restaurar() {
          if (!copia) throw new Error(t('perfiles-empresa.recetas.no_hay_respaldo'))
          for (const p of ['worker', 'app', 'redis', 'db']) await m.quitar(p)
          for (const p of ['db', 'archivos']) await m.quitarVolumen(p)
          await encenderPg(m, pg)
          await cargarPg(m, pg, copia.sql)
          await m.correr('redis', REDIS, [])
          await devolverCarpeta(m, 'archivos', TWENTY, '/app/packages/twenty-server/.local-storage', copia.archivos)
          const nuevo = await encenderApp()
          if (nuevo.ms === null) throw new Error(t('perfiles-empresa.recetas.instalacion_no_encendio'))
          opc.base = nuevo.base
          ad.base = nuevo.base
        },
      },
    }
    const ad = adaptadorTwenty(opc)
    return { arranque: { ok: true, ms: total, como: `${como}${t('perfiles-empresa.recetas.en_segundos', { seg: seg(total) })}`, admin: adminComo }, adaptador: ad }
  },
}

// ---------------------------------------------------------------- ERPNext (como frappe_docker, sin la parte web de nginx)

const ERPNEXT = 'frappe/erpnext:v15.129.3'

export const RECETA_ERPNEXT: Receta = {
  sistema: 'erpnext',
  nombre: 'ERPNext',
  version: '15.129.3',
  imagenes: [
    [ERPNEXT, 2900],
    [MARIADB, 340],
    [REDIS, 50],
  ],
  async encender(m) {
    const raiz = clave()
    const admin = { login: 'Administrator', clave: clave() }
    const sitio = 'puzel'
    const sitios = () => ['-v', `${m.nombre('sitios')}:/home/frappe/frappe-bench/sites`]
    await m.crearRed()
    const t0 = Date.now()
    const encenderDb = async () => {
      await m.volumen('db')
      await m.correr('db', MARIADB, ['-v', `${m.nombre('db')}:/var/lib/mysql`, '-e', `MARIADB_ROOT_PASSWORD=${raiz}`], ['--character-set-server=utf8mb4', '--collation-server=utf8mb4_unicode_ci', '--skip-character-set-client-handshake', '--skip-innodb-read-only-compressed'])
      for (let i = 0; i < 90; i++) {
        if ((await m.ejecutar('db', ['mariadb', '-h127.0.0.1', '--protocol=tcp', '-uroot', `-p${raiz}`, '-e', 'select 1'], { timeout: 10_000 })).codigo === 0) return
        await new Promise((r) => setTimeout(r, 2000))
      }
      throw new Error(t('perfiles-empresa.recetas.base_no_encendio'))
    }
    /** La configuración común y un sitio nuevo con ERPNext (como «configurator» y «create-site» de frappe_docker). */
    const sitioNuevo = async () => {
      await m.volumen('sitios')
      const conf = await m.tarea('configurar', ERPNEXT, sitios(), ['bash', '-c', 'ls -1 apps > sites/apps.txt && bench set-config -g db_host db && bench set-config -gp db_port 3306 && bench set-config -g redis_cache redis://redis:6379 && bench set-config -g redis_queue redis://redis:6379 && bench set-config -g redis_socketio redis://redis:6379 && bench set-config -gp socketio_port 9000'], 300_000)
      if (conf.codigo !== 0) throw new Error(t('perfiles-empresa.recetas.no_configurar_erpnext', { error: conf.error.slice(-300) }))
      return m.tarea('sitio', ERPNEXT, sitios(), ['bench', 'new-site', '--mariadb-user-host-login-scope=%', `--admin-password=${admin.clave}`, '--db-root-username=root', `--db-root-password=${raiz}`, '--install-app', 'erpnext', '--set-default', sitio], 20 * 60_000)
    }
    const encenderApp = async () => {
      await m.correr('app', ERPNEXT, sitios(), ['start.sh'])
      const base = `http://${await m.ip('app')}:8000`
      return { base, ms: await esperar(`${base}/api/method/ping`, { hasta: 5 * 60_000, vivo: () => m.vivo('app'), ok: (e) => e === 200, cabeceras: { 'x-frappe-site-name': sitio } }) }
    }
    await encenderDb()
    await m.correr('redis', REDIS, [])
    const como = t('perfiles-empresa.recetas.como_erpnext')
    const adminComo = t('perfiles-empresa.recetas.admin_erpnext')
    const nuevo = await sitioNuevo()
    if (nuevo.codigo !== 0) return { arranque: { ok: false, ms: Date.now() - t0, como: `${como}; ${nuevo.error.slice(-300)}`, admin: adminComo }, adaptador: null }
    const { base, ms } = await encenderApp()
    if (ms === null) return { arranque: { ok: false, ms: Date.now() - t0, como: `${como}; ${await m.registro('app', 5)}`, admin: adminComo }, adaptador: null }
    await configurarErpnext(base, admin, sitio)
    const total = Date.now() - t0
    let copia: { tar: Buffer; llave: string } | null = null
    const opc: OpcErpnext = {
      base,
      sitio,
      admin,
      version: '15.129.3',
      respaldo: {
        async respaldar() {
          // el comando de la app: bench backup con los archivos; se guarda la carpeta de respaldos y la llave del sitio
          const b = await m.ejecutar('app', ['bench', '--site', sitio, 'backup', '--with-files'], { timeout: 600_000 })
          if (b.codigo !== 0) throw new Error(t('perfiles-empresa.recetas.bench_backup_fallo', { error: b.error.slice(-200) }))
          const conf = await m.ejecutar('app', ['cat', `sites/${sitio}/site_config.json`])
          const llave = (JSON.parse(conf.salida.toString()) as { encryption_key?: string }).encryption_key ?? ''
          copia = { tar: await respaldarCarpeta(m, 'app', `/home/frappe/frappe-bench/sites/${sitio}/private/backups`), llave }
        },
        async restaurar() {
          if (!copia) throw new Error(t('perfiles-empresa.recetas.no_hay_respaldo'))
          for (const p of ['app', 'redis', 'db']) await m.quitar(p)
          for (const p of ['db', 'sitios']) await m.quitarVolumen(p)
          await encenderDb()
          await m.correr('redis', REDIS, [])
          const n = await sitioNuevo()
          if (n.codigo !== 0) throw new Error(t('perfiles-empresa.recetas.no_crear_sitio', { error: n.error.slice(-200) }))
          // en el sitio nuevo se restaura el respaldo (base y archivos) y se devuelve la llave del sitio, como pide Frappe
          const guion = `set -e; mkdir -p /tmp/r; tar -C /tmp/r -xf -; cd /home/frappe/frappe-bench
db=$(ls /tmp/r/*-database.sql.gz | tail -1); pub=$(ls /tmp/r/*-files.tar | grep -v private | tail -1); pri=$(ls /tmp/r/*-private-files.tar | tail -1)
bench --site ${sitio} --force restore "$db" --with-public-files "$pub" --with-private-files "$pri" --db-root-username root --db-root-password "$RAIZ"
bench --site ${sitio} set-config encryption_key "$LLAVE"`
          const r = await m.tarea('restaurar', ERPNEXT, [...sitios(), '-e', `RAIZ=${raiz}`, '-e', `LLAVE=${copia.llave}`], ['bash', '-c', guion], 20 * 60_000, copia.tar)
          if (r.codigo !== 0) throw new Error(t('perfiles-empresa.recetas.no_restaurar_respaldo', { error: r.error.slice(-300) }))
          const app = await encenderApp()
          if (app.ms === null) throw new Error(t('perfiles-empresa.recetas.instalacion_no_encendio'))
          opc.base = app.base
          ad.base = app.base
        },
      },
    }
    const ad = adaptadorErpnext(opc)
    return { arranque: { ok: true, ms: total, como: `${como}${t('perfiles-empresa.recetas.en_segundos', { seg: seg(total) })}`, admin: adminComo }, adaptador: ad }
  },
}

export const RECETAS: Partial<Record<Sistema, Receta>> = { dolibarr: RECETA_DOLIBARR, inventree: RECETA_INVENTREE, odoo: RECETA_ODOO, twenty: RECETA_TWENTY, erpnext: RECETA_ERPNEXT }
