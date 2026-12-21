/**
 * Lo que tardaron las copias y los arreglos medidos al calibrar Puzel (modelos de OpenCode Go). Sirve para la primera
 * estimación de «cuánto falta», cuando todavía no se ha copiado ni arreglado nada en este computador. Generado de los
 * resultados de la calibración; tam = páginas de la copia.
 *
 * Medianas: copiar 2.65 min (26 copias) · arreglar 17.25 min (10 arreglos que terminaron).
 */
import type { MuestraTiempo } from './tiempos'

export const SEMILLA_TIEMPOS: MuestraTiempo[] = [
  { proceso: 'copiar', minutos: 0.5, tam: 3 }, // Thinkmill/keystatic
  { proceso: 'copiar', minutos: 0.1 }, // nass59/turborepo-nextjs
  { proceso: 'copiar', minutos: 0.5 }, // keyline-icons/keyline-icons
  { proceso: 'copiar', minutos: 4.7, tam: 2 }, // liuweichaox/Ingot
  { proceso: 'copiar', minutos: 4.1, tam: 2 }, // anindosarker/shadcn-table
  { proceso: 'copiar', minutos: 4.6, tam: 2 }, // 8starlabs/ui
  { proceso: 'copiar', minutos: 0.3, tam: 1 }, // mantinedev/next-pages-template
  { proceso: 'copiar', minutos: 4.7, tam: 11 }, // subhadeeproy3902/mvpblocks
  { proceso: 'copiar', minutos: 2.1, tam: 10 }, // RicardoGEsteves/omniscient
  { proceso: 'copiar', minutos: 2.9, tam: 76 }, // yaojingang/GEOInflow
  { proceso: 'copiar', minutos: 3.4, tam: 26 }, // vas3k/TaxHacker
  { proceso: 'copiar', minutos: 1.7 }, // unacms/UNA
  { proceso: 'copiar', minutos: 5.3, tam: 22 }, // SikamikanikoBG/patzer
  { proceso: 'copiar', minutos: 1.3, tam: 1 }, // SuperJJ007/papermachine
  { proceso: 'copiar', minutos: 1.9, tam: 67 }, // design-sparx/antd-multipurpose-dashboard
  { proceso: 'copiar', minutos: 2.5, tam: 12 }, // perber/leafwiki
  { proceso: 'copiar', minutos: 2.4, tam: 1 }, // sameerk27/vigil365
  { proceso: 'copiar', minutos: 4.3, tam: 46 }, // iblai/os
  { proceso: 'copiar', minutos: 5.9, tam: 1 }, // dylanpersonguy/OpenCharts
  { proceso: 'copiar', minutos: 4.2, tam: 4 }, // builderz-labs/mission-control
  { proceso: 'copiar', minutos: 2, tam: 7 }, // workos/next-b2b-starter-kit
  { proceso: 'copiar', minutos: 2.8, tam: 109 }, // Leon-Drq/openagentskill
  { proceso: 'copiar', minutos: 1.7, tam: 12 }, // fancyboi999/Loomic
  { proceso: 'copiar', minutos: 3.1, tam: 1 }, // CodyTseng/jumble
  { proceso: 'copiar', minutos: 2.9, tam: 1 }, // Paca-AI/paca
  { proceso: 'copiar', minutos: 0.5, tam: 17 }, // thisdot/starter.dev
  { proceso: 'arreglar', minutos: 3.1, tam: 3 }, // Thinkmill/keystatic
  { proceso: 'arreglar', minutos: 36.8, tam: 2 }, // anindosarker/shadcn-table
  { proceso: 'arreglar', minutos: 27, tam: 2 }, // 8starlabs/ui
  { proceso: 'arreglar', minutos: 3.6, tam: 1 }, // mantinedev/next-pages-template
  { proceso: 'arreglar', minutos: 15.6, tam: 10 }, // RicardoGEsteves/omniscient
  { proceso: 'arreglar', minutos: 18.9, tam: 1 }, // SuperJJ007/papermachine
  { proceso: 'arreglar', minutos: 41.3, tam: 1 }, // sameerk27/vigil365
  { proceso: 'arreglar', minutos: 14.5, tam: 1 }, // dylanpersonguy/OpenCharts
  { proceso: 'arreglar', minutos: 10.7, tam: 1 }, // CodyTseng/jumble
  { proceso: 'arreglar', minutos: 28.2, tam: 1 }, // Paca-AI/paca
]
