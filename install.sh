#!/usr/bin/env bash
# Instala Puzel en ~/.puzel (Linux, macOS, Windows con WSL). No usa sudo, no borra nada y no toca el Node del sistema.
#   curl -fsSL https://raw.githubusercontent.com/jtvvtj/puzel/main/install.sh | bash
#   ./install.sh [--sin-navegador]      desde una copia del repo: usa esa misma carpeta
set -euo pipefail

dice() { printf '\033[1m%s\033[0m\n' "$*"; }
fallo() { printf '✖ %s\n' "$*" >&2; exit 1; }
huella() { if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }

principal() {
  local casa=${PUZEL_HOME:-$HOME/.puzel} repo=https://github.com/jtvvtj/puzel.git navegador=1 path_original=$PATH a
  for a in "$@"; do
    case $a in
      --sin-navegador) navegador=0 ;;
      *) fallo "No conozco la opción $a" ;;
    esac
  done
  local so arq
  case $(uname -s) in Linux) so=linux ;; Darwin) so=darwin ;; *) fallo 'Puzel se instala en Linux, macOS o Windows con WSL.' ;; esac
  case $(uname -m) in x86_64 | amd64) arq=x64 ;; arm64 | aarch64) arq=arm64 ;; *) fallo "No hay versión para $(uname -m)." ;; esac
  for a in git curl tar; do command -v "$a" >/dev/null || fallo "Falta $a. Instálalo y vuelve a intentar."; done
  mkdir -p "$casa"

  # Node 24: el que ya tengas, o uno propio con su huella comprobada
  local nodo
  if command -v node >/dev/null && [[ $(node -p 'process.versions.node.split(".")[0]') -ge 24 ]]; then
    nodo=$(dirname "$(node -p 'process.execPath')")
  else
    nodo=$casa/node/bin
    if [[ ! -x $nodo/node ]]; then
      dice 'Bajo Node 24…'
      local base=https://nodejs.org/dist/latest-v24.x sumas archivo suma
      sumas=$(curl -fsSL "$base/SHASUMS256.txt")
      archivo=$(grep -oE "node-v24[0-9.]+-$so-$arq\.tar\.gz" <<<"$sumas" | head -1) || fallo 'No encontré Node 24 para este sistema.'
      suma=$(grep -F "  $archivo" <<<"$sumas" | cut -d' ' -f1)
      mkdir -p "$casa/descargas" "$casa/node"
      curl -fSL --progress-bar "$base/$archivo" -o "$casa/descargas/$archivo"
      [[ $(huella "$casa/descargas/$archivo") == "$suma" ]] || fallo 'La descarga de Node no coincide con su huella oficial: no la instalo.'
      tar -xzf "$casa/descargas/$archivo" -C "$casa/node" --strip-components=1
    fi
  fi
  export PATH="$nodo:$PATH"

  # el código: esta misma copia, o una nueva
  local aqui app
  aqui=$(cd "$(dirname "${BASH_SOURCE[0]:-/}")" 2>/dev/null && pwd || true)
  if [[ -f $aqui/packages/puzel/bin/puzel.mjs ]]; then
    app=$aqui
  else
    app=$casa/app
    if [[ -d $app/.git ]]; then
      dice 'Actualizo Puzel…'
      git -C "$app" pull --ff-only --quiet
    else
      dice 'Bajo Puzel…'
      git clone --depth 1 --quiet "$repo" "$app"
    fi
  fi

  local pnpm registro=$casa/instalacion.log
  pnpm=$(APP="$app" node -p 'JSON.parse(require("fs").readFileSync(process.env.APP + "/package.json", "utf8")).packageManager')
  dice 'Instalo lo que necesita (unos minutos)…'
  npm install --prefix "$casa/herramientas" --no-audit --no-fund --silent "$pnpm"
  export PATH="$casa/herramientas/node_modules/.bin:$PATH"
  cd "$app"
  pnpm install --frozen-lockfile --reporter=append-only >"$registro" 2>&1 || fallo "No pude instalar. Detalle: $registro"
  pnpm registry:build >>"$registro" 2>&1 || fallo "No pude preparar la biblioteca. Detalle: $registro"
  node packages/puzel/bin/puzel.mjs build-index >>"$registro" 2>&1 || fallo "No pude preparar el índice. Detalle: $registro"
  if [[ $navegador == 1 ]]; then
    dice 'Bajo el navegador de pruebas…'
    pnpm exec playwright install chromium >>"$registro" 2>&1 || dice 'No pude bajar el navegador: Puzel funciona igual, pero no prueba las páginas.'
  fi

  local bin=$HOME/.local/bin
  mkdir -p "$bin"
  printf '#!/usr/bin/env bash\nexport PATH=%q:%q:"$PATH"\nexec node %q "$@"\n' "$nodo" "$casa/herramientas/node_modules/.bin" "$app/packages/puzel/bin/puzel.mjs" >"$bin/puzel"
  chmod +x "$bin/puzel"
  printf '\n'
  "$bin/puzel" doctor || true
  printf '\nListo. '
  case ":$path_original:" in
    *":$bin:"*) printf 'Escribe: puzel crear\n' ;;
    *) printf 'Agrega esta línea a tu ~/.bashrc o ~/.zshrc y abre otra terminal:\n  export PATH="$HOME/.local/bin:$PATH"\nDespués escribe: puzel crear\n' ;;
  esac
}

# todo va en una función: si la descarga se corta a la mitad, no corre nada
principal "$@"
