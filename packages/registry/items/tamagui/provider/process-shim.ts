/**
 * Tamagui lee `process.env.TAMAGUI_*` al cargar sus módulos. En el navegador (Vite sin el plugin
 * de Tamagui) `process` no existe: se crea un `process.env` vacío antes de importar tamagui.
 * En React Native / Expo `process.env` ya existe y esto no hace nada.
 * Debe importarse ANTES que 'tamagui' (lo hace ./provider).
 */
const g = globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }
if (typeof g.process === 'undefined') g.process = { env: {} }
else if (!g.process.env) g.process.env = {}

export {}
