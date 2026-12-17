#!/usr/bin/env bash
# Copia congelada de tgh para una etapa del benchmark: un git worktree en /dev/shm (en RAM, no toca C:) en el commit
# indicado, con las dependencias (node_modules) y los índices compilados (dist/) enlazados desde el repo principal.
# Así la etapa corre con una versión fija de Puzel mientras se sigue mejorando el repo.
#
#   packages/bench/congelar.sh <etapa> [commit]     → imprime la carpeta de la copia
#   packages/bench/congelar.sh --borrar <etapa>     → quita la copia (git worktree remove)
set -euo pipefail
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
if [[ "${1:-}" == "--borrar" ]]; then
  DEST="/dev/shm/tgh-etapa-${2:?etapa}"
  git -C "$REPO" worktree remove --force "$DEST" 2>/dev/null || true
  git -C "$REPO" worktree prune
  exit 0
fi
ETAPA="${1:?etapa}"
COMMIT="${2:-HEAD}"
DEST="/dev/shm/tgh-etapa-${ETAPA}"
[[ "$ETAPA" =~ ^[0-9]+$ ]] || { echo "etapa inválida: $ETAPA" >&2; exit 2; }
if [[ ! -d "$DEST" ]]; then
  git -C "$REPO" worktree add --detach "$DEST" "$COMMIT" >/dev/null
fi
# dependencias: cada node_modules del repo (raíz y paquetes) se enlaza en el mismo lugar de la copia
while IFS= read -r nm; do
  rel="${nm#"$REPO"/}"
  [[ -e "$DEST/$rel" ]] || ln -s "$nm" "$DEST/$rel"
done < <(find "$REPO" -maxdepth 3 -name node_modules -type d -not -path '*/node_modules/*/*' -prune)
# índices compilados (no están en git): se copian, para que regenerarlos en el repo no cambie la etapa
for d in packages/puzel/dist packages/registry/dist; do
  [[ -e "$DEST/$d" ]] || cp -r "$REPO/$d" "$DEST/$d"
done
echo "$DEST"
