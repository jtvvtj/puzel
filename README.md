<p align="center">
  <a href="https://puzelagent.com/en"><img src="assets/readme/banner.svg" alt="Puzel. Build software piece by piece" width="100%"></a>
</p>

<h1 align="center">Puzel</h1>

<p align="center">
  <strong>Tell it what you need and get a complete, tested app. No coding required.</strong>
</p>

<p align="center">
  <a href="https://puzelagent.com/en">puzelagent.com</a> ·
  <a href="#documentation">Docs</a> ·
  <a href="https://github.com/jtvvtj/puzel/releases">Releases</a> ·
  <a href="LICENSE">MIT</a>
</p>

Puzel is a free desktop program that builds apps the way you do a jigsaw. It fits together pieces that already work, such as accounts, payments, emails and pages, and the AI you choose writes only what is missing. Then it tests the result and tells you, in plain words, what still needs fixing.

It runs on your computer. There is no Puzel account and no server of ours in between. You bring the AI: [OpenCode](https://opencode.ai), which has free models, [Claude Code](https://claude.com/product/claude-code) or [Codex](https://openai.com/codex/). If you already run a model on your own computer, you can use that too.

<p align="center">
  <img src="assets/capturas/en/hechas.webp" alt="Puzel's Ready-made apps screen in the dark theme, with the same screen in the light theme behind it" width="100%">
</p>

<table>
<tr>
<td width="250" align="center"><h3>273</h3><sub>quality rules</sub><br><br></td>
<td width="250" align="center"><h3>12,433</h3><sub>open source apps</sub><br><br></td>
<td width="250" align="center"><h3>390</h3><sub>services to connect</sub><br><br></td>
<td width="250" align="center"><h3>0</h3><sub>accounts with us</sub><br><br></td>
</tr>
</table>

## Install

<table>
<tr>
<td width="320" align="center" valign="top"><br>
<img src="assets/readme/windows.svg" width="44" height="44" alt=""><br>
<strong>Windows</strong><br>
<sub>Windows 10 or 11</sub><br><br>
<a href="https://github.com/jtvvtj/puzel/releases/latest/download/Puzel-Instalador.exe"><img src="assets/readme/download-windows.svg" width="176" alt="Download for Windows"></a><br><br>
</td>
<td width="320" align="center" valign="top"><br>
<img src="assets/readme/mac.svg" width="44" height="44" alt=""><br>
<strong>Mac</strong><br>
<sub>macOS 13 or later</sub><br><br>
<a href="https://github.com/jtvvtj/puzel/releases/latest/download/Puzel-Mac-AppleSilicon.dmg"><img src="assets/readme/download-apple-silicon.svg" width="176" alt="Download for Apple silicon"></a><br>
<a href="https://github.com/jtvvtj/puzel/releases/latest/download/Puzel-Mac-Intel.dmg"><img src="assets/readme/download-intel.svg" width="176" alt="Download for Intel"></a><br><br>
</td>
<td width="320" align="center" valign="top"><br>
<img src="assets/readme/linux.svg" width="44" height="44" alt=""><br>
<strong>Linux</strong><br>
<sub>Ubuntu 22.04, Debian 12 or later</sub><br><br>
<a href="https://github.com/jtvvtj/puzel/releases/latest/download/Puzel-x86_64.AppImage"><img src="assets/readme/download-appimage.svg" width="176" alt="Download the AppImage"></a><br>
<a href="https://github.com/jtvvtj/puzel/releases/latest/download/Puzel-amd64.deb"><img src="assets/readme/download-deb.svg" width="176" alt="Download the .deb"></a><br><br>
</td>
</tr>
</table>

**Your system will ask the first time.** That's normal for a free, new program like this one: we haven't paid for Microsoft's and Apple's certificates yet. Here's how to open it:

- **Windows:** click **More info**, then **Run anyway**. The AI works inside WSL, Microsoft's Linux for Windows. If you don't have it, Puzel offers to set it up, which needs administrator rights and sometimes a restart.
- **Mac:** pick Apple silicon for an M1 chip or newer (check Apple menu › About This Mac). Close the warning, go to **System Settings › Privacy & Security** and click **Open Anyway**. Puzel then prepares a small Linux of its own: about 400 MB to download and 4 GB of disk.
- **Linux:** for 64-bit Intel or AMD computers. Allow the AppImage to run as a program, or install the `.deb`. Ubuntu 23.10 and later also need [one permission](docs/instalacion.md#ubuntu-2310-o-más-nuevo-sin-wsl) before Puzel can sandbox the AI.

The full walkthrough is in the [desktop guide](docs/escritorio.md#instalarlo) (in Spanish).

<details>
<summary><strong>Install from the terminal instead</strong> (Linux, or Windows with WSL)</summary>

<br>

```bash
curl -fsSL https://raw.githubusercontent.com/jtvvtj/puzel/main/install.sh | bash
puzel doctor     # checks that everything is in place
puzel crear      # opens the page where you create your first app
```

It puts everything in `~/.puzel` (about 3 GB) and doesn't use `sudo`. On a Mac, use the desktop program: without it, Puzel can't sandbox the AI and won't let it build. See the [installation guide](docs/instalacion.md) (in Spanish).

</details>

## A look inside

### Start from an app that already works

**Ready-made apps**, in the picture above, holds 12,433 open source apps and programs, checked for activity, license and known security flaws. Pick one and Puzel copies it whole. Before you spend anything on AI, it shows how the copy turned out, what it still lacks and roughly what fixing it would cost. You can also open a folder of your own and work on it as it is.

<img align="right" width="440" src="assets/capturas/en/crear.webp" alt="The Create screen: what do you want to make?">

### Or create one from scratch

Say what you want in your own words, or pick a type: a store, bookings, courses, a blog, a chat, deliveries, a game, a phone app and more. Answer a few questions and follow the progress.

Then try it with pretend payments and emails, and ask for changes the way you would ask a person.
<br clear="all">

<img align="right" width="440" src="assets/capturas/en/piezas.webp" alt="The Pieces library, with a preview of each piece">

### Pieces

Buttons, menus, prices, whole page sections: 9,327 pieces from 65 libraries, plus 465 more that you download from their authors. See each one working, edit its code live and check its license before you use it. Puzel adds the credit to its author for you.
<br clear="all">

<img align="right" width="440" src="assets/capturas/en/mapa.webp" alt="The Pieces map: accounts, permissions, emails and backups fitted together">

### Pieces map

Your app as a jigsaw: accounts, permissions, emails, backups, pages. Tap a piece to see its files, its provider, what it connects with and what you can change.
<br clear="all">

<img align="right" width="440" src="assets/capturas/en/arquitectura.webp" alt="The system design of an app: browser, server, database and Stripe, with the connections between them">

### Architecture

Puzel reads your code and draws two maps. **System design** shows how the parts talk to each other, and lets you follow a request step by step. **Infrastructure** shows where each part runs and its approximate monthly cost, from the providers' public prices.

Each part points to the file it was found in. Anything you set up by hand, you can add yourself.

If your app uses AWS, an AI can also review it against the [AWS Well-Architected](https://github.com/aws/agent-toolkit-for-aws) guide. It reads a copy of your code, never your AWS account, and tells you what to do first.
<br clear="all">

<img align="right" width="440" src="assets/capturas/en/revisar.webp" alt="The Review screen, with findings grouped by type and the file each one is in">

### Review

What needs attention, sorted by type, file or urgency, with the reason it matters:

- **General rules** that any software should meet
- **Usage tests:** Puzel runs your app like a crowd in a hurry. Is anyone charged twice? Can they see someone else's data?
- **How it's built** and **Clean code:** how the code is organized and written
- **My rules**, the ones you write
<br clear="all">

<img align="right" width="440" src="assets/capturas/en/reglas.webp" alt="The My rules tab, with each rule and whether the app meets it">

### My rules

Write what your app must always do, in your own words, for one app, for all apps of its type or for every app. The AI takes your rules into account when it builds or changes the app.

To check a rule, the AI proposes a test and you approve it. What can't be tested automatically is left for you to review.
<br clear="all">

<img align="right" width="440" src="assets/capturas/en/ciber.webp" alt="A Cybersecurity report: ways in, how serious each one is and how to fix it">

### Cybersecurity

Puzel checks the security rules for your type of app. If you authorize it, AI agents then try to break into a copy, on your computer and with made-up data, within the time and cost you set. You see the evidence, choose what to fix, and Puzel repeats the test.

The agents run on OpenCode, and what they see of the copy goes to the model you pick. Finding nothing doesn't prove there is nothing to find: if your app handles money or sensitive data, have a professional review it too. [More about it](docs/ciberseguridad.md) (in Spanish).
<br clear="all">

<img align="right" width="440" src="assets/capturas/en/tienda.webp" alt="The Connection store, with services filtered by type and country">

### Connection store

Payments, shipping, invoices, messages: 390 services from 79 countries. 48 can be added to your app in one click, each with a simulated version to test without an account.

For the rest, Puzel explains what you need. Some require a business contract, and it says so.
<br clear="all">

<img align="right" width="440" src="assets/capturas/en/terminar.webp" alt="The Finish screen, with what is left to do before publishing">

### Finish

What your app still needs, in three columns: what is required, what is optional and how to put it online, which opens once the required part is done. If a security failure comes back, it tells you not to publish yet.

Puzel explains where your app can live, what that costs and each step to take. It never publishes on its own.
<br clear="all">

<img align="right" width="440" src="assets/capturas/en/notas.webp" alt="The Notes board, with colored paper notes">

### Notes

A board for what you don't want to forget. Link a note to a piece, a file or a page, and tap it to go there. Notes stay on your computer, and the AI reads one only when you tap **Ask the AI**.
<br clear="all">

<img align="right" width="440" src="assets/capturas/en/codigo.webp" alt="Source Control: a file before and after, additions in green and deletions in red">

### Files and source control

If you code, it's all there: an editor next to your running app, changes side by side as in VS Code, a timeline for each file and a graph of versions. You can undo a single change.

Your apps are ordinary folders, so any developer can carry on without Puzel.
<br clear="all">

### And also

| Part | What it's for |
|---|---|
| **Chat** | Ask questions or request changes. You decide whether the AI asks before each change or command, and see what the conversation has cost |
| **Two AI tools** | For long jobs. They can take turns, so one continues when the other runs out of usage, or one can plan and review while the other writes. You approve the task list first ([guide](docs/dos-ia.md)) |
| **AI on your computer** | Use a model from Ollama, LM Studio, llama.cpp, LocalAI, vLLM or Jan. We tested it with simulated servers, not yet with real models ([guide](docs/ia-local.md)) |
| **Terminal** | Claude Code, OpenCode, Codex, Linux or PowerShell, in tabs, inside the same window. Here, Codex can see your whole computer |
| **Versions** | Saved before every change. Going back doesn't delete orders or accounts |
| **Try a change** | Puzel makes it in a copy. You compare before and after, then decide |
| **Icons and fonts** | See them on your own app before choosing, without using AI |
| **Design by hand** | Drag pieces onto a canvas and export a web or phone project |
| **Connect** | Your AI and your hosting accounts, with several accounts per service |
| **Save a copy** | To a private GitHub repository, without your keys or your users' data |

Puzel speaks English, Spanish and Simplified Chinese.

## Learned from the apps people already use

Puzel doesn't guess what a good app looks like. It compares yours with apps of the same kind, across **14 types**, on three levels:

| | Compared with | What you get |
|---|---|---|
| **Features** | 40 well-known products, by type | What they offer and yours doesn't have yet |
| **Code** | 220 large open source programs, such as Mastodon, Discourse and Signal | Rules, most of them linked to the exact lines that solve them |
| **Infrastructure** | 3,335 open source apps, sorted into 143 setups | How apps like yours are hosted, and what each setup costs per month |

<details>
<summary><strong>See the 14 types and who they are compared with</strong></summary>

<br>

| Type | Features compared with | Open source reference |
|---|---|---|
| Store | SHEIN, Mercado Libre, Falabella | Saleor |
| Learning | Duolingo, Khan Academy, Coursera | Anki |
| Bookings | Booking, OpenTable, Ticketmaster | Cal |
| Chat and community | WhatsApp, Instagram, Discord | Mastodon |
| Subscriptions | Notion, Slack, Trello | Dub |
| Accounting | QuickBooks, Xero, Nubox | Apache Fineract |
| Health | Doctoralia, Epic MyChart | Medplum |
| Files | Google Drive, Dropbox, Google Photos | Nextcloud |
| News and blogs | The New York Times, Medium, BBC Mundo | Ghost |
| AI assistant | ChatGPT, Claude, Intercom | Chatwoot |
| Phone app | Google Keep, Evernote | Signal |
| Delivery | PedidosYa, Uber Eats, Rappi | Fleetbase |
| Game | Chess.com, Lichess, Among Us | Lichess |
| Video | YouTube, Vimeo, Twitch | PeerTube |

</details>

For products whose code is private, Puzel compares only the features anyone can see. Code and infrastructure come from open source projects. None of these companies is affiliated with Puzel. [Every source](docs/reglas/FUENTES.md) is listed (in Spanish).

## Quality from the start, even with inexpensive models

As an app grows, things get forgotten: a check here, a permission there. Puzel keeps the rules in front of the AI from the first line of code, so quality isn't something you fix at the end.

That means you don't need the newest, most expensive model. We built the same 14 apps with two inexpensive models from OpenCode, first alone and then with Puzel, and checked every app rule by rule:

| | Rules met, of 273 | AI cost, all 14 apps |
|---|---:|---:|
| Hy4 Flash alone | 113 | $0.53 |
| **Hy4 Flash with Puzel** | **273** | $0.64 |
| Muse Ember 1.1 alone | 129 | $0.49 |
| **Muse Ember 1.1 with Puzel** | **273** | $0.69 |

That is about 5 cents per app. It costs a little more than the model alone because the AI does more work: it builds, gets tested and fixes what failed.

**The rules aren't just ours.** They lean on standards such as [OWASP](docs/reglas.md) and NIST, on the projects above and, for clean code, on Robert C. Martin's *Clean Code* and *Clean Architecture*, among others. And the list is open: add your own rules, or [suggest one for everybody](https://github.com/jtvvtj/puzel/issues/new/choose).

<sub>How we measured: December 2026, one final run per app, some repeated after we fixed Puzel. A rule counts only if every app it applies to meets it. Puzel shows the AI almost the same checks while it works; in checks it was never told about, the difference is small. <a href="docs/resultados.md">Full results</a> (in Spanish) · <a href="packages/bench/README.md">Run it yourself</a></sub>

## Security

- **The AI sees only your app's folder.** In the chat, when creating an app and when changing it, Claude Code, OpenCode and Codex run in a sandbox: they can't open your other files or reach your local network. If your system can't sandbox them, Puzel won't let them build.
- **The terminal is different.** Claude Code and OpenCode open in that same sandbox, and you can turn it off. Codex opens without it, so there it can see all the files on your computer, like any program you open in a terminal. Puzel says so on screen. If you'd rather not allow that, use Codex from the chat.
- **Your keys stay with you.** Puzel notes which keys your app needs, never their values. You put them in the app's `.env` file, which is inside the folder the AI can see.
- **Your app is tested apart**, in its own sandbox with no internet and with simulated payments, emails and AI.
- **Downloads can be verified.** Every release lists the SHA-256 checksum of each file. Starting with 0.7.1, they are also [signed](docs/escritorio.md#comprobar-que-la-descarga-es-de-puzel-firma), and Puzel only updates to versions that carry its signature.

[SECURITY.md](SECURITY.md) covers the limits and how to report a vulnerability privately.

## Documentation

The guides are written in Spanish.

| Guide | What it covers |
|---|---|
| [Desktop program](docs/escritorio.md) | Installing it, the window, the terminal, verifying downloads |
| [Terminal installation](docs/instalacion.md) | Other ways to install, update and uninstall |
| [Creating an app](docs/crear.md) | Who it's for, and the way from an idea to a working app |
| [Connection store](docs/conexiones.md) | What each service needs, and how we checked it |
| [Quality rules](docs/reglas.md) | All 273, and where they come from |
| [Command line and MCP server](packages/puzel/README.md) | Using Puzel with the coding assistant you already have |
| [Architecture](docs/arquitectura.md) | How Puzel itself is built |

See [all the guides](docs/README.md) or [what changed in each version](CHANGELOG.md).

## Contributing

You don't need to code to help: report a problem, suggest a rule or fix a translation. Write in English or Spanish, whichever you prefer.

- **Found a bug or have an idea?** [Open an issue](https://github.com/jtvvtj/puzel/issues/new/choose).
- **Want to change the code?** You need Node 24 and pnpm 10. On Windows, work inside WSL.

  ```bash
  git clone https://github.com/jtvvtj/puzel && cd puzel
  corepack enable && pnpm install
  pnpm dev        # opens the interface at http://localhost:5173
  ```

  [CONTRIBUTING.md](CONTRIBUTING.md) has the full setup, the tests and a map of the code. Please also read the [code of conduct](CODE_OF_CONDUCT.md).

## License

Puzel's own code is [MIT](LICENSE). Every piece keeps [its author's license](THIRD_PARTY_NOTICES.md), and Puzel records the credits in your project. React Bits, Animate UI and Aceternity UI don't allow redistribution, so this repo only lists them; you download them from their authors.
