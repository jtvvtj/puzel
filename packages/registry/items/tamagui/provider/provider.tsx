/**
 * TamaguiRoot — `TamaguiProvider` con la config v6 de @tamagui/config (tokens alineados a Tailwind,
 * temas light/dark y sub-temas accent, brand, red, green…) en modo runtime, sin compilador.
 * Animaciones: driver CSS en web y Animated de React Native en nativo (@tamagui/config/animations-css).
 * Tema: web (Studio) sigue la clase `.dark` del <html>; nativo sigue `useColorScheme()`.
 * Si ya hay un TamaguiRoot más arriba, solo aplica el tema (no crea otro provider).
 *
 * Importa este archivo ANTES que 'tamagui' en cada componente/demo (ver ./process-shim).
 */
import './process-shim'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Platform, useColorScheme } from 'react-native-web'
import { createTamagui, TamaguiProvider, Theme, YStack, type YStackProps } from 'tamagui'
import { defaultConfig } from '@tamagui/config/v6'
import { animations } from '@tamagui/config/animations-css'

export const tamaguiConfig = createTamagui({
  ...defaultConfig,
  animations,
  settings: {
    ...defaultConfig.settings,
    // el libro/canvas usa props largas (padding, backgroundColor…) y valores numéricos
    onlyAllowShorthands: false,
    allowedStyleValues: false,
    // el tema lo decide la app (clase .dark del Studio), no prefers-color-scheme
    shouldAddPrefersColorThemes: false,
  },
})

export type AppTamaguiConfig = typeof tamaguiConfig

function readWebDark(): boolean | null {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null
  return document.documentElement.classList.contains('dark')
}

/** true si el tema activo es oscuro (clase `.dark` en web, esquema del sistema en nativo). */
export function useTamaguiDark(): boolean {
  const scheme = useColorScheme()
  const [webDark, setWebDark] = useState<boolean | null>(readWebDark)
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof MutationObserver === 'undefined') return
    const mo = new MutationObserver(() => setWebDark(readWebDark()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => mo.disconnect()
  }, [])
  return webDark ?? scheme === 'dark'
}

const Inside = createContext(false)

export type TamaguiRootProps = YStackProps & {
  children?: ReactNode
  /** auto: sigue el tema de la app */
  mode?: 'auto' | 'light' | 'dark'
  /** fondo `background` del tema */
  surface?: boolean
  /** ocupa todo el alto disponible (Sheet, Dialog, Toast) */
  fullHeight?: boolean
}

export function TamaguiRoot({ children, mode = 'auto', surface = false, fullHeight = false, ...stack }: TamaguiRootProps) {
  const inside = useContext(Inside)
  const systemDark = useTamaguiDark()
  const name = (mode === 'auto' ? systemDark : mode === 'dark') ? 'dark' : 'light'
  const body = (
    <Theme name={name}>
      <YStack width="100%" {...(fullHeight ? { flex: 1, minHeight: '100%' } : null)} {...(surface ? { backgroundColor: 'background' } : null)} {...stack}>
        {children}
      </YStack>
    </Theme>
  )
  if (inside) return body
  return (
    <Inside.Provider value>
      <TamaguiProvider config={tamaguiConfig} defaultTheme={name}>
        {body}
      </TamaguiProvider>
    </Inside.Provider>
  )
}
