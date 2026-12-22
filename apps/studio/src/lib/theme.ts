import { create } from 'zustand'

export type Theme = 'light' | 'dark'
type ThemeState = { theme: Theme; toggle: () => void; set: (t: Theme) => void }

const KEY = 'puzel-theme'
const initial = (): Theme => (typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light')

function apply(theme: Theme) {
  const root = document.documentElement
  // evita que todas las transiciones de color se disparen a la vez al cambiar de tema
  root.classList.add('theme-switching')
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#080909' : '#e9edef')
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')))
}

export const useTheme = create<ThemeState>((set, get) => ({
  theme: initial(),
  set: (theme) => {
    apply(theme)
    try {
      localStorage.setItem(KEY, theme)
    } catch {}
    set({ theme })
  },
  toggle: () => get().set(get().theme === 'dark' ? 'light' : 'dark'),
}))

if (typeof window !== 'undefined') {
  // sincroniza entre pestañas
  window.addEventListener('storage', (e) => {
    if (e.key === KEY && (e.newValue === 'light' || e.newValue === 'dark') && e.newValue !== useTheme.getState().theme) {
      apply(e.newValue)
      useTheme.setState({ theme: e.newValue })
    }
  })
  // si el usuario nunca eligió, seguir al sistema
  try {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', (e) => {
      let stored: string | null = null
      try {
        stored = localStorage.getItem(KEY)
      } catch {}
      if (stored) return
      const t: Theme = e.matches ? 'dark' : 'light'
      apply(t)
      useTheme.setState({ theme: t })
    })
  } catch {}
}
