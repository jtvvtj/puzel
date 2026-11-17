/**
 * Mapa de fuentes crudas del registry (pestaña Código, playground, exportadores).
 * Va en su propio módulo para que el chunk principal del registry no cargue ~40k rutas `?raw`
 * que solo se usan al pedir código.
 */
export const rawSources = import.meta.glob<string>('../../../../packages/registry/items/*/*/*.{tsx,jsx,ts,css,json}', {
  query: '?raw',
  import: 'default',
})
