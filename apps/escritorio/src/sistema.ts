/**
 * Dónde vive el Linux de Puzel: en Windows es WSL; en Linux, el mismo computador; en Mac, una máquina Linux pequeña (Lima).
 * Todo lo que corre código de la IA va siempre dentro de ese Linux, porque solo ahí se puede encerrar.
 */
// sin módulos de Node: también lo usa el puente de la ventana, que corre aislado

export type Sistema = 'windows' | 'linux' | 'mac'
export const sistema = (p: NodeJS.Platform = process.platform): Sistema => (p === 'win32' ? 'windows' : p === 'darwin' ? 'mac' : 'linux')
/** El nombre de la máquina de Puzel en Mac. */
export const MAQUINA = 'puzel'
export interface Lima { limactl: string; home: string }
/** Lima viene dentro del programa; sus máquinas quedan en una carpeta corta (los enchufes de Mac no aceptan rutas largas). */
export const limaDe = (recursos: string, casa: string): Lima => ({ limactl: `${recursos}/lima/bin/limactl`, home: `${casa}/.puzel-maquina` })
export interface Lugar { distro?: string; lima?: Lima }
/** Un comando dentro del Linux de Puzel, empezando en la carpeta personal de ese Linux. */
export function enLinux(s: Sistema, args: string[], o: Lugar = {}): [string, string[]] {
  if (s === 'windows') return ['wsl.exe', [...(o.distro ? ['-d', o.distro] : []), '--cd', '~', '--exec', ...args]]
  if (s === 'mac') {
    if (!o.lima) throw new Error('Falta Lima.')
    // limactl abre una sesión con la terminal de la máquina; desde ahí se va a la carpeta personal y se corre lo pedido tal cual
    return [o.lima.limactl, ['shell', '--workdir', '/', MAQUINA, 'bash', '-c', 'cd ~ && exec "$@"', 'puzel', ...args]]
  }
  return [args[0]!, args.slice(1)]
}
/** El archivo que se baja para actualizar, según el sistema. */
export function archivoDe(s: Sistema, arch: string, appimage = false): string {
  if (s === 'windows') return 'Puzel-Instalador.exe'
  if (s === 'mac') return arch === 'arm64' ? 'Puzel-Mac-AppleSilicon.dmg' : 'Puzel-Mac-Intel.dmg'
  const a = arch === 'arm64' ? 'aarch64' : 'x86_64'
  return appimage ? `Puzel-${a}.AppImage` : `Puzel-${arch === 'arm64' ? 'arm64' : 'amd64'}.deb`
}
