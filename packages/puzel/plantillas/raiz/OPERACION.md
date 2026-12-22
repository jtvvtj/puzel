# Operar la app

## Publicar
1. Define las variables de `.env.ejemplo` en tu hosting. `APP_SECRETO` es obligatoria: crea una con `openssl rand -hex 32`.
2. Si hay un intermediario delante (Render, Fly, Railway, Nginx, Cloudflare), define `PROXY_CONFIABLE=1`. Sin eso, la app cree que todas las visitas son una sola persona y las frena juntas. Si la app recibe las visitas directo, no la definas.
3. La carpeta `datos/` tiene que quedar en un disco que no se borre al publicar.
4. Cada cambio pasa por la revisión automática (`.github/workflows/calidad.yml`) antes de publicarse.

## Correos de verdad (Resend)
1. Crea una cuenta en resend.com y verifica tu dominio (te da unos registros para pegar donde lo compraste).
2. Crea una clave con permiso solo para enviar y ponla en `RESEND_API_KEY`.
3. `CORREO_DESDE="Mi Tienda <hola@mitienda.cl>"`, con ese dominio. Regístrate en tu app: tiene que llegarte el correo.

## Pagos de verdad (Mercado Pago)
1. En mercadopago.cl/developers entra a «Tus integraciones» y crea una aplicación **solo para esta app**, con Checkout Pro. Si la compartes con otra tienda, cada una recibe los avisos de la otra.
2. Parte con las credenciales **de prueba**: pon el Access Token en `MP_ACCESS_TOKEN` y `MP_AMBIENTE=prueba` (las claves de prueba ya no empiezan con «TEST-», así que Puzel no puede adivinarlo).
3. En «Webhooks», pon `https://tu-direccion/api/pagos/aviso`, marca «Pagos», y copia la clave secreta en `MP_WEBHOOK_SECRETO`. Si falta, los pagos igual se confirman, pero hasta un minuto después.
4. Compra algo con una tarjeta de prueba, y devuélvelo. Recién entonces cambia las dos claves por las de producción, pon `MP_AMBIENTE=produccion` y haz una compra chica de verdad.

Para cambiar la clave secreta sin perder avisos, deja la antigua en `MP_WEBHOOK_SECRETO_ANTERIOR` unos días.

## Si algo falla
1. Mira `/api/salud`: dice si responden la base de datos y la cola, y cuántos trabajos quedaron abandonados.
2. Pide a la persona el número de solicitud (cabecera `X-Solicitud`, también sale en el error) y búscalo en los registros.
3. Revisa los contadores en `/api/admin/metricas`: un número que dejó de subir suele mostrar qué se rompió.
4. Si fue por un cambio reciente, vuelve atrás primero y averigua después.

## Volver a la versión anterior
Publica de nuevo la imagen o el commit anterior (`git revert` y publicar). Los cambios de tablas solo agregan, así que la versión anterior sigue funcionando. Para borrar una columna, hazlo en una publicación posterior.

## Encender algo de a poco
`BANDERAS="nuevo_pago:10"` enciende esa función para el 10 % de las personas (siempre las mismas). Con `:0` se apaga sin publicar.

## Respaldos
Se hace uno al día en `datos/respaldos/` (quedan los últimos 14). Copia esa carpeta a otro lugar. A mano: `npm run respaldar`.
Para restaurar: detén la app y corre `npm run restaurar -- datos/respaldos/<archivo>.db`. Pruébalo una vez al mes.

## Cambiar una clave secreta
Pon la nueva en `APP_SECRETO` y la antigua en `APP_SECRETO_ANTERIOR`. A los 30 días quita la antigua.
