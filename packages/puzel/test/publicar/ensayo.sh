#!/bin/bash
# Ensayo de publicación con Docker, a mano. Sobre un proyecto con la tienda de referencia (test/apps/completa.ts):
#   docker build -t puzel-ensayo:1 <proyecto>      y, con una ruta nueva GET /api/nueva → {version: "dos"} y una tabla
#   cambiada, docker build -t puzel-ensayo:2 <proyecto>; después: test/publicar/ensayo.sh
# Comprueba: secreto obligatorio, compra, reinicio, respaldo, actualizar, volver atrás y restaurar. Borra lo que crea.
set -uo pipefail
aqui=$(cd "$(dirname "$0")" && pwd); S=$(mktemp -d); N=puzel-ensayo; P=18080; U=http://127.0.0.1:$P
bien() { echo "✔ $*"; }; mal() { echo "✖ $*"; MAL=1; }; MAL=0
E=(-e APP_SECRETO=secreto-de-ensayo-123456789 -e APP_URL=$U -e PAGO_URL=http://mock:9000 -e PAGO_SECRETO=s3 -e CORREO_URL=http://mock:9000/correo -e ADMIN_EMAIL=admin@x.cl -e ADMIN_CLAVE=Clave-de-Admin-2026!)
docker network create $N >/dev/null; docker volume create $N >/dev/null
docker run -d --name $N-mock --network $N --network-alias mock -p 127.0.0.1:19000:9000 -i node:24-slim node --input-type=module -e "$(cat $aqui/servicios.mjs)" >/dev/null
docker run --rm --name $N-sin $N:1 >$S/sin.txt 2>&1 && mal 'arranca sin APP_SECRETO' || { grep -q 'Falta APP_SECRETO' $S/sin.txt && bien 'sin APP_SECRETO no arranca y dice por qué' || { mal 'sin secreto'; tail -3 $S/sin.txt; }; }
subir() { docker run -d --name $N-app --network $N -p 127.0.0.1:$P:3000 -v $N:/app/datos "${E[@]}" $N:$1 >/dev/null; for i in $(seq 60); do curl -sf $U/api/salud >/dev/null && return; sleep .5; done; mal "no arranca la versión $1"; docker logs $N-app | tail -5; }
bajar() { T0=$(date +%s); docker stop -t 15 $N-app >/dev/null; echo "  se detuvo en $(($(date +%s)-T0)) s, salida $(docker inspect -f '{{.State.ExitCode}}' $N-app)"; docker rm $N-app >/dev/null; }
J() { curl -s -H 'content-type: application/json' -H "origin: $U" "$@"; }
subir 1; bien 'versión 1 arriba'; docker exec $N-app sh -c 'awk "/^Uid/{print \$2}" /proc/1/status' | grep -q 1000 && bien 'corre sin ser administrador' || mal 'corre como root'
curl -s $U/ | grep -q '<div id="root"' && bien 'entrega las páginas' || mal 'páginas'
J -c $S/reg -d '{"email":"ana@x.cl","clave":"Clave-larga-y-rara-5","nombre":"Ana"}' $U/api/cuentas/registro >/dev/null; sleep 1.5
T=$(curl -s localhost:19000/correos | grep -oP 'token=\K[\w-]+' | head -1); J -b $S/reg -d "{\"token\":\"$T\"}" $U/api/cuentas/confirmar >/dev/null
J -c $S/ana -d '{"email":"ana@x.cl","clave":"Clave-larga-y-rara-5"}' $U/api/cuentas/entrar | grep -q ana && bien 'cuenta creada y confirmada' || mal 'cuenta'
docker exec $N-app node -e "const{DatabaseSync:D}=require('node:sqlite');new D('datos/app.db').exec(\"INSERT INTO productos (nombre, precio, stock, categoria) VALUES ('Cafe', 5990, 9, 'x')\")"
PROD=$(curl -s $U/api/productos | grep -oP '"id":\K\d+' | head -1)
J -b $S/ana -d "{\"productoId\":$PROD,\"cantidad\":1}" $U/api/carrito/items >/dev/null
PED=$(J -b $S/ana -d '{"direccion":{"nombre":"Ana","calle":"1","comuna":"x","region":"RM"}}' $U/api/pedidos); ID=$(grep -oP '"id":\K\d+' <<<"$PED" | head -1); TOT=$(grep -oP '"total":\K\d+' <<<"$PED")
COB=$(curl -s localhost:19000/todos | grep -oP '"id":"\Kcob_\d+' | tail -1)
A="{\"id\":\"ev1\",\"tipo\":\"pago.aprobado\",\"cobroId\":\"$COB\",\"pedidoId\":\"$ID\",\"monto\":$TOT,\"creado\":\"2026-12-19T15:00:00Z\"}"
J -H "x-firma: $(printf %s "$A" | openssl dgst -sha256 -hmac s3 -r | cut -d' ' -f1)" -d "$A" $U/api/pagos/aviso >/dev/null; sleep 1.5
pagado() { curl -s -b $S/ana $U/api/pedidos/$ID | grep -q '"estado":"pagado"'; }
pagado && bien "compra pagada (pedido $ID)" || { mal 'compra'; echo "$PED"; }
bajar; subir 1; pagado && bien 'reinicio: el pedido y la sesión siguen' || mal 'se perdieron datos al reiniciar'
docker exec $N-app node servidor/base/respaldo.ts | tail -1; R=$(docker exec $N-app sh -c 'ls -t datos/respaldos/*.db | head -1')
docker exec $N-app npm run respaldar --silent >/dev/null 2>&1 && bien 'npm run respaldar funciona adentro' || mal 'npm run respaldar'
bajar; subir 2; pagado && bien 'actualización a la versión 2 con los mismos datos' || mal 'actualizar'
curl -s $U/api/nueva | grep -q dos && bien 'la versión 2 responde lo nuevo' || mal 'versión 2'
bajar; subir 1; pagado && bien 'vuelta a la versión 1 con los datos de la 2' || mal 'volver atrás'
docker exec $N-app node -e "const{DatabaseSync:D}=require('node:sqlite');const b=new D('datos/app.db');b.exec('PRAGMA foreign_keys=OFF; DELETE FROM pedidos')"; pagado && mal 'no borré' || echo '  (borré los pedidos a propósito)'
bajar; docker run --rm -v $N:/app/datos "${E[@]}" $N:1 npm run restaurar --silent -- $R 2>&1 | tail -2; subir 1; pagado && bien 'respaldo restaurado: volvió el pedido' || mal 'restaurar'
docker inspect -f '{{.State.Health.Status}}' $N-app; bajar
docker rm -f $N-mock >/dev/null; docker network rm $N >/dev/null; docker volume rm $N >/dev/null; echo "fallas: $MAL"; exit $MAL
