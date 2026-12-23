/**
 * Qué servidor de modelos contesta en un puerto y qué modelos tiene. Cada programa cuenta lo suyo a su manera; las formas
 * salen de su código y su documentación (fuentes y ejemplos: test/ia-local/ejemplos.ts).
 *
 * Solo modelos de este computador: Ollama y Jan muestran en la misma lista modelos que corren en internet.
 */
import { request, type RequestOptions } from 'node:http'
import { permitida } from './destino'

export type Tipo = 'ollama' | 'lmstudio' | 'llamacpp' | 'localai' | 'vllm' | 'jan' | 'otro'
export interface ModeloVisto {
  /** el nombre con que se le pide al servidor */
  real: string
  nombre: string
  /** cuánto puede leer a la vez tal como está encendido ahora; null: no lo dice (o todavía no lo carga) */
  contexto: number | null
  /** lo más que admite el modelo */
  maximo: number | null
  /** ¿sabe usar herramientas (leer y cambiar archivos)? null: el servidor no lo dice */
  herramientas: boolean | null
}
export interface Hallado { tipo: Tipo; modelos: ModeloVisto[]; /** modelos de internet que se dejaron fuera */ deNube: number }
export type Pide = (metodo: 'GET' | 'POST', ruta: string, cuerpo?: object) => Promise<{ estado: number; json: any } | null>

const TOPE = 4 * 1024 * 1024
/** Un pedido corto a un servidor de este computador. No sigue redirecciones. null: no contesta. */
export function pedidor(por: RequestOptions, clave = '', ms = 5_000): Pide {
  return (metodo, ruta, cuerpo) =>
    new Promise((ok) => {
      if (!permitida(metodo, ruta)) return ok(null)
      const datos = cuerpo ? Buffer.from(JSON.stringify(cuerpo)) : null
      const p = request({ ...por, method: metodo, path: ruta, agent: false, headers: { ...por.headers, accept: 'application/json', ...(clave ? { authorization: `Bearer ${clave}` } : {}), ...(datos ? { 'content-type': 'application/json', 'content-length': datos.length } : {}) } }, (a) => {
        const partes: Buffer[] = []
        let n = 0
        a.on('data', (x: Buffer) => ((n += x.length) > TOPE ? p.destroy() : partes.push(x)))
        a.on('error', () => ok(null))
        a.on('end', () => {
          let json: any = null
          try {
            json = JSON.parse(Buffer.concat(partes).toString('utf8'))
          } catch {}
          ok({ estado: a.statusCode ?? 0, json })
        })
      })
      const reloj = setTimeout(() => p.destroy(), ms)
      p.on('error', () => ok(null)).on('close', () => (clearTimeout(reloj), ok(null)))
      p.end(datos ?? undefined)
    })
}

const lista = (x: unknown): any[] => (Array.isArray(x) ? x.slice(0, 200).filter((y) => y && typeof y === 'object') : [])
const numero = (...xs: unknown[]): number | null => xs.find((x): x is number => typeof x === 'number' && Number.isInteger(x) && x > 0) ?? null
/** Un nombre que se puede mostrar y mandar: sin caracteres raros ni largo sin fin. */
const sano = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 200 && !/[\p{C}"'<>`|]/u.test(x) && x.trim() === x
/** Los que no conversan: buscadores de textos parecidos, voz… Solo para los servidores que no dicen qué es cada modelo. */
const NO_CONVERSA = /(^|[^a-z])(embed\w*|rerank\w*|whisper|tts)([^a-z]|$)/i
/** Ollama manda a internet cualquier modelo cuyo nombre termine así, aunque la lista no lo diga. */
export const nombreDeNube = (x: string) => /(:|-)cloud$/i.test(x)

/** Una ruta de archivo («../models/Qwen3.gguf») se muestra por su nombre. */
const corto = (x: string) => (/\.gguf$/i.test(x) ? x.split(/[\\/]/).pop()!.replace(/\.gguf$/i, '') : x)
const visto = (real: string, x: Partial<ModeloVisto> = {}): ModeloVisto => ({ real, nombre: corto(real), contexto: null, maximo: null, herramientas: null, ...x })

async function deOllama(pide: Pide, tags: any[]): Promise<Hallado> {
  let deNube = 0
  const andando = new Map(lista((await pide('GET', '/api/ps'))?.json?.models).map((m) => [String(m.name), numero(m.context_length)]))
  const modelos: ModeloVisto[] = []
  // de a pocos: con cien modelos, cien preguntas a la vez molestan
  const cola = tags.filter((m) => sano(m.name))
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let m; (m = cola.shift()); ) {
      if (m.remote_model || m.remote_host || nombreDeNube(m.name)) { deNube++; continue }
      const r = await pide('POST', '/api/show', { model: m.name })
      // si no se pudo mirar la ficha no se sabe si corre aquí: no se ofrece
      if (r?.estado !== 200 || !r.json) continue
      if (r.json.remote_model || r.json.remote_host) { deNube++; continue }
      const sabe = Array.isArray(r.json.capabilities) ? (r.json.capabilities as unknown[]) : null
      if (sabe && !sabe.includes('completion')) continue
      const info = Object.entries((r.json.model_info ?? {}) as Record<string, unknown>)
      const fijo = Number(/^\s*num_ctx\s+(\d+)/m.exec(String(r.json.parameters ?? ''))?.[1])
      modelos.push(visto(m.name, { contexto: andando.get(m.name) ?? numero(fijo), maximo: numero(...info.filter(([k]) => k.endsWith('.context_length')).map(([, v]) => v)), herramientas: sabe ? sabe.includes('tools') : null }))
    }
  }))
  return { tipo: 'ollama', modelos, deNube }
}

const deLmStudio = (ms: any[]): Hallado => ({
  tipo: 'lmstudio',
  deNube: 0,
  modelos: ms.filter((m) => m.type === 'llm' && sano(m.key)).map((m) => {
    // cargado más de una vez: manda el que lee menos
    const usos = lista(m.loaded_instances).map((i) => numero(i.config?.context_length)).filter((n) => n !== null)
    return visto(m.key, { nombre: sano(m.display_name) ? m.display_name : m.key, contexto: usos.length ? Math.min(...usos) : null, maximo: numero(m.max_context_length), herramientas: typeof m.capabilities?.trained_for_tool_use === 'boolean' ? m.capabilities.trained_for_tool_use : null })
  }),
})

/**
 * Mira qué hay. 'clave': contesta, pero pide una. null: nadie contesta o no es un servidor de modelos.
 * Se parte por `/v1/models`, que tienen todos, y según lo que diga se pregunta el resto.
 */
export async function reconocer(pide: Pide): Promise<Hallado | 'clave' | null> {
  const r = await pide('GET', '/v1/models')
  if (!r) return null
  if (r.estado === 401 || r.estado === 403) return 'clave'
  const data = lista(r.json?.data)
  const de = (x: string) => data.some((m) => m.owned_by === x)
  if (de('llamacpp')) {
    // con un solo modelo, la ficha general dice si sabe usar herramientas; con varios («router») no se sabe de cuál habla
    const props = data.length === 1 ? (await pide('GET', '/props'))?.json : null
    const sabe = props?.chat_template_caps?.supports_tool_calls ?? props?.chat_template_caps?.supports_tools
    return {
      tipo: 'llamacpp', deNube: 0,
      modelos: data.filter((m) => sano(m.id) && (m.architecture?.output_modalities?.includes?.('text') ?? true)).map((m) => visto(m.id, { contexto: numero(m.context_length, m.meta?.n_ctx, props?.default_generation_settings?.n_ctx), maximo: numero(m.meta?.n_ctx_train), herramientas: typeof sabe === 'boolean' ? sabe : null })),
    }
  }
  if (de('vllm')) return { tipo: 'vllm', deNube: 0, modelos: data.filter((m) => sano(m.id)).map((m) => visto(m.id, { contexto: numero(m.max_model_len) })) }
  // Jan junta en su lista los modelos de este computador y los de internet («remote»)
  if (data.length && data.every((m) => ['llama.cpp', 'mlx', 'remote'].includes(m.owned_by))) {
    const aqui = data.filter((m) => m.owned_by !== 'remote' && sano(m.id))
    // si uno de internet se llama igual, Jan lo manda afuera
    const afuera = new Set(data.filter((m) => m.owned_by === 'remote').map((m) => m.id))
    return { tipo: 'jan', deNube: afuera.size, modelos: aqui.filter((m) => !afuera.has(m.id)).map((m) => visto(m.id)) }
  }
  const lms = await pide('GET', '/api/v1/models')
  if (lms?.estado === 401 || lms?.estado === 403) return 'clave'
  if (lms?.estado === 200 && Array.isArray(lms.json?.models) && lista(lms.json.models).every((m) => 'key' in m && 'loaded_instances' in m)) return deLmStudio(lista(lms.json.models))
  const cap = await pide('GET', '/v1/models/capabilities')
  if (cap?.estado === 200 && Array.isArray(cap.json?.data)) {
    const sabe = (m: any, x: string) => Array.isArray(m.capabilities) && m.capabilities.includes(x)
    return { tipo: 'localai', deNube: 0, modelos: lista(cap.json.data).filter((m) => sano(m.id) && sabe(m, 'chat')).map((m) => visto(m.id, { contexto: numero(m.context_size), herramientas: sabe(m, 'tools') })) }
  }
  const tags = await pide('GET', '/api/tags')
  // sin ningún modelo, Ollama puede decir `null` en vez de una lista vacía
  if (tags?.estado === 200 && tags.json && 'models' in tags.json) return deOllama(pide, lista(tags.json.models))
  if (r.estado !== 200 || !Array.isArray(r.json?.data)) return null
  const deNube = data.filter((m) => m.owned_by === 'remote' || nombreDeNube(String(m.id))).length
  return { tipo: 'otro', deNube, modelos: data.filter((m) => sano(m.id) && m.owned_by !== 'remote' && !nombreDeNube(m.id) && !NO_CONVERSA.test(m.id)).map((m) => visto(m.id, { contexto: numero(m.max_model_len, m.context_length, m.context_window) })) }
}
