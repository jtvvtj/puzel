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
} as const

export const EXPO_DEV_VERSIONS = {
  '@types/react': '~19.3.0',
  typescript: '~6.0.3',
} as const

/** Paquetes que nunca se agregan al package.json de Expo aunque un item los declare. */
export const EXPO_IGNORED_DEPS = new Set(['react-native-web', 'react', 'react-dom', 'react-native'])
