# Puzel — el IDE

Un fork liviano de VS Code (Code-OSS, licencia MIT) con Puzel adentro: editor, libro de piezas, canvas, vista previa
y tu agente (Claude Code, OpenCode o Codex) conectado a Puzel, en una sola ventana.

Es **una forma más** de usar tgh y Puzel. Lo de siempre sigue igual:

- `pnpm dev` / `puzel studio`: el Studio (libro, canvas, recursos) en el navegador.
- `puzel open`, `puzel plan`, `puzel add`…: Puzel en la terminal con tu agente.

## Cómo está hecho

No editamos VS Code a mano. Esta carpeta es una **receta** (como VSCodium): baja Code-OSS en una versión fija, le
aplica la marca y la integración, y lo compila. Actualizar = cambiar `VSCODE_VERSION` y volver a compilar.

| Archivo | Qué hace |
|---|---|
| `VSCODE_VERSION` | Tag de `microsoft/vscode` que se compila. |
| `product.puzel.json` | Marca «Puzel», carpetas de datos propias (`~/.puzel-ide`), galería Open VSX. |
| `extension/` | La integración (JavaScript plano, sin dependencias): panel Puzel, libro/canvas en paneles, «Pedir a Puzel», agente, crear app, vista previa. Va incluida en el IDE; no se publica aparte. |
| `icons/` | Ícono de la app (`puzel.svg` y PNG). |
| `patches/` | Cambios al código de VS Code, si hacen falta (hoy ninguno: todo va por la integración y `product.json`). |
| `prepare.mjs` | Aplica todo lo anterior sobre un checkout de VS Code. |
| `build.sh` | Clona, prepara, instala y compila la versión Linux x64. |

## Compilar (Linux / WSL)

Requisitos (Ubuntu): `sudo apt-get install -y build-essential python3 libx11-dev libxkbfile-dev libsecret-1-dev libkrb5-dev`
y [nvm](https://github.com/nvm-sh/nvm) (el script instala la versión de Node que pide VS Code).

```sh
apps/ide/build.sh            # trabaja en ~/puzel-ide-build (ocupa ~5–10 GB)
puzel ide ~/mi-proyecto      # abre el IDE en una carpeta
```

En WSL, el IDE se abre con WSLg. La versión para Windows se compila en Windows (Node, Python y Visual Studio Build
Tools) con la misma receta (`gulp vscode-win32-x64-min`).

## Qué trae

- **Panel «Puzel»** en la barra lateral: Inicio, Mi app, Piezas, Diseñar a mano, Apps ya hechas, Íconos y letras.
- **Colores de Puzel** (`extension/temas/`), claro y oscuro según el sistema, y sin la bienvenida de VS Code.
- **Crear app con Puzel**: escribes el pedido y Puzel crea el proyecto, encaja las piezas, instala y compila
  (`puzel plan --add`), sin gastar tokens. Luego abre `src/page.tsx`.
- **Las páginas de Puzel**: el Studio local en un panel. Si no está corriendo, el IDE lo levanta y lo detiene
  al cerrar.
- **Pedir a Puzel**: en la ficha de una pieza del libro, encaja esa pieza en la carpeta abierta (`puzel add`).
- **Agente**: terminal con `puzel open` (Claude Code, OpenCode o Codex ya conectados al MCP de Puzel).
- **Ver mi app**: enciende la página (puerto 5180) y, si la app guarda datos, también su servidor (puerto 3000).

## Límites (por ser un fork)

- No se llama ni usa el logo de «Visual Studio Code».
- Extensiones desde **Open VSX** (el marketplace de Microsoft no permite forks).
- La extensión Remote-WSL de Microsoft no funciona en forks: en Windows usa «Open Remote - WSL» de Open VSX, o
  corre el IDE dentro de WSL.
- Seguridad: el panel del Studio solo carga la dirección del Studio local (CSP), y de él solo se acepta un id de
  pieza con formato `librería/nombre`, que se pasa a `puzel add` sin shell.
