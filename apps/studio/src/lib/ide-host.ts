/**
 * Studio dentro del IDE Puzel (fork de VS Code). El IDE abre el Studio con `?host=ide` en un panel; desde ahí el
 * botón «Pedir a Puzel» le avisa al IDE (postMessage al panel que lo contiene) qué pieza encajar en el proyecto
 * abierto. Fuera del IDE no aparece nada de esto.
 */
const KEY = 'puzel-host'

export function inIde(): boolean {
  if (typeof window === 'undefined' || window.parent === window) return false
  try {
    if (new URLSearchParams(window.location.search).get('host') === 'ide') sessionStorage.setItem(KEY, 'ide')
    return sessionStorage.getItem(KEY) === 'ide'
  } catch {
    return false
  }
}

/** Solo el id de la pieza: el IDE lo valida contra el índice antes de correr `puzel add`. */
export function askPuzel(id: string) {
  window.parent.postMessage({ type: 'puzel:add', id }, '*')
}
