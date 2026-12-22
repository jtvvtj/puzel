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

It runs on your computer. There is no Puzel account and no server of ours in between. You bring the AI: [OpenCode](https://opencode.ai), which has free models, Claude Code or Codex.

<p align="center">
  <img src="assets/capturas/en/hechas.webp" alt="Puzel's Ready-made apps screen: open source apps with a picture of each one" width="100%">
</p>

<table>
<tr>
<td align="center" valign="top" width="25%"><h3>273 rules</h3><sub>to test apps, by type</sub></td>
<td align="center" valign="top" width="25%"><h3>12,433 apps</h3><sub>open source, ready to start from</sub></td>
<td align="center" valign="top" width="25%"><h3>390 services</h3><sub>to connect, from 79 countries</sub></td>
<td align="center" valign="top" width="25%"><h3>0 accounts</h3><sub>to create with us</sub></td>
</tr>
</table>

## Install

<table>
<tr>
<td width="320" align="center" valign="top">
<br>
<img src="assets/readme/windows.svg" width="44" height="44" alt=""><br>
<strong>Windows</strong><br>
<sub>Windows 10 or 11</sub><br><br>
<a href="https://github.com/jtvvtj/puzel/releases/latest/download/Puzel-Instalador.exe"><img src="assets/readme/download-windows.svg" width="176" alt="Download for Windows"></a>
<br><br>
</td>
<td width="320" align="center" valign="top">
<br>
<img src="assets/readme/mac.svg" width="44" height="44" alt=""><br>
<strong>Mac</strong><br>
<sub>macOS 13 or later</sub><br><br>
<a href="https://github.com/jtvvtj/puzel/releases/latest/download/Puzel-Mac-AppleSilicon.dmg"><img src="assets/readme/download-apple-silicon.svg" width="176" alt="Download for Apple silicon"></a><br>
<a href="https://github.com/jtvvtj/puzel/releases/latest/download/Puzel-Mac-Intel.dmg"><img src="assets/readme/download-intel.svg" width="176" alt="Download for Intel"></a>
<br><br>
</td>
<td width="320" align="center" valign="top">
<br>
<img src="assets/readme/linux.svg" width="44" height="44" alt=""><br>
<strong>Linux</strong><br>
<sub>Ubuntu 22.04, Debian 12 or later, x86-64</sub><br><br>
<a href="https://github.com/jtvvtj/puzel/releases/latest/download/Puzel-x86_64.AppImage"><img src="assets/readme/download-appimage.svg" width="176" alt="Download the AppImage"></a><br>
<a href="https://github.com/jtvvtj/puzel/releases/latest/download/Puzel-amd64.deb"><img src="assets/readme/download-deb.svg" width="176" alt="Download the .deb"></a>
<br><br>
</td>
</tr>
</table>

**Expect a warning the first time you open it.** The installers don't carry a paid commercial signature, so your system will ask before running them:

- **Windows:** click **More info**, then **Run anyway**. The AI works inside WSL, Microsoft's Linux for Windows. If you don't have it, Puzel offers to set it up, which needs administrator rights and sometimes a restart.
- **Mac:** pick Apple silicon for an M1 chip or newer (check Apple menu › About This Mac). Close the warning, go to **System Settings › Privacy & Security** and click **Open Anyway**. Puzel then prepares a small Linux of its own: about 400 MB to download and 4 GB of disk.
- **Linux:** allow the AppImage to run as a program, or install the `.deb`. Ubuntu 23.10 and later also need [one permission](docs/instalacion.md#ubuntu-2310-o-más-nuevo-sin-wsl) before Puzel can sandbox the AI.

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

## What it does

<table>
<tr>
<td width="50%" valign="top">
<h3>Starts from your idea</h3>
Answer a few simple questions and watch the app take shape. Try it with pretend payments and emails, then ask for changes in your own words. You can undo any of them.
</td>
<td width="50%" valign="top">
<h3>Or from an app that already works</h3>
Browse 12,433 open source apps, checked for activity, license and known security flaws. Before you spend anything on AI, Puzel shows what a copy still lacks and roughly what fixing it would cost.
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="assets/capturas/en/revisar.webp" alt="The Review screen, listing what an app still needs" width="100%">
<h3>Tells you what's missing</h3>
Puzel uses your app like a crowd of customers in a hurry and checks the rules that apply to it, out of 273: that nobody is charged twice, for example, or sees someone else's data.
</td>
<td width="50%" valign="top">
<img src="assets/capturas/en/tienda.webp" alt="The Connection store, with services filtered by type and country" width="100%">
<h3>Connects real services</h3>
Payments, shipping, invoices, messages: 390 services from 79 countries. 48 can be added in one click; for the rest, Puzel explains what you need. Some require a business contract, and it says so.
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="assets/capturas/en/mapa.webp" alt="The Pieces map of an app: accounts, permissions, emails and backups fitted together" width="100%">
<h3>Shows how it's built</h3>
The Pieces map shows what your app is made of. The Architecture view is drawn from its actual code. To add something new, pick from 9,792 interface pieces in 68 libraries, each with its license and credit.
</td>
<td width="50%" valign="top">
<img src="assets/capturas/en/codigo.webp" alt="Changes to a file side by side, additions in green and deletions in red" width="100%">
<h3>Keeps the code in your hands</h3>
Your app, its files, its changes and a terminal share one window. Open a folder you already have and work on it as it is. Your apps are ordinary folders, and any developer can take over without Puzel.
</td>
</tr>
</table>

Puzel speaks English, Spanish and Simplified Chinese.

## Before you publish

### Cybersecurity

<p align="center">
  <img src="assets/capturas/en/ciber.webp" alt="The Cybersecurity section of Puzel" width="100%">
</p>

Puzel checks the security rules for your type of app. If you authorize it, a group of AI agents then tries to break into a copy of it, on your computer and with made-up data. You set the limits on time and cost. You get a report with evidence, choose what to fix, and Puzel repeats the test.

The agents run on OpenCode, and what they see of the copy is sent to the model you pick. Finding nothing doesn't prove there is nothing to find: if your app handles money or sensitive data, have a professional review it too. [More about Cybersecurity](docs/ciberseguridad.md).

### My rules

<p align="center">
  <img src="assets/capturas/en/reglas.webp" alt="The My rules screen, with rules written in plain words and their results" width="100%">
</p>

Write down what your app must always do, in your own words. The AI takes your rules into account whenever it builds or changes the app. To check one, it proposes a test and you approve it. Rules that can't be tested automatically are left for you to review.

## How it works

1. **You say what you want**, or pick a ready-made app.
2. **Puzel fits the pieces** that are already tested: accounts, permissions, emails, payments, backups.
3. **The AI writes only what is missing**, sandboxed in your app's folder.
4. **Puzel tests the app** and hands the failures back to the AI, a few at a time.
5. **You try it, change it and decide** when to publish. Puzel never publishes on its own.

## Does it help?

We built the same 14 apps with and without Puzel, using two inexpensive models, and tested every app rule by rule (December 2026).

| | Hy4 Flash alone | with Puzel | Muse Ember 1.1 alone | with Puzel |
|---|---:|---:|---:|---:|
| Rules met by every app they apply to, out of 273 | 113 | **273** | 129 | **273** |
| AI cost, all 14 apps | $0.53 | $0.64 | $0.49 | $0.69 |

Read it with care:

- **The rules are ours.** While it works, the AI gets almost the same checks we grade with. In checks it was never told about, the difference is small.
- **It costs more.** Puzel uses more tokens, because it does more.
- **It is one final run per app**, not an average, and some were repeated after we fixed Puzel.

The [full results](docs/resultados.md) (in Spanish) list everything they don't prove, and you can [run the benchmark yourself](packages/bench/README.md).

## Security

- **The AI is sandboxed.** Claude Code and OpenCode see only your app's folder, not your other files or your local network. If your system can't sandbox them, Puzel won't let them build.
- **Codex is not.** Codex and a plain terminal can see your whole computer, and Puzel tells you so. Codex works in the terminal, not in the guided **Create** flow. You can also turn the sandbox off for the others.
- **Your keys stay with you.** Puzel notes which keys your app needs, never their values. You put them in the app's `.env` file, which is inside the folder the AI can see.
- **Your app is tested apart**, in its own sandbox with no internet and with simulated payments, emails and AI.
- **Downloads can be verified.** Every release lists the SHA-256 checksum of each file. Starting with the release after 0.7.0, they are also [signed](docs/escritorio.md#comprobar-que-la-descarga-es-de-puzel-firma), and Puzel only updates to versions that carry its signature.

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
