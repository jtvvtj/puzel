# Lo que comparten los dos encierros (lo cargan encierro.sh y encierro-agente.sh). Necesita `uid` definido.
# Se tapa todo lo que no es del sistema y se comprueba que la carpeta personal de verdad quedó vacía; si no, no corre.
aparta() {
  mount --make-rprivate /
  dns=$(readlink -f /etc/resolv.conf)
  # la carpeta personal según el sistema y según quien lo lanzó, siguiendo enlaces (/home puede apuntar a /var/home)
  personales=()
  local h
  for h in "$(getent passwd "$uid" | cut -d: -f6 || true)" "${PUZEL_CASA_REAL:-}"; do
    if [[ -n $h ]]; then h=$(readlink -f "$h" || true); if [[ $h == / ]]; then exit 3; fi; if [[ -d $h ]]; then personales+=("$h"); fi; fi
  done
  unset PUZEL_CASA_REAL
  mount -t tmpfs tmpfs /media
  cp "$dns" /media/dns 2>/dev/null || : > /media/dns
}
tapa() {
  local d f
  # dispositivos: solo los inofensivos; las terminales abiertas de la persona no
  mkdir /media/dev
  for f in null zero full random urandom; do : > "/media/dev/$f"; mount --bind "/dev/$f" "/media/dev/$f"; done
  for d in /*; do
    case $d in /bin | /etc | /init | /lib* | /media | /proc | /sbin | /sys | /usr) ;; *) if [[ -d $d && ! -L $d ]]; then mount -t tmpfs tmpfs "$d"; fi ;; esac
  done
  chmod 755 /dev # en una carpeta como /tmp (1777), Linux no deja abrir dispositivos ajenos con «>»
  for d in /*; do if [[ -L $d && ! -e $d ]]; then mkdir -p "$(readlink -m "$d")"; fi; done
  for f in null zero full random urandom; do : > "/dev/$f"; mount --bind "/media/dev/$f" "/dev/$f"; done
  mkdir -m 1777 /dev/shm; mkdir /dev/pts
  if mount -t devpts -o newinstance,ptmxmode=0666 devpts /dev/pts 2>/dev/null; then ln -s pts/ptmx /dev/ptmx; fi
  ln -s /proc/self/fd /dev/fd; ln -s fd/0 /dev/stdin; ln -s fd/1 /dev/stdout; ln -s fd/2 /dev/stderr
  mkdir -p -m 1777 /var/tmp; if [[ ! -e /var/run ]]; then ln -s /run /var/run; fi
  for d in "${personales[@]}"; do
    if [[ -d $d && -n $(ls -A "$d") ]]; then mount -t tmpfs tmpfs "$d"; fi
    if [[ -d $d && -n $(ls -A "$d") ]]; then echo 'no pude tapar la carpeta personal' >&2; exit 3; fi
  done
  if [[ ! -e $dns ]]; then mkdir -p "$(dirname "$dns")"; cp /media/dns "$dns"; fi
}
# Las partes de la app que se ven y no se pueden escribir (PUZEL_NO_TOCAR, una por renglón). Si algo está y no se puede
# cerrar (un enlace, otra forma de escribir la ruta, un montaje que falla), no se parte.
cierra_rutas() {
  local r
  if [[ -z ${PUZEL_NO_TOCAR:-} ]]; then return; fi
  while IFS= read -r r; do
    if [[ ! -e $app/$r && ! -L $app/$r ]]; then continue; fi
    if [[ -L $app/$r || $(realpath -- "$app/$r") != "$(realpath -- "$app")/$r" ]] || ! mount --bind -- "$app/$r" "$app/$r" || ! mount -o remount,bind,ro -- "$app/$r"; then echo "no pude cerrar $r" >&2; exit 3; fi
  done <<< "$PUZEL_NO_TOCAR"
  unset PUZEL_NO_TOCAR
}
