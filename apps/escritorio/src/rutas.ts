/** C:\x\y → /mnt/c/x/y */
/** \\wsl.localhost\Ubuntu\home\x → /home/x (una carpeta que ya está dentro de Linux) */
export const deWsl = (p: string): string | null => /^\\\\wsl(?:\.localhost|\$)\\[^\\]+(\\.*)?$/i.exec(p)?.[1]?.replace(/\\/g, '/') ?? (/^\\\\wsl(?:\.localhost|\$)\\[^\\]+$/i.test(p) ? '/' : null)
export const enWsl = (p: string) => p.replace(/^([A-Za-z]):[\\/]/, (_, d: string) => `/mnt/${d.toLowerCase()}/`).replace(/\\/g, '/')
