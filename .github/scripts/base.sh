#!/usr/bin/env bash
# Imprime el commit contra el que se comparan los cambios de esta ejecución, o nada si hay que revisar todo.
#   EVENTO=pull_request          -> el primer padre del commit de mezcla que arma GitHub (main al momento del PR)
#   EVENTO=push ANTES=<sha>      -> lo que había antes de la subida
#   a mano, programado, o una subida sin «antes» (rama nueva, historia reescrita) -> nada
# Necesita la historia: actions/checkout con fetch-depth: 0 (con filter: blob:none basta y es rápido).
set -euo pipefail
case ${EVENTO:-} in
  pull_request) base=$(git rev-parse -q --verify 'HEAD^1' || true) ;;
  push) base=${ANTES:-} ;;
  *) base= ;;
esac
if [[ -n $base && ! $base =~ ^0+$ ]] && git cat-file -e "$base^{commit}" 2>/dev/null; then
  echo "$base"
fi
