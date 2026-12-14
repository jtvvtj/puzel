# Puzel

Ve tu app como un puzzle y la arma con piezas de la biblioteca de tgh (9.600+ componentes y 11.600 apps del
catálogo), para escribir menos código y **gastar menos tokens**.

El ahorro sale de una regla: **el código de las piezas no pasa por el modelo**. El modelo ve fichas cortas
(nombre, props, uso en 3 líneas) y `add` copia los archivos al proyecto. Puzel no tiene LLM propio: el «cerebro» es
el modelo del cliente que lo use.

## Herramientas

| Herramienta | Qué hace |
|---|---|
| `scan` | Huella del proyecto: framework, Tailwind, shadcn, alias `@/`, dependencias, rutas, componentes. |
| `plan` | Descompone el pedido en ranuras (navbar, hero, precios, tabla…), propone una pieza compatible por ranura, alternativas y un kit coherente; si el proyecto es nuevo, bases del catálogo. |
| `find` | Búsqueda (español/inglés) con encaje: runtime, dependencias que faltan, licencia. Una pieza por grupo de casi-iguales. |
| `show` | Ficha de una pieza (props, dependencias, uso). Sin código. |
| `add` | Copia piezas y sus dependencias al proyecto sin pisar nada; devuelve comando de instalación, CSS y uso. Cada archivo lleva una cabecera `Origen:` (autor, licencia, enlace) y `CREDITS.md` acumula los créditos. |
| `base` | Apps/plantillas del catálogo para partir de cero. |

Cada respuesta se limita a ~1,5 k tokens. Las piezas con licencia restringida se excluyen por defecto.

`puzel credits [--dir d] [--print]` regenera `CREDITS.md` desde `puzel.json` (piezas instaladas y fecha de cada una).

## Usarlo en cualquier cliente

```bash
pnpm puzel agents --out <tu-proyecto>   # agente + config MCP para Claude Code, OpenCode, AGENTS.md y ChatGPT
```

- **Claude Code / Codex / Cursor / OpenCode**: servidor MCP por stdio (`node packages/puzel/bin/puzel.mjs mcp`).
- **ChatGPT**: `puzel mcp --http 8787 --root <carpeta> --allow-host <host-del-túnel>` + un túnel HTTPS. Solo escucha
  en 127.0.0.1, solo escribe dentro de `--root`, siempre exige `Authorization: Bearer <token>` (`PUZEL_TOKEN` o uno al
  azar que muestra al iniciar) y rechaza otros `Host` (DNS rebinding).
- `add` nunca escribe fuera del proyecto ni a través de enlaces simbólicos.
- **Sin MCP**: el CLI (`puzel scan|plan|find|show|add|base`).

## Índice

`pnpm --filter @tgh/puzel build-index` lo regenera desde `packages/registry/dist/manifest.json` (se crea solo si
falta).
