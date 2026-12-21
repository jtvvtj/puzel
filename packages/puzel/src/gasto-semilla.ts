/**
 * Arreglos de copias reales medidos al calibrar Puzel (solo modelos de OpenCode Go): lo que costó y tardó cada una, con
 * su diagnóstico de antes. Sirven para el primer presupuesto, cuando todavía no se ha arreglado nada en este computador.
 */
import type { Arreglo } from './diagnostico'

/** Solo los que terminaron; los cortados por tiempo no dicen cuánto habrían costado (liuweichaox/Ingot, subhadeeproy3902/mvpblocks, thisdot/starter.dev, vas3k/TaxHacker). */
export const SEMILLA: Arreglo[] = [
  // Thinkmill/keystatic
  {"modelo": "opencode-go/hy4-flash", "costo": 0.0068, "minutos": 3.1, "rasgos": {"arma": 1, "noSeVen": 1, "paquetes": 0, "errores": 0, "servidor": 0, "textos": 0, "paginas": 3, "lineas": 783}},
  // anindosarker/shadcn-table
  {"modelo": "opencode-go/hy4-flash", "costo": 0.1022, "minutos": 36.8, "rasgos": {"arma": 0, "noSeVen": 2, "paquetes": 2, "errores": 54, "servidor": 4, "textos": 0, "paginas": 2, "lineas": 64789}},
  // 8starlabs/ui
  {"modelo": "opencode-go/hy4-flash", "costo": 0.0787, "minutos": 27, "rasgos": {"arma": 0, "noSeVen": 2, "paquetes": 1, "errores": 6, "servidor": 1, "textos": 0, "paginas": 2, "lineas": 16479}},
  // mantinedev/next-pages-template
  {"modelo": "opencode-go/hy4-flash", "costo": 0.0043, "minutos": 3.6, "rasgos": {"arma": 0, "noSeVen": 1, "paquetes": 0, "errores": 6, "servidor": 0, "textos": 0, "paginas": 1, "lineas": 88}},
  // RicardoGEsteves/omniscient
  {"modelo": "opencode-go/hy4-flash", "costo": 0.0653, "minutos": 15.6, "rasgos": {"arma": 0, "noSeVen": 10, "paquetes": 2, "errores": 6, "servidor": 12, "textos": 0, "paginas": 10, "lineas": 2533}},
  // SuperJJ007/papermachine
  {"modelo": "opencode-go/hy4-flash", "costo": 0.0403, "minutos": 18.9, "rasgos": {"arma": 1, "noSeVen": 1, "paquetes": 0, "errores": 2, "servidor": 1, "textos": 0, "paginas": 1, "lineas": 7}},
  // CodyTseng/jumble
  {"modelo": "opencode-go/hy4-flash", "costo": 0.0304, "minutos": 10.7, "rasgos": {"arma": 0, "noSeVen": 1, "paquetes": 4, "errores": 9, "servidor": 0, "textos": 0, "paginas": 1, "lineas": 111677}},
  // Paca-AI/paca
  {"modelo": "opencode-go/hy4-flash", "costo": 0.0864, "minutos": 28.2, "rasgos": {"arma": 1, "noSeVen": 1, "paquetes": 0, "errores": 126, "servidor": 1, "textos": 0, "paginas": 1, "lineas": 135064}},
]
