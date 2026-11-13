/** Texto LICENSE original de cada librería (items/<lib>/LICENSE), cargado bajo demanda. */
const files = import.meta.glob<string>('../../../../../packages/registry/items/*/LICENSE', { query: '?raw', import: 'default' })

export const hasLicenseText = (lib: string) => !!files[`../../../../../packages/registry/items/${lib}/LICENSE`]

export async function loadLicenseText(lib: string): Promise<string | null> {
  const f = files[`../../../../../packages/registry/items/${lib}/LICENSE`]
  return f ? f() : null
}
