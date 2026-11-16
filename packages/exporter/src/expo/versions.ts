/**
 * Versiones del proyecto Expo exportado.
 * Espejo de la plantilla oficial `expo-template-blank-typescript@sdk-58` (58.0.34) y de
 * `expo@58.0.25/bundledNativeModules.json`. El README recomienda `npx expo install --fix`
 * para alinearlas si cambia el SDK.
 */
export const EXPO_SDK = 58

export const EXPO_RUNTIME_VERSIONS = {
  expo: '~58.0.25',
  'expo-status-bar': '~58.0.5',
  react: '19.3.0',
  'react-native': '0.88.1',
  'react-native-safe-area-context': '~5.11.1',
  // `expo start --web` (los componentes del libro ya se probaron con react-native-web)
  'react-dom': '19.3.0',
  'react-native-web': '~0.21.4',
  '@expo/metro-runtime': '~58.0.17',
} as const

export const EXPO_DEV_VERSIONS = {
  '@types/react': '~19.3.0',
  typescript: '~6.0.3',
} as const

/**
 * Librerías RN del registry con versión fija para Expo (solo se agregan si algún item las usa).
 * Tienen prioridad sobre la versión de packages/registry/package.json.
 */
export const EXPO_LIBRARY_VERSIONS: Record<string, string> = {
  // rn-paper
  'react-native-paper': '^5.15.4',
  // tamagui (modo runtime, sin compilador)
  tamagui: '^3.3.3',
  '@tamagui/config': '^3.3.3',
  // peer de @tamagui/config (vía @tamagui/animations-reanimated); npm lo instalaría igual como peer
  'react-native-reanimated': '~4.7.1',
  'react-native-worklets': '~0.13.1',
}

/**
 * Peers que hay que instalar junto a una librería (npm no siempre los resuelve bien con Expo).
 * react-native-safe-area-context ya viene en EXPO_RUNTIME_VERSIONS; los íconos de Paper en nativo
 * salen de @expo/vector-icons, que trae el paquete `expo`.
 */
export const EXPO_PEER_DEPENDENCIES: Record<string, readonly string[]> = {
  'react-native-paper': ['react-native-safe-area-context'],
  tamagui: ['react-native-safe-area-context'],
  '@tamagui/config': ['react-native-reanimated', 'react-native-worklets'],
}

/** Paquetes que nunca se agregan al package.json de Expo aunque un item los declare. */
export const EXPO_IGNORED_DEPS = new Set(['react-native-web', 'react', 'react-dom', 'react-native'])

/**
 * Paquetes con módulo nativo: se recomiendan con `npx expo install` (elige la versión del SDK).
 * Para el resto se usa la versión del registry.
 */
export const EXPO_NATIVE_HINTS = new Set([
  'react-native-reanimated',
  'react-native-worklets',
  'react-native-gesture-handler',
  'react-native-svg',
  'react-native-screens',
  'expo-linear-gradient',
  'expo-blur',
  'expo-haptics',
  '@expo/vector-icons',
])
