/**
 * Cuando Puzel abre sin el aislamiento de Chromium (el AppImage en un Ubuntu que no lo deja usar), dentro de su ventana
 * solo se muestra lo que es de Puzel: las apps de la persona, las páginas de afuera y sus fotos se abren en el navegador.
 * Sin módulos de Node ni de Electron, para poder probarlo.
 */
import { texto, type Idioma } from './textos'
export const GUIA = 'https://github.com/jtvvtj/puzel/blob/main/docs/escritorio.md#linux'
export const AVISO = '/__sin-aislamiento'
/** Se abrió sin aislamiento: lo pidió el arranque (--no-sandbox) o la variable de Electron. */
export const sinAislamiento = (argv: readonly string[], env: Record<string, string | undefined>, pedido = false) => pedido || argv.includes('--no-sandbox') || !!env.ELECTRON_DISABLE_SANDBOX
/** Qué puede cargar un marco dentro de la ventana de Puzel. */
export function marcoPermitido(url: string, sin: boolean): boolean {
  if (sin) return /^(puzel:\/\/piezas\/|about:)/.test(url) || url.startsWith(`puzel://app${AVISO}?`)
  return /^(puzel:\/\/piezas\/|http:\/\/127\.0\.0\.1:|https:|about:|data:|blob:)/.test(url)
}
/** Lo que la página de Puzel puede cargar de afuera: nada, si no hay aislamiento. */
export const deAfuera = (sin: boolean) =>
  sin ? { img: "'self' puzel://piezas data: blob:", connect: "'self'", media: "'self' blob:", frame: "'self' puzel://piezas" } : { img: "'self' puzel://piezas data: blob: https:", connect: "'self' https:", media: "'self' blob: https:", frame: 'puzel://piezas http://127.0.0.1:* https:' }
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
/** En lugar de una app o página de afuera: qué pasa y un botón para verla en el navegador. Sin código. */
export function paginaAviso(url: string, idioma: Idioma = 'es'): string {
  const u = /^https?:\/\//.test(url) ? url : ''
  return `<!doctype html><html lang="${idioma === 'zh' ? 'zh-Hans' : idioma}"><meta charset="utf-8"><title>Puzel</title><style>html{background:#121314;color:#edeeef;font:15px/1.5 Inter,system-ui,sans-serif}body{margin:0;min-height:100vh;display:grid;place-items:center}div{max-width:440px;padding:24px;text-align:center}p{color:#a5a9ac}a{display:inline-block;margin-top:8px;padding:10px 18px;border-radius:10px;border:1px solid #63b4d6;background:#1d607f;color:#fff;text-decoration:none}a.g{border:0;background:none;color:#62b4d8;text-decoration:underline}</style><div><b>${texto(idioma, 'aviso.titulo')}</b><p>${texto(idioma, 'aviso.texto')}</p>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${texto(idioma, 'aviso.boton_navegador')}</a><br>` : ''}<a class="g" href="${GUIA}" target="_blank" rel="noopener">${texto(idioma, 'aviso.guia')}</a></div></html>`
}
/** El aviso fijo que va en cada página de Puzel mientras no haya aislamiento. Sin código: un enlace que se abre afuera. */
export const avisoFijo = (idioma: Idioma = 'es') => `<a href="${GUIA}" target="_blank" rel="noopener" role="status" style="position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:2147483647;padding:6px 14px;border-radius:8px;background:#3a2f17;border:1px solid #e8be74;color:#f3d9a4;font:13px system-ui,sans-serif;text-decoration:none">${texto(idioma, 'aviso.fijo')}</a>`
