#!/bin/bash
# Corre un comando viendo solo la carpeta de la app y Node (solo lectura): ni la carpeta personal, ni los discos de
# Windows, ni /tmp, ni las terminales abiertas, ni los sockets de Docker y WSL; y con sus propios procesos. Si no se
# puede encerrar, no corre. Quien lo llama decide la red: `npm install` la necesita (sin scripts); la compilación corre
# con `unshare -n`, sin red.
#   unshare -Urmpi --fork --kill-child --mount-proc [-n] encierro.sh <app> <node> <cache | -> <uid> <gid> comando args…
set -euo pipefail
app=$1 nodo=$2 cache=$3 uid=$4 gid=$5; shift 5
# shellcheck source=encierro-comun.sh
. "$(dirname "${BASH_SOURCE[0]}")/encierro-comun.sh"
aparta
mkdir /media/{app,nodo,cache}
# vista previa: PUZEL_PUENTE (carpeta con los sockets) y PUZEL_DATOS (lo único donde puede escribir)
puente=${PUZEL_PUENTE:-} datos=${PUZEL_DATOS:-}; unset PUZEL_PUENTE PUZEL_DATOS
if [[ -n $puente ]]; then mkdir /media/puente; mount --bind "$puente" /media/puente; ip link set lo up; fi
mount --bind "$app" /media/app; mount --bind "$nodo" /media/nodo
if [[ $cache != - ]]; then mount --bind "$cache" /media/cache; fi
tapa
mkdir -p "$app" "$nodo" /tmp/casa
mount --bind /media/app "$app"; mount --bind /media/nodo "$nodo"; mount -o remount,bind,ro "$nodo"
if [[ -n $datos ]]; then mount --bind "$datos" "$datos"; mount -o remount,bind,ro "$app"; fi
if [[ -n $puente ]]; then mkdir /tmp/puente; mount --bind /media/puente /tmp/puente; mount -o remount,bind,ro /tmp/puente; fi
# Git corre los ganchos y la configuración fuera de aquí: el código de la app lee sus .git y no los cambia. Un enlace no se sigue
if [[ -z $datos ]]; then
  cierra() { mount --bind -- "$1" "$1"; mount -o remount,bind,ro -- "$1"; }
  while IFS= read -r -d '' g; do cierra "$g"; done < <(find "$app" -iname .git \( -type d -o -type f \) -prune -print0)
  # los que git-encierro.ts reconoció, también con otro nombre
  if [[ -n ${PUZEL_GITS:-} ]]; then while IFS= read -r g; do if [[ -e $app/$g && ! -L $app/$g ]]; then cierra "$app/$g"; fi; done <<< "$PUZEL_GITS"; fi
fi
unset PUZEL_GITS
# mientras trabajan dos IA: compilar y probar corre código de la IA, y tampoco puede tocar lo que su tarea no debía
cierra_rutas
if [[ $cache != - ]]; then mkdir -p "$cache"; mount --bind /media/cache "$cache"; fi
umount -l /media; mount -t tmpfs tmpfs /media
cd "$app"
# se sueltan los permisos del espacio de nombres: el comando no puede desmontar lo anterior
exec unshare -U --map-user="$uid" --map-group="$gid" -- "$@"
