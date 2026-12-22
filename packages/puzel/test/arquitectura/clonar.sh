#!/usr/bin/env bash
# Reclona los repos del corpus de arquitectura, cada uno en el commit exacto de su esperado (sin historia), y si se
# pide, mide el motor contra todos.
#
#   test/arquitectura/clonar.sh <carpeta-destino> [--medir [salida.json]]
#
# <carpeta-destino> debe estar en WSL (nunca en /mnt/c) y no se borra sola: bórrala tú cuando termines.
# Los casos sin repo (plantilla de Puzel y sintéticos) no se clonan: medir.ts los lee de test/arquitectura/fixtures.
set -euo pipefail
aqui="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
destino="${1:?uso: clonar.sh <carpeta-destino> [--medir [salida.json]]}"
case "$(realpath -m "$destino")" in /mnt/*) echo "usa una carpeta dentro de WSL, no $destino" >&2; exit 2 ;; esac
mkdir -p "$destino"

# repo y commit de cada esperado (sin jq: node ya está)
lista="$(node -e '
  const fs = require("fs"), p = require("path"), d = process.argv[1]
  for (const f of fs.readdirSync(d).filter((x) => x.endsWith(".json")).sort()) {
    const e = JSON.parse(fs.readFileSync(p.join(d, f), "utf8"))
    if (/^[\w.-]+\/[\w.-]+$/.test(e.repo) && /^[0-9a-f]{40}$/.test(e.commit)) console.log(e.repo + " " + e.commit)
  }' "$aqui/esperado")"

fallos=0
while read -r repo commit; do
  [ -n "$repo" ] || continue
  dir="$destino/${repo/\//_}"
  if [ "$(git -C "$dir" rev-parse HEAD 2>/dev/null || true)" = "$commit" ]; then echo "ya está  $repo"; continue; fi
  if [ -e "$dir" ]; then echo "existe con otro contenido, lo salto: $dir" >&2; fallos=$((fallos + 1)); continue; fi
  (git init -q "$dir" && git -C "$dir" fetch -q --depth 1 "https://github.com/$repo" "$commit" && git -C "$dir" checkout -q FETCH_HEAD) &&
    echo "clonado  $repo @ ${commit:0:10}" || { echo "falló    $repo" >&2; fallos=$((fallos + 1)); }
done <<< "$lista"
echo "$(echo "$lista" | grep -c .) repos, $fallos con problemas"

if [ "${2:-}" = "--medir" ]; then
  cd "$aqui/../.."
  npx tsx test/arquitectura/medir.ts "$destino" ${3:+"$3"}
fi
