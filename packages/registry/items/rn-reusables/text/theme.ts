/**
 * Tokens de color de React Native Reusables (paleta "neutral" de shadcn) para StyleSheet,
 * sin NativeWind. `useRnTheme()` devuelve la paleta clara u oscura:
 *  - web (react-native-web): sigue la clase `.dark` del <html> (como el resto del Studio)
 *  - nativo: sigue `useColorScheme()`
 */
import { useEffect, useState } from 'react'
import { Platform, useColorScheme } from 'react-native-web'

export const RN_THEME = {
  light: {
    background: '#ffffff',
    foreground: '#0a0a0a',
    card: '#ffffff',
    cardForeground: '#0a0a0a',
    primary: '#171717',
    primaryForeground: '#fafafa',
    secondary: '#f5f5f5',
    secondaryForeground: '#171717',
    muted: '#f5f5f5',
    mutedForeground: '#737373',
    accent: '#f5f5f5',
    accentForeground: '#171717',
    destructive: '#e7000b',
    border: '#e5e5e5',
    input: '#e5e5e5',
    ring: '#a1a1a1',
  },
  dark: {
    background: '#0a0a0a',
    foreground: '#fafafa',
    card: '#171717',
    cardForeground: '#fafafa',
    primary: '#e5e5e5',
    primaryForeground: '#171717',
    secondary: '#262626',
    secondaryForeground: '#fafafa',
    muted: '#262626',
    mutedForeground: '#a1a1a1',
    accent: '#262626',
    accentForeground: '#fafafa',
    destructive: '#ff6467',
    border: 'rgba(255,255,255,0.12)',
    input: 'rgba(255,255,255,0.16)',
    ring: '#737373',
  },
} as const

export type RnColors = { [K in keyof typeof RN_THEME.light]: string }

export const RADIUS = { sm: 6, md: 8, lg: 10, xl: 14, full: 999 } as const

function readWebDark(): boolean | null {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null
  return document.documentElement.classList.contains('dark')
}

export function useIsDark(): boolean {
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

export function useRnTheme(): RnColors {
  return useIsDark() ? RN_THEME.dark : RN_THEME.light
}
