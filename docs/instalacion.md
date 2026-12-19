# Instalación

## En una línea (Linux, macOS, Windows con WSL)

```bash
curl -fsSL https://raw.githubusercontent.com/jtvvtj/puzel/main/install.sh | bash
```

Necesita `git`, `curl`, `tar` y unos 3 GB. Deja todo en `~/.puzel` y el comando en `~/.local/bin/puzel`. Si no tienes Node 24, baja la versión oficial a `~/.puzel/node` y comprueba su huella; no cambia el Node de tu sistema.

| Opción | Qué hace |
|---|---|
| `--sin-navegador` | No descarga Chromium. Las reglas que miran las páginas quedan sin probar |
| `PUZEL_HOME=/otra/carpeta` | Instala en otro lugar |

## Desde una copia del repo

```bash
git clone https://github.com/jtvvtj/puzel && cd puzel
./install.sh          # usa esta misma carpeta
```

Mientras el repo sea privado, clónalo con `gh repo clone jtvvtj/puzel`: la línea con `curl` funcionará cuando sea público.

## Ubuntu 23.10 o más nuevo (sin WSL)

Ubuntu bloquea el mecanismo con que Puzel aísla al asistente, y sin él «Crear» no lo abre. `puzel doctor` lo detecta y da el comando para permitirlo. Ese comando quita una protección extra de Ubuntu para todos los programas: decide tú si te conviene. Lo demás funciona igual.

## Windows

Instala WSL (`wsl --install` en PowerShell como administrador, y reinicia). Abre «Ubuntu» y usa la línea de arriba.

## El asistente

Puzel no trae un modelo. El más simple para empezar es OpenCode, que tiene modelos gratis: <https://opencode.ai>. También sirven Claude Code y Codex (Codex no está en la página «Crear»).

## Actualizar y revisar

```bash
puzel update
puzel doctor
```

## Desinstalar

Borra las carpetas `~/.puzel` y `~/.cache/puzel`, y el archivo `~/.local/bin/puzel`. Tus apps siguen en `~/Puzel`.
