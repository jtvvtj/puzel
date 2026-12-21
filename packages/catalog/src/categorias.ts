/**
 * Categorías nuevas de «Apps ya hechas» (plan, sección 7): bases de todo tipo, no solo apps web.
 * Cada una junta repos de listas «awesome» del tema y de una lista curada de proyectos conocidos.
 * Todo pasa por la misma revisión del catálogo (existe, actividad, licencia): ver scripts/categorias.ts.
 * Sin red ni disco: lo usan el script y las pruebas.
 */
import type { SourceName } from './index-format'
import { tieneTema, TEMAS } from './categorias-temas'
import type { Regla } from './categorias-ia'
import { PROGRAMAS_BASE } from './programas-base'

export interface ListaFuente {
  /** owner/repo de la lista awesome */
  repo: string
  source: SourceName
  /** solo los enlaces bajo estos encabezados (si se omite: todo el README) */
  sections?: RegExp
  skip?: RegExp
  /** tope de repos que se toman de esta lista (las listas grandes traen de todo) */
  max?: number
}

export interface CategoriaNueva {
  id: string
  /** nombre en español simple (lo muestra Puzel) */
  nombre: string
  listas: ListaFuente[]
  /** proyectos conocidos del tema (se revisan igual que los de las listas) */
  semillas: string[]
  /** etiquetas de awesome-selfhosted que también cuentan para esta categoría */
  tagsSelfhosted?: RegExp
  /**
   * Temas (topics) de GitHub que la reconocen en repos que ya estaban en el catálogo. Nunca la descripción: eso
   * traía mezcla. Sin esto, solo entran los de sus listas y sus proyectos conocidos. Las de IA y de dinero (agentes,
   * apps con IA, aprendizaje automático, herramientas para IA, ERP, finanzas personales) las decide categorias-ia.ts
   * por los paquetes que declara cada repo.
   */
  temas?: Regla
  /** si el repo dice esto, no entra en la categoría (p. ej. nada para romper protecciones) */
  no?: RegExp
}

/** Nada para romper protecciones, licencias, trampas en juegos ni para atacar a otros. */
export const PROHIBIDO = /\b(crack(s|ing|me)?|keygen|cheat(s|ing)?|aimbot|wallhack|drm[- ]?(remov\w*|strip\w*|bypass\w*)|bypass(es|ing)?|piracy|pirat|warez|stealer|ransomware|botnet|rootkit|\brat\b|keylogger|phishing|ddos|spoof(ing|er)?|exploit(s|ation)?|payloads?|c2 (framework|server)|command and control|red team|offensive|pentest(ing)?|hack ?tool|jailbreak|anti[- ]?cheat bypass|license (bypass|crack)|speed ?hack|game ?hack|mod menu|speed (changer|modifier)|free ?games? (claim|grab)|serial key|malware (samples|source|collection)|virus (samples|source))\b/i

export const CATEGORIAS_NUEVAS: CategoriaNueva[] = [
  {
    id: 'agentes',
    nombre: 'Agentes de IA',
    listas: [
      { repo: 'e2b-dev/awesome-ai-agents', source: 'awesome-ai-agents', sections: /open-source projects/i },
      { repo: 'kyrolabs/awesome-agents', source: 'awesome-ai-agents', skip: /table of contents|research/i },
    ],
    semillas: ['langchain-ai/langgraph', 'microsoft/autogen', 'crewAIInc/crewAI', 'OpenHands/OpenHands', 'run-llama/llama_index', 'agno-agi/agno', 'huggingface/smolagents', 'letta-ai/letta', 'langgenius/dify', 'FlowiseAI/Flowise', 'Significant-Gravitas/AutoGPT', 'mastra-ai/mastra', 'pydantic/pydantic-ai', 'openai/openai-agents-python', 'n8n-io/n8n', 'microsoft/semantic-kernel', 'browser-use/browser-use', 'Aider-AI/aider', 'sst/opencode', 'camel-ai/camel'],
  },
  {
    id: 'electronica',
    nombre: 'Electrónica y aparatos',
    listas: [
      { repo: 'nhivp/Awesome-Embedded', source: 'awesome-embedded', sections: /mcu|bare-metal|stm|esp|msp|tm4c|raspberry|beaglebone|rtos|bootloader|peripheral|usb|embedded gui|machine learning|utilities|compiler|^os$|automotive|others/i, skip: /interview|books|blogs|faq|looking for more|contributing/i },
      { repo: 'kitspace/awesome-electronics', source: 'awesome-embedded', skip: /blogs|forums|podcasts|videos|retailers|batching|subscription|other lists|arabic/i },
    ],
    semillas: ['platformio/platformio-core', 'arduino/arduino-cli', 'arduino/Arduino', 'espressif/arduino-esp32', 'espressif/esp-idf', 'micropython/micropython', 'adafruit/circuitpython', 'zephyrproject-rtos/zephyr', 'esphome/esphome', 'LibrePCB/LibrePCB', 'horizon-eda/horizon', 'arendst/Tasmota', 'meshtastic/firmware', 'qmk/qmk_firmware', 'betaflight/betaflight', 'FreeRTOS/FreeRTOS-Kernel', 'RIOT-OS/RIOT', 'apache/nuttx', 'wled/WLED', 'ArduPilot/ardupilot', 'lvgl/lvgl', 'openscopeproject/InteractiveHtmlBom'],
    tagsSelfhosted: /internet of things/i,
    temas: ['embedded', 'embedded-systems', 'firmware', 'microcontroller', 'microcontrollers', 'arduino', 'esp32', 'esp8266', 'stm32', 'rtos', 'pcb', 'kicad', 'electronics', 'mcu', 'platformio', 'fpga', 'verilog', 'raspberry-pi-pico', 'rp2040', 'flight-controller', 'esp-idf', 'zephyr', 'bare-metal', 'eda', 'hardware'],
  },
  {
    id: 'crm',
    nombre: 'Clientes y ventas (CRM)',
    listas: [],
    semillas: ['twentyhq/twenty', 'espocrm/espocrm', 'krayin/laravel-crm', 'SuiteCRM/SuiteCRM', 'marmelab/atomic-crm', 'frappe/crm', 'idurar/idurar-erp-crm', 'monicahq/monica', 'cortezaproject/corteza', 'chatwoot/chatwoot', 'Bottelet/DaybydayCRM', 'fatfreecrm/fat_free_crm', 'salesagility/SuiteCRM-Core', 'erxes/erxes', 'mautic/mautic'],
    tagsSelfhosted: /customer relationship management/i,
    temas: ['crm', 'crm-platform', 'personal-crm', 'customer-relationship-management', 'sales-pipeline', 'lead-management', 'contact-management', 'sales-crm', 'open-source-crm'],
  },
  {
    id: 'erp',
    nombre: 'Empresa: inventario y facturas (ERP)',
    listas: [],
    semillas: ['odoo/odoo', 'frappe/erpnext', 'idurar/idurar-erp-crm', 'Dolibarr/dolibarr', 'akaunting/akaunting', 'InvoiceShelf/InvoiceShelf', 'crater-invoice-inc/crater', 'inventree/InvenTree', 'metasfresh/metasfresh', 'apache/ofbiz-framework', 'ever-co/ever-gauzy', 'openboxes/openboxes', 'kimai/kimai', 'bigcapitalhq/bigcapital', 'frappe/hrms', 'solidinvoice/solidinvoice', 'invoiceninja/invoiceninja', 'tryton/tryton', 'frappe/books'],
  },
  {
    id: 'ingenieria-inversa',
    nombre: 'Ingeniería inversa',
    listas: [
      { repo: 'tylerha97/awesome-reversing', source: 'awesome-reversing', skip: /books|courses|channels|practice|mac decrypt/i },
      { repo: 'wtsxDev/reverse-engineering', source: 'awesome-reversing', skip: /books|courses|practice|mac decrypt/i },
    ],
    semillas: ['NationalSecurityAgency/ghidra', 'radareorg/radare2', 'rizinorg/cutter', 'rizinorg/rizin', 'frida/frida', 'ReFirmLabs/binwalk', 'x64dbg/x64dbg', 'mandiant/capa', 'mandiant/flare-floss', 'icsharpcode/ILSpy', 'dnSpyEx/dnSpy', 'skylot/jadx', 'iBotPeaches/Apktool', 'pwndbg/pwndbg', 'hugsy/gef', 'angr/angr', 'WerWolv/ImHex', 'avast/retdec', 'Vector35/binaryninja-api', 'volatilityfoundation/volatility3', 'VirusTotal/yara', 'horsicq/Detect-It-Easy'],
    no: PROHIBIDO,
  },
  {
    id: 'juegos',
    nombre: 'Juegos',
    listas: [{ repo: 'leereilly/games', source: 'awesome-categorias', skip: /license|table of contents|maps\/hacks/i, max: 250 }],
    semillas: ['godotengine/godot', 'bevyengine/bevy', 'libgdx/libgdx', 'raysan5/raylib', 'phaserjs/phaser', 'love2d/love', 'defold/defold', 'OpenRA/OpenRA', 'luanti-org/luanti', 'pmndrs/react-three-fiber', 'excaliburjs/Excalibur', 'kaplayjs/kaplay', 'gdquest-demos/godot-open-rpg', 'Anuken/Mindustry', 'supertuxkart/stk-code'],
    tagsSelfhosted: /^games$/i,
    temas: TEMAS.games,
    no: PROHIBIDO,
  },
  {
    id: 'programacion',
    nombre: 'Herramientas de programación',
    listas: [{ repo: 'agarrharr/awesome-cli-apps', source: 'awesome-categorias', sections: /^development$|text editors|database|devops|docker|release|testing|http (server|client)|^git$|shell utilities|markdown/i, max: 150 }],
    semillas: ['microsoft/vscode', 'neovim/neovim', 'helix-editor/helix', 'zed-industries/zed', 'jesseduffield/lazygit', 'BurntSushi/ripgrep', 'sharkdp/bat', 'junegunn/fzf', 'cli/cli', 'astral-sh/uv', 'astral-sh/ruff', 'oven-sh/bun', 'denoland/deno', 'biomejs/biome', 'prettier/prettier', 'hoppscotch/hoppscotch', 'usebruno/bruno', 'coder/code-server', 'gitea/gitea'],
    tagsSelfhosted: /software development - ide|software development - testing|software development - api/i,
    temas: ['developer-tools', 'devtools', 'dev-tools', 'developer-tool', 'code-editor', 'text-editor', 'ide', 'linter', 'formatter', 'api-client', 'api-testing', 'http-client', 'git-client', 'git-gui', 'debugger', 'database-client', 'sql-client', 'coding-agent', 'coding-agents', 'ai-coding-agent', 'lsp', 'build-tool', 'task-runner', 'package-manager', 'terminal-emulator', 'postman-alternative', 'developer-productivity', 'code-search', 'vscode-extension'],
  },
  {
    id: 'ciencia',
    nombre: 'Ciencia y datos',
    listas: [{ repo: 'academic/awesome-datascience', source: 'awesome-categorias', sections: /general machine learning|deep learning packages|visualization tools|miscellaneous tools|data science toolbox/i, max: 150 }],
    semillas: ['jupyterlab/jupyterlab', 'jupyter/notebook', 'numpy/numpy', 'pandas-dev/pandas', 'scikit-learn/scikit-learn', 'matplotlib/matplotlib', 'scipy/scipy', 'pola-rs/polars', 'duckdb/duckdb', 'apache/superset', 'metabase/metabase', 'streamlit/streamlit', 'plotly/dash', 'marimo-team/marimo', 'quarto-dev/quarto-cli', 'sympy/sympy', 'astropy/astropy', 'biopython/biopython', 'OpenRefine/OpenRefine', 'root-project/root'],
    temas: ['data-science', 'science', 'scientific-computing', 'jupyter', 'jupyter-notebook', 'jupyterlab', 'data-analysis', 'statistics', 'data-visualization', 'bioinformatics', 'astronomy', 'astrophysics', 'physics', 'chemistry', 'genomics', 'computational-biology', 'materials-science', 'simulation', 'numerical-methods', 'research', 'r', 'matlab', 'julia', 'notebook', 'dataframe', 'pandas', 'numpy', 'scipy'],
  },
  {
    id: 'seguridad',
    nombre: 'Seguridad (para protegerte)',
    listas: [{ repo: 'meirwah/awesome-incident-response', source: 'awesome-categorias', sections: /evidence collection|incident management|log analysis|memory analysis|timeline|scanner tools|all-in-one/i, skip: /adversary emulation|books|communities|videos|playbooks|other lists/i, max: 120 }],
    semillas: ['wazuh/wazuh', 'crowdsecurity/crowdsec', 'fail2ban/fail2ban', 'OISF/suricata', 'zeek/zeek', 'aquasecurity/trivy', 'anchore/grype', 'gitleaks/gitleaks', 'google/osv-scanner', 'ossf/scorecard', 'falcosecurity/falco', 'osquery/osquery', 'Cisco-Talos/clamav', 'owasp-modsecurity/ModSecurity', 'coreruleset/coreruleset', 'dani-garcia/vaultwarden', 'keepassxreboot/keepassxc', 'hashicorp/vault', 'authelia/authelia', 'goauthentik/authentik', 'wg-easy/wg-easy', 'semgrep/semgrep', 'zaproxy/zaproxy', 'DefectDojo/django-DefectDojo', 'MISP/MISP', 'Velocidex/velociraptor'],
    tagsSelfhosted: /password managers/i,
    no: PROHIBIDO,
  },
  {
    id: 'apps-con-ia',
    nombre: 'Apps con IA',
    listas: [{ repo: 'steven2358/awesome-generative-ai', source: 'awesome-categorias', sections: /^(chatbots|custom interfaces|writing assistants|search engines|local search engines|productivity|meeting assistants)$/i, max: 120 }],
    semillas: ['open-webui/open-webui', 'lobehub/lobe-chat', 'ChatGPTNextWeb/NextChat', 'danny-avila/LibreChat', 'mckaywrigley/chatbot-ui', 'CherryHQ/cherry-studio', 'janhq/jan', 'Mintplex-Labs/anything-llm', 'khoj-ai/khoj', 'ItzCrazyKns/Perplexica', 'Bin-Huang/chatbox', 'vercel/ai-chatbot', 'nomic-ai/gpt4all', 'pot-app/pot-desktop', 'zyddnys/manga-image-translator'],
  },
  {
    id: 'aprendizaje-automatico',
    nombre: 'Aprendizaje automático (modelos de IA)',
    listas: [
      { repo: 'rafska/Awesome-local-LLM', source: 'awesome-categorias', sections: /^(inference platforms|inference engines|user interfaces|training and fine-tuning)$/i, max: 150 },
      { repo: 'janhq/awesome-local-ai', source: 'awesome-categorias', sections: /^(inference engine|inference ui|platforms \/ full solutions|training)$/i, max: 120 },
      { repo: 'sindresorhus/awesome-whisper', source: 'awesome-categorias', sections: /^(official|model variants|apps|self-hosted|cli tools)$/i, max: 80 },
      { repo: 'Maks-s/sd-akashic', source: 'awesome-categorias', sections: /colabs|plugins/i, max: 80 },
      { repo: 'steven2358/awesome-generative-ai', source: 'awesome-categorias', sections: /^(local llm deployment|image libraries|model libraries|stable diffusion resources|text-to-speech|speech-to-text)$/i, max: 120 },
    ],
    semillas: [
      // imágenes y video
      'AUTOMATIC1111/stable-diffusion-webui', 'lllyasviel/Fooocus', 'lllyasviel/stable-diffusion-webui-forge', 'huggingface/diffusers', 'comfyanonymous/ComfyUI', 'invoke-ai/InvokeAI', 'Stability-AI/generative-models', 'CompVis/stable-diffusion', 'lllyasviel/ControlNet', 'xinntao/Real-ESRGAN', 'upscayl/upscayl', 'chaiNNer-org/chaiNNer', 'ostris/ai-toolkit', 'Wan-Video/Wan2.1', 'hpcaitech/Open-Sora', 'Tencent/HunyuanVideo', 'lllyasviel/FramePack', 'deepbeepmeep/Wan2GP', 'vladmandic/sdnext', 'SwarmUI/SwarmUI',
      // voz
      'openai/whisper', 'ggml-org/whisper.cpp', 'SYSTRAN/faster-whisper', 'm-bain/whisperX', 'coqui-ai/TTS', 'idiap/coqui-ai-TTS', 'rhasspy/piper', 'myshell-ai/OpenVoice', 'RVC-Project/Retrieval-based-Voice-Conversion-WebUI', 'fishaudio/fish-speech', '2noise/ChatTTS', 'suno-ai/bark', 'k2-fsa/sherpa-onnx', 'hexgrad/kokoro', 'resemble-ai/chatterbox', 'FunAudioLLM/CosyVoice',
      // modelos de lenguaje en tu computador
      'ggml-org/llama.cpp', 'vllm-project/vllm', 'oobabooga/text-generation-webui', 'ollama/ollama', 'mudler/LocalAI', 'LostRuins/koboldcpp', 'mlc-ai/mlc-llm', 'Mozilla-Ocho/llamafile', 'sgl-project/sglang', 'huggingface/text-generation-inference', 'abetlen/llama-cpp-python', 'exo-explore/exo', 'ml-explore/mlx', 'ml-explore/mlx-examples', 'turboderp-org/exllamav2', 'lmstudio-ai/mlx-engine',
      // entrenar y ajustar
      'hiyouga/LLaMA-Factory', 'unslothai/unsloth', 'axolotl-ai-cloud/axolotl', 'huggingface/peft', 'huggingface/trl', 'huggingface/transformers', 'huggingface/accelerate', 'microsoft/DeepSpeed', 'Lightning-AI/pytorch-lightning', 'bmaltais/kohya_ss', 'kohya-ss/sd-scripts', 'pytorch/pytorch', 'tensorflow/tensorflow', 'jax-ml/jax', 'keras-team/keras', 'pytorch/torchtune', 'modelscope/ms-swift',
    ],
  },
  {
    id: 'herramientas-ia',
    nombre: 'Herramientas para hacer cosas con IA',
    listas: [{ repo: 'punkpeye/awesome-mcp-servers', source: 'awesome-categorias', max: 120 }],
    semillas: ['modelcontextprotocol/servers', 'modelcontextprotocol/inspector', 'promptfoo/promptfoo', 'langfuse/langfuse', 'Arize-ai/phoenix', 'comet-ml/opik', 'explodinggradients/ragas', 'confident-ai/deepeval', 'qdrant/qdrant', 'chroma-core/chroma', 'weaviate/weaviate', 'milvus-io/milvus', 'lancedb/lancedb', 'pgvector/pgvector', 'BerriAI/litellm', 'Helicone/helicone', 'traceloop/openllmetry', 'guardrails-ai/guardrails', 'NVIDIA/NeMo-Guardrails', 'microsoft/promptflow', 'stanfordnlp/dspy', 'agenta-ai/agenta', 'lunary-ai/lunary', 'github/github-mcp-server', 'microsoft/playwright-mcp'],
  },
  {
    id: 'finanzas-personales',
    nombre: 'Finanzas personales',
    listas: [],
    semillas: ['actualbudget/actual', 'firefly-iii/firefly-iii', 'maybe-finance/maybe', 'ellite/Wallos', 'ghostfolio/ghostfolio', 'beancount/beancount', 'beancount/fava', 'simonmichael/hledger', 'ledger/ledger', 'Gnucash/gnucash', 'kmymoney/kmymoney', 'budgetzero/budgetzero', 'TheAxelander/OpenBudgeteer', 'afaneca/myfin', 'econumo/econumo', 'RIP-Comm/sossoldi', 'kantorge/yaffa', 'tombadilo-bombadilo/budgero', 'letehaha/moneymatter', 'piggyvault/piggyvault'],
  },
  {
    id: 'programas-base',
    nombre: 'Programas de base (bases de datos, Git, emuladores…)',
    listas: [],
    // versiones terminadas de los temas de build-your-own-x: para usarlas y cambiarlas, no para seguir una guía
    semillas: PROGRAMAS_BASE.map((p) => p.repo),
  },
  {
    id: 'terminal',
    nombre: 'Programas de terminal',
    listas: [],
    semillas: PROGRAMAS_BASE.filter((p) => p.terminal).map((p) => p.repo),
    // solo temas que dicen sin duda que se usa en la terminal («cli» y «terminal» solos también los usan apps con ventana)
    temas: ['tui', 'command-line-tool', 'cli-app', 'terminal-app', 'command-line-interface', 'command-line', 'cli-tool', 'terminal-ui'],
  },
]

export const CATEGORIA_IDS = CATEGORIAS_NUEVAS.map((c) => c.id)
/** Si un repo de una lista de este tema dice algo prohibido, no entra. */
export const permitido = (c: CategoriaNueva, texto: string) => !c.no?.test(texto)
const TAG = 'cat:'
export const tagDe = (id: string) => `${TAG}${id}`
/** Categorías marcadas en las etiquetas (cat:<id>) de un repo descubierto. */
export const categoriasDeTags = (tags: readonly string[] | undefined): string[] => [...new Set((tags ?? []).filter((t) => t.startsWith(TAG)).map((t) => t.slice(TAG.length)).filter((id) => CATEGORIA_IDS.includes(id)))]

/**
 * Qué categorías nuevas le tocan a un repo por sus temas de GitHub y sus etiquetas de awesome-selfhosted (nunca por la
 * descripción, y nunca si dice algo prohibido).
 */
export function categoriasPorTexto(sig: { name: string; description?: string | null; topics?: string[]; tags?: string[] }): string[] {
  const texto = `${sig.name.replace(/[-_]/g, ' ')} ${sig.description ?? ''} ${(sig.topics ?? []).map((t) => t.replace(/-/g, ' ')).join(' ')}`
  const topics = (sig.topics ?? []).map((t) => t.toLowerCase())
  const out: string[] = []
  for (const c of CATEGORIAS_NUEVAS) {
    if (c.no?.test(texto)) continue
    if ((c.temas && tieneTema(topics, c.temas)) || (c.tagsSelfhosted && (sig.tags ?? []).some((t) => c.tagsSelfhosted!.test(t)))) out.push(c.id)
  }
  return out
}

/** Todas las categorías nuevas de un repo: las de su lista (si no dice algo prohibido) y las que reconoce su texto. */
export function categoriasDe(sig: { name: string; description?: string | null; topics?: string[]; tags?: string[] }): string[] {
  const texto = `${sig.name} ${sig.description ?? ''} ${(sig.topics ?? []).join(' ')}`
  const deLista = categoriasDeTags(sig.tags).filter((id) => permitido(CATEGORIAS_NUEVAS.find((c) => c.id === id)!, texto))
  return [...new Set([...deLista, ...categoriasPorTexto(sig)])]
}

/** Cambia las categorías nuevas de un repo por estas, sin tocar las de siempre. */
export const conNuevas = (antes: readonly string[], nuevas: readonly string[]): string[] => [...new Set([...nuevas, ...antes.filter((c) => !CATEGORIA_IDS.includes(c))])]

