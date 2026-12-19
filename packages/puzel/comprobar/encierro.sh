#!/bin/bash
# Corre un comando viendo solo la carpeta de la app y Node (solo lectura): sin /home, los discos de Windows, /tmp, el resto
# de /dev/shm ni /run (ahí están los sockets de Docker y WSL), y con sus propios procesos. Si no se puede encerrar, no corre.
# Quien lo llama decide la red: `npm install` la necesita (sin scripts); la compilación corre con `unshare -n`, sin red.
#   unshare -Urmpi --fork --kill-child --mount-proc [-n] encierro.sh <app> <node> <cache | -> <uid> <gid> comando args…
set -euo pipefail
app=$1 nodo=$2 cache=$3 uid=$4 gid=$5; shift 5
mount --make-rprivate /
dns=$(readlink -f /etc/resolv.conf)
mount -t tmpfs tmpfs /media
mkdir /media/{app,nodo,cache}; cp "$dns" /media/dns 2>/dev/null || : > /media/dns
# vista previa: PUZEL_PUENTE (carpeta con los sockets) y PUZEL_DATOS (lo único donde puede escribir)
puente=${PUZEL_PUENTE:-} datos=${PUZEL_DATOS:-}; unset PUZEL_PUENTE PUZEL_DATOS
if [[ -n $puente ]]; then mkdir /media/puente; mount --bind "$puente" /media/puente; ip link set lo up; fi
mount --bind "$app" /media/app; mount --bind "$nodo" /media/nodo
if [[ $cache != - ]]; then mount --bind "$cache" /media/cache; fi
for d in /home /root /mnt /tmp /var/tmp /dev/shm /run; do if [[ -d $d ]]; then mount -t tmpfs tmpfs "$d"; fi; done
mkdir -p "$app" "$nodo" /tmp/casa
mount --bind /media/app "$app"; mount --bind /media/nodo "$nodo"; mount -o remount,bind,ro "$nodo"
umount -l /media/app /media/nodo
if [[ -n $datos ]]; then mount --bind "$datos" "$datos"; mount -o remount,bind,ro "$app"; fi
if [[ -n $puente ]]; then mkdir /tmp/puente; mount --bind /media/puente /tmp/puente; mount -o remount,bind,ro /tmp/puente; umount -l /media/puente; fi
if [[ $cache != - ]]; then mkdir -p "$cache"; mount --bind /media/cache "$cache"; umount -l /media/cache; fi
if [[ ! -e $dns ]]; then mkdir -p "$(dirname "$dns")"; cp /media/dns "$dns"; fi
cd "$app"
# se sueltan los permisos del espacio de nombres: el comando no puede desmontar lo anterior
exec unshare -U --map-user="$uid" --map-group="$gid" -- "$@"
