import type { Sistema } from './sistema'
/** C:\x\y → /mnt/c/x/y */
/** \\wsl.localhost\Ubuntu\home\x → /home/x (una carpeta que ya está dentro de Linux) */
export const deWsl = (p: string): string | null => /^\\\\wsl(?:\.localhost|\$)\\[^\\]+(\\.*)?$/i.exec(p)?.[1]?.replace(/\\/g, '/') ?? (/^\\\\wsl(?:\.localhost|\$)\\[^\\]+$/i.test(p) ? '/' : null)
export const enWsl = (p: string) => p.replace(/^([A-Za-z]):[\\/]/, (_, d: string) => `/mnt/${d.toLowerCase()}/`).replace(/\\/g, '/')
/**
 * Una carpeta elegida o arrastrada, como la ve el Linux de Puzel. En Windows se traduce a WSL; en Linux es la misma;
 * en Mac solo sirve si está dentro de tu carpeta personal, que es lo que la máquina comparte.
 */
export function rutaParaLinux(s: Sistema, p: string, casa: string): string | null {
  if (s === 'windows') return deWsl(p) ?? (/^[A-Za-z]:[\\/]/.test(p) ? enWsl(p) : null)
  if (!p.startsWith('/') || p.split('/').includes('..')) return null
  if (s === 'mac') return p === casa || p.startsWith(`${casa}/`) ? p : null
  return p
}
