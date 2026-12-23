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
# los cambia. Cada .git se monta sobre sí mismo para que tampoco pueda moverlo y poner otro en su lugar (git-encierro.ts).
solo_leer() { mount --bind "$1" "$1"; mount -o remount,bind,ro "$1"; }
cuida_git() {
  local g=$1 f
  if [[ -L $g || ! -e $g ]]; then return; fi
  if [[ ! -d $g ]]; then solo_leer "$g"; return; fi
  for f in hooks config config.worktree modules worktrees commondir; do if [[ -L $g/$f ]]; then echo "no pude proteger $g/$f" >&2; exit 3; fi; done
  mount --bind "$g" "$g"
  if [[ ! -e $g/hooks ]]; then mkdir "$g/hooks"; fi
  if [[ ! -e $g/commondir ]]; then echo . > "$g/commondir"; elif [[ $(head -c 9 "$g/commondir") != . ]]; then echo "no pude proteger $g/commondir" >&2; exit 3; fi
  if [[ ! -e $g/config.worktree ]] && grep -qi worktreeconfig "$g/config" 2>/dev/null; then : > "$g/config.worktree"; fi
  for f in hooks config config.worktree modules worktrees commondir; do if [[ -e $g/$f ]]; then solo_leer "$g/$f"; fi; done
}
if [[ -z ${PUZEL_SOLO_LEER:-} && -n ${PUZEL_GITS:-} ]]; then while IFS= read -r g; do cuida_git "$app/$g"; done <<< "$PUZEL_GITS"; fi
# lo que esta tarea no debe tocar se ve, pero no se puede escribir. Si algo está y no se puede cerrar (un enlace, otra
# forma de escribir la ruta, un montaje que falla), no se parte
if [[ -n ${PUZEL_NO_TOCAR:-} ]]; then
  while IFS= read -r r; do
    if [[ ! -e $app/$r && ! -L $app/$r ]]; then continue; fi
    if [[ -L $app/$r || $(realpath -- "$app/$r") != "$(realpath -- "$app")/$r" ]] || ! mount --bind -- "$app/$r" "$app/$r" || ! mount -o remount,bind,ro -- "$app/$r"; then echo "no pude cerrar $r" >&2; exit 3; fi
  done <<< "$PUZEL_NO_TOCAR"
fi
# los hallazgos de Ciberseguridad los escribe Puzel: quien arregla la app no puede borrarlos ni cambiarlos
if [[ -d $app/.puzel/ataques && ! -L $app/.puzel && ! -L $app/.puzel/ataques ]]; then mount --bind "$app/.puzel/ataques" "$app/.puzel/ataques"; mount -o remount,bind,ro "$app/.puzel/ataques"; fi
pon /media/casa /tmp/casa; pon /media/cache /tmp/npm; pon /media/red /tmp/red; mount -o remount,bind,ro /tmp/red
# las conversaciones de la terminal: la carpeta personal es nueva, así que el camino hasta aquí es de fiar
if [[ -n ${PUZEL_CONSERVA:-} ]]; then pon /media/conserva "/tmp/casa/$PUZEL_CONSERVA_EN"; fi
unset PUZEL_CONSERVA PUZEL_CONSERVA_EN PUZEL_SOLO_LEER PUZEL_GITS PUZEL_NO_TOCAR
umount -l /media; mount -t tmpfs tmpfs /media
cd "$app"
# se sueltan los permisos del espacio de nombres: no puede desmontar lo anterior
exec unshare -U --map-user="$uid" --map-group="$gid" -- "$@"
