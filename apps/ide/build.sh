#!/usr/bin/env bash
# Compila el IDE Puzel (Linux x64) a partir de Code-OSS. Uso: apps/ide/build.sh [carpeta-de-trabajo]
# Ocupa ~5–10 GB en la carpeta de trabajo (código, node_modules y salida). Requiere los paquetes de compilación
# de VS Code (Ubuntu: build-essential python3 libx11-dev libxkbfile-dev libsecret-1-dev libkrb5-dev).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="${1:-$HOME/puzel-ide-build}"
VERSION="$(cat "$HERE/VSCODE_VERSION")"
mkdir -p "$WORK"
if [ ! -d "$WORK/vscode" ]; then
  git clone --depth 1 --branch "$VERSION" -c advice.detachedHead=false https://github.com/microsoft/vscode.git "$WORK/vscode"
else
  # receta idempotente: vuelve al código original de esa versión antes de aplicar la receta
  git -C "$WORK/vscode" checkout -- . && git -C "$WORK/vscode" clean -fdq -e node_modules -e '**/node_modules' -e out -e '.build'
fi
node "$HERE/prepare.mjs" "$WORK/vscode"
cd "$WORK/vscode"
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
. "$NVM_DIR/nvm.sh"
nvm install "$(cat .nvmrc)" >/dev/null && nvm use "$(cat .nvmrc)" >/dev/null
export NODE_OPTIONS="--max-old-space-size=8192"
# VS Code usa pnpm (versión fijada en su package.json, vía corepack)
[ -d node_modules ] || corepack pnpm install --frozen-lockfile
corepack pnpm run gulp vscode-linux-x64-min
echo "✔ Listo: $WORK/VSCode-linux-x64/puzel-ide"
