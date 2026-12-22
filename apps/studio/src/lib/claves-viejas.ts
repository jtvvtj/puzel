/**
 * Antes de llamarse Puzel, las preferencias guardadas en el navegador usaban claves `tgh-…` y `tgh:…`
 * (tema, filtros del libro, proyectos del canvas…). Esto las pasa una vez a `puzel-…`/`puzel:…` sin pisar
 * una clave nueva que ya exista. index.html hace lo mismo en línea antes de pintar (para el tema); aquí se
 * repite al arrancar por si el HTML vino de otra parte. Es idempotente.
 */
export function migrarClavesViejas(s: Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>): number {
  const viejas: string[] = []
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i)
    if (k && /^tgh[-:]/.test(k)) viejas.push(k)
  }
  for (const k of viejas) {
    const nueva = 'puzel' + k.slice(3)
    const v = s.getItem(k)
    if (s.getItem(nueva) === null && v !== null) s.setItem(nueva, v)
    s.removeItem(k)
  }
  return viejas.length
}

export function migrarAlmacenamiento() {
  for (const g of ['localStorage', 'sessionStorage'] as const)
    try {
      migrarClavesViejas(window[g])
    } catch {
      /* almacenamiento bloqueado: nada que migrar */
    }
}
