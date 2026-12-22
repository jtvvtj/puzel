/**
 * n8n de mentira sobre el arnés: la cajita «Webhook» (dirección de producción /webhook/<ruta> y de prueba
 * /webhook-test/<ruta>, protegida con Header Auth) y la API pública /api/v1 con la cabecera X-N8N-API-KEY. Los errores
 * salen con el cuerpo de n8n ({ code, message }); las formas de /workflows y /executions son las de su referencia.
 */
import type { Servicios } from '../../comprobar/arnes'

export const CLAVE_API_FALSA = 'n8n-api-falsa-para-pruebas'
export const CABECERA = 'X-Clave-Tienda'
export const CLAVE_WEBHOOK_FALSA = 'clave-webhook-falsa'

export function montarFalso(s: Servicios) {
  const estado = {
    /** Rutas de flujos publicados (dirección de producción). */
    publicados: new Set(['pedido-nuevo']),
    /** La prueba del editor está escuchando (los 120 s tras «Listen for Test Event»). */
    escuchandoPrueba: false,
    recibidos: [] as { ruta: string; metodo: string; datos: unknown }[],
  }
  const h = () => s.llamadas.at(-1)?.h ?? {}
  const webhook = (prueba: boolean) => (cuerpo: unknown, ruta: string) => {
    const r = ruta.replace(/^\/webhook(-test)?\//, '').split('?')[0]!
    const metodo = s.llamadas.at(-1)!.metodo
    if (prueba ? !estado.escuchandoPrueba : !estado.publicados.has(r)) return { code: 404, message: `The requested webhook "${metodo} ${r}" is not registered.`, hint: 'The workflow must be active for a production URL to run successfully.' }
    if (h()[CABECERA.toLowerCase()] !== CLAVE_WEBHOOK_FALSA) return { code: 403, message: 'Authorization data is wrong!' }
    estado.recibidos.push({ ruta: r, metodo, datos: metodo === 'GET' ? Object.fromEntries(new URL(ruta, s.url).searchParams) : cuerpo })
    if (prueba) estado.escuchandoPrueba = false
    return { message: 'Workflow was started' }
  }
  for (const m of ['GET', 'POST']) {
    s.extra[`${m} /webhook`] = webhook(false)
    s.extra[`${m} /webhook-test`] = webhook(true)
  }
  const flujos = [
    { id: 'Ab12Cd34Ef56Gh78', name: 'Pedido nuevo: avisar y anotar', active: true, activeVersionId: 'v1' },
    { id: 'Zx98Yw76Vu54Ts32', name: 'Borrador', active: false, activeVersionId: null },
  ]
  const ejecs = [
    { id: 1001, finished: true, mode: 'webhook', status: 'success', startedAt: '2026-12-21T10:00:00.000Z', stoppedAt: '2026-12-21T10:00:01.000Z', workflowId: 'Ab12Cd34Ef56Gh78' },
    { id: 1002, finished: false, mode: 'webhook', status: 'error', startedAt: '2026-12-21T11:00:00.000Z', stoppedAt: '2026-12-21T11:00:02.000Z', workflowId: 'Ab12Cd34Ef56Gh78' },
  ]
  const autorizado = () => h()['x-n8n-api-key'] === CLAVE_API_FALSA
  s.extra['GET /api/v1/workflows'] = (_c, ruta: string) => {
    if (!autorizado()) return { code: 401, message: 'unauthorized' }
    const q = new URL(ruta, s.url).searchParams
    const lista = q.get('active') === 'true' ? flujos.filter((w) => w.activeVersionId) : flujos
    return { data: lista.slice(0, Number(q.get('limit') ?? 100)), nextCursor: null }
  }
  s.extra['GET /api/v1/executions'] = (_c, ruta: string) => {
    if (!autorizado()) return { code: 401, message: 'unauthorized' }
    const u = new URL(ruta, s.url)
    const id = u.pathname.split('/')[4]
    if (id) return ejecs.find((e) => String(e.id) === id) ?? { code: 404, message: 'Not Found' }
    const st = u.searchParams.get('status')
    return { data: ejecs.filter((e) => !st || e.status === st), nextCursor: null }
  }
  return {
    env: { N8N_URL: s.url, N8N_WEBHOOK_CABECERA: CABECERA, N8N_WEBHOOK_CLAVE: CLAVE_WEBHOOK_FALSA, N8N_API_KEY: CLAVE_API_FALSA },
    estado,
  }
}
