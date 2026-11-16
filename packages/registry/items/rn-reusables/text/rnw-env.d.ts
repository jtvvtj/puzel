/**
 * Tipos mínimos para `react-native-web` (el paquete no publica .d.ts).
 * Los items runtime "react-native" importan desde 'react-native-web' (alias de 'react-native'
 * en el Studio); al exportar a Expo se reescribe a 'react-native'.
 */
declare module 'react-native-web' {
  import type { ComponentType, ReactNode } from 'react'
  type AnyProps = { children?: ReactNode; style?: unknown; [k: string]: unknown }
  // tipos de estilo: en Expo se resuelven con los reales de 'react-native'
  export type ViewStyle = Record<string, unknown>
  export type TextStyle = Record<string, unknown>
  export type ImageStyle = Record<string, unknown>
  export type StyleProp<T> = T | ReadonlyArray<StyleProp<T>> | null | undefined | false
  export const View: ComponentType<AnyProps>
  export const Text: ComponentType<AnyProps>
  export const TextInput: ComponentType<AnyProps>
  export const Pressable: ComponentType<AnyProps>
  export const ScrollView: ComponentType<AnyProps>
  export const Image: ComponentType<AnyProps>
  export const Modal: ComponentType<AnyProps>
  export const ActivityIndicator: ComponentType<AnyProps>
  export const FlatList: ComponentType<AnyProps>
  export const Switch: ComponentType<AnyProps>
  export const StyleSheet: {
    create<T extends Record<string, Record<string, unknown>>>(s: T): T
    flatten(s: unknown): Record<string, unknown>
    hairlineWidth: number
    absoluteFillObject: Record<string, unknown>
  }
  export const Animated: {
    View: ComponentType<AnyProps>
    Text: ComponentType<AnyProps>
    Value: new (v: number) => { setValue(v: number): void; interpolate(c: unknown): unknown }
    timing(v: unknown, c: Record<string, unknown>): { start(cb?: () => void): void; stop(): void }
    loop(a: unknown): { start(): void; stop(): void }
    sequence(a: unknown[]): unknown
  }
  export const Easing: Record<string, (...a: unknown[]) => unknown> & { inOut(e: unknown): unknown; ease: unknown }
  export const Platform: { OS: string; select<T>(o: Record<string, T>): T | undefined }
  export const Linking: { openURL(url: string): Promise<void>; canOpenURL(url: string): Promise<boolean> }
  export function useColorScheme(): 'light' | 'dark' | null
  export function useWindowDimensions(): { width: number; height: number }
}
