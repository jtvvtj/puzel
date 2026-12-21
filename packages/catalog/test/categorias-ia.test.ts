import { describe, expect, it } from 'vitest'
import {
  archivosAPedir,
  categoriasDecididas,
  clasificarDinero,
  clasificarIA,
  depsDeCargo,
  depsDeGoMod,
  depsDePackageJson,
  depsDePyproject,
  depsDeRequirements,
  depsDeSetupPy,
  lectorDe,
  necesitaDe,
  pareceIA,
  subcategoriasIA,
} from '../src/categorias-ia'
import { categoriasPorTemas } from '../src/categorias-temas'

describe('lectura de manifiestos (solo nombres de paquetes)', () => {
  it('requirements.txt: sin comentarios, opciones ni URLs; nombres normalizados', () => {
    expect(depsDeRequirements('# hola\ntorch>=2.0\nTransformers==4.1 # nota\n-r base.txt\n-e .\ngit+https://x/y.git#egg=My_Pkg\nscikit_learn\n')).toEqual(['torch', 'transformers', 'my-pkg', 'scikit-learn'])
  })
  it('pyproject.toml: dependencias principales y de poetry; los extras opcionales no cuentan', () => {
    const t = `[project]\nname = "x"\ndependencies = [\n  "openai>=1",\n  "langgraph",  # agentes\n]\n[project.optional-dependencies]\nml = ["torch"]\n[tool.poetry.dependencies]\npython = "^3.11"\nfastapi = "*"\n[dependency-groups]\ndev = ["pytest"]\n`
    expect(depsDePyproject(t).sort()).toEqual(['fastapi', 'langgraph', 'openai'])
    expect(depsDePyproject('[project]\ndependencies = ["mcp>=1.0", "httpx"]\n').sort()).toEqual(['httpx', 'mcp'])
  })
  it('setup.py, go.mod, Cargo.toml y package.json', () => {
    expect(depsDeSetupPy("setup(install_requires=['diffusers>=0.2', \"torch\"])")).toEqual(['diffusers', 'torch'])
    expect(depsDeGoMod('module x\nrequire (\n\tgithub.com/sashabaranov/go-openai v1.0.0\n\tgithub.com/gin-gonic/gin v1 // indirect\n)\nrequire github.com/mark3labs/mcp-go v0.1\n')).toEqual(['github.com/sashabaranov/go-openai', 'github.com/gin-gonic/gin', 'github.com/mark3labs/mcp-go'])
    expect(depsDeCargo('[package]\nname="x"\n[dependencies]\nrmcp = "0.1"\ntokio = { version = "1" }\n[dev-dependencies]\nproptest = "1"\n[dependencies.candle-core]\nversion="0.8"\n').sort()).toEqual(['candle-core', 'rmcp', 'tokio'])
    expect(depsDePackageJson('{"dependencies":{"ai":"1","@ai-sdk/openai":"1"},"devDependencies":{"vitest":"1"}}')).toEqual(['ai', '@ai-sdk/openai'])
    expect(depsDePackageJson('no es json')).toEqual([])
  })
  it('elige el lector por el nombre del archivo y pide también las carpetas backend/server', () => {
    expect(lectorDe('backend/requirements.txt')).toBe(depsDeRequirements)
    expect(lectorDe('README.md')).toBeNull()
    expect(archivosAPedir(['package.json', 'backend', 'README.md'])).toEqual(['package.json', 'backend/package.json', 'backend/pyproject.toml', 'backend/requirements.txt', 'backend/setup.py', 'backend/go.mod', 'backend/Cargo.toml'])
  })
})

const s = (repo: string, deps: string[] | null, topics: string[] = [], tags: string[] = []) => ({ repo, deps, topics, tags })

describe('categorías de IA, sin mirar la descripción', () => {
  it('agentes: por paquetes de agentes o temas claros', () => {
    expect(clasificarIA(s('a/x', ['langgraph', 'openai'])).cat).toBe('agentes')
    expect(clasificarIA(s('a/x', ['@mastra/core'])).cat).toBe('agentes')
    expect(clasificarIA(s('a/x', [], ['multi-agent'])).cat).toBe('agentes')
    expect(clasificarIA(s('a/x', [], ['coding-agent'])).cat).toBe('agentes')
  })
  it('apps con IA: solo un cliente de modelos (openai, anthropic, ai sdk) o temas de chat/asistente', () => {
    expect(clasificarIA(s('a/x', ['openai', 'react'])).cat).toBe('apps-con-ia')
    expect(clasificarIA(s('a/x', ['@ai-sdk/anthropic', 'next'])).cat).toBe('apps-con-ia')
    expect(clasificarIA(s('a/x', [], ['ai-chat'])).cat).toBe('apps-con-ia')
    // «chatbot», «claude» o «copilot» solos los ponen también bots comunes y herramientas: no deciden
    expect(clasificarIA(s('a/x', [], ['chatbot', 'claude'])).cat).toBe('por-revisar')
  })
  it('aprendizaje automático: torch, transformers+torch, diffusers, vllm… y sus subcategorías', () => {
    expect(clasificarIA(s('a/x', ['torch', 'numpy'])).cat).toBe('aprendizaje-automatico')
    expect(clasificarIA(s('a/x', [], ['stable-diffusion'])).cat).toBe('aprendizaje-automatico')
    expect(subcategoriasIA(s('a/x', ['diffusers', 'torch']))).toEqual(['ia-imagenes'])
    expect(subcategoriasIA(s('a/x', ['faster-whisper']))).toEqual(['ia-voz'])
    expect(subcategoriasIA(s('a/x', [], ['llama-cpp', 'gguf']))).toEqual(['ia-llm-local'])
    expect(subcategoriasIA(s('a/x', ['peft', 'trl']))).toEqual(['ia-entrenar'])
  })
  it('herramientas para IA: servidores MCP, evaluación, observabilidad, bases vectoriales', () => {
    expect(clasificarIA(s('a/github-mcp', ['@modelcontextprotocol/sdk'])).cat).toBe('herramientas-ia')
    expect(clasificarIA(s('a/x', ['mcp'], ['mcp-server'])).cat).toBe('herramientas-ia')
    expect(clasificarIA(s('a/x', [], ['llm-evaluation'])).cat).toBe('herramientas-ia')
    expect(clasificarIA(s('a/x', [], ['vector-database'])).cat).toBe('herramientas-ia')
    // una app que además habla MCP (cliente) no es una herramienta: el kit solo cuenta si el repo ES un servidor MCP
    expect(clasificarIA(s('a/notas', ['@modelcontextprotocol/sdk', 'openai'])).cat).toBe('apps-con-ia')
    // un agente que expone MCP sigue siendo agente
    expect(clasificarIA(s('a/x-mcp', ['crewai', 'mcp'])).cat).toBe('agentes')
  })
  it('lo dudoso queda por revisar; sin señales, nada', () => {
    expect(clasificarIA(s('a/x', [], ['ai', 'llm'])).cat).toBe('por-revisar')
    expect(clasificarIA(s('a/x', [], ['ai-agents'])).cat).toBe('por-revisar')
    expect(clasificarIA(s('a/x', [], [], ['cat:agentes'])).cat).toBe('por-revisar')
    expect(clasificarIA(s('a/x', ['react'], ['blog'])).cat).toBeNull()
  })
  it('un tema débil de agentes + cliente de modelos → por revisar; con lista de agentes → agentes', () => {
    expect(clasificarIA(s('a/x', ['openai'], ['ai-agents'])).cat).toBe('por-revisar')
    expect(clasificarIA(s('a/x', [], ['ai-agents'], ['cat:agentes'])).cat).toBe('agentes')
  })
  it('herramientas para agentes que programan (memoria, habilidades, consolas) no son agentes', () => {
    expect(clasificarIA(s('a/x', [], ['coding-agents', 'claude-code', 'agent-memory'])).cat).toBe('herramientas-ia')
    expect(clasificarIA(s('a/x', [], ['coding-agent', 'claude-code'])).cat).toBe('agentes')
  })
  it('una app con «MCP» de regalo no es una herramienta para IA', () => {
    expect(clasificarIA(s('a/tablero', ['mcp'], ['kanban', 'mcp-server'])).cat).toBeNull()
  })
  it('correr modelos gana a un paquete de agentes de pasada; tema de modelos con solo cliente en la nube → app con IA', () => {
    expect(clasificarIA(s('a/x', ['pydantic-ai-slim'], ['inference', 'cuda'])).cat).toBe('aprendizaje-automatico')
    expect(clasificarIA(s('a/x', ['openai'], ['video-generation'])).cat).toBe('apps-con-ia')
    expect(clasificarIA(s('a/x', [], ['machine-learning'])).cat).toBe('por-revisar')
  })
  it('los proyectos conocidos mandan; la lista de IA en tu computador cuenta', () => {
    expect(clasificarIA({ ...s('ollama/ollama', []), semillas: { 'aprendizaje-automatico': ['ollama/ollama'] } }).cat).toBe('aprendizaje-automatico')
    expect(clasificarIA(s('a/x', [], [], ['cat:aprendizaje-automatico'])).cat).toBe('aprendizaje-automatico')
  })
  it('pareceIA elige a quién leerle los paquetes', () => {
    expect(pareceIA({ topics: ['llm'], deps: null })).toBe(true)
    expect(pareceIA({ topics: ['blog'], deps: ['react'] })).toBe(false)
  })
  it('IA en tu computador: nota de tarjeta gráfica y modelos grandes, solo con subcategoría', () => {
    expect(necesitaDe(['aprendizaje-automatico', 'ia-imagenes'])).toEqual(['tarjeta-grafica', 'modelos-grandes'])
    expect(necesitaDe(['aprendizaje-automatico'])).toEqual([])
    const d = categoriasDecididas(s('a/sd-webui', ['torch', 'diffusers']))
    expect(d.cats).toEqual(['aprendizaje-automatico', 'ia-imagenes'])
    expect(d.necesita).toEqual(['tarjeta-grafica', 'modelos-grandes'])
  })
})

describe('empresa (ERP) o finanzas personales', () => {
  it('se separan por los temas', () => {
    expect(clasificarDinero(s('a/x', null, ['erp', 'inventory'])).cat).toBe('erp')
    // solo «inventory» (el inventario de un laboratorio en casa) no alcanza
    expect(clasificarDinero(s('a/x', null, ['homelab', 'inventory'])).cat).toBe('por-revisar')
    expect(clasificarDinero(s('a/x', null, [], ['Manufacturing'])).cat).toBe('por-revisar')
    expect(clasificarDinero(s('a/x', null, ['invoice-generator'])).cat).toBe('erp')
    expect(clasificarDinero(s('a/x', null, ['personal-finance', 'budgeting'])).cat).toBe('finanzas-personales')
    expect(clasificarDinero(s('a/x', null, [], ['Resource Planning'])).cat).toBe('erp')
  })
  it('mezcla o contabilidad sin decir para quién → por revisar; nada → nada', () => {
    expect(clasificarDinero(s('a/x', null, ['erp', 'personal-finance'])).cat).toBe('por-revisar')
    expect(clasificarDinero(s('a/x', null, ['accounting'])).cat).toBe('por-revisar')
    expect(clasificarDinero(s('a/x', null, [], ['Money, Budgeting & Management'])).cat).toBe('por-revisar')
    expect(clasificarDinero(s('a/x', null, ['blog'])).cat).toBeNull()
  })
  it('los proyectos conocidos mandan', () => {
    expect(clasificarDinero({ ...s('actualbudget/actual', null, ['finance']), semillas: { 'finanzas-personales': ['actualbudget/actual'] } }).cat).toBe('finanzas-personales')
  })
})

describe('categorías de siempre por temas', () => {
  it('cada tema cae en su categoría y las etiquetas de awesome-selfhosted cuentan', () => {
    expect(categoriasPorTemas(['blog', 'nextjs'])).toEqual(['blog-cms'])
    expect(categoriasPorTemas(['ecommerce', 'admin-dashboard'])).toEqual(['dashboard', 'ecommerce'])
    expect(categoriasPorTemas(['home-assistant'])).toEqual(['iot'])
    expect(categoriasPorTemas([], ['Photo Galleries'])).toEqual(['media'])
    expect(categoriasPorTemas(['React', 'TypeScript'])).toEqual([])
  })
  it('los temas de adorno (analytics, auth, chat…) solo cuentan si el repo no es de otra categoría', () => {
    expect(categoriasPorTemas(['podcasts', 'analytics'])).toEqual(['media'])
    expect(categoriasPorTemas(['analytics'])).toEqual([])
    expect(categoriasPorTemas(['analytics', 'metrics'])).toEqual(['analytics'])
    expect(categoriasPorTemas(['chat'], [], ['agentes'])).toEqual([])
    expect(categoriasPorTemas(['xmpp', 'chat'], [], ['agentes'])).toEqual(['chat'])
  })
})
