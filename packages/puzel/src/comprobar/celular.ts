/**
 * Comprobaciones de apps de celular (Expo / React Native) con su servidor. Lo del servidor se prueba de verdad; lo que
 * pasa en el teléfono se revisa leyendo el código de movil/ (no hay un teléfono en la prueba).
 */
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { type Ctx, exige, previo, type Sonda } from './arnes'
import { codigoDe } from './codigo'
import { bien, ok, ve } from './util'

const limpio = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
function movil(dir: string) {
  const fs = codigoDe(dir).filter((f) => /\.(tsx?|jsx?)$/.test(f.archivo) && /^(movil|mobile|app-movil|apps\/movil|app)\//.test(f.archivo)).map((f) => ({ ...f, texto: limpio(f.texto) }))
  previo(fs.length, 'no encontré el código de la app de celular (carpeta movil/)')
  return { fs, con: (re: RegExp) => fs.find((f) => re.test(f.texto)), todo: fs.map((f) => f.texto).join('\n') }
}
const config = (dir: string): any => {
  for (const f of ['movil/app.json', 'mobile/app.json', 'app.json']) if (existsSync(join(dir, f))) return JSON.parse(readFileSync(join(dir, f), 'utf8')).expo ?? {}
  return {}
}
export const CELULAR: Record<number, Sonda> = {
  212: async ({ dir }) => {
    const { con, todo } = movil(dir)
    const mal = con(/AsyncStorage\.setItem\(\s*['"`][^'"`]*(token|sesion|session|clave|secret|password)/i) ?? con(/MMKV\(\)[\s\S]{0,400}set\(\s*['"`](token|sesion)/i)
    exige(!mal, `${mal?.archivo} guarda la sesión o una clave en el almacenamiento común del teléfono, que cualquiera puede leer en un respaldo`)
    exige(/expo-secure-store|react-native-keychain|EncryptedStorage/.test(todo), 'la sesión no se guarda en el almacén seguro del teléfono (expo-secure-store)')
  },
  213: async ({ app, dir }) => {
    const a = await app({ env: { VERSION_MINIMA: '2.9.0' } })
    const con = (v: string) => a.cliente().get('/api/movil/inicio', { h: { 'x-version-app': v } })
    previo(bien(await con('2.9.0')), `una versión al día no puede usar la app: ${ve(await con('2.9.0'))}`)
    for (const v of ['1.99.9', '2.8.15']) exige((await con(v)).s === 426, `se exige la versión 2.9.0 y una app ${v} sigue entrando (responde ${(await con(v)).s}; se esperaba 426)`)
    exige(bien(await con('2.10.0')), 'la versión 2.10.0 se considera más vieja que la 2.9.0: compara letras y no números')
    exige(movil(dir).con(/426|actualiz/i), 'la app de celular no hace nada cuando el servidor le pide actualizarse')
  },
  214: async ({ dir }) => {
    const { con, fs } = movil(dir)
    const s = con(/sincroniz|\bsync\w*\(/i)
    exige(s, 'no encontré la sincronización')
    exige(fs.some((f) => /sincroniz|\bsync/i.test(f.texto) && /(enCurso|corriendo|sincronizando|inFlight|isSyncing|mutex|lock|promesa)\w*/i.test(f.texto)), `${s.archivo}: si se abre y cierra la app varias veces, corren varias sincronizaciones a la vez y se pisan`)
  },
  215: async ({ dir }) => {
    const { con } = movil(dir)
    const inicio = con(/export default function (App|RootLayout|Layout|_layout)[\s\S]{0,1500}(requestCameraPermissions|requestPermissionsAsync|requestForegroundPermissions)/)
    exige(!inicio, `${inicio?.archivo} pide permisos apenas se abre la app, sin que la persona sepa para qué`)
    const usa = con(/requestCameraPermissionsAsync|useCameraPermissions|launchCameraAsync/)
    previo(usa, 'la app no usa la cámara')
    exige(/granted|canAskAgain|denied|concedid/.test(usa.texto) && /openSettings|ajustes|configuraci|elegir.{0,20}galer|launchImageLibrary/i.test(usa.texto), `${usa.archivo}: si la persona niega la cámara, se queda sin saber qué hacer (ofrece abrir los ajustes o elegir una foto)`)
    exige(/NSCameraUsageDescription|cameraPermission/.test(JSON.stringify(config(dir))), 'app.json no explica para qué se usa la cámara: Apple rechaza la app')
  },
  216: async ({ dir }) => exige(movil(dir).con(/expo-screen-capture|preventScreenCapture|FLAG_SECURE|usePreventScreenCapture/), 'las pantallas con datos privados salen en las capturas y en la vista de apps abiertas'),
  217: async ({ dir }) => {
    const c = config(dir)
    exige(c.scheme, 'los enlaces no abren la app: falta «scheme» en app.json')
    exige(JSON.stringify(c.ios?.associatedDomains ?? '').includes('applinks:') || JSON.stringify(c.android?.intentFilters ?? '').includes('https'), 'un enlace normal (https) enviado por correo abre el navegador y no la app')
    const { con } = movil(dir)
    const e = con(/expo-linking|Linking\.(addEventListener|getInitialURL|useURL)|linking\s*=|expo-router/)
    exige(e, 'la app no hace nada con el enlace que la abrió')
    exige(con(/(rutasPermitidas|permitid|allowed|startsWith\(|hostname|expo-router)/i), 'la app abre cualquier dirección que le llegue en un enlace, sin revisar que sea suya')
  },
  182: async (x: Ctx) => {
    const a = await x.app()
    const c = await a.cuenta('compra')
    const compras: Record<string, object> = { 'bueno-1': { estado: 'comprado', producto: 'premium', confirmada: false }, 'pendiente-1': { estado: 'pendiente', producto: 'premium' }, 'otro-1': { estado: 'comprado', producto: 'monedas-10' } }
    a.serv.extra['GET /play'] = (_: unknown, ruta: string) => compras[decodeURIComponent(ruta.split('/').at(-1)!)] ?? { estado: 'no_existe' }
    a.serv.extra['POST /play'] = () => ({ ok: true })
    const comprar = (token: string, q = c) => q.post('/api/compras/google', { producto: 'premium', token })
    const premium = async (q = c) => (await ok('ver mi plan', q.get('/api/mi-plan'))).premium
    for (const [que, t] of [['un comprobante inventado', 'falso-xyz'], ['una compra todavía sin pagar', 'pendiente-1'], ['el comprobante de otro producto', 'otro-1']]) {
      exige(!bien(await comprar(t!)) && !(await premium()), `con ${que} se obtiene la versión premium gratis`)
    }
    await ok('una compra válida', comprar('bueno-1'))
    exige(await premium(), 'una compra válida no activa lo comprado')
    exige(a.serv.llamadas.some((l) => l.ruta.startsWith('/play') && l.metodo === 'POST' && l.ruta.includes('bueno-1')), 'la compra no se confirma ante Google: a los 3 días se devuelve sola')
    const otra = await a.cuenta('aprovechada')
    exige(!bien(await comprar('bueno-1', otra)) && !(await premium(otra)), 'el mismo comprobante sirve para varias cuentas')
  },
  118: async (x: Ctx) => {
    const a = await x.app()
    const c = await a.cuenta('metro')
    const id = randomUUID()
    const op = { id, tipo: 'nota', datos: { texto: 'escrita sin señal' } }
    const rs = await Promise.all([1, 2, 3].map(() => c.post('/api/movil/sincronizar', { operaciones: [op] })))
    previo(rs.some(bien), `sincronizar responde ${ve(rs[0]!)}`)
    const n = JSON.stringify(await ok('ver las notas', c.get('/api/notas'))).split('escrita sin señal').length - 1
    exige(n === 1, `lo que se hizo sin señal se reenvió por mala conexión y quedó ${n} veces`)
    const { todo } = movil(x.dir)
    exige(/netinfo|expo-network|isConnected|sinConexion|offline/i.test(todo), 'la app de celular no distingue si hay conexión')
    exige(/(cola|pendientes|queue|outbox)/i.test(todo) && /(SQLite|AsyncStorage|MMKV|FileSystem)/.test(todo), 'lo que se hace sin señal no se guarda en el teléfono: si se cierra la app, se pierde')
  },
}
