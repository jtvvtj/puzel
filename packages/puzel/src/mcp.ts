/**
 * Servidor MCP de Puzel. MCP es el protocolo que entienden Claude Code, OpenCode, Codex, Cursor y ChatGPT, así que
 * el mismo servidor sirve en todos.
 * - stdio (por defecto): el cliente lo lanza como proceso local.
 * - HTTP (`--http [puerto]`): para clientes remotos como ChatGPT (con un túnel). Escucha solo en 127.0.0.1, únicamente
 *   escribe dentro de `--root` (obligatorio), exige `Authorization: Bearer <token>` (PUZEL_TOKEN o uno al azar que se
 *   muestra al iniciar) y solo acepta el Host de localhost o los de `--allow-host` (contra DNS rebinding).
 */
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'
import { existsSync, realpathSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { z } from 'zod'
import { AGENT_INSTRUCTIONS, TOOL_DOCS } from './agent'
import { Puzel } from './index'

const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] })

export function createPuzelServer(pz: Puzel, opts: { root?: string } = {}): McpServer {
  const root = opts.root ? resolve(opts.root) : null
  const dirOf = (dir?: string) => {
    const d = resolve(dir ?? root ?? process.cwd())
    if (root && d !== root && !d.startsWith(root + sep)) throw new Error(`La carpeta ${d} está fuera de la raíz permitida (${root}).`)
    // también por la ruta real: un enlace simbólico dentro de la raíz no puede llevar a escribir (ni a crear la base
    // de un proyecto nuevo) fuera de ella. Se mira el ancestro existente más profundo.
    if (root) {
      const realRoot = realpathSync(root)
      let p = d
      while (!existsSync(p) && dirname(p) !== p) p = dirname(p)
      const real = realpathSync(p)
      if (real !== realRoot && !real.startsWith(realRoot + sep)) throw new Error(`La carpeta ${d} está fuera de la raíz permitida (${root}).`)
    }
    return d
  }
  const server = new McpServer({ name: 'puzel', version: '0.1.0' }, { instructions: AGENT_INSTRUCTIONS })
  const dirArg = z.string().optional().describe('Carpeta del proyecto (por defecto, la actual)')
  // las que se usan en casi toda tarea van cargadas desde el inicio: si el cliente las difiere detrás de su búsqueda
  // de herramientas, el agente gasta un turno entero (y su relectura) solo en pedirlas. Las demás siguen diferidas.
  const ALWAYS = { _meta: { 'anthropic/alwaysLoad': true } }

  server.registerTool('puzel_scan', { title: 'Ver el proyecto', description: TOOL_DOCS.scan, inputSchema: { dir: dirArg } }, async ({ dir }) => text(pz.scanText(dirOf(dir))))
  server.registerTool(
    'puzel_plan',
    {
      title: 'Ver el puzzle',
      description: TOOL_DOCS.plan,
      ...ALWAYS,
      inputSchema: {
        request: z.string().describe('El pedido completo, en palabras del usuario'),
        dir: dirArg,
        add: z.boolean().optional().describe('En carpeta vacía crea el proyecto web, lo instala y compila, y guarda el pedido. Las piezas se encajan después con puzel_add (solo las que vayas a usar).'),
      },
    },
    async ({ request, dir, add }) => text(add ? await pz.planAndAddText(request, dirOf(dir)) : pz.planText(request, dirOf(dir))),
  )
  server.registerTool(
    'puzel_find',
    {
      title: 'Buscar piezas',
      description: TOOL_DOCS.find,
      ...ALWAYS,
      inputSchema: {
        query: z.string().describe('Qué pieza necesitas, p. ej. «tabla con filtros», «pricing», «date picker»'),
        dir: dirArg,
        category: z.string().optional().describe('Categoría del registry (button, card, chart, form, hero, pricing, table…)'),
        limit: z.number().int().min(1).max(20).optional(),
      },
    },
    async ({ query, dir, category, limit }) => text(pz.findText(query, { dir: dirOf(dir), category, limit })),
  )
  server.registerTool('puzel_show', { title: 'Ficha de una pieza', description: TOOL_DOCS.show, ...ALWAYS, inputSchema: { id: z.string().describe('id «librería/nombre»') } }, async ({ id }) => text(pz.showText(id)))
  server.registerTool(
    'puzel_add',
    {
      title: 'Encajar piezas',
      description: TOOL_DOCS.add,
      ...ALWAYS,
      inputSchema: {
        ids: z.array(z.string()).min(1).max(40).describe('ids «librería/nombre», todos juntos'),
        dir: dirArg,
        dryRun: z.boolean().optional().describe('Solo describir qué se escribiría'),
      },
    },
    async ({ ids, dir, dryRun }) => text(await pz.addText(ids, dirOf(dir), { write: !dryRun })),
  )
  server.registerTool(
    'puzel_fit',
    {
      title: 'Encajar (compilar)',
      description: TOOL_DOCS.fit,
      inputSchema: { dir: dirArg },
    },
    async ({ dir }) => {
      const { fit, formatFit } = await import('./fit')
      // dentro de una sesión el modelo que arregla es el del propio agente: aquí solo el escalón 0 (reglas, 0 tokens)
      return text(formatFit(fit(dirOf(dir), { maxLevel: 0 })))
    },
  )
  server.registerTool(
    'puzel_mapa',
    {
      title: 'Ver el puzzle',
      description: TOOL_DOCS.mapa,
      inputSchema: {
        dir: dirArg,
        request: z.string().optional().describe('Opcional: un pedido nuevo cuyas ranuras se suman al puzzle (no instala nada)'),
      },
    },
    async ({ dir, request }) => text(pz.mapText(dirOf(dir), { request, color: false, ascii: false, width: 100 })),
  )
  server.registerTool(
    'puzel_analizar',
    {
      title: 'Analizar el proyecto',
      description: TOOL_DOCS.analizar,
      inputSchema: { dir: dirArg, compilar: z.boolean().optional().describe('Además corre el typecheck y marca los archivos con errores (más lento)') },
    },
    async ({ dir, compilar }) => text(pz.analyzeText(dirOf(dir), { typecheck: compilar ? (await import('./fit')).runTypecheck : undefined })),
  )
  server.registerTool(
    'puzel_reglas',
    {
      title: 'Reglas de calidad',
      description: TOOL_DOCS.reglas,
      ...ALWAYS,
      inputSchema: {
        dir: dirArg,
        comprobar: z.boolean().optional().describe('Prueba la app de verdad (tiene que compilar y arrancar con npm start) y devuelve lo que falla'),
        request: z.string().optional().describe('Qué hace la app; solo si no se creó con puzel_plan'),
      },
    },
    async ({ dir, comprobar, request }) => text(await pz.reglasText(dirOf(dir), { comprobar, request })),
  )
  server.registerTool(
    'puzel_base',
    { title: 'Bases para partir', description: TOOL_DOCS.base, inputSchema: { request: z.string(), dir: dirArg, limit: z.number().int().min(1).max(8).optional() } },
    async ({ request, dir, limit }) => text(pz.baseText(request, dirOf(dir), limit)),
  )
  server.registerTool(
    'puzel_infra',
    {
      title: 'Dónde publicar la app',
      description: TOOL_DOCS.infra,
      inputSchema: {
        dir: dirArg,
        mcp: z.enum(['claude', 'opencode', 'codex']).optional().describe('Devuelve además cómo conectar los MCP de la opción 1 a este agente (no escribe nada)'),
        guia: z.boolean().optional().describe('Escribe en .puzel/activar/ los pasos para activar lo que no tiene MCP (para un agente que maneje el computador o para la persona)'),
        opcion: z.number().int().min(1).max(3).optional().describe('Con guia: para qué opción (1 por defecto)'),
      },
    },
    async ({ dir, mcp, guia, opcion }) => text(pz.infraText(dirOf(dir), mcp, { guia, opcion })),
  )
  server.registerPrompt(
    'puzel',
    { title: 'Trabajar como Puzel', description: 'Convierte al asistente en Puzel: arma la app con piezas de la biblioteca.', argsSchema: { pedido: z.string().optional() } },
    ({ pedido }) => ({ messages: [{ role: 'user', content: { type: 'text', text: `${AGENT_INSTRUCTIONS}${pedido ? `\n\nPedido: ${pedido}` : ''}` } }] }),
  )
  return server
}

/**
 * Por stdio. Con PUZEL_ROOT, esa carpeta es la del proyecto por defecto y Puzel no escribe fuera de ella (el cliente
 * puede lanzar el servidor desde cualquier carpeta: sin esto, «la carpeta actual» sería la de quien lo lanzó).
 */
export async function serveStdio(pz = new Puzel()) {
  const root = process.env.PUZEL_ROOT
  await createPuzelServer(pz, root ? { root } : {}).connect(new StdioServerTransport())
}

/** Comparación en tiempo constante (no deja adivinar el token midiendo tiempos de respuesta). */
function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export async function serveHttp(port: number, root: string, opts: { allowHosts?: string[] } = {}, pz = new Puzel()) {
  const token = process.env.PUZEL_TOKEN || randomBytes(24).toString('base64url')
  const hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`, ...(opts.allowHosts ?? [])].map((h) => h.toLowerCase()))
  const http = createServer(async (req, res) => {
    if (req.url !== '/mcp') return void res.writeHead(404).end()
    // DNS rebinding: una página web no puede hablarle al servidor con su propio dominio
    if (!hosts.has(String(req.headers.host ?? '').toLowerCase())) return void res.writeHead(421).end()
    if (!sameSecret(req.headers.authorization ?? '', `Bearer ${token}`)) return void res.writeHead(401).end()
    // sin sesiones: un servidor y un transporte por pedido
    const server = createPuzelServer(pz, { root })
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined })
    res.on('close', () => void transport.close().then(() => server.close()))
    await server.connect(transport)
    let body: unknown
    if (req.method === 'POST') {
      const chunks: Buffer[] = []
      let size = 0
      for await (const c of req) {
        size += (c as Buffer).length
        if (size > 1_000_000) return void res.writeHead(413).end()
        chunks.push(c as Buffer)
      }
      try {
        body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : undefined
      } catch {
        return void res.writeHead(400).end()
      }
    }
    await transport.handleRequest(req, res, body)
  })
  await new Promise<void>((ok) => http.listen(port, '127.0.0.1', ok))
  console.error(`Puzel MCP (HTTP) en http://127.0.0.1:${port}/mcp · raíz ${resolve(root)}`)
  console.error(process.env.PUZEL_TOKEN ? 'Token: el de PUZEL_TOKEN' : `Token (Authorization: Bearer …): ${token}`)
  if (opts.allowHosts?.length) console.error(`Hosts permitidos además de localhost: ${opts.allowHosts.join(', ')}`)
  return http
}

if (import.meta.url === `file://${process.argv[1]}`) void serveStdio()
