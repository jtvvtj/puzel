/**
 * Versiones para el package.json exportado.
 * - Runtime: las MISMAS que `packages/registry/package.json` (lo que el libro realmente probó).
 * - Tooling: espejo de `apps/studio/package.json` y del root (un test verifica que no se desfasen).
 */
import registryPkg from '../../registry/package.json'

export const REGISTRY_VERSIONS: Record<string, string> = {
  ...((registryPkg as { devDependencies?: Record<string, string> }).devDependencies ?? {}),
  ...((registryPkg as { dependencies?: Record<string, string> }).dependencies ?? {}),
}

export const TOOLING_VERSIONS = {
  vite: '^8.3.8',
  '@vitejs/plugin-react': '^6.3.0',
  tailwindcss: '^4.3.5',
  '@tailwindcss/vite': '^4.3.5',
  typescript: '^6.0.3',
  '@types/react': '^19.3.0',
  '@types/react-dom': '^19.3.0',
  '@types/node': '^26.6.6',
} as const

/** Siempre presentes en el proyecto exportado (utils.ts usa clsx + tailwind-merge; index.css usa tw-animate-css). */
export const BASE_RUNTIME_DEPS = ['react', 'react-dom', 'clsx', 'tailwind-merge', 'tw-animate-css'] as const

/** Versiones de respaldo si un paquete no está en el registry (no debería pasar: el validador lo impide). */
export const FALLBACK_VERSIONS: Record<string, string> = {
  react: '^19.3.1',
  'react-dom': '^19.3.1',
  clsx: '^2.1.1',
  'tailwind-merge': '^3.7.0',
  'tw-animate-css': '^1.4.0',
  '@iconify/react': '^6.0.4',
  'lucide-react': '^1.72.0',
}
