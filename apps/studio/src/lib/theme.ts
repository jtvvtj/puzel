import { create } from 'zustand'

type ThemeState = { theme: 'light' | 'dark'; toggle: () => void }
const initial = (): 'light' | 'dark' => (document.documentElement.classList.contains('dark') ? 'dark' : 'light')

export const useTheme = create<ThemeState>((set, get) => ({
  theme: initial(),
  toggle: () => {
    const theme = get().theme === 'dark' ? 'light' : 'dark'
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem('tgh-theme', theme)
    } catch {}
    set({ theme })
  },
}))
