#!/bin/bash
# Corre al asistente de «Crear» viendo solo: la carpeta de la app (escribe), una carpeta personal vacía (/tmp/casa), la
# caché de npm de Puzel y lo que se le presta en solo lectura (Node, Puzel, su propio programa, el navegador de pruebas).
# No ve el resto de /home, los discos de Windows, /run (sockets de Docker y WSL), /tmp ni otros procesos. Con internet:
# la necesita para hablar con su servicio. Si algo falla, no corre.
#   unshare -Urmpi --fork --kill-child --mount-proc encierro-agente.sh <app> <casa> <cache npm> <uid> <gid> <prestado>… -- comando args…
set -euo pipefail
app=$1 casa=$2 cache=$3 uid=$4 gid=$5; shift 5
prestado=(); while [[ $1 != -- ]]; do prestado+=("$1"); shift; done; shift
mount --make-rprivate /
dns=$(readlink -f /etc/resolv.conf)
mount -t tmpfs tmpfs /media
cp "$dns" /media/dns 2>/dev/null || : > /media/dns
presta() { if [[ -d $1 ]]; then mkdir "$2"; else : > "$2"; fi; mount --bind "$1" "$2"; }
presta "$app" /media/app; presta "$casa" /media/casa; presta "$cache" /media/cache
for i in "${!prestado[@]}"; do presta "${prestado[i]}" "/media/$i"; done
# solo quedan las carpetas del sistema; cualquier otra de la raíz se tapa
for d in /*; do
  case $d in /bin | /boot | /dev | /etc | /init | /lib* | /media | /opt | /proc | /sbin | /sys | /usr | /var) ;; *) if [[ -d $d && ! -L $d ]]; then mount -t tmpfs tmpfs "$d"; fi ;; esac
done
for d in /var/tmp /dev/shm /run; do if [[ -d $d && ! -L $d ]]; then mount -t tmpfs tmpfs "$d"; fi; done
pon() { if [[ -d $1 ]]; then mkdir -p "$2"; else mkdir -p "$(dirname "$2")"; [[ -e $2 ]] || : > "$2"; fi; mount --bind "$1" "$2"; }
for i in "${!prestado[@]}"; do pon "/media/$i" "${prestado[i]}"; mount -o remount,bind,ro "${prestado[i]}"; done
pon /media/app "$app"; pon /media/casa /tmp/casa; pon /media/cache /tmp/npm
if [[ ! -e $dns ]]; then mkdir -p "$(dirname "$dns")"; cp /media/dns "$dns"; fi
umount -l /media
mount -t tmpfs tmpfs /media
cd "$app"
# se sueltan los permisos del espacio de nombres: no puede desmontar lo anterior
exec unshare -U --map-user="$uid" --map-group="$gid" -- "$@"
