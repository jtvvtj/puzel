/**
 * Tokens de gluestack-ui (MIT) para StyleSheet, sin NativeWind.
 * Valores tomados de `gluestack-ui-provider/config.ts` (paleta neutral) + colores semánticos
 * de las variantes `action` (error/warning/success/info/muted) de gluestack.
 *
 * `useGsTheme()` devuelve la paleta clara u oscura:
 *  - web (react-native-web): sigue la clase `.dark` del <html> (como el resto del Studio)
 *  - nativo: sigue `useColorScheme()`
 */
import { useEffect, useState } from 'react'
import { Platform, useColorScheme } from 'react-native-web'

export const GS_THEME = {
  light: {
    background: '#ffffff',
    foreground: '#0a0a0a',
    card: '#ffffff',
    popover: '#ffffff',
    primary: '#171717',
    primaryForeground: '#fafafa',
    secondary: '#f5f5f5',
    secondaryForeground: '#171717',
    muted: '#f5f5f5',
    mutedForeground: '#737373',
    accent: '#f7f7f7',
    accentForeground: '#343434',
    destructive: '#e7000b',
    border: '#e5e5e5',
    input: '#e5e5e5',
    ring: '#d4d4d4',
    backdrop: 'rgba(0,0,0,0.45)',
    // semánticos (action)
    error: '#dc2626',
    errorBg: '#fef2f2',
    errorBorder: '#fecaca',
    warning: '#d97706',
    warningBg: '#fffbeb',
    warningBorder: '#fde68a',
    success: '#16a34a',
    successBg: '#f0fdf4',
    successBorder: '#bbf7d0',
    info: '#0284c7',
    infoBg: '#f0f9ff',
    infoBorder: '#bae6fd',
  },
  dark: {
    background: '#0a0a0a',
    foreground: '#fafafa',
    card: '#171717',
    popover: '#171717',
    primary: '#fff5f5',
    primaryForeground: '#171717',
    secondary: '#262626',
    secondaryForeground: '#fafafa',
    muted: '#262626',
    mutedForeground: '#a1a1a1',
    accent: '#262626',
    accentForeground: '#fafafa',
    destructive: '#ff6467',
    border: '#2e2e2e',
    input: '#2e2e2e',
    ring: '#737373',
    backdrop: 'rgba(0,0,0,0.65)',
    error: '#f87171',
    errorBg: 'rgba(220,38,38,0.14)',
    errorBorder: 'rgba(248,113,113,0.35)',
    warning: '#fbbf24',
    warningBg: 'rgba(217,119,6,0.14)',
    warningBorder: 'rgba(251,191,36,0.35)',
    success: '#4ade80',
    successBg: 'rgba(22,163,74,0.14)',
    successBorder: 'rgba(74,222,128,0.35)',
    info: '#38bdf8',
    infoBg: 'rgba(2,132,199,0.14)',
    infoBorder: 'rgba(56,189,248,0.35)',
  },
} as const

export type GsColors = { [K in keyof typeof GS_THEME.light]: string }

export type GsAction = 'primary' | 'secondary' | 'error' | 'warning' | 'success' | 'info' | 'muted'

/** Colores {fg, bg, border} de una variante `action` de gluestack. */
export function actionColors(action: GsAction, c: GsColors): { fg: string; bg: string; border: string } {
  switch (action) {
    case 'error':
      return { fg: c.error, bg: c.errorBg, border: c.errorBorder }
    case 'warning':
      return { fg: c.warning, bg: c.warningBg, border: c.warningBorder }
    case 'success':
      return { fg: c.success, bg: c.successBg, border: c.successBorder }
    case 'info':
      return { fg: c.info, bg: c.infoBg, border: c.infoBorder }
    case 'secondary':
      return { fg: c.secondaryForeground, bg: c.secondary, border: c.border }
    case 'primary':
      return { fg: c.primaryForeground, bg: c.primary, border: c.primary }
    default:
      return { fg: c.mutedForeground, bg: c.muted, border: c.border }
  }
}

export const RADIUS = { xs: 2, sm: 4, md: 6, lg: 8, xl: 12, '2xl': 16, full: 999 } as const

/** Escala tipográfica de gluestack (Text/Heading). */
export const FONT_SIZE = { '2xs': 10, xs: 12, sm: 14, md: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30, '4xl': 36, '5xl': 48, '6xl': 60 } as const
export type GsSize = keyof typeof FONT_SIZE

/** Espaciado de los `space` de HStack/VStack. */
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, '2xl': 24, '3xl': 28, '4xl': 32 } as const
export type GsSpace = keyof typeof SPACE

export const FONT = 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

function readWebDark(): boolean | null {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null
  return document.documentElement.classList.contains('dark')
}

export function useGsIsDark(): boolean {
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

export function useGsTheme(): GsColors {
  return useGsIsDark() ? GS_THEME.dark : GS_THEME.light
}
