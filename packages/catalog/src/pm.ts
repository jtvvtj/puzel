import type { VerifyResult } from './schema'

type PM = VerifyResult['packageManager']

/** Gestor de paquetes según `packageManager` del package.json o el lockfile presente. */
export function detectPackageManager(files: string[], pkg: { packageManager?: string } | null): PM {
  const pmField = pkg?.packageManager?.split('@')[0]
  if (pmField === 'pnpm' || pmField === 'yarn' || pmField === 'npm' || pmField === 'bun') return pmField
  if (files.includes('pnpm-lock.yaml')) return 'pnpm'
  if (files.includes('bun.lockb') || files.includes('bun.lock')) return 'bun'
  if (files.includes('yarn.lock')) return 'yarn'
  if (files.includes('package-lock.json') || files.includes('package.json')) return 'npm'
  return 'none'
}
