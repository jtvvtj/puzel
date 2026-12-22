#!/usr/bin/env bash
# Guardias baratas, sin instalar nada: tamaño de archivos, claves a la vista, fechas fijas en español y el instalador.
#   .github/scripts/guardias.sh [BASE]     (BASE: commit contra el que comparar; sin él, el tamaño no se revisa)
# Revisa todo y al final dice qué falló. Sale con 1 si algo falló.
set -euo pipefail
base=${1:-}
tope=$((500 * 1024))
fallas=0
falla() { echo "::error${2:+ file=$2}::$1"; fallas=$((fallas + 1)); }
titulo() { echo; echo "== $1"; }

# 1 = no encontró nada; otro error detiene todo (una búsqueda rota no es «todo bien»)
busca() { git grep "$@" || { local r=$?; [[ $r == 1 ]] || { echo "falló la búsqueda ($r)" >&2; exit "$r"; }; }; }

titulo 'Tamaño de archivos nuevos o binarios cambiados (tope 500 KiB)'
if [[ -z $base ]]; then
  echo 'Sin commit de comparación (a mano o primera subida): no se revisa.'
else
  declare -A permitido=()
  while IFS= read -r l; do
    [[ -z $l || $l == '#'* ]] || permitido[$l]=1
  done < .github/tamano-permitido.txt
  revisa() { # $1 = A (nuevos) o M (cambiados)
    local mas ruta peso
    while IFS=$'\t' read -r -d "" mas _ ruta; do
      [[ -f $ruta && -z ${permitido[$ruta]:-} ]] || continue
      [[ $1 == A || $mas == - ]] || continue # un texto que ya existía puede crecer
      peso=$(stat -c %s -- "$ruta")
      if ((peso > tope)); then
        falla "$ruta pesa $((peso / 1024)) KiB (tope 500 KiB). Si de verdad tiene que ir, agrégalo a .github/tamano-permitido.txt" "$ruta"
      fi
    done < <(git diff --numstat -z --no-renames --diff-filter="$1" "$base" HEAD)
  }
  revisa A
  revisa M
  ((fallas == 0)) && echo 'Bien.'
fi

titulo 'Claves o secretos a la vista'
antes=$fallas
while IFS= read -r f; do
  [[ -n $f ]] && falla "parece que $f tiene una clave. Sácala, y si era de verdad, anúlala en el servicio: ya quedó en la historia." "$f"
done < <(busca -IlE -f .github/claves.txt)
((fallas == antes)) && echo 'Bien.'

titulo 'Fechas y números fijos en español en la pantalla'
antes=$fallas
fijo="(Intl\.(DateTimeFormat|NumberFormat|RelativeTimeFormat)|toLocale(Date|Time)?String|localeCompare)\([^)]*['\"]es(-[A-Z]+)?['\"]"
while IFS= read -r l; do
  [[ -n $l ]] && falla "fecha o número fijo en español: ${l%%:*}:$(cut -d: -f2 <<<"$l"). Usa locale() de src/lib/idioma.ts." "${l%%:*}"
done < <(busca -nE "$fijo" -- 'apps/studio/src/*.ts' 'apps/studio/src/*.tsx' 'apps/escritorio/*.ts' 'apps/escritorio/*.mts' 'apps/escritorio/*.tsx' ':!*.test.ts' ':!*.test.tsx')
((fallas == antes)) && echo 'Bien.'

titulo 'El instalador se puede leer'
if bash -n install.sh; then echo 'Bien.'; else falla 'install.sh tiene un error de sintaxis' install.sh; fi

echo
if ((fallas > 0)); then echo "Fallaron $fallas revisiones."; exit 1; fi
echo 'Todas las guardias pasaron.'
