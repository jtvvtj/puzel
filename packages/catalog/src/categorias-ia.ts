/**
 * Categorías de IA y de dinero, decididas SIN IA y sin adivinar por la descripción:
 *  - por los paquetes que el repo declara (package.json, pyproject.toml, requirements.txt, go.mod, Cargo.toml),
 *  - por sus temas (topics) de GitHub,
 *  - por la lista de donde vino (marca cat:<id>) o por ser un proyecto conocido (semilla).
 * Lo que no queda claro va a «por-revisar» (se muestra como tal), no se mete a la fuerza.
 * Sin red ni disco: lo usan scripts/reclasificar.ts y las pruebas.
 */

import { categoriasPorTemas } from './categorias-temas'

// ───────────────────────── lectura de manifiestos (solo nombres de paquetes) ─────────────────────────

/** Nombre de paquete de Python normalizado (PEP 503): minúsculas y `_`/`.` → `-`. */
export const pyNombre = (s: string) => s.trim().toLowerCase().replace(/[-_.]+/g, '-')
const nombrePep508 = (linea: string): string | null => {
  const m = /^\s*([A-Za-z0-9][A-Za-z0-9._-]*)/.exec(linea)
  return m ? pyNombre(m[1]!) : null
}

/** requirements.txt: una dependencia por línea (sin -r, -e, comentarios ni URLs). */
export function depsDeRequirements(text: string): string[] {
  const out = new Set<string>()
  for (const raw of text.split('\n')) {
    const l = raw.replace(/\s#.*$/, '').trim()
    if (!l || l.startsWith('#') || l.startsWith('-')) continue
    const egg = /#egg=([A-Za-z0-9._-]+)/.exec(raw)
    if (/^(git\+|https?:|file:|\.)/.test(l)) {
      if (egg) out.add(pyNombre(egg[1]!))
      continue
    }
    const n = nombrePep508(l)
    if (n) out.add(n)
  }
  return [...out]
}

/**
 * pyproject.toml: solo las dependencias principales ([project] dependencies y [tool.poetry.dependencies]).
 * Los extras opcionales y los grupos de desarrollo NO cuentan (un framework que ofrece torch «si quieres» no es de ML).
 */
export function depsDePyproject(text: string): string[] {
  const out = new Set<string>()
  let tabla = ''
  let enArreglo = false
  const sumar = (s: string) => {
    for (const m of s.matchAll(/["']([^"']+)["']/g)) {
      const n = nombrePep508(m[1]!)
      if (n) out.add(n)
    }
  }
  for (const raw of text.split('\n')) {
    const l = raw.replace(/(^|\s)#.*$/, '').trim()
    if (!l) continue
    if (enArreglo) {
      sumar(l)
      if (l.includes(']')) enArreglo = false
      continue
    }
    const h = /^\[\[?([^\]]+)\]\]?$/.exec(l)
    if (h) {
      tabla = h[1]!.trim()
      continue
    }
    if (tabla === 'project' && /^dependencies\s*=/.test(l)) {
      const resto = l.slice(l.indexOf('=') + 1)
      sumar(resto)
      enArreglo = resto.includes('[') && !resto.includes(']')
      continue
    }
    if (tabla === 'tool.poetry.dependencies') {
      const k = /^["']?([A-Za-z0-9._-]+)["']?\s*=/.exec(l)
      if (k && k[1] !== 'python') out.add(pyNombre(k[1]!))
    }
  }
  return [...out]
}

/** setup.py: lo que esté en install_requires=[...] (solo cadenas literales). */
export function depsDeSetupPy(text: string): string[] {
  const m = /install_requires\s*=\s*\[([\s\S]*?)\]/.exec(text)
  if (!m) return []
  return [...new Set([...m[1]!.matchAll(/["']([^"']+)["']/g)].map((x) => nombrePep508(x[1]!)).filter((x): x is string => !!x))]
}

/** go.mod: rutas de módulos en require (directos e indirectos). */
export function depsDeGoMod(text: string): string[] {
  const out = new Set<string>()
  let bloque = false
  for (const raw of text.split('\n')) {
    const l = raw.replace(/\/\/.*$/, '').trim()
    if (/^require\s*\($/.test(l)) bloque = true
    else if (bloque && l === ')') bloque = false
    else if (bloque && l) out.add(l.split(/\s+/)[0]!.toLowerCase())
    else {
      const m = /^require\s+(\S+)\s+\S+/.exec(l)
      if (m) out.add(m[1]!.toLowerCase())
    }
  }
  return [...out]
}

/** Cargo.toml: claves de [dependencies] y [workspace.dependencies]. */
export function depsDeCargo(text: string): string[] {
  const out = new Set<string>()
  let tabla = ''
  for (const raw of text.split('\n')) {
    const l = raw.replace(/(^|\s)#.*$/, '').trim()
    const h = /^\[([^\]]+)\]$/.exec(l)
    if (h) {
      tabla = h[1]!.trim()
      const sub = /^(?:workspace\.)?dependencies\.([A-Za-z0-9_-]+)$/.exec(tabla)
      if (sub) out.add(sub[1]!.toLowerCase())
      continue
    }
    if (tabla === 'dependencies' || tabla === 'workspace.dependencies') {
      const k = /^([A-Za-z0-9_-]+)\s*=/.exec(l)
      if (k) out.add(k[1]!.toLowerCase())
    }
  }
  return [...out]
}

/** package.json: dependencies y peerDependencies (las de desarrollo no dicen qué hace la app). */
export function depsDePackageJson(text: string): string[] {
  try {
    const pkg = JSON.parse(text) as Record<string, unknown>
    const out = new Set<string>()
    for (const k of ['dependencies', 'peerDependencies']) {
      const v = pkg[k]
      if (v && typeof v === 'object') for (const n of Object.keys(v)) out.add(n.toLowerCase())
    }
    return [...out]
  } catch {
    return []
  }
}

/** Qué lector usar según el nombre del archivo (null: no es un manifiesto que leamos). */
export function lectorDe(ruta: string): ((t: string) => string[]) | null {
  const f = ruta.split('/').pop()!.toLowerCase()
  if (f === 'package.json') return depsDePackageJson
  if (f === 'pyproject.toml') return depsDePyproject
  if (f === 'requirements.txt') return depsDeRequirements
  if (f === 'setup.py') return depsDeSetupPy
  if (f === 'go.mod') return depsDeGoMod
  if (f === 'cargo.toml') return depsDeCargo
  return null
}
/** Manifiestos que se buscan en la raíz y en estas carpetas de primer nivel (monorepos con backend aparte). */
export const MANIFIESTOS = ['package.json', 'pyproject.toml', 'requirements.txt', 'setup.py', 'go.mod', 'Cargo.toml']
export const CARPETAS = ['backend', 'server', 'api', 'app', 'python', 'web', 'frontend', 'src-tauri', 'core']
/** Qué archivos pedir de un repo: los manifiestos de su raíz y los de sus carpetas backend/server/… */
export function archivosAPedir(rootFiles: readonly string[]): string[] {
  const raiz = MANIFIESTOS.filter((m) => rootFiles.includes(m))
  const dirs = CARPETAS.filter((d) => rootFiles.includes(d))
  return [...raiz, ...dirs.flatMap((d) => MANIFIESTOS.map((m) => `${d}/${m}`))]
}

// ───────────────────────── señales ─────────────────────────

export type Regla = (string | RegExp)[]
export const tiene = (xs: readonly string[], regla: Regla) => xs.filter((x) => regla.some((r) => (typeof r === 'string' ? r === x : r.test(x))))

/** Paquetes que solo usa quien hace agentes (actúan solos, en varios pasos, con herramientas). */
export const DEPS_AGENTES: Regla = [
  /^langgraph(-.*)?$/, '@langchain/langgraph', 'crewai', 'crewai-tools', /^autogen(-agentchat|-core|-ext)?$/, 'pyautogen', 'ag2', 'openai-agents', '@openai/agents',
  /^pydantic-ai(-slim)?$/, 'smolagents', 'claude-agent-sdk', 'claude-code-sdk', '@anthropic-ai/claude-agent-sdk', '@anthropic-ai/claude-code', '@mastra/core', 'agno', 'phidata',
  'letta', 'letta-client', 'camel-ai', 'semantic-kernel', 'browser-use', 'google-adk', 'strands-agents', '@voltagent/core', 'swarms', 'praisonaiagents', 'agents', '@inngest/agent-kit',
  'openhands-ai', 'openhands-sdk', 'beeai-framework', 'github.com/cloudwego/eino', '@openai/codex-sdk', 'llama-index-agent-openai',
]
/** Clientes de modelos de lenguaje: la app USA IA (chat, escritura, búsqueda), no la entrena ni es un agente. */
export const DEPS_LLM: Regla = [
  'openai', 'anthropic', '@anthropic-ai/sdk', 'ai', /^@ai-sdk\//, 'google-generativeai', 'google-genai', '@google/genai', '@google/generative-ai', 'ollama', 'groq', 'groq-sdk',
  'mistralai', '@mistralai/mistralai', 'cohere', 'cohere-ai', 'langchain', /^langchain-/, /^@langchain\//, 'llama-index', /^llama-index-/, 'llamaindex', 'litellm', '@openrouter/ai-sdk-provider',
  'github.com/sashabaranov/go-openai', 'github.com/openai/openai-go', 'github.com/anthropics/anthropic-sdk-go', 'github.com/tmc/langchaingo', 'github.com/ollama/ollama', 'async-openai', 'rig-core', 'ollama-rs',
  '@huggingface/inference', '@huggingface/transformers', '@xenova/transformers', 'dashscope', 'zhipuai', 'openai-edge', 'chatgpt', 'replicate',
]
/** Paquetes para entrenar, ajustar o correr modelos uno mismo. */
export const DEPS_ML: Regla = [
  'torch', 'tensorflow', /^tensorflow-(gpu|cpu)$/, 'keras', 'jax', 'flax', 'scikit-learn', 'sklearn', 'xgboost', 'lightgbm', 'catboost', 'diffusers', 'peft', 'trl', 'deepspeed', 'bitsandbytes',
  'vllm', 'llama-cpp-python', 'xformers', 'mlx', 'mlx-lm', 'faster-whisper', 'openai-whisper', 'tts', 'coqui-tts', 'ctranslate2', 'ultralytics', 'lightning', 'pytorch-lightning', 'timm',
  '@tensorflow/tfjs', '@tensorflow/tfjs-node', 'burn', 'candle-core', 'tch', 'gorgonia.org/gorgonia', 'unsloth', 'axolotl', 'onnxruntime-gpu', 'tensorrt',
]
/** Kits para servidores MCP (conectan herramientas a una IA). Cuentan si además el repo es un servidor MCP (nombre o tema). */
export const DEPS_MCP: Regla = ['@modelcontextprotocol/sdk', 'mcp', 'fastmcp', 'github.com/mark3labs/mcp-go', 'github.com/modelcontextprotocol/go-sdk', 'rmcp', 'github.com/metoro-io/mcp-golang']

const T_HERR: Regla = [/^mcp(-servers?)?$/, 'model-context-protocol', 'modelcontextprotocol', 'llmops', 'llm-observability', 'llm-evaluation', 'llm-eval', 'evals', 'evaluation-framework', 'vector-database', 'vectordb', 'vector-db', 'embeddings-database', 'prompt-engineering', 'prompt-management', 'llm-gateway', 'ai-gateway', 'guardrails', 'llm-security', 'mcp-tools', 'mcp-gateway', 'ai-observability', 'llm-monitoring', 'prompt-testing', 'llm-router', 'llm-proxy', 'openai-compatible', 'token-tracking', 'agent-observability']
/** Herramientas alrededor de los agentes que programan (memoria, habilidades, consolas, comandos): para quien construye con IA. */
const T_HERR_AGENTES: Regla = ['agent-memory', 'ai-memory', 'llm-memory', 'agent-skills', 'claude-skills', 'claude-code-skills', 'claude-code-plugin', 'claude-code-commands', 'agent-security', 'ai-security', 'context-engineering', 'context-management', 'llm-tools', 'claude-code', 'codex', 'cursor', 'cursor-rules', 'ai-prompts', 'prompt-library', 'prompts', 'subagents', 'agents-md', 'claude-md']
/** Fuertes: el repo ES un agente o un framework de agentes. Mandan incluso si además trae herramientas. */
const T_AGENTES: Regla = ['agent-framework', 'agents-framework', 'ai-agents-framework', 'ai-agent-framework', 'agentic-framework', 'multi-agent-system', 'multi-agent-systems', 'autonomous-agent', 'autonomous-agents', 'coding-agent', 'ai-coding-agent', 'autonomous-coding', 'autonomous-coding-agent', 'swe-agent', 'computer-use', 'computer-use-agent', 'browser-agent', 'agent-platform', 'llm-agent', 'llm-agents', 'voice-agents', 'voice-agent', 'desktop-agent', 'general-agent', 'agent-runtime']
/** Medios: casi siempre agentes, pero también los ponen herramientas para agentes (si hay temas de herramienta, gana la herramienta). */
const T_AGENTES_MEDIO: Regla = ['multi-agent', 'multi-agents', 'multiagent', 'coding-agents', 'agentic-workflow', 'agentic-workflows', 'agent-orchestration', 'autogpt', 'babyagi', 'crewai', 'langgraph', 'agent-sdk', 'agentic-coding', 'ai-agents-framework']
/** Débiles: muchos repos los ponen aunque solo tengan un chat. Solos no deciden. */
const T_AGENTES_DEBIL: Regla = ['ai-agents', 'ai-agent', 'agents', 'agent', 'agentic', 'agentic-ai', 'aiagent', 'aiagents']
/** Núcleo de correr/entrenar modelos: gana incluso si el repo usa un paquete de agentes de pasada. */
const T_ML_NUCLEO: Regla = ['llm-inference', 'inference', 'inference-engine', 'inference-server', 'model-serving', 'llm-serving', 'distributed-inference', 'fine-tuning', 'finetuning', 'llm-training', 'model-training', 'distributed-training', 'stable-diffusion', 'stable-diffusion-webui', 'comfyui', 'diffusion-models', 'gguf', 'llama-cpp', 'llamacpp', 'ggml', 'quantization']
const T_ML: Regla = ['deep-learning', 'pytorch', 'tensorflow', 'jax', 'neural-network', 'neural-networks', 'deep-neural-networks', 'text-to-image', 'image-generation', 'local-llm', 'local-llms', 'speech-recognition', 'text-to-speech', 'tts', 'asr', 'whisper', 'speech-to-text', 'voice-cloning', 'speech-synthesis', 'computer-vision', 'object-detection', 'reinforcement-learning', 'lora-training', 'video-generation', 'text-to-video', 'image-to-video', 'super-resolution', 'upscaling', 'mlops', 'scikit-learn', 'automl', 'gans', 'transformers', 'huggingface', 'onnx', 'yolo', ...T_ML_NUCLEO]
/** «machine-learning» o «artificial-intelligence» solos son adorno: no deciden. */
const T_ML_DEBIL: Regla = ['machine-learning', 'artificial-intelligence', 'ml']
const T_APPS: Regla = ['chatgpt', 'ai-chat', 'ai-chatbot', 'chatgpt-app', 'chatgpt-clone', 'ai-writing', 'writing-assistant', 'ai-search', 'llm-app', 'llm-apps', 'ollama-client', 'ollama-gui', 'rag', 'ai-companion', 'llm-ui', 'chatgpt-ui', 'ai-translator', 'ai-tutor', 'ai-summary', 'ai-image-generator', 'ai-video-generator', 'ai-music']
/** Débiles: cualquier repo de IA (o de herramientas para Claude o Copilot) los pone. Solos no deciden. */
const T_APPS_DEBIL: Regla = ['chatbot', 'chatbots', 'ai-assistant', 'chat-ui', 'chatgpt-api', 'openai', 'openai-api', 'gpt', 'gpt-4', 'gpt4', 'gpt-3', 'claude', 'gemini', 'ollama', 'deepseek', 'copilot', 'ai-tools', 'generative-ai', 'genai', 'llm', 'llms', 'large-language-models', 'ai', 'anthropic', 'qwen', 'grok', 'openrouter']

const SUB = {
  'ia-imagenes': { deps: ['diffusers', 'xformers', 'controlnet-aux', 'invisible-watermark', 'k-diffusion', 'open-clip-torch', 'realesrgan', 'basicsr', 'gfpgan'] as Regla, topics: ['stable-diffusion', 'stable-diffusion-webui', 'diffusion-models', 'text-to-image', 'image-generation', 'comfyui', 'video-generation', 'text-to-video', 'image-to-video', 'super-resolution', 'upscaling', 'controlnet', 'sdxl', 'img2img', 'txt2img', 'ai-art'] as Regla },
  'ia-voz': { deps: ['faster-whisper', 'openai-whisper', 'tts', 'coqui-tts', 'whisperx', 'piper-tts', 'pyannote-audio', 'sherpa-onnx', 'vosk', 'nemo-toolkit'] as Regla, topics: ['speech-recognition', 'text-to-speech', 'tts', 'asr', 'whisper', 'speech-to-text', 'voice-cloning', 'speech-synthesis', 'voice-conversion', 'stt', 'rvc'] as Regla },
  'ia-llm-local': { deps: ['vllm', 'llama-cpp-python', 'mlx-lm', 'exllamav2', 'auto-gptq', 'autoawq', 'sglang'] as Regla, topics: ['llm-inference', 'inference-engine', 'llm-serving', 'model-serving', 'inference-server', 'llama-cpp', 'llamacpp', 'gguf', 'ggml', 'local-llm', 'local-llms', 'ollama', 'localai', 'self-hosted-ai', 'llama', 'llama2', 'llama3', 'offline-llm', 'local-ai', 'quantization'] as Regla },
  'ia-entrenar': { deps: ['peft', 'trl', 'unsloth', 'axolotl'] as Regla, topics: ['fine-tuning', 'finetuning', 'llm-training', 'lora-training', 'model-training', 'distributed-training', 'rlhf', 'dpo', 'peft', 'qlora', 'llm-finetuning', 'sft'] as Regla },
} as const
export type SubIA = keyof typeof SUB
export const SUBS_IA = Object.keys(SUB) as SubIA[]

export const CATS_IA = ['apps-con-ia', 'agentes', 'aprendizaje-automatico', 'herramientas-ia'] as const
export type CatIA = (typeof CATS_IA)[number]
export const CATS_DINERO = ['erp', 'finanzas-personales'] as const
export type CatDinero = (typeof CATS_DINERO)[number]
export const POR_REVISAR = 'por-revisar'
/** Las que decide este archivo (y nadie más): se quitan y se vuelven a poner en cada corrida. */
export const IDS_DECIDIDOS: string[] = [...CATS_IA, ...SUBS_IA, ...CATS_DINERO, POR_REVISAR]

export interface Senales {
  /** owner/repo */
  repo: string
  /** paquetes declarados (null: no se pudieron leer) */
  deps: string[] | null
  topics: string[]
  /** etiquetas de descubrimiento: cat:<id> (lista de origen) y etiquetas de awesome-selfhosted */
  tags?: string[]
  /** proyectos conocidos (semillas) de cada categoría: id → owner/repo en minúsculas */
  semillas?: Record<string, string[]>
}
export interface Decision<C extends string> {
  cat: C | typeof POR_REVISAR | null
  /** por qué (para revisar a mano) */
  motivo: string
}

const esSemilla = (s: Senales, id: string) => !!s.semillas?.[id]?.includes(s.repo.toLowerCase())
const deLista = (s: Senales, id: string) => !!s.tags?.includes(`cat:${id}`)

/** ¿Tiene algo que ver con IA? (para elegir a quién leerle los paquetes) */
export function pareceIA(s: Pick<Senales, 'topics' | 'deps' | 'tags'>): boolean {
  return tiene(s.topics, [...T_HERR, ...T_HERR_AGENTES, ...T_AGENTES, ...T_AGENTES_MEDIO, ...T_AGENTES_DEBIL, ...T_ML, ...T_ML_DEBIL, ...T_APPS, ...T_APPS_DEBIL]).length > 0 || tiene(s.deps ?? [], [...DEPS_AGENTES, ...DEPS_LLM, ...DEPS_ML]).length > 0 || CATS_IA.some((c) => s.tags?.includes(`cat:${c}`))
}

/**
 * La categoría de IA de un repo (una sola), en este orden:
 *  1) proyecto conocido de una categoría;
 *  2) núcleo de correr o entrenar modelos (inferencia, ajuste, Stable Diffusion…) → aprendizaje automático;
 *  3) tema fuerte de agente, o paquete de agentes → agentes;
 *  4) servidor MCP (kit MCP o tema, y el repo ES eso: se llama MCP o no es además otra clase de app) → herramientas;
 *     temas de evaluación, observabilidad, pasarelas, bases vectoriales, o de herramientas para agentes que programan;
 *  5) tema medio de agentes → agentes;
 *  6) paquete de aprendizaje automático, o tema (si no usa solo un cliente de modelos en la nube) → aprendizaje automático;
 *  7) cliente de modelos de lenguaje o tema claro (chat con IA, asistente de escritura…) → apps con IA;
 *  8) solo señales débiles o vino de una lista de agentes → por revisar.
 */
export function clasificarIA(s: Senales): Decision<CatIA> {
  for (const c of CATS_IA) if (esSemilla(s, c)) return { cat: c, motivo: 'proyecto conocido' }
  const deps = s.deps ?? []
  const t = s.topics
  const name = s.repo.split('/')[1]!.toLowerCase()
  const dA = tiene(deps, DEPS_AGENTES)
  const dL = tiene(deps, DEPS_LLM)
  const dM = tiene(deps, DEPS_ML)
  const dMcp = tiene(deps, DEPS_MCP)
  const tH = tiene(t, T_HERR)
  const tHa = tiene(t, T_HERR_AGENTES)
  const tA = tiene(t, T_AGENTES)
  const tAm = tiene(t, T_AGENTES_MEDIO)
  const tAd = tiene(t, T_AGENTES_DEBIL)
  const tMn = tiene(t, T_ML_NUCLEO)
  const tM = tiene(t, T_ML)
  const tMd = tiene(t, T_ML_DEBIL)
  const tP = tiene(t, T_APPS)
  const tPd = tiene(t, T_APPS_DEBIL)
  // un proyecto conocido de otra categoría (gitleaks en seguridad) no pasa a IA solo por sus temas
  const semillaOtra = Object.entries(s.semillas ?? {}).some(([c, l]) => !(CATS_IA as readonly string[]).includes(c) && l.includes(s.repo.toLowerCase()))
  if (semillaOtra && !dA.length && !dM.length && !dL.length) return { cat: null, motivo: 'proyecto conocido de otra categoría' }
  const m = (xs: [string, string[]][]) => xs.filter(([, v]) => v.length).map(([k, v]) => `${k}: ${v.join(', ')}`).join('; ')
  if (tMn.length && !tA.length) return { cat: 'aprendizaje-automatico', motivo: m([['temas', tMn]]) }
  // un paquete de agentes dentro de otra clase de app (un CRM, una tienda) sin ningún tema de agentes: es una app con IA
  if (dA.length && !tA.length && !tAm.length && !tAd.length && categoriasPorTemas(t).length) return { cat: 'apps-con-ia', motivo: m([['paquetes', dA]]) + ' dentro de otra app' }
  if (tA.length || dA.length) return { cat: 'agentes', motivo: m([['temas', tA], ['paquetes', dA]]) }
  // un servidor MCP: se llama así, o lo dice y no es además otra clase de app (una app con «MCP» de regalo no cuenta)
  const nombreMcp = /(^|[-_.])mcp([-_.]|$)/.test(name) || /^mcp|mcp$/.test(name)
  const temaMcp = t.some((x) => /^mcp-servers?$/.test(x))
  if ((dMcp.length || tH.length || temaMcp) && (nombreMcp || (temaMcp && !categoriasPorTemas(t).length))) return { cat: 'herramientas-ia', motivo: `servidor MCP (${[...dMcp, ...tH].join(', ') || name})` }
  const tHnoMcp = tH.filter((x) => !/^mcp|model-?context/.test(x))
  if (tHnoMcp.length || tHa.length) return { cat: 'herramientas-ia', motivo: m([['temas', [...tHnoMcp, ...tHa]]]) }
  if (tAm.length) return { cat: 'agentes', motivo: m([['temas', tAm]]) }
  if (dM.length) return { cat: 'aprendizaje-automatico', motivo: m([['paquetes', dM], ['temas', tM]]) }
  // tema de modelos pero solo usa un cliente de la nube (Sora, voz de un proveedor): es una app con IA
  if (tM.length) return dL.length ? { cat: 'apps-con-ia', motivo: m([['paquetes', dL], ['temas', tM]]) } : { cat: 'aprendizaje-automatico', motivo: m([['temas', tM]]) }
  if (deLista(s, 'aprendizaje-automatico')) return { cat: 'aprendizaje-automatico', motivo: 'lista de IA en tu computador' }
  if (deLista(s, 'herramientas-ia')) return { cat: 'herramientas-ia', motivo: 'lista de servidores MCP' }
  if (tAd.length && deLista(s, 'agentes')) return { cat: 'agentes', motivo: `temas: ${tAd.join(', ')} + lista de agentes` }
  if ((dL.length && !tAd.length) || tP.length) return { cat: 'apps-con-ia', motivo: m([['paquetes', dL], ['temas', tP]]) }
  if (tAd.length || tPd.length || tMd.length || dL.length || deLista(s, 'agentes') || deLista(s, 'apps-con-ia')) return { cat: POR_REVISAR, motivo: `solo señales débiles: ${[...tAd, ...tPd, ...tMd, ...dL].join(', ') || 'lista de origen'}` }
  return { cat: null, motivo: 'sin señales de IA' }
}

/** Subcategorías de aprendizaje automático (puede tener varias o ninguna). */
export function subcategoriasIA(s: Pick<Senales, 'deps' | 'topics' | 'tags'>): SubIA[] {
  const deps = s.deps ?? []
  return SUBS_IA.filter((k) => tiene(deps, SUB[k].deps).length || tiene(s.topics, SUB[k].topics).length || s.tags?.includes(`cat:${k}`))
}

/** Lo que piden para usarlos: tarjeta gráfica y modelos de varios GB que el programa baja al usarlo (el repo pesa poco). */
export type Necesita = 'tarjeta-grafica' | 'modelos-grandes'
export const necesitaDe = (cats: readonly string[]): Necesita[] => (cats.some((x) => SUBS_IA.includes(x as SubIA)) ? ['tarjeta-grafica', 'modelos-grandes'] : [])

// ───────────────────────── empresa (ERP) o finanzas personales ─────────────────────────

const T_ERP: Regla = ['erp', 'erp-system', 'erp-software', 'erpnext', 'odoo', 'invoicing', 'invoice', 'invoices', 'invoice-generator', 'invoice-management', 'inventory', 'inventory-management', 'inventory-management-system', 'inventory-system', 'warehouse-management', 'warehouse-management-system', 'wms', 'pos', 'point-of-sale', 'pos-system', 'hrm', 'hrms', 'payroll', 'procurement', 'purchase-orders', 'supply-chain', 'manufacturing', 'mrp', 'billing-system', 'accounting-software', 'small-business', 'business-management', 'quotation', 'stock-management', 'human-resources']
const T_CONTA: Regla = ['accounting', 'bookkeeping', 'double-entry', 'double-entry-accounting', 'ledger', 'finance', 'financial']
const T_PERSONAL: Regla = ['personal-finance', 'personal-finances', 'budgeting', 'budget', 'budget-app', 'budget-tracker', 'budget-manager', 'expense-tracker', 'expense-manager', 'expenses', 'expense-tracking', 'money-manager', 'money-management', 'finance-tracker', 'finance-manager', 'personal-finance-manager', 'net-worth', 'envelope-budgeting', 'ynab', 'portfolio-tracker', 'investment-tracker', 'wealth-management', 'plain-text-accounting', 'beancount', 'ledger-cli', 'hledger', 'zero-based-budgeting', 'family-budget', 'personal-finance-app', 'savings', 'spending-tracker']
const TAG_ERP = /resource planning|human resources/i
/** Solas no alcanzan: también las usan inventarios de un laboratorio en casa, impresoras 3D o despensas. */
const T_ERP_DEBIL: Regla = ['inventory', 'inventory-management', 'inventory-system', 'inventory-management-system', 'inventory-tracking', 'stock-management', 'manufacturing', 'small-business', 'mrp', 'supply-chain']
const TAG_ERP_DEBIL = /inventory management|manufacturing/i
const TAG_DINERO = /money, budgeting/i

/** ¿Tiene algo que ver con dinero o empresa? */
export function pareceDinero(s: Pick<Senales, 'topics' | 'tags'>): boolean {
  return tiene(s.topics, [...T_ERP, ...T_PERSONAL, ...T_CONTA]).length > 0 || !!s.tags?.some((x) => TAG_ERP.test(x) || TAG_ERP_DEBIL.test(x) || TAG_DINERO.test(x) || x === 'cat:erp' || x === 'cat:finanzas-personales')
}

/** Empresa entera (inventario, compras, facturas, contabilidad) o finanzas de una persona o una casa. */
export function clasificarDinero(s: Senales): Decision<CatDinero> {
  for (const c of CATS_DINERO) if (esSemilla(s, c)) return { cat: c, motivo: 'proyecto conocido' }
  const e = tiene(s.topics, T_ERP).filter((x) => !T_ERP_DEBIL.includes(x))
  const ed = tiene(s.topics, T_ERP_DEBIL)
  const p = tiene(s.topics, T_PERSONAL)
  const k = tiene(s.topics, T_CONTA)
  const tagErp = !!s.tags?.some((x) => TAG_ERP.test(x))
  // solo inventario o fabricación: con la lista de ERP o con contabilidad cuenta; si no, queda por revisar
  if (!e.length && !tagErp && !p.length && (ed.length || s.tags?.some((x) => TAG_ERP_DEBIL.test(x)))) return deLista(s, 'erp') || k.length ? { cat: 'erp', motivo: `temas: ${[...ed, ...k].join(', ')}` } : { cat: POR_REVISAR, motivo: `solo inventario o fabricación: ${ed.join(', ') || 'etiqueta'}` }
  if (p.length && !e.length && !tagErp) return { cat: 'finanzas-personales', motivo: `temas: ${p.join(', ')}` }
  if ((e.length || tagErp) && !p.length) return { cat: 'erp', motivo: e.length ? `temas: ${e.join(', ')}` : 'etiqueta de awesome-selfhosted' }
  if (p.length) return { cat: POR_REVISAR, motivo: `temas de empresa y de casa: ${[...e, ...p].join(', ')}` }
  if (k.length || s.tags?.some((x) => TAG_DINERO.test(x)) || deLista(s, 'erp') || deLista(s, 'finanzas-personales')) return { cat: POR_REVISAR, motivo: k.length ? `contabilidad sin decir para quién: ${k.join(', ')}` : 'lista de dinero sin temas' }
  return { cat: null, motivo: 'sin señales' }
}

/** Todas las categorías decididas aquí para un repo, para reemplazar las anteriores de este tipo. */
export function categoriasDecididas(s: Senales): { cats: string[]; necesita: Necesita[]; motivos: Record<string, string> } {
  const cats: string[] = []
  const motivos: Record<string, string> = {}
  const ia = clasificarIA(s)
  if (ia.cat) {
    cats.push(ia.cat)
    motivos.ia = ia.motivo
  }
  if (ia.cat === 'aprendizaje-automatico') cats.push(...subcategoriasIA(s))
  const d = clasificarDinero(s)
  if (d.cat) {
    if (!cats.includes(d.cat)) cats.push(d.cat)
    motivos.dinero = d.motivo
  }
  return { cats, necesita: necesitaDe(cats), motivos }
}
