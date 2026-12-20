/**
 * Las piezas son código de otras personas. En el programa de escritorio la página de Puzel puede usar la terminal, así que
 * las piezas se muestran desde otra dirección (puzel://piezas): el navegador no les deja tocar nada de Puzel.
 */
const escritorio = typeof location !== 'undefined' && location.protocol === 'puzel:'
export const PIEZAS = escritorio ? 'puzel://piezas' : typeof location === 'undefined' ? '' : location.origin
export const PUZEL = escritorio ? 'puzel://app' : typeof location === 'undefined' ? '' : location.origin
/** Delante de preview.html; en el navegador es la misma dirección de siempre. */
export const basePiezas = () => (escritorio ? `${PIEZAS}/` : import.meta.env.BASE_URL)
