/**
 * Los enlaces que se abren en el navegador de la persona. Si la IA leyó algo suyo, una dirección puede llevarlo afuera:
 * se le muestra entera, con el servidor aparte, y se abre exactamente esa. Sin módulos de Node ni de Electron.
 */
/** Las páginas oficiales que abren los botones de «Tus cuentas»: fijas, así que no llevan nada de la persona. */
export const OFICIALES: ReadonlySet<string> = new Set([
  'https://myaccount.google.com/apppasswords',
  'https://support.google.com/accounts/answer/185833',
  'https://account.apple.com',
  'https://support.apple.com/102654',
  'https://login.yahoo.com/account/security',
  'https://help.yahoo.com/kb/SLN15241.html',
])
/** Lo más largo que cabe entero en la pregunta. */
const MAX = 600
export type Direccion = { href: string; servidor: string } | { mal: 'rara' | 'larga' }
/** Cómo se muestra (y se abre) una dirección. `rara`: no es de internet, o trae usuario o clave («https://banco.cl@malo.cl»). */
export function direccion(u: unknown): Direccion {
  let x: URL
  try {
    x = new URL(String(u))
  } catch {
    return { mal: 'rara' }
  }
  if (!/^https?:$/.test(x.protocol) || !x.hostname || x.username || x.password) return { mal: 'rara' }
  return x.href.length > MAX ? { mal: 'larga' } : { href: x.href, servidor: x.host }
}
