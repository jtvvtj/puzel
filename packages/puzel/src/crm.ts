/**
 * El CRM de la persona (HubSpot y Salesforce), por el servidor oficial de cada uno para IA (MCP). Desde Puzel la IA solo
 * lee: vale esta lista cerrada de consultas y nada más, aunque el servicio ofrezca otras o diga que solo leen.
 *
 * - HubSpot: developers.hubspot.com/docs/apps/developer-platform/build-apps/remote-mcp-server-tools. Quedan fuera las
 *   «manage_…», que cambian datos, y las de campañas, redes y mensajes.
 * - Salesforce: developer.salesforce.com/docs/platform/hosted-mcp-servers/references/reference/sobject-reads. Es su
 *   servidor de solo lectura. Desde diciembre de 2026 las conexiones nuevas se registran en su Headless Toolkit App.
 * Páginas revisadas el 23-dic-2026.
 *
 * Los dos exigen que la persona registre antes a Puzel en su cuenta, con una dirección de vuelta exacta: por eso el
 * puerto es fijo, y no uno al azar como en los demás.
 */
import type { Tool } from '@modelcontextprotocol/sdk/types.js'
import { t as tr } from './idioma'

export const HUBSPOT = 'hubspot'
export const SALESFORCE = 'salesforce'
export const PUERTO_VUELTA = 47821
/** La que la persona copia al registrar a Puzel. Con «localhost», que es lo que muestran sus guías. */
export const VUELTA_CRM = `http://localhost:${PUERTO_VUELTA}/listo`

interface Crm { nombre: string; url: string; /** pide también la clave secreta */ secreto: boolean; leen: ReadonlySet<string> }
export const CRM: Readonly<Record<string, Crm>> = {
  [HUBSPOT]: {
    nombre: 'HubSpot', url: 'https://mcp.hubspot.com/', secreto: true,
    leen: new Set(['get_user_details', 'get_organization_details', 'discover_hubspot_schema', 'search_crm_objects', 'get_crm_objects', 'query_crm_data', 'search_owners', 'search_properties', 'get_properties', 'query_segments']),
  },
  [SALESFORCE]: {
    nombre: 'Salesforce', url: 'https://api.salesforce.com/platform/mcp/v1/platform/sobject-reads', secreto: false,
    leen: new Set(['getObjectSchema', 'soqlQuery', 'find', 'getUserInfo', 'listRecentSobjectRecords', 'getRelatedRecords']),
  },
}
export const esCrm = (servicio: string): boolean => Object.hasOwn(CRM, servicio)

/** Está en la lista, y el servicio no dice que ahora cambie algo. */
export const permitidaCrm = (servicio: string, t: Pick<Tool, 'name' | 'annotations'>): boolean =>
  esCrm(servicio) && CRM[servicio]!.leen.has(t.name) && t.annotations?.destructiveHint !== true && t.annotations?.readOnlyHint !== false

export interface ClienteCrm { client_id: string; client_secret?: string }
/** El registro que hizo la persona. Al volver a entrar, lo que deja vacío es lo que ya estaba. */
export function clienteCrm(servicio: string, x: unknown, antes?: { client_id: string; client_secret?: string }): ClienteCrm {
  const c = CRM[servicio]!
  const { id, secreto } = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
  const limpio = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  const nuevo = limpio(id)
  // un secreto guardado es del registro de antes: no se junta con otro
  const client_id = nuevo || antes?.client_id || ''
  const client_secret = limpio(secreto) || (client_id === antes?.client_id ? (antes.client_secret ?? '') : '')
  const bien = (v: string) => /^[\x21-\x7e]{6,400}$/.test(v)
  if (!bien(client_id) || (client_secret && !bien(client_secret))) throw new Error(tr('cuentas.crm.mal_copiado', { nombre: c.nombre }))
  if (c.secreto && !client_secret) throw new Error(tr('cuentas.crm.falta_secreto', { nombre: c.nombre }))
  return { client_id, ...(client_secret ? { client_secret } : {}) }
}
