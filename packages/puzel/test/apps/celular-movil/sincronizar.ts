import NetInfo from '@react-native-community/netinfo'
import * as SQLite from 'expo-sqlite'
import { Alert } from 'react-native'

const db = SQLite.openDatabaseSync('notas.db')
db.execSync('CREATE TABLE IF NOT EXISTS pendientes (id TEXT PRIMARY KEY, tipo TEXT NOT NULL, datos TEXT NOT NULL)')
let enCurso: Promise<void> | null = null
/** Una sola a la vez: quien llega mientras corre espera la misma. */
export const sincronizar = () => (enCurso ??= correr().finally(() => (enCurso = null)))
async function correr() {
  if (!(await NetInfo.fetch()).isConnected) return
  const l = db.getAllSync<{ id: string; tipo: string; datos: string }>('SELECT * FROM pendientes LIMIT 200')
  if (!l.length) return
  const r = await fetch('https://notas.ejemplo.cl/api/movil/sincronizar', { method: 'POST', headers: { 'content-type': 'application/json', 'x-version-app': '1.0.0' }, body: JSON.stringify({ operaciones: l.map((x) => ({ ...x, datos: JSON.parse(x.datos) })) }) })
  if (r.status === 426) return Alert.alert('Actualiza la app', 'Hay una versión nueva que necesitas para continuar.')
  if (r.ok) for (const id of ((await r.json()) as { recibidas: string[] }).recibidas) db.runSync('DELETE FROM pendientes WHERE id = ?', id)
}
