#!/bin/bash
# Corre un comando viendo solo la carpeta de la app, Node (solo lectura) y la caché de npm: sin /home, los discos de
# Windows, /tmp ni el resto de /dev/shm. La red queda abierta (npm la necesita). Si no se puede encerrar, no corre.
#   unshare -Urm encierro.sh <app> <node> <cache> <uid> <gid> comando args…
set -euo pipefail
app=$1 nodo=$2 cache=$3 uid=$4 gid=$5; shift 5
mount --make-rprivate /
dns=$(readlink -f /etc/resolv.conf)
mount -t tmpfs tmpfs /media
mkdir /media/{app,nodo,cache}; touch /media/dns
mount --bind "$app" /media/app; mount --bind "$nodo" /media/nodo; mount --bind "$cache" /media/cache; cp "$dns" /media/dns
for d in /home /root /mnt /tmp /dev/shm /run/user /run/WSL; do if [[ -d $d ]]; then mount -t tmpfs tmpfs "$d"; fi; done
mkdir -p "$app" "$nodo" "$cache" /tmp/casa
mount --bind /media/app "$app"; mount --bind /media/nodo "$nodo"; mount -o remount,bind,ro "$nodo"; mount --bind /media/cache "$cache"
if [[ ! -e $dns ]]; then mkdir -p "$(dirname "$dns")"; cp /media/dns "$dns"; fi
umount -l /media/app /media/nodo /media/cache
cd "$app"
# se sueltan los permisos del espacio de nombres: el comando no puede desmontar lo anterior
exec unshare -U --map-user="$uid" --map-group="$gid" -- "$@"
