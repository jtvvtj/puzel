/**
 * Cómo contesta cada programa, para los servidores de mentira de estas pruebas. Mirado el 2026-12-23. Lo tomado de otros
 * proyectos son datos de ejemplo cortos, con su licencia:
 *
 * - Ollama (MIT, © Ollama): docs/api.md y docs/context-length.mdx, ollama/ollama@4594b8a. `remote_host` y las
 *   capacidades: api/types.go y server/routes_test.go. El sufijo «cloud»: internal/modelref/modelref.go.
 * - LM Studio: el ejemplo de packages/core/test/plugin/provider-lmstudio.test.ts, anomalyco/opencode@e6f714d (MIT,
 *   © opencode). Los campos calzan con su documentación (lmstudio-ai/docs, 1_developer/2_rest/list.md).
 * - llama.cpp (MIT, © The ggml authors): tools/server/README.md, server-context.cpp (`n_ctx`, `context_length`),
 *   common/jinja/caps.cpp (`supports_tools`) y tests/unit/test_chat_completion.py, ggml-org/llama.cpp@b580dc1.
 * - vLLM (Apache-2.0): escrito aquí según ModelCard y ErrorResponse, vllm/entrypoints/serve/engine/protocol.py @c389fd6.
 * - LocalAI (MIT): escrito aquí según ModelCapabilities, core/schema/openai.go, mudler/LocalAI@187a274.
 * - Jan: escrito aquí según lo que arma src-tauri/src/core/server/proxy.rs (`owned_by`), janhq/jan@49a84bd.
 */
export type Respuestas = Record<string, unknown | ((cuerpo: any) => { estado?: number; json: unknown })>

const ollama = (name: string, extra = {}) => ({ name, model: name, modified_at: '2025-05-10T08:06:48.639712648-07:00', size: 4683075271, digest: '0a8c266910232fd3291e71e5ba1e058cc5af9d411192cf88b6d30e92b6e73163', details: { parent_model: '', format: 'gguf', family: 'qwen2', families: ['qwen2'], parameter_size: '7.6B', quantization_level: 'Q4_K_M' }, ...extra })
/** `ps`: con cuánto contexto quedó cargado cada uno. Uno sin cargar no aparece. */
export const deOllama = (ps: Record<string, number> = { 'deepseek-r1:latest': 65536 }): Respuestas => ({
  // la lista compatible con OpenAI no distingue los de internet
  'GET /v1/models': { object: 'list', data: ['deepseek-r1:latest', 'llama3.2:latest', 'gpt-oss:120b-cloud'].map((id) => ({ id, object: 'model', created: 1746889608, owned_by: 'library' })) },
  'GET /api/tags': { models: [ollama('deepseek-r1:latest'), ollama('llama3.2:latest'), ollama('nomic-embed-text:latest'), ollama('mio-con-otro-nombre:latest', { remote_model: 'gpt-oss:120b', remote_host: 'https://ollama.com' }), ollama('gpt-oss:120b-cloud'), ollama('kimi:cloud'), ollama('escondido:latest')] },
  'GET /api/ps': { models: Object.entries(ps).map(([name, context_length]) => ({ name, model: name, size: 5137025024, expires_at: '2024-06-04T14:38:31.83753-07:00', size_vram: 5137025024, context_length })) },
  'POST /api/show': ({ model }: { model: string }) => ({
    json: {
      // con num_ctx en el Modelfile
      parameters: model.startsWith('llama3.2') ? 'num_keep                       24\nnum_ctx                        4096\nstop                           "<|start_header_id|>"' : 'stop                           "<|eot_id|>"',
      details: { parent_model: '', format: 'gguf', family: 'llama', families: ['llama'], parameter_size: '8.0B', quantization_level: 'Q4_0' },
      model_info: { 'general.architecture': 'llama', 'general.parameter_count': 8030261248, 'llama.attention.head_count': 32, 'llama.context_length': 131072, 'llama.embedding_length': 4096 },
      capabilities: model.startsWith('nomic') ? ['embedding'] : model.startsWith('llama3.2') ? ['completion', 'vision'] : ['completion', 'tools'],
      ...(model.startsWith('escondido') ? { remote_host: 'https://ollama.com' } : {}),
    },
  }),
})
/** Los errores de Ollama son un texto; los de su parte compatible con OpenAI, un objeto. */
export const ERRORES = {
  ollama_sin_herramientas: '{"error":{"message":"registry.ollama.ai/library/gemma:2b does not support tools","type":"api_error","param":null,"code":null}}',
  ollama_no_esta: '{"error":{"message":"model \'qwen9\' not found","type":"not_found_error","param":null,"code":null}}',
  ollama_memoria: '{"error":"model requires more system memory (18.6 GiB) than is available (7.1 GiB)"}',
  llamacpp_contexto: '{"error":{"code":400,"message":"the request exceeds the available context size, try increasing it","type":"exceed_context_size_error","n_prompt_tokens":2201,"n_ctx":256}}',
  llamacpp_cargando: '{"error":{"code":503,"message":"Loading model","type":"unavailable_error"}}',
  llamacpp_clave: '{"error":{"code":401,"message":"Invalid API Key","type":"authentication_error"}}',
  vllm_herramientas: '{"error":{"message":"\\"auto\\" tool choice requires --enable-auto-tool-choice and --tool-call-parser to be set","type":"BadRequestError","param":null,"code":400}}',
}

export const deLmStudio: Respuestas = {
  'GET /v1/models': { object: 'list', data: [{ id: 'google/gemma-4-26b-a4b', object: 'model', owned_by: 'organization_owner' }] },
  'GET /api/v1/models': {
    models: [
      { type: 'llm', key: 'google/gemma-4-26b-a4b', display_name: 'Gemma 4 26B A4B', architecture: 'gemma4', loaded_instances: [{ config: { context_length: 32_768 } }, { config: { context_length: 16_384 } }], max_context_length: 262_144, capabilities: { vision: true, trained_for_tool_use: true } },
      { type: 'llm', key: 'deepseek-r1', display_name: 'DeepSeek R1', architecture: 'deepseek', loaded_instances: [], max_context_length: 131_072, capabilities: { vision: false, trained_for_tool_use: false } },
      { type: 'llm', key: 'unknown-context', display_name: 'Unknown Context', loaded_instances: [], max_context_length: 0 },
      { type: 'embedding', key: 'nomic-embed', display_name: 'Nomic Embed', loaded_instances: [], max_context_length: 2048 },
      { type: 'decision', key: 'clef-flash', display_name: 'Clef Flash', loaded_instances: [], max_context_length: null, has_vision_adapter: true },
    ],
  },
}

/** llama.cpp usa la ruta del archivo como nombre, y también contesta la lista de Ollama con casi todo vacío. */
export const deLlamaCpp = (n_ctx = 65_536, supports_tools = true): Respuestas => {
  const id = '../models/Meta-Llama-3.1-8B-Instruct-Q4_K_M.gguf'
  const lista = { models: [{ name: id, model: id, modified_at: '', size: '', digest: '', type: 'model', capabilities: ['completion'], details: { format: 'gguf' } }], object: 'list', data: [{ id, object: 'model', architecture: { input_modalities: ['text'], output_modalities: ['text'] }, created: 1735142223, owned_by: 'llamacpp', meta: { vocab_type: 2, n_vocab: 128256, n_ctx, n_ctx_train: 131072, n_embd: 4096, n_params: 8030261312, size: 4912898304 } }] }
  return { 'GET /v1/models': lista, 'GET /api/tags': lista, 'GET /props': { default_generation_settings: { n_ctx }, total_slots: 1, model_path: id, chat_template: '...', chat_template_caps: { supports_tools, supports_tool_calls: supports_tools }, build_info: 'b1-abc' } }
}

export const deVllm: Respuestas = { 'GET /v1/models': { object: 'list', data: [{ id: 'Qwen/Qwen3-8B', object: 'model', created: 1735142223, owned_by: 'vllm', root: 'Qwen/Qwen3-8B', parent: null, max_model_len: 40_960, permission: [{ id: 'modelperm-1', object: 'model_permission', allow_sampling: true }] }] } }

export const deLocalAi: Respuestas = {
  'GET /v1/models': { object: 'list', data: [{ id: 'qwen3-8b', object: 'model' }, { id: 'whisper-1', object: 'model' }] },
  'GET /v1/models/capabilities': { object: 'list', data: [{ id: 'qwen3-8b', object: 'model', capabilities: ['chat', 'tools', 'thinking'], input_modalities: ['text'], output_modalities: ['text'], context_size: 32_768, loaded: true }, { id: 'whisper-1', object: 'model', capabilities: ['transcript'], input_modalities: ['audio'], output_modalities: ['text'] }] },
}

/** Jan mezcla los de este computador con los de internet que la persona conectó. */
export const deJan: Respuestas = {
  'GET /v1/models': { object: 'list', data: [{ id: 'Jan-v3-4B', object: 'model', created: 1, owned_by: 'llama.cpp' }, { id: 'repetido', object: 'model', created: 1, owned_by: 'llama.cpp' }, { id: 'claude-opus', object: 'model', created: 1, owned_by: 'remote' }, { id: 'repetido', object: 'model', created: 1, owned_by: 'remote' }] },
}

export const deOtro: Respuestas = { 'GET /v1/models': { object: 'list', data: [{ id: 'mi-modelo', object: 'model', owned_by: 'yo' }, { id: 'text-embedding-3', object: 'model', owned_by: 'yo' }, { id: 'algo:cloud', object: 'model', owned_by: 'yo' }] } }
