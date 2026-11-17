/**
 * Tipos mínimos para los bundles UMD de Vanta (`vanta/dist/vanta.<efecto>.min`),
 * que no publican .d.ts. Cada bundle exporta una fábrica que crea el efecto.
 */
declare module 'vanta/dist/*' {
  const factory: unknown
  export default factory
}
