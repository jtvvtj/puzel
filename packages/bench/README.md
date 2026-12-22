# Benchmark de tokens: agente solo vs. Puzel

La misma batería de tareas se corre con un agente solo («base») y con Puzel («puzel»), en carpetas limpias, y se
comparan tokens, costo, turnos y líneas escritas. **Solo cuentan las corridas que pasan sus pruebas de aceptación.**

## Tareas (`pnpm --filter @puzel/bench list`)

| Tipo | Tareas |
|---|---|
| App nueva | `saas` (landing + dashboard), `tienda` (catálogo, carrito, checkout), `blog`, `admin` (CRUD), `expo` (app móvil) |
| Funcionalidad en app existente | `precios`, `graficos`, `auth`, `tabla` |
| Micro | `fecha` (rango de fechas), `comandos` (Ctrl+K), `kanban` |
| Control (la biblioteca no ayuda) | `credito` (lógica + pruebas ocultas) |

Las pruebas de aceptación compilan el proyecto, lo levantan con `vite preview` y revisan cada página con Chromium
(textos, roles, tablas, gráficos, diálogos, interacciones), corren pruebas ocultas de Vitest o buscan en el código.

## Correr

```bash
pnpm --filter @puzel/bench exec tsx src/run.ts --task saas --mode both --runs 3          # una tarea, ambos modos, 3 veces
pnpm --filter @puzel/bench exec tsx src/run.ts --task micro --mode both --runs 3 --model sonnet
pnpm --filter @puzel/bench exec tsx src/report.ts packages/bench/results/<archivo>.jsonl
```

- Cada corrida gasta tokens reales del agente (Claude Code con tu sesión, o `ANTHROPIC_API_KEY`).
- Aislamiento: carpeta temporal nueva, sin sesión guardada ni skills, solo la configuración del proyecto y MCP
  estricto (en «base» ningún servidor MCP; en «puzel» solo Puzel y sus instrucciones). Con `ANTHROPIC_API_KEY` se
  agrega `--bare` (sin hooks, memoria ni CLAUDE.md del usuario).
- Los modos se alternan en cada corrida para no favorecer a ninguno.
- Disco: cada corrida instala dependencias (~150–400 MB) y se borra al terminar; el runner se detiene si quedan menos
  de `--min-free-gb` (5 por defecto) en el disco más lleno (en WSL, C:). En WSL conviene `TMPDIR=/dev/shm`: las
  instalaciones van a RAM y el disco virtual no crece (un tmpfs solo necesita 2 GB libres).

## Métricas por corrida (`results/*.jsonl`)

Tokens de entrada, salida y caché (escritura y lectura), costo USD, turnos, duración, llamadas por herramienta,
pruebas pasadas y líneas de código escritas por el agente vs. instaladas por Puzel. El reporte da la mediana y el
rango por tarea y modo, y el ahorro `1 − puzel/base`.
