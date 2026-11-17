/**
 * Shim web de `react-native/Libraries/Utilities/codegenNativeComponent`.
 * Lo importan las specs nativas de react-native-safe-area-context (dependencia de react-native-paper);
 * el original está escrito en Flow y no se puede empaquetar. En web esas specs no se usan (ganan los
 * archivos .web.js), así que basta un contenedor neutro.
 */
import { createElement, type ComponentType, type ReactNode } from 'react'

export default function codegenNativeComponent(_name: string): ComponentType<{ children?: ReactNode }> {
  return ({ children }) => createElement('div', { style: { display: 'contents' } }, children)
}
