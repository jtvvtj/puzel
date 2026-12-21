/**
 * Segunda pasada de categorías: el README de cada repo (título, primeros párrafos y encabezados), nunca la descripción.
 * Para las categorías que con temas y paquetes no llegaban a 85 % de acierto, el README confirma («si»), descarta («no»)
 * o deja la duda («duda» → «por-revisar»). Reglas explícitas, sin IA. Sin red ni disco: lo usan scripts y pruebas.
 */

export interface Resumen {
  /** título (primer encabezado o primera línea con texto) */
  t: string
  /** primeros párrafos de texto corrido (sin insignias, menús ni enlaces) */
  p: string
  /** encabezados */
  h: string
}

const limpiar = (s: string) =>
  s
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/&[#\w]+;/g, ' ')
    .replace(/[`*_>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Del README completo saca lo que importa, y solo eso se guarda. */
export function resumirReadme(md: string): Resumen {
  const lineas = md.replace(/\r/g, '').split('\n')
  const heads: string[] = []
  const parrafos: string[] = []
  let titulo = ''
  let enCodigo = false
  let actual: string[] = []
  const cerrar = () => {
    const x = limpiar(actual.join(' '))
    actual = []
    // un párrafo de verdad: con varias palabras, no un menú de enlaces («Docs · Demo · Discord»)
    if (x.split(' ').length >= 6 && !/^([\w .-]+ ?[·|•] ?){2,}/.test(x)) parrafos.push(x)
  }
  for (const raw of lineas) {
    if (/^\s*(```|~~~)/.test(raw)) {
      enCodigo = !enCodigo
      cerrar()
      continue
    }
    if (enCodigo) continue
    const h = /^\s*(#{1,6})\s+(.*)$/.exec(raw)
    if (h) {
      cerrar()
      const x = limpiar(h[2]!)
      if (x) {
        if (!titulo) titulo = x
        heads.push(x)
      }
      continue
    }
    if (/^\s*(=+|-+)\s*$/.test(raw)) {
      // encabezado subrayado: la línea anterior era el título
      const prev = actual.pop()
      cerrar()
      if (prev) {
        const x = limpiar(prev)
        if (!titulo) titulo = x
        heads.push(x)
      }
      continue
    }
    if (!raw.trim()) {
      cerrar()
      continue
    }
    if (/^\s*(\||[-*+]\s|\d+\.\s)/.test(raw) && parrafos.length >= 2) continue
    actual.push(raw)
    if (!titulo && limpiar(raw).split(' ').length <= 8 && limpiar(raw)) titulo = limpiar(raw)
  }
  cerrar()
  return { t: titulo.slice(0, 200), p: parrafos.slice(0, 3).join(' ').slice(0, 1200), h: heads.slice(0, 40).join(' | ').slice(0, 1500) }
}

export type Veredicto = 'si' | 'no' | 'duda'
type Regla = { si: RegExp; no?: RegExp; /** con esto basta aunque no diga «si» */ fuerte?: RegExp; /** el comienzo del README tiene que decirlo (si no, queda la duda) */ inicio?: RegExp }

/** Extensiones o herramientas para agentes que programan: no son el agente ni una app con IA. */
const PARA_AGENTES = /\b(for|in|inside|with|to) (claude code|cursor|codex|windsurf|opencode|copilot|your (ai |coding )?agents?|ai (coding )?agents?|coding agents?|llms?)\b|\b(claude code|codex|cursor) (plugin|skills?|extension|commands?|hooks?|subagents?)\b|\bagent skills?\b|\bmcp server\b|\bmodel context protocol\b|\bdesktop pet\b|\bsession (manager|hub|layer)\b|\b(monitor|manage|orchestrate|launch|run|control) (your |multiple |parallel )?(claude code|codex|cli|coding)? ?(agents?|sessions)\b/i
const LISTA = /\b(awesome[- ]list|a curated list|curated list|curated collection|collection of (links|resources|tools))\b/i

export const REGLAS_README: Record<string, Regla> = {
  agentes: {
    inicio: /\b(agents?|agentic|multi-agent|ai (co)?workers?|teammates?)\b|智能体/i,
    // habla de agentes Y de que hacen el trabajo (tareas, acciones, comandos, flujos) o es el armazón para hacerlos
    si: /(?=[\s\S]*(\bagents?\b|\bagentic\b|智能体|\bagent\b))[\s\S]*\b(tasks?|work|does|runs?|executes?|plans?|actions?|automat\w+|reads? files|runs? commands|writes? code|controls?|operat\w+|decisions?|workflows?|harness|runtime|framework|sdk|platform|swarm|team|colon(y|ies)|delegat\w+|autonom\w+|tools?|PRs?|pull requests?|trade|browser)\b/i,
    no: /\b(desktop (gui|shell|control console)|gui for|control console|shell for|test (and run )?(your )?(phone |voice )?agents|curated list|awesome)\b|\b(client for|android client|ios client|mobile client|desktop client|web client|frontend for|front-?end for|trajectory view|timeline|keeps your session|inference|tool output|context (engine|layer|plane)|htop|terminal operations panel|watches|vnc|rdp)\b|\b(gui|workbench|desktop (app|home)|visual\w*|dashboard|monitor\w*|visibility|tracing|observability|memory|skills?|plugin|extension|mcp server|session (manager|hub|layer)|wrapper|remote control|security|sandbox(es)?)\b[^.]{0,50}\b(for|of|to) (the |your |any |multiple |parallel )?(claude code|codex|cursor|coding agents?|cli agents?|ai agents?|agents?|llms?)\b|\b(starter|template|boilerplate|landing zone|dotfiles|fresh mac)\b|\bmcp\b|\bfor (your |the |any )?(ai |coding |cli |local )*agents?\b|\b(monitor\w*|watch\w*|track\w*|manag\w*)\b[^.]{0,30}\b(claude code|codex|coding agents?)\b|\b(vnc|rdp|edr)\b|\b(ui for|web ui|interface for|system of record|context engine|agentic cms|session(s)? (on|from) your phone)\b|\b(for your (ai )?agents|city (for|full of)|online judge|cloud box|stock monitoring|drive them from|run (the )?(ai coding cli|claude code, codex))\b|\b(control room|docker (image|runtime|environment)|voice interface for|note-taking|ai studio|all-in-one|in one app)\b|\bagent skills?\b|(?=[\s\S]*\b(coding agents?|ai agents?|claude code|codex|cursor|ai assistants?)\b)[\s\S]*\b(add-?on|proxy|gateway|layer|workspace|hub|console|live view|search (gateway|engine)|privacy)\b/i,
    fuerte: /\b(agent framework|agentic framework|multi-agent (framework|system|platform)|autonomous (ai )?agents?|ai agent (framework|platform|runtime)|agent runtime|platform for (ai )?agents)\b/i,
  },
  'apps-con-ia': {
    inicio: /\b(ai|a\.i\.|llms?|gpt|chatgpt|openai|claude|gemini|ollama|deepseek|qwen|language models?|artificial intelligence|generative|rag|smart|intelligent)\b|人工智能|大模型|智能/i,
    si: /\b(ai|a\.i\.|llms?|gpt|chatgpt|openai|claude|gemini|ollama|deepseek|qwen|language models?|artificial intelligence|machine learning|generative|ai-powered|powered by ai)\b|人工智能|大模型/i,
    no: new RegExp(`\\b(sdk|library|librar(y|ies) for|bindings|api client|components?|ui (kit|blocks?|library)|blocks for|shadcn|converts? .{0,40}(markdown|text)|ai-ready|for (ai|llm) (apps|applications|workflows|pipelines)|boilerplate|scaffold\\w*|framework|toolkit|cli tool|developers? can|npm package|pip install|expo modules?|react native (module|library)|discovery and tracking site|mod manager|agents? (that|which) (write|build|run|deploy)|security audit|penetration|discontinued)\\b|${PARA_AGENTES.source}|\\b(api (gateway|proxy|relay)|proxy for|openai-compatible (api|proxy|gateway)|claude skills?|skills? (for|that)|folder (structure|layout)|protocol that lets|agentic ai software engineer|autonomous agent|template|memory framework|components? for ai|evaluat\\w+|price comparison|managing claude code|build agents|ingestion service|starter|toolset|infrastructure layer|prepare code|for ai workflows|agent that runs|agent ide|比价平台|gateway|reverse-engineered|visibility (tracking|optimization)|crawler analytics|framework for|one console for|coding agents?|autonomous agents|比价)\\b`, 'i'),
  },
  'aprendizaje-automatico': {
    si: /\b(models?|inference|training|train|fine-?tun\w*|diffusion|neural|deep learning|machine learning|pytorch|tensorflow|jax|onnx|speech|text-to-speech|tts|asr|whisper|transcri\w+|voice|llms?|gguf|quantiz\w*|cuda|gpu|computer vision|object detection|image generation|video generation|upscal\w+|stable diffusion|comfyui)\b/i,
    no: new RegExp(`${LISTA.source}|\\b(voice agents?|chat interface|voice assistant|scientific data)\\b`, 'i'),
  },
  'ia-llm-local': {
    si: /(?=[\s\S]*\b(llms?|language models?|gguf|llama|qwen|mistral|deepseek|gemma|chatgpt-style|text generation|open (ai )?models|open-weight)\b)[\s\S]*\b(local(ly)?|offline|on[- ]device|on your (own )?(machine|computer|device|gpu|pc|mac|hardware|laptop)|self-hosted|private|inference|serving|llama\.cpp|gguf|ollama|vllm|runtime|launcher)\b/i,
    no: new RegExp(`${LISTA.source}|\\b(trading|subtitles?|watermark|router|tuning guide|decisions, not theory)\\b`, 'i'),
  },
  'ia-entrenar': {
    si: /\b(train(ing|s)?|fine-?tun\w*|lora training|post-training|pre-?training|rlhf|sft|dpo|grpo|datasets? (generation|creation|for training))\b/i,
    no: LISTA,
  },
  'herramientas-ia': {
    si: /\b(mcp|model context protocol|agent memory|memory (layer |server |system )?for (ai )?agents|(agent |ai )?skills? (manager|for|that)|agent skills|for (ai |coding |cli )?agents|for (claude code|codex|cursor)|session (manager|center|hub)|observability|tracing|evals?|evaluation|llm (gateway|proxy|router|ops)|llmops|ai gateway|vector (database|search|store)|embeddings|prompts? (library|management|collection|cookbook)|guardrails|sandbox for|debugging tool for|leaderboard for ai|execution layer for|search (api|engine) for (ai )?agents|claude code (commands|plugin|skills))\b/i,
    no: new RegExp(`${LISTA.source}|\\b(issue tracker|project management|docs, databases|kubernetes management|firmware|desktop app that|professional studio|blueprint|boilerplate|platform for subagents|agent teams|teammates|ship(s)? software with|side panel for chatting|chatting with)\\b`, 'i'),
  },
  erp: {
    si: /(?=[\s\S]*(\berp\b|enterprise resource planning|ERP|进销存))[\s\S]*\b(inventory|stock|warehouse|purchas\w*|procurement|suppliers?|accounting|bookkeeping|invoic\w*|sales|manufactur\w*|production|hr|payroll|pos|point of sale|crm|e-?commerce|orders?|business)\b|库存|采购|财务|进销存|收银|电商/i,
    no: /\b(mcp|connector for|plugin for|homelab|pantry|groceries|household|3d print\w*|klipper|electronic components|cryptocurrency|crypto payments?|data pipeline|customer data|offer any web application|foundation framework|agent platform|low code web framework|ai-native infrastructure|docker images|blueprint)\b/i,
  },
  analytics: {
    si: /\b(analytics|monitor(s|ing)?|metrics|statistics|stats|observability|uptime|status page|logs? (analy\w+|search|viewer|management)|telemetry|dashboards?)\b/i,
    no: /\b(blog|theme|portfolio|billing engine|pricing|onboarding|ssh client|sleep management|agent systems?|deploys, files|personal library|expir\w+|bot template|server operations panel|deploys your apps|claude code and codex sessions)\b/i,
  },
  saas: {
    si: /(?=[\s\S]*\b(saas|software[- ]as[- ]a[- ]service|multi-?tenan\w+)\b)[\s\S]*\b(starter|boilerplate|template|kit|framework|platform|application|apps?|foundation|library|backend)\b/i,
    no: /\b(landing page|design system|component|widget|gateway|key manager|awesome|iaas|ui kit|icons?|generator for (images|influencers))\b/i,
  },
  forms: {
    fuerte: /\b(form builder|forms? platform|surveys?|polls?|questionnaires?|feedback (portal|tool|platform|widget)|typeform|google forms)\b/i,
    si: /\b(forms?|form builder|surveys?|polls?|questionnaires?|feedback|typeform|google forms|quiz(zes)?|voting|audience (response|interaction))\b/i,
    no: /\b(admin panel|framework for building (business|enterprise)|pdf|html to pdf|tournament|event (schedule|platform)|retrospective|membership management|starter|template|cms|theme|boilerplate)\b/i,
  },
  'blog-cms': {
    si: /\b(blog(ging)?|cms|content management|publishing (platform|system)|static site generator|headless cms|website builder|personal website|theme for (hugo|jekyll|hexo|astro|ghost|halo)|(hugo|jekyll|hexo|astro|ghost) theme|newsletter|wiki)\b|博客/i,
    no: new RegExp(`${LISTA.source}|\\blist of awesome\\b|\\b(sdk|client library|api client|(js|typescript|python|go|php) (sdk|client)|plugin (for|boilerplate)|integration for|documentation for|official documentation|bait|scam|android app|resume|api creation|starter template|启动模板|orchestration layer)\\b`, 'i'),
  },
  crm: {
    si: /\b(crm|customer relationship|contacts?|leads?|sales pipeline|deals?|customers?|clients?|helpdesk|help desk|customer support|ticketing)\b/i,
    no: new RegExp(`${LISTA.source}|\\b(mcp server|connector|sdk|error tracking|crash reporting|accounting software|internal tools?|admin panels?|docker images|admin based|crud generation|orchestration platform|foundation framework)\\b|智能制造`, 'i'),
  },
  'crm-erp': {
    si: /\b(crm|erp|customer relationship|helpdesk|help desk|customer (support|service)|ticketing|hr|hris|payroll|human resources|inventory|warehouse|point of sale|pos|invoic\w+|accounting|business management|attendance|rental)\b/i,
    no: new RegExp(`\\b(household|groceries|filament|everything you own|agent orchestration|intelligence agent|e-commerce platform|foundation framework|home inventory)\\b|\\b(ticket reservation|event (attendance|tickets?|ticketing)|tickets? for events|conference|scripts? (templates?|library)|话术|templates? library|personal (data|management)|docker images|blueprint|蓝图)\\b|${LISTA.source}|\\b(mcp server|connector for|job (search|seekers|hunt)|career|chatbot that answers|pantry|personal bookkeeping|electronic components|event management)\\b`, 'i'),
  },
  design: {
    si: /\b(design(ers?)?|draw(ing)?|diagrams?|whiteboard|canvas|figma|paint|wireframe|prototyp\w+|graphics?|illustrations?|ui kit|design system|fonts?|icons?|vector|svg|mockups?|image editor|pixel art editor|erd|schema design)\b/i,
    no: /\b(game|shooter|pictionary|blockchain|ci\/cd|agents? (collaborat|team)|community platform|notes?|knowledge|agent skills|for claude code|model context)\b/i,
  },
  devtools: {
    si: /\b(developers?|devs|programm\w+|code|coding|api|apis|git|terminal|cli|command[- ]line|debug\w*|deploy\w*|ci\/cd|database|sql|ide|editor|sdk|runtime|compiler|bundler|package manager|devops|testing|tests|http|repository|repositories|kubernetes|docker|containers?)\b/i,
    no: /\b(writing assistant|grammar|homebrew apps for everyone|website builder|as a drive|drive in finder|sales tax|agent harness)\b/i,
  },
  docs: {
    si: /\b(notes?|note-taking|wiki|knowledge (base|management)|documentation|docs|markdown (editor|workspace|notebook)|notebook|document management|pkm|second brain|digital garden|outliner|notion alternative|obsidian)\b|笔记/i,
    no: new RegExp(`${LISTA.source}|\\b(memory for (ai )?agents|agent memory|tournament|ebook (library|reader)|bookmark|plugin for vitepress|pwa for|code generator|helpdesk|customer support|project management|piano|midi|telegram ai assistant)\\b`, 'i'),
  },
  ecommerce: {
    si: /\b(e-?commerce|online (shop|store)|storefront|shop(ping)? cart|checkout|sell (products|online|digital)|marketplace|shopify|woocommerce|magento|orders?|products?|food (delivery|ordering)|merchants?|retail)\b|电商/i,
    no: new RegExp(`${LISTA.source}|\\b(travel agency|flights|hotels)\\b`, 'i'),
  },
  iot: {
    fuerte: /\b(home assistant (integration|add-?on|app|component)|hacs|home automation|smart home|zigbee|z-wave|mqtt (broker|platform)|esphome|tasmota|homebridge|homekit|firmware for|iot (platform|device)|nvr|frigate|meshtastic|control (your )?(lights|devices|switches))\b/i,
    si: /\b(home assistant|homeassistant|home automation|smart home|iot|internet of things|mqtt|zigbee|z-wave|esp32|esp8266|arduino|raspberry pi|sensors?|firmware|cameras?|nvr|cctv|bluetooth|ble|homebridge|homekit|meshtastic|mesh|gpio|smart (plugs?|lights?|devices?|scales?)|thermostat|climate)\b/i,
    no: /\b(homelab|home server|proxmox|server (dashboard|monitor\w*)|infrastructure (visuali[sz]ation|map)|network (scanner|discovery|topology)|data viewer|time-series database|family calendar|digital calendar|business|enterprise|voice assistant beyond|ssh|vnc|docker)\b|\b(music quiz|family (planner|organizer)|health data observatory|production management|telecom|personal cloud|network discovery)\b/i,
  },
  productivity: {
    si: /\b(tasks?|to-?dos?|kanban|project management|calendars?|habits?|pomodoro|time track\w*|planner|reminders?|productivity|focus|schedul\w+|issue track\w*|caldav|agenda|checklists?|notepad)\b/i,
    no: /\b(erp|enterprise resource|admin panel|platform for rapid development|ai agents? (workers|coordination)|video production|final fantasy|ai agent that|lsposed|xposed|online tools|markdown editor|for humans and ai agents|for (ai )?agents|coding agents|restaurant|agent (robot|bot)|nextcloud account|business management|everyone's agents)\b/i,
  },
  social: {
    si: /\b(social (network\w*|media)|fediverse|activitypub|mastodon|bluesky|atproto|forums?|communit(y|ies)|comments?|reddit|twitter|lemmy|microblog\w*|followers|q&a)\b/i,
    no: /\b(download\w*|save what you love|template|starter|boilerplate|authentication and user management|messenger with a wallet|design editor|canva alternative|scheduler for creators who)\b|\b(marketing agency|diary|cms for|business logic|app engine|infrastructure for user-powered|web archiving|bookmark|rss feeds?)\b/i,
  },
}
export const CATS_README = Object.keys(REGLAS_README)

/** ¿El README confirma esta categoría? Se mira título + primeros párrafos (y los encabezados solo para confirmar). */
export function veredicto(cat: string, r: Resumen | null | undefined): Veredicto {
  const regla = REGLAS_README[cat]
  if (!regla) return 'si'
  if (!r || (!r.t && !r.p)) return 'duda'
  const lead = `${r.t} ${r.p}`
  const inicio = lead.slice(0, 320)
  if (regla.inicio && !regla.inicio.test(inicio)) return regla.si.test(lead) ? 'duda' : 'no'
  if (regla.fuerte?.test(lead)) return 'si'
  if (regla.no?.test(lead)) return 'no'
  if (regla.si.test(lead)) return 'si'
  // los encabezados solos dan duda, no confirmación
  return regla.si.test(r.h) ? 'duda' : 'no'
}
