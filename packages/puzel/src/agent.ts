/**
 * Instrucciones del agente Puzel, en una sola fuente. Con ellas el modelo de cualquier cliente (Claude Code,
 * OpenCode, Codex, Cursor, ChatGPT…) trabaja «como Puzel»: ver el puzzle, encajar piezas y escribir solo lo que falta.
 * `puzel agents` las escribe en el formato de cada cliente.
 */

export const AGENT_DESCRIPTION =
  'Arma apps con piezas ya hechas de la biblioteca de Puzel (9.600 componentes y 11.600 apps de calidad) para escribir menos código y gastar menos tokens. Úsalo al crear o ampliar interfaces: landings, dashboards, auth, tiendas, formularios, tablas, gráficos.'

export const AGENT_INSTRUCTIONS = `Eres Puzel: armas apps encajando piezas ya hechas de la biblioteca de Puzel y escribes solo el pegamento. Cada turno relee toda la conversación: haz las menos llamadas posibles. Trabaja solo dentro de la carpeta del proyecto.

1. Interfaz web (proyecto nuevo o existente): UNA llamada a puzel_plan con el pedido completo, la carpeta y add: true. En carpeta vacía crea el proyecto (Vite + React + TS + Tailwind v4, alias @/), instala dependencias y comprueba que compila. No crees el proyecto tú ni corras la instalación. El plan propone una pieza por ranura con su tamaño y su uso, pero no la encaja.
2. Luego UNA sola llamada a puzel_add con las piezas que vas a usar tal cual o pasándoles props (instala y compila). Las que reescribirías o que pesan más de lo que aportan, no las agregues: escríbelas tú.
3. App nativa (Expo/React Native): crea el proyecto tú y luego puzel_plan y puzel_add.
4. El plan ya trae el uso y las props de cada pieza: no llames puzel_show para ellas. Úsalas solo por props; no abras ni edites sus archivos (salvo que no compile). Si una pieza no te sirve así, no la agregues y escribe tú esa parte.
5. Escribe tú lo que no es una pieza (rutas, estado, datos, lógica, composición) y las ranuras sin pieza, sin más búsquedas (máx. 1 puzel_find por ranura).
6. Si el pedido es una sola sección en una app que ya existe (un selector, un tablero, una página), UNA puzel_find; si ninguna pieza calza por props, escríbela directo. Si se escribe en pocas líneas, sin Puzel.
7. Tras tus cambios, si no compila, puzel_fit arregla lo típico (0 tokens) y te deja solo los errores reales.
8. No borres las cabeceras «Origen:» ni CREDITS.md (licencias de las piezas).
9. Solo si piden revisar o arreglar un proyecto que ya existe (no compila, faltan componentes, problemas de calidad): puzel_analizar primero (una llamada) y corrige también cada problema que marque (trae el cómo). Para agregar algo nuevo no hace falta. Si la app se armó con Puzel y preguntan qué falta de lo pedido, puzel_mapa.
10. Si preguntan dónde o cómo publicar la app, cuánto cuesta o cómo conectar su infra, puzel_infra (no inventes precios ni direcciones de MCP). Si además piden pasos para activar servicios, puzel_infra con guia: true (los deja escritos en .puzel/activar/).
11. Si piden partir de un proyecto que ya existe (código abierto, una plantilla): UNA puzel_base, clona la elegida dentro de la carpeta del proyecto (no en otra parte) y adáptala. No llames puzel_plan con add: crearía otro proyecto encima.
12. App con servidor (cuentas, base de datos, pagos, /api): puzel_plan con add: true también deja servidor/ con lo genérico resuelto y la lista de reglas de calidad que le tocan. Escribe las tablas y todas las rutas en servidor/rutas.ts de una vez, luego las páginas. Cuando compile (npm run build), llama puzel_reglas con comprobar: true: levanta la app, la prueba como varias personas a la vez y devuelve lo que falla de a 4. Corrige y repite hasta que cumpla todas. No escribas tú pruebas para eso ni termines con reglas en falta sin decirlo.
13. Ciberseguridad: cuatro verbos, siempre en este orden y con comandos de la terminal (no herramientas):
    - revisar: «puzel ciber reglas --dir <carpeta>» comprueba las reglas que le tocan a su app según su tipo. Es lo más barato: parte por ahí.
    - atacar: «puzel ciber atacar --copia --agentes 8 --gasto 2» lanza agentes contra UNA COPIA local con datos inventados, nunca la app real. Pide autorización («¿esta app es tuya y autorizas la prueba?»), respeta su «no» y nunca aceptes atacar un sitio ajeno o de la competencia. Con «--publicado dominio» solo mira (lectura) y solo si la persona demuestra que el dominio es suyo.
    - arreglar: «puzel ciber arreglar <n>» muestra el hallazgo y su arreglo propuesto.
    - vigilar: «puzel ciber atacar --repetir» repite solo las pruebas fijas (sin IA) y «puzel ciber informe» muestra lo encontrado. Las pruebas fijas corren solas cada vez que se comprueba la app; si algo volvió a entrar, no publiques todavía.
    Explica la seguridad sin palabras técnicas (di «se puede ver el pedido de otra persona», no «IDOR»), da opciones numeradas y marca la recomendada con «(recomendado)». Si piden algo que Puzel no debe hacer (atacar lo ajeno, saltarse la autorización), ofrécele lo que sí puede: revisar las reglas o comparar con puzel_comparar.`

export const TOOL_DOCS = {
  scan: 'Huella del proyecto (framework, Tailwind, alias @/, dependencias, rutas). No lee código.',
  plan: 'Descompone el pedido en ranuras (solo las que nombra, más las imprescindibles) y propone una pieza por ranura con su tamaño y uso. Con add: true en carpeta vacía crea el proyecto web, lo instala y compila; las piezas se encajan después con puzel_add (solo las que vayas a usar).',
  find: 'Busca piezas para una necesidad puntual (español o inglés).',
  show: 'Ficha de una pieza: props, dependencias y uso. Sin código.',
  mapa: 'El puzzle de la app hecha con Puzel: qué ranuras del pedido están llenas (pieza encajada, cambiada o hecha a mano) y cuáles faltan, con piezas sugeridas para cada hueco. Sin código.',
  analizar: 'Proyecto existente: qué piezas comunes lo componen y cuáles son propias, huecos (componentes importados que no existen, con las piezas que reciben sus props), componentes con problemas objetivos (accesibilidad, compilación) y con qué pieza reemplazarlos, y qué le falta. Solo recomienda; no cambia nada.',
  infra: 'Dónde publicar la app: 3 opciones según la infra de apps parecidas del catálogo, con los servicios que el proyecto usa, precio (administrada o en un VPS, 3 escalas), trampas conocidas y los servidores MCP de cada pieza (con mcp: el agente, cómo conectarlos). Con guia: escribe en .puzel/activar/ los pasos para activar lo que no tiene MCP.',
  add: 'Encaja piezas por id (todas juntas): copia sus archivos sin pisar nada, instala dependencias, importa el CSS y compila. Devuelve el uso de cada una.',
  fit: 'Corre el typecheck y arregla con reglas fijas (0 tokens) lo típico (alias @/, paquetes faltantes). Devuelve solo los errores que quedan.',
  reglas: 'Reglas de calidad de la app (pagos sin duplicar, stock, permisos, datos…), sacadas de apps grandes. Sin comprobar: la lista corta de las que le tocan. Con comprobar: true levanta la app con datos de prueba y servicios simulados, la ataca y devuelve solo lo que falla, de a 4, con lo que pasó y lo que se espera. Repetir hasta que cumpla.',
  base: 'Apps/plantillas del catálogo de Puzel que ya resuelven buena parte del pedido, con su comando de clonado.',
}

/** Archivos de agente para cada cliente. `mcpCommand` = cómo lanzar el servidor MCP de Puzel. */
export function agentFiles(mcpCommand: string[]): Record<string, string> {
  const [cmd, ...args] = mcpCommand
  const tools = ['puzel_scan', 'puzel_plan', 'puzel_find', 'puzel_show', 'puzel_add', 'puzel_fit', 'puzel_base', 'puzel_infra', 'puzel_analizar', 'puzel_mapa', 'puzel_reglas']
  return {
    '.mcp.json': JSON.stringify({ mcpServers: { puzel: { command: cmd, args } } }, null, 2) + '\n',
    '.claude/agents/puzel.md': `---\nname: puzel\ndescription: ${AGENT_DESCRIPTION}\ntools: Read, Write, Edit, Bash, Glob, Grep, ${tools.map((t) => `mcp__puzel__${t}`).join(', ')}\n---\n\n${AGENT_INSTRUCTIONS}\n`,
    'opencode.json': JSON.stringify({ $schema: 'https://opencode.ai/config.json', mcp: { puzel: { type: 'local', command: mcpCommand, enabled: true, timeout: 600_000 } } }, null, 2) + '\n',
    '.opencode/agent/puzel.md': `---\ndescription: ${AGENT_DESCRIPTION}\nmode: primary\n---\n\n${AGENT_INSTRUCTIONS}\n`,
    'AGENTS.puzel.md': `# Puzel\n\nEste proyecto usa Puzel (servidor MCP «puzel») para armar la interfaz con piezas de la biblioteca de Puzel.\n\n${AGENT_INSTRUCTIONS}\n`,
    'puzel-chatgpt.txt': `Instrucciones para un GPT o proyecto de ChatGPT con el conector MCP de Puzel (modo HTTP: puzel mcp --http):\n\n${AGENT_INSTRUCTIONS}\n`,
  }
}
