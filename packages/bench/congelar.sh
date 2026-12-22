#!/usr/bin/env bash
# Copia congelada de Puzel para una etapa del benchmark: un git worktree en RAM (/dev/shm, no toca C:) en el commit
# indicado, con las dependencias (node_modules) enlazadas y los índices compilados (dist/) copiados desde el repo.
# Así la etapa corre con una versión fija de Puzel mientras se sigue mejorando el repo.
#
#   packages/bench/congelar.sh <etapa> [commit]     → imprime la carpeta de la copia
#   packages/bench/congelar.sh --borrar <etapa>     → quita la copia (git worktree remove)
#
# /dev/shm es compartido: las copias van en una carpeta privada del usuario (0700, verificada: no es un enlace y es
# suya), y una copia existente solo se reutiliza si git la reconoce como worktree de este repo.
set -euo pipefail
for d in ~/.nvm/versions/node/v24*/bin; do PATH="$d:$PATH"; done; export PATH
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
BASE="/dev/shm/puzel-etapas-$(id -u)"
if [[ -L "$BASE" ]] || { [[ -e "$BASE" ]] && [[ ! -O "$BASE" ]]; }; then
  echo "✖ $BASE no es una carpeta propia (enlace o de otro usuario): no la uso" >&2
  exit 3
fi
mkdir -p -m 700 "$BASE"
chmod 700 "$BASE"
es_worktree() { git -C "$REPO" worktree list --porcelain | grep -qxF "worktree $1"; }

if [[ "${1:-}" == "--borrar" ]]; then
  ETAPA="${2:?etapa}"
  [[ "$ETAPA" =~ ^[0-9]+$ ]] || { echo "etapa inválida: $ETAPA" >&2; exit 2; }
  DEST="$BASE/etapa-$ETAPA"
  if es_worktree "$DEST"; then git -C "$REPO" worktree remove --force "$DEST"; fi
  git -C "$REPO" worktree prune
  exit 0
fi
ETAPA="${1:?etapa}"
COMMIT="${2:-HEAD}"
[[ "$ETAPA" =~ ^[0-9]+$ ]] || { echo "etapa inválida: $ETAPA" >&2; exit 2; }
DEST="$BASE/etapa-$ETAPA"
if [[ -e "$DEST" || -L "$DEST" ]]; then
  es_worktree "$DEST" || { echo "✖ $DEST existe y no es un worktree de este repo: no la uso" >&2; exit 3; }
else
  git -C "$REPO" worktree add --detach "$DEST" "$COMMIT" >/dev/null
fi
# dependencias: cada node_modules del repo (raíz y paquetes) se enlaza en el mismo lugar de la copia
while IFS= read -r nm; do
  rel="${nm#"$REPO"/}"
  [[ -e "$DEST/$rel" || -L "$DEST/$rel" ]] || ln -s "$nm" "$DEST/$rel"
done < <(find "$REPO" -maxdepth 3 -name node_modules -type d -not -path '*/node_modules/*/*' -prune)
# índices compilados (no están en git): se generan DENTRO de la copia, desde su propio commit (copiarlos del repo
# metería en una etapa vieja las piezas transformadas después)
if [[ ! -e "$DEST/packages/puzel/dist/index.json" ]]; then
  (cd "$DEST" && pnpm --filter @puzel/registry build >/dev/null && pnpm --filter @puzel/puzel build-index >/dev/null) || { echo "✖ no pude generar los índices en $DEST" >&2; exit 4; }
fi
# una copia sin los índices deja al agente sin Puzel y la corrida «con Puzel» no vale: se comprueba que arranque
node "$DEST/packages/puzel/bin/puzel.mjs" find "botón" --limit 1 >/dev/null || { echo "✖ Puzel no arranca en $DEST" >&2; exit 5; }
echo "$DEST"
