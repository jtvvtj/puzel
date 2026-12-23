#!/bin/bash
# Corre al asistente de «Crear» viendo solo: la carpeta de la app (escribe), una carpeta personal vacía (/tmp/casa), la
# caché de npm de Puzel y lo que se le presta en solo lectura (Node, Puzel, su propio programa, el navegador de pruebas).
# No ve la carpeta personal, los discos de Windows, las terminales abiertas, los sockets de Docker y WSL ni otros
# procesos. Su red es propia y sin salida: a internet llega solo por el proxy de salida-red.ts. Si algo falla, no corre.
#   unshare -Urmpin --fork --kill-child --mount-proc encierro-agente.sh <app> <casa> <cache npm> <red> <uid> <gid> <prestado>… -- comando args…
set -euo pipefail
app=$1 casa=$2 cache=$3 red=$4 uid=$5 gid=$6; shift 6
prestado=(); while [[ $1 != -- ]]; do prestado+=("$1"); shift; done; shift
# shellcheck source=encierro-comun.sh
. "$(dirname "${BASH_SOURCE[0]}")/encierro-comun.sh"
aparta
ip link set lo up
presta() { if [[ -d $1 ]]; then mkdir "$2"; else : > "$2"; fi; mount --bind "$1" "$2"; }
presta "$app" /media/app; presta "$casa" /media/casa; presta "$cache" /media/cache; presta "$red" /media/red
if [[ -n ${PUZEL_CONSERVA:-} ]]; then presta "$PUZEL_CONSERVA" /media/conserva; fi
for i in "${!prestado[@]}"; do presta "${prestado[i]}" "/media/$i"; done
tapa
pon() { if [[ -d $1 ]]; then mkdir -p "$2"; else mkdir -p "$(dirname "$2")"; [[ -e $2 ]] || : > "$2"; fi; mount --bind "$1" "$2"; }
for i in "${!prestado[@]}"; do pon "/media/$i" "${prestado[i]}"; mount -o remount,bind,ro "${prestado[i]}"; done
pon /media/app "$app"
# quien solo viene a mirar no puede escribir en ella, ni con un comando
if [[ -n ${PUZEL_SOLO_LEER:-} ]]; then mount -o remount,bind,ro "$app"; fi
# Git corre los ganchos y lo que diga su configuración en la terminal de la persona, ya fuera de aquí: la IA los lee y no
# los cambia. La carpeta .git se monta sobre sí misma para que tampoco pueda moverla y poner otra en su lugar.
if [[ -e $app/.git && ! -L $app/.git ]]; then
  mount --bind "$app/.git" "$app/.git"
  if [[ -d $app/.git ]]; then
    if [[ ! -e $app/.git/hooks && ! -L $app/.git/hooks && -z ${PUZEL_SOLO_LEER:-} ]]; then mkdir "$app/.git/hooks"; fi
    for f in hooks config config.worktree modules worktrees; do
      if [[ -L $app/.git/$f ]]; then echo "no pude proteger .git/$f" >&2; exit 3; fi
      if [[ -e $app/.git/$f ]]; then mount --bind "$app/.git/$f" "$app/.git/$f"; mount -o remount,bind,ro "$app/.git/$f"; fi
    done
  else mount -o remount,bind,ro "$app/.git"; fi
fi
# los hallazgos de Ciberseguridad los escribe Puzel: quien arregla la app no puede borrarlos ni cambiarlos
if [[ -d $app/.puzel/ataques && ! -L $app/.puzel && ! -L $app/.puzel/ataques ]]; then mount --bind "$app/.puzel/ataques" "$app/.puzel/ataques"; mount -o remount,bind,ro "$app/.puzel/ataques"; fi
pon /media/casa /tmp/casa; pon /media/cache /tmp/npm; pon /media/red /tmp/red; mount -o remount,bind,ro /tmp/red
# las conversaciones de la terminal: la carpeta personal es nueva, así que el camino hasta aquí es de fiar
if [[ -n ${PUZEL_CONSERVA:-} ]]; then pon /media/conserva "/tmp/casa/$PUZEL_CONSERVA_EN"; fi
unset PUZEL_CONSERVA PUZEL_CONSERVA_EN PUZEL_SOLO_LEER
umount -l /media; mount -t tmpfs tmpfs /media
cd "$app"
# se sueltan los permisos del espacio de nombres: no puede desmontar lo anterior
exec unshare -U --map-user="$uid" --map-group="$gid" -- "$@"
