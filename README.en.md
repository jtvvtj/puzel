<p align="center">
  <img src="assets/banner.svg" alt="Puzel" width="100%">
</p>

<h3 align="center">Build real apps by putting pieces together, like a jigsaw, without knowing how to code.</h3>

<p align="center">
  <a href="https://github.com/jtvvtj/puzel/releases"><img src="https://img.shields.io/badge/Windows-10%20%C2%B7%2011-297aa0?style=flat-square" alt="Windows 10 and 11"></a>
  <a href="https://github.com/jtvvtj/puzel/releases"><img src="https://img.shields.io/badge/Linux-AppImage%20%C2%B7%20.deb-297aa0?style=flat-square" alt="Linux: AppImage and .deb"></a>
  <a href="https://github.com/jtvvtj/puzel/releases"><img src="https://img.shields.io/badge/Mac-Apple%20Silicon%20%C2%B7%20Intel-297aa0?style=flat-square" alt="Mac: Apple Silicon and Intel"></a>
  <a href="https://github.com/jtvvtj/puzel/releases"><img src="https://img.shields.io/badge/version-0.7.0-17485d?style=flat-square" alt="Version 0.7.0"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-17485d?style=flat-square" alt="MIT license"></a>
  <a href="https://github.com/jtvvtj/puzel/actions/workflows/ci.yml"><img src="https://github.com/jtvvtj/puzel/actions/workflows/ci.yml/badge.svg?branch=main" alt="Tests (todo-paso)"></a>
</p>

<p align="center">
  <a href="https://puzelagent.com/en"><b>puzelagent.com</b></a> ·
  <a href="#install"><b>Install</b></a> ·
  <a href="#what-you-can-do"><b>What it does</b></a> ·
  <a href="#connection-store"><b>Connection store</b></a> ·
  <a href="#security"><b>Security</b></a> ·
  <a href="#documentation"><b>Docs</b></a> ·
  <a href="#contributing"><b>Contributing</b></a>
</p>

<p align="center">
  <a href="README.md">Español</a> · <b>English</b>
</p>

---

**Tell Puzel what you need and it builds the whole app: it tests it, shows you what is missing and lets you change it by chatting.** It joins ready-made pieces written by other people (accounts, payments, emails, pages) and asks the AI you choose to write only what is left. Everything runs on your computer: you do not need a Puzel account and there is no server of ours in between.

It works with the AI you already have: [OpenCode](https://opencode.ai) (it has free models), Claude Code or Codex.

<p align="center">
  <img src="assets/capturas/bienvenida.webp" alt="Puzel's welcome screen: create an app, start from a ready-made one, open a folder of yours or look for a piece (shown in Spanish)" width="70%">
</p>

---

## What you can do

<table>
<tr>
<td width="50%" valign="top">

### Create an app by describing it
You answer a few simple questions and watch the progress. Then you try it with fake payments and emails, and change it by chatting. Every change can be undone, and publishing is always your decision.

</td>
<td width="50%" valign="top">

### Start from an app that already exists
There are **12,433 open source apps**, checked for activity, licence and known security flaws. You browse them by screenshot and pick one. Before spending anything on AI, Puzel shows how the copy turned out, what it lacks and what fixing it would cost.

</td>
</tr>
<tr>
<td valign="top">

### Add real services
Take payments, send emails and messages, ship parcels, issue tax receipts or use AI, from the [Connection store](#connection-store): **390 services from 79 countries**.

</td>
<td valign="top">

### Know whether it is ready
Puzel starts your app and uses it the way a crowd of impatient customers would: **273 quality rules** taken from large apps (never charge twice, never sell what is out of stock, nobody sees someone else's data). You can also write **your own rules**: the AI follows them and Puzel checks the ones that can be checked.

</td>
</tr>
<tr>
<td valign="top">

### See inside without getting lost
The **piece map** shows what your app is made of, and the **architecture** view shows where each part lives. Your app, its code, its files and the terminal share one window.

</td>
<td valign="top">

### Open your own app, or look for pieces
Open a folder on your computer as it is and work on it in the same window. Or browse **9,792 pieces** from 68 libraries (buttons, menus, hero sections), each with its licence and credit.

</td>
</tr>
</table>

<p align="center">
  <img src="assets/capturas/apps-ya-hechas.webp" alt="Ready-made apps: cards with each app's screenshot, its type and how trustworthy it is (shown in Spanish)" width="90%">
  <br><sub>Ready-made apps: you choose by looking at them, not by reading code.</sub>
</p>

<p align="center">
  <img src="assets/capturas/mapa-de-piezas.webp" alt="An app's piece map: accounts, permissions, emails, backups, home page and search fitted together like a jigsaw (shown in Spanish)" width="90%">
  <br><sub>The piece map: each part of your app is a piece. Dotted ones are ideas you could add.</sub>
</p>

---

## Install

Download the program for your system from **[puzelagent.com](https://puzelagent.com/en)** or from **[Releases](https://github.com/jtvvtj/puzel/releases/latest)**. Each release includes `SHA256SUMS.txt`, with the fingerprint of every file, so you can check that it arrived intact.

| System | File | What you need |
|---|---|---|
| **Windows** 10 or 11 | `Puzel-Instalador.exe` | Nothing else. If you do not have WSL (Microsoft's Linux), Puzel offers to set it up the first time |
| **Linux** x86-64 | `Puzel-x86_64.AppImage` or `Puzel-amd64.deb` | Ubuntu 22.04 or newer, Debian 12 or newer, or a system based on them (Mint, Pop!_OS…) |
| **Mac** with an M1 chip or newer | `Puzel-Mac-AppleSilicon.dmg` | macOS 13 or newer |
| **Mac** with Intel | `Puzel-Mac-Intel.dmg` | macOS 13 or newer |

> [!NOTE]
> Puzel is not signed with a paid certificate, so every system shows a warning the first time you open it. That is expected: the steps are below. All of the code is in this repo for anyone who wants to review it.

### Windows

1. Open `Puzel-Instalador.exe`. If you see «Windows protected your PC», click **More info › Run anyway**.
2. It installs for your user only, without asking for administrator rights.
3. The first time, if you do not have WSL, Puzel offers to set it up. That step does ask for administrator rights and sometimes a restart.

### Linux

- **AppImage** (nothing to install): right-click › Properties › «Allow executing file as program», then double-click. Or in a terminal: `chmod +x Puzel-x86_64.AppImage && ./Puzel-x86_64.AppImage`.
- **.deb**: open it with your software installer, or `sudo apt install ./Puzel-amd64.deb`.

On Ubuntu 23.10 or newer you need to grant one permission so Puzel can isolate the AI: the «Review» screen tells you, and [the guide](docs/instalacion.md#ubuntu-2310-o-más-nuevo-sin-wsl) (Spanish) explains how.

### Mac: opening it the first time (no Apple account needed)

Which one? Apple menu › **About This Mac**: if it says «Chip» (M1, M2, M3…) it is Apple Silicon; if it says «Processor Intel», it is Intel.

1. Open the `.dmg` and drag **Puzel** into **Applications**.
2. Double-click it. The first time, macOS warns that it cannot verify who made it: close that warning.
3. Go to **System Settings › Privacy & Security**, scroll to the message about Puzel and click **Open Anyway**. It asks for your Mac password.
4. From then on it opens normally with a double-click.

On a Mac, Puzel works inside a small, separate Linux that comes bundled with it. The first time it prepares it on its own: about 400 MB to download and 4 GB of disk. That Linux **cannot see your Mac's files**, except a folder you open.

<details>
<summary><b>No desktop program: install from the terminal</b> (Linux and Windows with WSL)</summary>

<br>

```bash
curl -fsSL https://raw.githubusercontent.com/jtvvtj/puzel/main/install.sh | bash
puzel doctor     # checks that everything is in place
puzel crear      # opens the page to create your first app
```

Everything goes into `~/.puzel` (about 3 GB), without `sudo`. On a Mac, use the desktop program: installed this way Puzel opens, but it cannot isolate the AI, so «Crear» does not let it work. More options in [docs/instalacion.md](docs/instalacion.md) (Spanish).

</details>

---

## Connection store

What you can add to your app: take payments, send emails and messages, ship parcels, issue receipts and invoices, use AI and more. Each card says what it does, **how to try it without paying**, what you need to use it for real and which countries it works in.

| | |
|---:|---|
| **390** | services checked on their official pages |
| **79** | countries, plus the ones that work worldwide |
| **48** | ready for «Add to your app» in one click |
| **189** | can be tried for free |

By type: 153 payments, 72 receipts and invoices, 64 shipping, 45 sales and stores, 24 messaging, 17 data and calendars, 7 AI, and a few for automation, social networks and cloud.

**«Add to your app»** copies a small, tested file into your app and notes which keys it needs, **without their values**. You put the real keys in your app's `.env` file: Puzel does not write them, show them or hand them to the AI. Each of the 48 comes with a fake service so you can try it without an account. Ready today, among others: Mercado Pago, Transbank Webpay, Flow, Khipu, Stripe, PayPal, Wompi, Conekta, Redsys, Mercado Libre, Shopify, Bsale, OpenFactura, WhatsApp Business, Telegram, Discord, Slack, Twilio, Gmail, Resend, Google Sheets, Google Calendar, Google Maps, Notion, Airtable, n8n, OpenRouter, Groq, Mistral and Google AI Studio.

<p align="center">
  <img src="assets/capturas/tienda-de-conexiones.webp" alt="The Connection store: search box, filters by type and country, and cards for Bsale, Flow, Khipu, Mercado Libre, Mercado Pago and OpenFactura (shown in Spanish)" width="90%">
</p>

### Services that exist but have no open connection

Many important services (several shipping companies, banks, government services) **can be connected to an app, but not by just anyone**: the connection has to be requested as a business, with a contract, a sales representative, a minimum volume or a certification. Puzel does not hide them: it marks them **«API with a business contract»**, tells you **what to ask for and who to ask**, and suggests **alternatives you can use in the meantime** (for example, a shipping aggregator). 173 of the 390 require some paperwork like this, and for 88 it is the only way.

<p align="center">
  <img src="assets/capturas/api-con-contrato.webp" alt="The Chilexpress card: it exists, but its connection is not public; what to ask for and who to ask, and alternatives such as Shipit, Enviame and Bsale (shown in Spanish)" width="75%">
</p>

Names and logos belong to their owners; Puzel is not affiliated with them. A logo is only shown when the brand allows it; otherwise a neutral icon is used. Free limits change often, so every card shows the date it was checked.

---

## Languages

The screens, notices and messages of the program are in **Spanish, English and Simplified Chinese**. The first time it opens it uses your computer's language, and you can change it at any time in **Settings**.

<p align="center">
  <img src="assets/capturas/idioma-chino.webp" alt="The Ready-made apps page with Puzel in Simplified Chinese" width="80%">
</p>

Still only in Spanish: the guides, the requirements and conditions on each store card, and part of the app catalogue descriptions (being translated).

---

## How it works

```mermaid
flowchart LR
    T["You: say what you want"] --> V["The Puzel window"]
    subgraph MOTOR["The engine, on your computer"]
        P["Tested pieces"] --> A["The AI you chose, locked inside your app's folder"]
        A --> R["Tests: 273 rules, with fake payments and emails"]
        R -- "something missing" --> A
    end
    V --> P
    R --> APP["Your app, ready to try"]
    APP --> PUB["You publish only when you decide"]
```

1. **You say what you want**, or pick a ready-made app.
2. **Puzel puts in the pieces** that are already tested: accounts, permissions, emails, payments, backups.
3. **The AI writes only what is missing**, locked inside your app's folder.
4. **Puzel really tests it** and hands the failures back to the AI, a few at a time, until it passes.
5. **You look at it, change it by chatting and decide** when to publish it.

---

## Security

| | |
|---|---|
| **The AI works in isolation** | Claude Code and OpenCode only see your app's folder. They cannot see your other files, your drives, your terminals or your local network, and they reach the internet only over https. If the system cannot isolate them, Puzel does not let them run code. Isolation can be turned off, and Codex or a plain terminal are not isolated: the screen says so |
| **Puzel does not give your keys to the AI** | The store notes which keys are needed, never their values, and Puzel does not write or show them. You put them in your app's `.env`. Note: that file sits inside the folder the AI can see |
| **Your app is tested separately** | It is built, tested and shown in another isolated space, without internet. Payments, emails and AI are fake while you test |
| **Verifiable downloads** | Every release publishes the SHA-256 fingerprint of each installer, and «Update» installs nothing whose fingerprint does not match. From the release after 0.7.0 on, they are also signed with [cosign](docs/escritorio.md), and Puzel does not update to one without its signature |
| **Pieces with a known origin** | Each piece is copied with its author and licence. Puzel never writes outside your project |

What this covers and what it does not (for example, the AI can read the key of the AI service you chose, because it needs it): [SECURITY.md](SECURITY.md) (Spanish). Found a security flaw? Do not open an issue: follow the steps in that file.

---

### Cybersecurity: test your app before publishing it

> **New in version 0.7.0.**

1. **Rules.** Puzel checks the security rules that apply to your type of app (a store, a chat, a game…) and says which ones a person has to look at.
2. **A test on a copy.** If you authorize it, a group of AI agents looks for ways into a copy of your app, on your computer and with made-up data. It uses OpenCode: what the agents see of the copy travels to the AI model you choose. You set the maximum time and cost, and you can stop it.
3. **Report, fix and repeat.** You see what failed, with the evidence. You choose what to fix and Puzel repeats the test to check it. If one cannot be repeated automatically, it tells you.

Finding nothing does not mean there are no flaws. It does not test attacks that flood the site, tricks on people or your provider's servers.

---

## Who it is for

- **People with an idea who cannot code:** a store, bookings for their business, a blog, an app for their club. Puzel speaks plainly and explains every step.
- **People who are learning:** see how a real app is made, piece by piece. «Ready-made apps» also includes finished base programs (databases, Git, emulators) to look inside.
- **People who already code:** it saves the repetitive parts (accounts, payments, emails, tests) and warns about what is usually discovered too late. Puzel is also an MCP server for the assistant you already use.

What it is **not**: it does not replace a professional review before you handle real payments or sensitive data, and it never publishes anything unless you ask.

---

## See it working

<details>
<summary><b>The terminal, wherever you need it</b></summary>
<br>
<p align="center"><img src="assets/terminal.webp" alt="Puzel's terminal opens, starts OpenCode, is dragged and minimised" width="90%"></p>
</details>

<details>
<summary><b>See a font applied before choosing it</b></summary>
<br>
<p align="center"><img src="assets/letras.webp" alt="The same store with four different fonts" width="90%"></p>
</details>

<details>
<summary><b>What is missing, tests and versions</b></summary>
<br>
<p align="center"><img src="assets/paseo.webp" alt="A tour through What is missing, Tests, What to add, Versions, Pieces and Map" width="90%"></p>
</details>

---

## Documentation

The guides are in Spanish.

| Guide | What it covers |
|---|---|
| [The desktop program](docs/escritorio.md) | Installing it, the window, the terminal and how to verify downloads |
| [Installing from the terminal](docs/instalacion.md) | Other ways to install, update and uninstall |
| [Creating an app](docs/crear.md) | From idea to a working app, without coding |
| [Connection store](docs/conexiones.md) | How each service was checked and what each field means |
| [Adapters](docs/adaptadores.md) | How to add a new service to «Add to your app» |
| [Quality rules](docs/reglas.md) | All 273, by group, and how they are checked |
| [Results](docs/resultados.md) | With and without Puzel, and what they do not prove |
| [Puzel in the terminal](packages/puzel/README.md) | Commands, agents and MCP server |
| [Architecture](docs/arquitectura.md) | How it is built inside |
| [Piece licences](docs/licencias.md) | What can be used and how credit is given |

## Contributing

Puzel is open source and help is welcome, also from people who do not code: reporting a problem, proposing a rule or fixing a translation is a real contribution. You can write in Spanish or English.

- **Something is broken, or you have an idea:** [open an issue](https://github.com/jtvvtj/puzel/issues/new/choose).
- **You want to change something:** with Node 24 and pnpm 10,

  ```bash
  git clone https://github.com/jtvvtj/puzel && cd puzel
  corepack enable
  pnpm install
  pnpm dev        # opens http://localhost:5173
  ```

  then run `pnpm registry:build && pnpm puzel build-index` once, and `pnpm typecheck && pnpm test` before opening a pull request. [CONTRIBUTING.md](CONTRIBUTING.md) (Spanish) covers the rest.
- **A security flaw:** report it privately with [this form](https://github.com/jtvvtj/puzel/security/advisories/new).

Please be kind: [code of conduct](CODE_OF_CONDUCT.md) (Spanish). What changed in each version: [CHANGELOG.md](CHANGELOG.md) (Spanish).

## License

Puzel's own code is [MIT](LICENSE). Each piece keeps its author's licence: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), and Puzel records them in your project's `CREDITS.md`. React Bits, Animate UI and Aceternity UI do not allow their code to be redistributed: only their catalogue cards are here, and each person downloads them from the author if they want them.
