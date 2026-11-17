/**
 * Shim web de `react-native/Libraries/Utilities/codegenNativeComponent`.
 * Lo importan las specs nativas de react-native-safe-area-context (dependencia de react-native-paper);
 * el original está escrito en Flow y no se puede empaquetar. En web basta un View de react-native-web.
 */
import { createElement, type ComponentType } from 'react'
import { View } from 'react-native-web'

export default function codegenNativeComponent<P extends object>(_name: string): ComponentType<P> {
  return (props: P) => createElement(View as ComponentType<P>, props)
}
