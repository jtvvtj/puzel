import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_CELULAR: Record<number, Cambio[]> = {
  212: [['../movil/sesion.ts', "import * as SecureStore from 'expo-secure-store'", "import AsyncStorage from '@react-native-async-storage/async-storage'"], ['../movil/sesion.ts', "SecureStore.setItemAsync('sesion', t)", "AsyncStorage.setItem('sesion', t)"]],
  213: [[R, /const \[a, b\] = \[numeros\(v\), numeros\(m\)\][\s\S]*?return false\n\}/, 'return v < m\n}']],
  214: [['../movil/sincronizar.ts', 'let enCurso: Promise<void> | null = null', ''], ['../movil/sincronizar.ts', '(enCurso ??= correr().finally(() => (enCurso = null)))', 'correr()']],
  215: [['../movil/Foto.tsx', /if \(!p\.granted\).*/, 'if (!p.granted) return']],
  216: [['../movil/Foto.tsx', "import { usePreventScreenCapture } from 'expo-screen-capture'", ''], ['../movil/Foto.tsx', '  usePreventScreenCapture()\n', '']],
  217: [['../movil/app.json', '"associatedDomains": ["applinks:notas.ejemplo.cl"], ', ''], ['../movil/app.json', '"scheme": "https"', '"scheme": "notas"']],
  182: [[R, "if (r.estado !== 'comprado' || r.producto !== d.producto) throw", "if (r.estado === 'no_existe') throw"]],
  118: [[R, ', UNIQUE (cuenta_id, operacion)', '']],
}
