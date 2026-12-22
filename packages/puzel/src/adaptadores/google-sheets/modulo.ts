/**
 * Google Sheets (https://developers.google.com/workspace/sheets/api/reference/rest): leer filas de una hoja y agregar
 * filas nuevas. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: la llave nunca debe llegar
 * al navegador.
 *
 *   import { leerTabla, agregarFilas } from './conexiones/sheets.ts'
 *   await agregarFilas('Pedidos!A:D', [['2026-12-21', 'Ana', 'Pan amasado', 3]])
 *   const pedidos = await leerTabla('Pedidos')   // [{ Fecha: '2026-12-21', Cliente: 'Ana', … }]
 *
 * Entra con una «cuenta de servicio» de Google (un usuario para tu app, no para una persona): firma un JWT con su llave
 * (RS256, node:crypto) y lo cambia por un permiso de una hora en https://oauth2.googleapis.com/token
 * (https://developers.google.com/identity/protocols/oauth2/service-account#httprest). La cuenta solo ve las hojas que
 * compartes con su correo (botón «Compartir», como Editor).
 *
 * Claves en .env: GOOGLE_CUENTA_SERVICIO_CORREO (client_email del archivo JSON de la llave),
 * GOOGLE_CUENTA_SERVICIO_LLAVE (private_key del mismo archivo, en UNA línea, con los saltos escritos como \n y entre
 * comillas dobles) y GOOGLE_SHEETS_ID (lo que va entre /d/ y /edit en la dirección de la hoja; también sirve la
 * dirección completa).
 * Límites (revisado 2026-12-21, https://developers.google.com/workspace/sheets/api/limits): gratis; 300 lecturas y 300
 * escrituras por minuto por proyecto, y 60 por minuto por usuario. Al pasarse responde 429 (no cobra): espera y reintenta.
 */
import { createHash, createPrivateKey, sign } from 'node:crypto'

type Env = Record<string, string | undefined>
export type Celda = string | number | boolean | null

const ALCANCE = 'https://www.googleapis.com/auth/spreadsheets'
const COMPARTE = 'comparte la hoja con el correo de la cuenta de servicio (botón «Compartir», como Editor)'

/** Para probar con un servidor de mentira se acepta GOOGLE_API_URL, pero solo en este computador. */
export function direcciones(env: Env = process.env) {
  const u = env.GOOGLE_API_URL?.trim()
  if (u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)) return { token: `${u}/token`, api: u }
  return { token: 'https://oauth2.googleapis.com/token', api: 'https://sheets.googleapis.com' }
}

function cuenta(env: Env) {
  const correo = env.GOOGLE_CUENTA_SERVICIO_CORREO?.trim()
  if (!correo) throw new Error('Google Sheets: falta GOOGLE_CUENTA_SERVICIO_CORREO en .env (es el «client_email» del archivo JSON de la llave de tu cuenta de servicio).')
  if (!/^[^\s@]+@[^\s@]+\.iam\.gserviceaccount\.com$/.test(correo)) throw new Error('Google Sheets: GOOGLE_CUENTA_SERVICIO_CORREO no parece el correo de una cuenta de servicio (termina en .iam.gserviceaccount.com).')
  const cruda = env.GOOGLE_CUENTA_SERVICIO_LLAVE
  if (!cruda?.trim()) throw new Error('Google Sheets: falta GOOGLE_CUENTA_SERVICIO_LLAVE en .env (es el «private_key» del archivo JSON de la llave, en una línea con \\n).')
  // en .env la llave va en una línea: los saltos vienen escritos como \n (dos letras) y aquí se vuelven saltos de verdad
  const pem = cruda.trim().replace(/^"|"$/g, '').replace(/\\n/g, '\n')
  let llave: ReturnType<typeof createPrivateKey>
  try {
    llave = createPrivateKey(pem)
  } catch {
    // nunca se muestra la llave: solo qué revisar
    throw new Error('Google Sheets: GOOGLE_CUENTA_SERVICIO_LLAVE no es una llave válida. Copia el «private_key» completo del archivo JSON, desde «BEGIN PRIVATE KEY» hasta «END PRIVATE KEY»\\n, entre comillas dobles.')
  }
  return { correo, llave, huella: createHash('sha256').update(pem).digest('hex').slice(0, 16) }
}

const b64 = (x: unknown) => Buffer.from(JSON.stringify(x)).toString('base64url')
const guardados = new Map<string, { token: string; hasta: number }>()

/** Permiso de una hora para la API (se recuerda hasta un minuto antes de vencer). */
async function permiso(env: Env): Promise<string> {
  const { correo, llave, huella } = cuenta(env)
  const b = direcciones(env)
  const id = `${b.token}|${correo}|${huella}`
  const g = guardados.get(id)
  if (g && g.hasta > Date.now()) return g.token
  const ahora = Math.floor(Date.now() / 1000)
  const sinFirma = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: correo, scope: ALCANCE, aud: 'https://oauth2.googleapis.com/token', iat: ahora, exp: ahora + 3600 })}`
  const jwt = `${sinFirma}.${sign('sha256', Buffer.from(sinFirma), llave).toString('base64url')}`
  const r = await fetch(b.token, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }).toString(),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as { access_token?: string; expires_in?: number; error?: string } | null
  if (!j?.access_token) {
    if (j?.error === 'invalid_grant') throw new Error('Google Sheets: Google no aceptó la llave. Revisa que la hora de este computador esté bien y que GOOGLE_CUENTA_SERVICIO_LLAVE sea del mismo archivo JSON que GOOGLE_CUENTA_SERVICIO_CORREO (si borraste esa llave en Google Cloud, crea otra).')
    if (j?.error === 'invalid_client' || j?.error === 'disabled_client' || j?.error === 'deleted_client') throw new Error('Google Sheets: la cuenta de servicio o su llave está desactivada o borrada en Google Cloud. Crea una llave nueva.')
    throw new Error(`Google Sheets: no se pudo entrar con la cuenta de servicio (${r.status}): ${j?.error ?? 'respuesta inesperada'}.`)
  }
  guardados.set(id, { token: j.access_token, hasta: Date.now() + (Math.min(j.expires_in ?? 3600, 3600) - 60) * 1000 })
  return j.access_token
}

function hojaId(env: Env) {
  const v = env.GOOGLE_SHEETS_ID?.trim()
  if (!v) throw new Error('Google Sheets: falta GOOGLE_SHEETS_ID en .env (lo que va entre /d/ y /edit en la dirección de tu hoja).')
  const id = v.match(/\/spreadsheets\/d\/([A-Za-z0-9_-]+)/)?.[1] ?? v
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(id)) throw new Error('Google Sheets: GOOGLE_SHEETS_ID no se ve bien. Copia lo que va entre /d/ y /edit en la dirección de tu hoja.')
  return id
}

function revisarRango(rango: string) {
  const r = rango?.trim()
  if (!r || r.length > 300 || /[\r\n]/.test(r)) throw new Error('Google Sheets: el rango está vacío o mal escrito (ejemplo: «Pedidos!A:D» o «Pedidos»).')
  return r
}

async function pedir<T>(env: Env, metodo: 'GET' | 'POST', ruta: string, cuerpo?: unknown): Promise<T> {
  const token = await permiso(env)
  const r = await fetch(`${direcciones(env).api}/v4/spreadsheets/${hojaId(env)}${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${token}`, ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { error?: { code?: number; message?: string; status?: string } }) | null
  const estado = typeof j?.error?.code === 'number' ? j.error.code : r.status
  const msg = j?.error?.message ?? ''
  if (estado === 429) throw new Error('Google Sheets: llegaste al límite (60 pedidos por minuto por usuario, 300 por proyecto). Espera un minuto y reintenta; no cobra.')
  if (estado === 403 && /has not been used|is disabled|SERVICE_DISABLED/i.test(msg)) throw new Error('Google Sheets: la API de Google Sheets no está activada en tu proyecto. Actívala en Google Cloud, en «APIs y servicios» > «Biblioteca».')
  if (estado === 401 || estado === 403) throw new Error(`Google Sheets: la cuenta de servicio no tiene permiso para esa hoja: ${COMPARTE}.`)
  if (estado === 404) throw new Error(`Google Sheets: no se encontró la hoja. Revisa GOOGLE_SHEETS_ID y ${COMPARTE}.`)
  if (estado === 400) throw new Error(`Google Sheets: el pedido está mal (¿existe esa pestaña y el rango está bien escrito?): ${msg || 'sin detalle'}`)
  if (!r.ok || !j || j.error) throw new Error(`Google Sheets respondió con un problema (${estado}): ${msg || 'respuesta inesperada'}`)
  return j
}

/** Las filas de un rango, tal como se ven en la hoja (Google no manda las filas y columnas vacías del final). */
export async function leerFilas(rango: string, env: Env = process.env): Promise<{ rango: string; filas: string[][] }> {
  const j = await pedir<{ range?: string; values?: unknown[][] }>(env, 'GET', `/values/${encodeURIComponent(revisarRango(rango))}?majorDimension=ROWS`)
  return { rango: j.range ?? rango, filas: (j.values ?? []).map((f) => f.map((c) => (c == null ? '' : String(c)))) }
}

/** Una pestaña completa como lista de objetos: la primera fila son los nombres de las columnas. */
export async function leerTabla(pestana: string, env: Env = process.env): Promise<Record<string, string>[]> {
  const p = pestana?.trim()
  if (!p || p.length > 100 || /['\r\n]/.test(p)) throw new Error('Google Sheets: escribe el nombre de la pestaña tal como aparece abajo en la hoja (sin comillas simples).')
  const { filas } = await leerFilas(`'${p}'`, env)
  const [enc = [], ...resto] = filas
  return resto.map((f) => Object.fromEntries(enc.map((nombre, i) => [nombre || `col${i + 1}`, f[i] ?? ''])))
}

/**
 * Agrega filas debajo de la tabla que haya en el rango (nunca escribe encima). Por defecto guarda el texto tal cual
 * (RAW): un «=SUMA(...)» que escriba un cliente queda como texto y no se ejecuta como fórmula. Con
 * `{ interpretar: true }` Google lo lee como si lo escribieras a mano (números, fechas y fórmulas).
 */
export async function agregarFilas(rango: string, filas: Celda[][], o: { interpretar?: boolean } = {}, env: Env = process.env): Promise<{ rangoActualizado: string; filasAgregadas: number }> {
  const r = revisarRango(rango)
  // topes propios de Puzel para no mandar pedidos gigantes (Google recomienda pedidos de hasta 2 MB); 50.000 letras por
  // celda es lo que Google deja al importar desde Excel (https://support.google.com/drive/answer/37603)
  if (!Array.isArray(filas) || !filas.length || filas.length > 1000) throw new Error('Google Sheets: manda entre 1 y 1.000 filas por vez.')
  for (const f of filas) {
    if (!Array.isArray(f) || f.length > 200) throw new Error('Google Sheets: cada fila es una lista de hasta 200 celdas.')
    for (const c of f) {
      if (c !== null && !['string', 'number', 'boolean'].includes(typeof c)) throw new Error('Google Sheets: cada celda es texto, número, sí/no o vacía (null).')
      if (typeof c === 'number' && !Number.isFinite(c)) throw new Error('Google Sheets: hay un número que no es válido.')
      if (typeof c === 'string' && c.length > 50_000) throw new Error('Google Sheets: una celda tiene más de 50.000 letras.')
    }
  }
  const q = new URLSearchParams({ valueInputOption: o.interpretar ? 'USER_ENTERED' : 'RAW', insertDataOption: 'INSERT_ROWS' })
  const j = await pedir<{ updates?: { updatedRange?: string; updatedRows?: number } }>(env, 'POST', `/values/${encodeURIComponent(r)}:append?${q}`, { majorDimension: 'ROWS', values: filas })
  return { rangoActualizado: j.updates?.updatedRange ?? '', filasAgregadas: j.updates?.updatedRows ?? 0 }
}
