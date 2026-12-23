# Instalación

La forma más simple es el programa de escritorio: bájalo de [puzelagent.com](https://puzelagent.com) y sigue los pasos de [escritorio.md](escritorio.md#instalarlo). En Mac, la primera vez hay que permitirlo en **Ajustes del Sistema › Privacidad y seguridad › Abrir igualmente**.

| Sistema | Archivo | Qué necesitas |
|---|---|---|
| **Windows** 10 u 11 | `Puzel-Instalador.exe` | Nada más. Si no tienes WSL (el Linux de Microsoft), Puzel ofrece prepararlo la primera vez |
| **Linux** x86-64 | `Puzel-x86_64.AppImage` o `Puzel-amd64.deb` | Ubuntu 22.04 o más nuevo, Debian 12 o más nuevo, o uno basado en ellos (Mint, Pop!_OS…) |
| **Mac** con chip M1 o más nuevo | `Puzel-Mac-AppleSilicon.dmg` | macOS 13 o más nuevo |
| **Mac** con Intel | `Puzel-Mac-Intel.dmg` | macOS 13 o más nuevo |

Lo que sigue es para instalarlo desde la terminal.

En un Mac usa el programa de escritorio. La línea de abajo también instala ahí, pero sin él Puzel no puede encerrar a la IA y «Crear» no la deja trabajar.

## En una línea (Linux y Windows con WSL)

```bash
curl -fsSL https://raw.githubusercontent.com/jtvvtj/puzel/main/install.sh | bash
```

```bash
puzel doctor     # revisa que esté todo
puzel crear      # abre la página para crear tu primera app
```

Necesita `git`, `curl`, `tar` y unos 3 GB, y no usa `sudo`. Deja todo en `~/.puzel` y el comando en `~/.local/bin/puzel`. Si no tienes Node 24, baja la versión oficial a `~/.puzel/node` y comprueba su huella; no cambia el Node de tu sistema.

| Opción | Qué hace |
|---|---|
| `--sin-navegador` | No descarga Chromium. Las reglas que miran las páginas quedan sin probar |
| `PUZEL_HOME=/otra/carpeta` | Instala en otro lugar |

## Desde una copia del repo

```bash
git clone https://github.com/jtvvtj/puzel && cd puzel
./install.sh          # usa esta misma carpeta
```

## Ubuntu 23.10 o más nuevo (sin WSL)

Ubuntu bloquea el mecanismo con que Puzel aísla al asistente, y sin él «Crear» no lo abre. Pasa igual con el AppImage, con el `.deb` y al instalar desde la terminal. Para permitirlo:

```bash
echo kernel.apparmor_restrict_unprivileged_userns=0 | sudo tee /etc/sysctl.d/60-puzel.conf && sudo sysctl --system
```

Ese comando quita una protección extra de Ubuntu para todos los programas: decide tú si te conviene. Lo demás funciona igual.

## Windows

Instala WSL (`wsl --install` en PowerShell como administrador, y reinicia). Abre «Ubuntu» y usa la línea de arriba.

## El asistente

Puzel no trae un modelo. El más simple para empezar es [OpenCode](https://opencode.ai), que tiene modelos gratis. También sirven [Claude Code](https://claude.com/product/claude-code) y [Codex](https://openai.com/codex/).

Codex funciona con una cuenta de ChatGPT, también la gratis, que tiene un cupo limitado. Para instalarlo y entrar a tu cuenta:

```bash
npm i -g @openai/codex
codex login
```

Con cualquiera de los tres, la página **Conectar** te dice si ya entraste a tu cuenta y, si falta, tiene el botón «Iniciar sesión». La sección Ciberseguridad usa OpenCode.

## Actualizar y revisar

```bash
puzel update
puzel doctor
```

## Desinstalar

Borra las carpetas `~/.puzel` y `~/.cache/puzel`, y el archivo `~/.local/bin/puzel`. Tus apps siguen en `~/Puzel`.
