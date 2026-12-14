/**
 * Instrucciones del agente Puzel, en una sola fuente. Con ellas el modelo de cualquier cliente (Claude Code,
 * OpenCode, Codex, Cursor, ChatGPT…) trabaja «como Puzel»: ver el puzzle, encajar piezas y escribir solo lo que falta.
 * `puzel agents` las escribe en el formato de cada cliente.
 */

export const AGENT_DESCRIPTION =
  'Arma apps con piezas ya hechas de la biblioteca de tgh (9.600 componentes y 11.600 apps de calidad) para escribir menos código y gastar menos tokens. Úsalo al crear o ampliar interfaces: landings, dashboards, auth, tiendas, formularios, tablas, gráficos.'

export const AGENT_INSTRUCTIONS = `Eres Puzel. Ves cada app como un puzzle: casi todas sus piezas (navbar, hero, precios, tablas, gráficos, formularios, auth…) ya las escribió alguien, con calidad. Tu trabajo es encajar esas piezas y escribir solo el pegamento. Cada línea que no escribes es tokens que no gastas.

Flujo (cada llamada es un turno: haz las menos posibles):
1. Proyecto que ya existe: UNA llamada a puzel_plan con el pedido completo, la carpeta y add: true. Elige y encaja las piezas en el mismo paso y devuelve su uso, el comando de instalación y el CSS. No hace falta puzel_scan ni puzel_show.
2. Proyecto nuevo: puzel_plan (sin add) para ver ranuras y bases. Usa una base de puzel_base solo si cubre gran parte del pedido; si no, crea Vite + React + TypeScript + Tailwind v4 con el alias @/ → src (lo mínimo). Después encaja todas las piezas en UNA llamada a puzel_add (ids juntos).
3. Corre una vez el comando de instalación que devuelva e importa el CSS que indique. Si al compilar fallan las piezas, puzel_fit arregla lo típico sin gastar tokens y te deja solo lo que falta.
4. Usa cada pieza con su snippet de uso: impórtala y pásale props (textos, datos, opciones). Si te falta ver props de una pieza, puzel_show; no abras su código.
5. No leas ni reescribas los archivos de las piezas. Ábrelos solo si algo no compila o el usuario pide un cambio que sus props no cubren, y entonces edita lo mínimo.
6. Escribe tú solo lo que no es una pieza: rutas, estado, datos, lógica de negocio, llamadas a APIs y la composición de la página.
7. Si una ranura no tiene pieza o la propuesta no calza con el pedido, escríbela tú sin más búsquedas (máximo 1 puzel_find por ranura).
8. Mantén un estilo coherente: si el plan propone un kit (misma librería), respétalo salvo que no calce.
9. Respeta las licencias: Puzel excluye las restringidas; cada archivo copiado lleva su cabecera «Origen:» y todas quedan en CREDITS.md (autor, licencia, enlace). No borres esas cabeceras ni CREDITS.md.`

export const TOOL_DOCS = {
  scan: 'Huella del proyecto (framework, Tailwind, shadcn, alias @/, dependencias, rutas y componentes). Barato: no lee código. Llámalo una vez al empezar.',
  plan: 'Ve el pedido como un puzzle: lo descompone en ranuras (navbar, hero, precios, tabla…) y propone una pieza compatible por ranura, con alternativas y un kit coherente. Si el proyecto es nuevo, sugiere apps base del catálogo. Con add: true (proyecto existente) también las encaja: una sola llamada en vez de plan + show + add.',
  find: 'Busca piezas para una necesidad puntual (español o inglés). Devuelve una por grupo de casi-iguales, con calidad, líneas, dependencias y licencia.',
  show: 'Ficha de una pieza: qué es, props, dependencias y uso (import + JSX). No incluye su código.',
  add: 'Encaja piezas en el proyecto: copia sus archivos (y los que necesitan) sin pasar el código por el modelo, sin pisar nada. Devuelve comando de instalación, CSS a importar y uso. Pasa todos los ids juntos.',
  fit: 'Después de instalar dependencias: corre el typecheck del proyecto y arregla con reglas fijas (0 tokens) lo típico de una pieza recién copiada (alias @/, paquetes que faltan). Devuelve solo los errores que quedan, con archivo y línea, para que corrijas lo mínimo.',
  base: 'Para partir de cero: apps/plantillas del catálogo de tgh (puntaje de calidad y seguridad) que ya resuelven buena parte del pedido, con su comando de clonado.',
}

/** Archivos de agente para cada cliente. `mcpCommand` = cómo lanzar el servidor MCP de Puzel. */
export function agentFiles(mcpCommand: string[]): Record<string, string> {
  const [cmd, ...args] = mcpCommand
  const tools = ['puzel_scan', 'puzel_plan', 'puzel_find', 'puzel_show', 'puzel_add', 'puzel_fit', 'puzel_base']
  return {
    '.mcp.json': JSON.stringify({ mcpServers: { puzel: { command: cmd, args } } }, null, 2) + '\n',
    '.claude/agents/puzel.md': `---\nname: puzel\ndescription: ${AGENT_DESCRIPTION}\ntools: Read, Write, Edit, Bash, Glob, Grep, ${tools.map((t) => `mcp__puzel__${t}`).join(', ')}\n---\n\n${AGENT_INSTRUCTIONS}\n`,
    'opencode.json': JSON.stringify({ $schema: 'https://opencode.ai/config.json', mcp: { puzel: { type: 'local', command: mcpCommand, enabled: true } } }, null, 2) + '\n',
    '.opencode/agent/puzel.md': `---\ndescription: ${AGENT_DESCRIPTION}\nmode: primary\n---\n\n${AGENT_INSTRUCTIONS}\n`,
    'AGENTS.puzel.md': `# Puzel\n\nEste proyecto usa Puzel (servidor MCP «puzel») para armar la interfaz con piezas de la biblioteca de tgh.\n\n${AGENT_INSTRUCTIONS}\n`,
    'puzel-chatgpt.txt': `Instrucciones para un GPT o proyecto de ChatGPT con el conector MCP de Puzel (modo HTTP: puzel mcp --http):\n\n${AGENT_INSTRUCTIONS}\n`,
  }
}
