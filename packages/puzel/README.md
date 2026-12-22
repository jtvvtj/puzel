# Puzel

Ve tu app como un puzzle y la arma con piezas de la biblioteca de Puzel (9.792 componentes de 68 librerías y
12.433 apps del catálogo), para escribir menos código y **gastar menos tokens**.

El ahorro sale de una regla: **el código de las piezas no pasa por el modelo**. El modelo ve fichas cortas
(nombre, props, uso en 3 líneas) y `add` copia los archivos al proyecto. Puzel no tiene LLM propio: el «cerebro» es
el modelo del cliente que lo use.

## Herramientas

| Herramienta | Qué hace |
|---|---|
| `scan` | Huella del proyecto: framework, Tailwind, shadcn, alias `@/`, dependencias, rutas, componentes. |
| `plan` | Descompone el pedido en ranuras (navbar, hero, precios, tabla…), propone una pieza compatible por ranura, alternativas y un kit coherente; si el proyecto es nuevo, bases del catálogo. Con `add: true` (CLI: `--add`) hace todo en una llamada: en carpeta vacía crea el proyecto (Vite + React + TS + Tailwind v4, alias `@/`), encaja las piezas, instala dependencias, importa el CSS y comprueba que compila; responde corto (sin salida de npm ni lista de archivos). |
| `find` | Búsqueda (español/inglés) con encaje: runtime, dependencias que faltan, licencia. Una pieza por grupo de casi-iguales. |
| `show` | Ficha de una pieza (props, dependencias, uso). Sin código. |
| `add` | Copia piezas y sus dependencias al proyecto sin pisar nada, instala lo que falte (`--no-install` para no), importa su CSS en el CSS principal y comprueba que compila; devuelve el uso y las props de cada pieza. Cada archivo lleva una cabecera `Origen:` (autor, licencia, enlace) y `CREDITS.md` acumula los créditos. |
| `base` | Apps/plantillas del catálogo para partir de cero. |

Cada respuesta se limita a ~1,5 k tokens. Las piezas con licencia restringida se excluyen por defecto.

`puzel credits [--dir d] [--print]` regenera `CREDITS.md` desde `puzel.json` (piezas instaladas y fecha de cada una).

## Crear una app sin programar

`puzel crear` abre el Studio: se cuenta qué se quiere en una página, se ve el avance, la app se prueba con correos y pagos de
mentira, y se cambia conversando, con versiones y antes/después. Incluye guardar copia en GitHub y los pasos para publicarla. El asistente corre aislado (`comprobar/encierro-agente.sh`, `src/salida-red.ts`).
`puzel doctor` revisa la instalación y `puzel update` baja la última versión.

## Partir de una app que ya existe

`puzel partir usuario/repo --dir mi-app --nombre "Mi tienda"` copia sin IA todo lo que se ve de una app Next.js con permiso
libre, deja marcado lo que hay que conectar y anota un inventario. En el Studio es «Usar esta como base»: la IA solo conecta,
y Puzel comprueba que no se pierda ninguna página, botón ni acción (`src/partir/`, `src/comprobar/pantalla.ts`).

## Probar las reglas de calidad

Son 273 reglas; a cada app le tocan las de su tipo. `puzel reglas --comprobar` levanta la app con datos de prueba y
servicios simulados y la ataca; devuelve lo que falla de a pocas. `puzel reglas --owasp` muestra los 70 requisitos básicos
de OWASP y `puzel comparar`, qué tienen las apps grandes.

## Abrir tu agente con Puzel

Puzel no trae modelo propio: usa el agente que ya tienes.

```bash
puzel                       # detecta Claude Code, OpenCode o Codex, te deja elegir y lo abre ya conectado
puzel open opencode         # o directo con uno; la elección queda en puzel.json
```

Prepara el proyecto sin pisar tu configuración: agrega la entrada «puzel» a `.mcp.json` (Claude Code) u
`opencode.json`, escribe el agente `puzel` si falta y, para Codex, una sección marcada en `AGENTS.md` (el servidor MCP
se le pasa por `-c`, sin tocar `~/.codex/config.toml`).

## Encajar: `puzel fit`

Las piezas casi nunca calzan al 100 %. `puzel fit` las deja compilando gastando lo mínimo:

1. **Reglas fijas (0 tokens):** typecheck del proyecto, imports `@/` → relativos si no hay alias, paquetes que faltan.
2. **Modelo barato:** tu agente en modo no interactivo recibe solo el archivo, las líneas con error y el mensaje.
3. **Modelo fuerte:** solo si el barato no lo dejó compilando.

Después de cada escalón vuelve a correr el typecheck: decide el compilador, no el modelo. Los modelos se eligen en
`puzel.json` (`"models": { "cheap": "…", "strong": "…" }`); por defecto, Claude Code usa haiku → sonnet y OpenCode
un modelo gratuito de su catálogo. Dentro de una sesión, la herramienta MCP `puzel_fit` hace solo el escalón 0 y deja
el resto al propio agente.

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

`pnpm --filter @puzel/puzel build-index` lo regenera desde `packages/registry/dist/manifest.json` (se crea solo si
falta).
