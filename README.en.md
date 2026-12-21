<p align="center">
  <img src="assets/portada.png" alt="Puzel: an app assembled from pieces of different sets" width="100%">
</p>

# Puzel

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-1f6f54?style=for-the-badge" alt="MIT License"></a>
  <a href="README.md"><img src="https://img.shields.io/badge/Lang-Español-c4512d?style=for-the-badge" alt="Español"></a>
</p>

**Say what you need; Puzel assembles the whole app, tests it and tells you what is missing.** It works like a jigsaw: it joins ready-made pieces from many libraries, asks the AI you choose to write only what is left, and then attacks the result the way a crowd of impatient customers would.

It uses the assistant you already have: [OpenCode](https://opencode.ai) (free models available), Claude Code or Codex. Everything runs on your computer. The interface and the docs are in Spanish.

<p align="center"><img src="assets/terminal.webp" alt="Puzel's terminal opens, starts OpenCode, is dragged and minimised" width="90%"></p>

- **No coding needed.** `puzel crear` asks simple questions, shows progress, opens the app with fake emails and payments, and explains how to publish it. Mercado Pago payments and Resend emails are built in: just add your keys. Publishing is always your decision.
- **273 quality rules**, taken from large open-source apps, each with a real example. Puzel starts your app and tests them: double charges, overselling, reading someone else's data…
- **14 kinds of app:** store, courses, bookings, chat, subscriptions, accounting, health records, files, blog, AI, mobile, delivery with maps, games and video.
- **One window (Windows).** Your running app, its code and a floating terminal you can drag out without stopping what runs. Installers for Windows (`.exe`), Linux (`.AppImage`, `.deb`) and Mac (`.dmg`, Apple Silicon and Intel) on the [Releases](https://github.com/jtvvtj/puzel/releases) page, each checked with `SHA256SUMS.txt`. How to open it the first time: [docs/escritorio.md](docs/escritorio.md#instalarlo) (Spanish).
- **Cheap models.** In our tests two low-cost models met every rule for 2 to 18 US cents per app. [The numbers and their limits](docs/resultados.md) (Spanish).
- **Over 9,000 pieces** from 45 libraries, with licence and credit. They are copied into your project.
- **Start from an existing app.** Pick an open source Next.js app by its screenshot; Puzel keeps all of it, adds tested accounts and payments underneath, and checks that nothing was lost. [Guide](docs/crear.md) (Spanish).
- **Isolated assistant.** In «Crear» it only sees your app's folder. [What that covers and what it does not](SECURITY.md) (Spanish).

## Install (Linux, macOS, Windows with WSL)

```bash
curl -fsSL https://raw.githubusercontent.com/jtvvtj/puzel/main/install.sh | bash
puzel doctor
puzel crear
```

It installs into `~/.puzel` (about 3 GB), without `sudo`. «Crear» needs Linux or WSL, where the assistant can be isolated; the rest also works on macOS.

Puzel is also an MCP server: `puzel agents --out your-project` writes the configuration for Claude Code, OpenCode, Codex and ChatGPT.

## Licence

Puzel's own code is [MIT](LICENSE). Each piece keeps its author's licence: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
