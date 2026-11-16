/**
 * PaperRoot — envuelve a los componentes de react-native-paper en un `PaperProvider` con el tema
 * Material Design 3 claro u oscuro:
 *  - web (Studio / react-native-web): sigue la clase `.dark` del <html>
 *  - nativo (Expo): sigue `useColorScheme()`
 * En web los íconos se dibujan con lucide-react (ver ./paper-icon); en nativo Paper usa @expo/vector-icons.
 * Si ya hay un PaperRoot más arriba, no crea otro provider (los items del canvas se pueden anidar).
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Platform, useColorScheme, View, type StyleProp, type ViewStyle } from 'react-native-web'
import { MD3DarkTheme, MD3LightTheme, PaperProvider } from 'react-native-paper'
import { PaperIcon } from './paper-icon'

function readWebDark(): boolean | null {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null
  return document.documentElement.classList.contains('dark')
}

/** true si el tema activo es oscuro (clase `.dark` en web, esquema del sistema en nativo). */
export function usePaperDark(): boolean {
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

const SETTINGS = Platform.OS === 'web' ? { icon: PaperIcon as never } : undefined

export type PaperRootProps = {
  children?: ReactNode
  /** auto: sigue el tema de la app */
  mode?: 'auto' | 'light' | 'dark'
  /** ocupa todo el alto disponible (necesario para Dialog, Snackbar, Menu y otros que usan Portal) */
  fill?: boolean
  /** fondo con el color `background` del tema */
  surface?: boolean
  style?: StyleProp<ViewStyle>
}

export function PaperRoot({ children, mode = 'auto', fill = false, surface = false, style }: PaperRootProps) {
  const inside = useContext(Inside)
  const systemDark = usePaperDark()
  const dark = mode === 'auto' ? systemDark : mode === 'dark'
  const theme = dark ? MD3DarkTheme : MD3LightTheme
  const body = (
    <View
      style={[
        { width: '100%' },
        fill ? { flex: 1, minHeight: '100%' } : null,
        surface ? { backgroundColor: theme.colors.background } : null,
        style,
      ]}
    >
      {children}
    </View>
  )
  if (inside) return body
  return (
    <Inside.Provider value>
      <PaperProvider theme={theme} settings={SETTINGS}>
        {body}
      </PaperProvider>
    </Inside.Provider>
  )
}
