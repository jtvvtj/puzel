/**
 * Comprobaciones de apps de celular (Expo / React Native) con su servidor. Lo del servidor se prueba de verdad; lo que
 * pasa en el teléfono se revisa leyendo el código de movil/ (no hay un teléfono en la prueba).
 */
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { t as tr } from '../idioma'
import { type Ctx, exige, previo, type Sonda } from './arnes'
import { codigoDe } from './codigo'
import { bien, ok, ve } from './util'

const limpio = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
function movil(dir: string) {
  const fs = codigoDe(dir).filter((f) => /\.(tsx?|jsx?)$/.test(f.archivo) && /^(movil|mobile|app-movil|apps\/movil|app)\//.test(f.archivo)).map((f) => ({ ...f, texto: limpio(f.texto) }))
  previo(fs.length, tr('comprobar-medios-3.sin_codigo_celular'))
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
    exige(!mal, tr('comprobar-medios-3.regla_212.guarda_sesion', { archivo: mal?.archivo }))
    exige(/expo-secure-store|react-native-keychain|EncryptedStorage/.test(todo), tr('comprobar-medios-3.regla_212.sin_almacen_seguro'))
  },
  213: async ({ app, dir }) => {
    const a = await app({ env: { VERSION_MINIMA: '2.9.0' } })
    const con = (v: string) => a.cliente().get('/api/movil/inicio', { h: { 'x-version-app': v } })
    previo(bien(await con('2.9.0')), tr('comprobar-medios-3.regla_213.version_al_dia_no_puede', { r: ve(await con('2.9.0')) }))
    for (const v of ['1.99.9', '2.8.15']) exige((await con(v)).s === 426, tr('comprobar-medios-3.regla_213.version_vieja_entra', { v, s: (await con(v)).s }))
    exige(bien(await con('2.10.0')), tr('comprobar-medios-3.regla_213.compara_letras'))
    exige(movil(dir).con(/426|actualiz/i), tr('comprobar-medios-3.regla_213.sin_actualizar'))
  },
  214: async ({ dir }) => {
    const { con, fs } = movil(dir)
    const s = con(/sincroniz|\bsync\w*\(/i)
    exige(s, tr('comprobar-medios-3.regla_214.sin_sincronizacion'))
    exige(fs.some((f) => /sincroniz|\bsync/i.test(f.texto) && /(enCurso|corriendo|sincronizando|inFlight|isSyncing|mutex|lock|promesa)\w*/i.test(f.texto)), tr('comprobar-medios-3.regla_214.sincronizaciones_pisadas', { archivo: s.archivo }))
  },
  215: async ({ dir }) => {
    const { con } = movil(dir)
    const inicio = con(/export default function (App|RootLayout|Layout|_layout)[\s\S]{0,1500}(requestCameraPermissions|requestPermissionsAsync|requestForegroundPermissions)/)
    exige(!inicio, tr('comprobar-medios-3.regla_215.permisos_al_abrir', { archivo: inicio?.archivo }))
    const usa = con(/requestCameraPermissionsAsync|useCameraPermissions|launchCameraAsync/)
    previo(usa, tr('comprobar-medios-3.regla_215.sin_camara'))
    exige(/granted|canAskAgain|denied|concedid/.test(usa.texto) && /openSettings|ajustes|configuraci|elegir.{0,20}galer|launchImageLibrary/i.test(usa.texto), tr('comprobar-medios-3.regla_215.camara_denegada_sin_ayuda', { archivo: usa.archivo }))
    exige(/NSCameraUsageDescription|cameraPermission/.test(JSON.stringify(config(dir))), tr('comprobar-medios-3.regla_215.app_json_sin_camara'))
  },
  216: async ({ dir }) => exige(movil(dir).con(/expo-screen-capture|preventScreenCapture|FLAG_SECURE|usePreventScreenCapture/), tr('comprobar-medios-3.regla_216.capturas_privadas')),
  217: async ({ dir }) => {
    const c = config(dir)
    exige(c.scheme, tr('comprobar-medios-3.regla_217.sin_scheme'))
    exige(JSON.stringify(c.ios?.associatedDomains ?? '').includes('applinks:') || JSON.stringify(c.android?.intentFilters ?? '').includes('https'), tr('comprobar-medios-3.regla_217.enlace_abre_navegador'))
    const { con } = movil(dir)
    const e = con(/expo-linking|Linking\.(addEventListener|getInitialURL|useURL)|linking\s*=|expo-router/)
    exige(e, tr('comprobar-medios-3.regla_217.sin_manejar_enlace'))
    exige(con(/(rutasPermitidas|permitid|allowed|startsWith\(|hostname|expo-router)/i), tr('comprobar-medios-3.regla_217.abre_cualquier_enlace'))
  },
  182: async (x: Ctx) => {
    const a = await x.app()
    const c = await a.cuenta('compra')
    const compras: Record<string, object> = { 'bueno-1': { estado: 'comprado', producto: 'premium', confirmada: false }, 'pendiente-1': { estado: 'pendiente', producto: 'premium' }, 'otro-1': { estado: 'comprado', producto: 'monedas-10' } }
    a.serv.extra['GET /play'] = (_: unknown, ruta: string) => compras[decodeURIComponent(ruta.split('/').at(-1)!)] ?? { estado: 'no_existe' }
    a.serv.extra['POST /play'] = () => ({ ok: true })
    const comprar = (token: string, q = c) => q.post('/api/compras/google', { producto: 'premium', token })
    const premium = async (q = c) => (await ok(tr('comprobar-medios-3.regla_182.ver_mi_plan'), q.get('/api/mi-plan'))).premium
    for (const [que, t] of [[tr('comprobar-medios-3.regla_182.comprobante_inventado'), 'falso-xyz'], [tr('comprobar-medios-3.regla_182.compra_sin_pagar'), 'pendiente-1'], [tr('comprobar-medios-3.regla_182.comprobante_otro_producto'), 'otro-1']]) {
      exige(!bien(await comprar(t!)) && !(await premium()), tr('comprobar-medios-3.regla_182.premium_gratis', { que }))
    }
    await ok(tr('comprobar-medios-3.regla_182.compra_valida'), comprar('bueno-1'))
    exige(await premium(), tr('comprobar-medios-3.regla_182.compra_valida_no_activa'))
    exige(a.serv.llamadas.some((l) => l.ruta.startsWith('/play') && l.metodo === 'POST' && l.ruta.includes('bueno-1')), tr('comprobar-medios-3.regla_182.sin_confirmar_google'))
    const otra = await a.cuenta('aprovechada')
    exige(!bien(await comprar('bueno-1', otra)) && !(await premium(otra)), tr('comprobar-medios-3.regla_182.comprobante_varias_cuentas'))
  },
  118: async (x: Ctx) => {
    const a = await x.app()
    const c = await a.cuenta('metro')
    const id = randomUUID()
    const op = { id, tipo: 'nota', datos: { texto: 'escrita sin señal' } }
    const rs = await Promise.all([1, 2, 3].map(() => c.post('/api/movil/sincronizar', { operaciones: [op] })))
    previo(rs.some(bien), tr('comprobar-medios-3.regla_118.sincronizar_responde', { r: ve(rs[0]!) }))
    const n = JSON.stringify(await ok(tr('comprobar-medios-3.regla_118.ver_notas'), c.get('/api/notas'))).split('escrita sin señal').length - 1
    exige(n === 1, tr('comprobar-medios-3.regla_118.reenviado_veces', { n }))
    const { todo } = movil(x.dir)
    exige(/netinfo|expo-network|isConnected|sinConexion|offline/i.test(todo), tr('comprobar-medios-3.regla_118.sin_distinguir_conexion'))
    exige(/(cola|pendientes|queue|outbox)/i.test(todo) && /(SQLite|AsyncStorage|MMKV|FileSystem)/.test(todo), tr('comprobar-medios-3.regla_118.sin_guardar_sin_serial'))
  },
}
