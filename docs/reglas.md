# Reglas de calidad

<!-- Generada desde data/reglas/reglas.json: no editar a mano. -->

273 reglas que la gente suele descubrir tarde, con una app grande que ya la resuelve. A cada app le tocan las de su tipo.

```bash
puzel reglas                 # las que le tocan a tu app
puzel reglas --comprobar     # las prueba con la app andando
puzel reglas --owasp         # los 70 requisitos básicos de OWASP
```

## Cuentas

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 1 | Guardar las contraseñas con un hash lento, nunca en texto | Leer la base: no debe haber claves legibles | [lichess-org/lila](https://github.com/lichess-org/lila/blob/e3d5db6a1e911daca10dcb10c9cd7deeaf802ee1/modules/security/src/main/PasswordHasher.scala#L51) |
| 2 | Confirmar el correo antes de confiar en él | Registrarse y no confirmar: no debe poder actuar | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/channels/app/user.go#L2485) |
| 3 | Recuperar la clave con un enlace que vence | Usar el enlace vencido: debe fallar | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/config/initializers/devise.rb#L305) |
| 4 | Frenar los intentos fallidos de entrada | Fallar 10 veces seguidas: debe demorar o bloquear | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/account/throttling.py#L109) |
| 5 | No revelar si un correo tiene cuenta | Pedir recuperación con un correo falso: misma respuesta | [medusajs/medusa](https://github.com/medusajs/medusa/blob/2f8579b67864da49ca9d0e5fbaf3510b5ce01315/packages/medusa/src/api/auth/%5Bactor_type%5D/%5Bauth_provider%5D/reset-password/route.ts#L29) |
| 6 | Crear una sesión nueva al entrar | Comparar la cookie antes y después | [TryGhost/Ghost](https://github.com/TryGhost/Ghost/blob/0ca13397c73c3cdacdc71ebf9b33ef5370fb675a/ghost/core/server/auth/session/session-service.ts#L107) |
| 7 | Cerrar sesión también en el servidor | Reusar el token viejo: debe fallar | [spree/spree](https://github.com/spree/spree/blob/d10c38852a82ec5ac583e914821987686e406664/spree/api/app/controllers/spree/api/v3/store/auth_controller.rb#L110) |
| 8 | Cortar todos los accesos de una cuenta cuando corresponde | Desactivar una cuenta con sesión abierta: queda fuera | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/models/user.rb#L383) |
| 9 | Exigir segundo factor a quienes administran | Entrar como administrador sin él: no debe pasar | [n8n-io/n8n](https://github.com/n8n-io/n8n/blob/09c9ddb823a19d4a12056ec04290aaa9e63e04b8/packages/cli/src/auth/auth.service.ts#L192) |
| 10 | Pedir la clave de nuevo en cambios delicados | Cambiar la seguridad con una sesión antigua | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/controllers/concerns/challengable_concern.rb#L22) |
| 258 | Claves de 8 o más, sin exigir símbolos y tal como se escriben | Crear una cuenta con una clave corta, con una frase larga y con espacios | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x15-V6-Authentication.md#L39) |
| 259 | Rechazar las claves más usadas | Registrarse con «football» o «iloveyou» | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x15-V6-Authentication.md#L38) |
| 260 | Dejar usar gestores de claves | Pegar la clave en la página de entrar | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x15-V6-Authentication.md#L41) |
| 261 | Cookie de sesión solo por https y solo de este sitio | Entrar con la app publicada en https y mirar la cookie | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x12-V3-Web-Frontend-Security.md#L31) |
| 266 | Sesiones y códigos imposibles de adivinar | Entrar varias veces y comparar las sesiones | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x16-V7-Session-Management.md#L37) |
| 267 | Sin cuentas de fábrica ni preguntas secretas | Entrar con admin y admin | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x15-V6-Authentication.md#L61) |
| 270 | Al salir, no queda nada de la persona en el navegador | Salir y mirar lo guardado en el navegador | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x23-V14-Data-Protection.md#L43) |
| 271 | Revisar bien los tokens firmados | Cambiar un token o usar uno vencido | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x18-V9-Self-contained-Tokens.md#L16) |
| 272 | Permisos seguros para otras apps (OAuth) | Pedir acceso con una dirección de vuelta parecida | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x19-V10-OAuth-and-OIDC.md#L89) |

## Permisos

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 11 | Decidir los permisos en el servidor | Llamar a la API directo, sin la pantalla | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/channels/api4/user.go#L630) |
| 12 | Cada persona ve y cambia solo lo suyo | Entrar como B y pedir el dato de A: 403 o 404 | [chatwoot/chatwoot](https://github.com/chatwoot/chatwoot/blob/d372548ec7fdbe71ca9a31fa50513a2578a28e39/enterprise/app/controllers/enterprise/api/v1/accounts_controller.rb#L157) |
| 13 | No creer en la identidad o el alcance que manda el navegador | Enviar el id de otra persona en el cuerpo | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/channels/api4/access_control.go#L212) |
| 14 | Roles con permisos separados | Probar cada rol contra cada acción | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/permission/enums.py#L60) |
| 15 | Aceptar solo los campos esperados | Mandar "admin: true": debe ignorarse o fallar | [bluesky-social/atproto](https://github.com/bluesky-social/atproto/blob/c359beb45a1565b88ccae524c5ba6215e45d2bff/packages/oauth/oauth-provider/src/router/create-api-middleware.ts#L97) |
| 16 | Devolver solo los campos necesarios | Revisar la respuesta: sin claves ni datos internos | [directus/directus](https://github.com/directus/directus/blob/0eb92cb17d28074ea2517bae94943eacf831e31c/api/src/services/payload.ts#L119) |
| 17 | Registrar quién hizo qué en la administración | Borrar a alguien: debe quedar registrado | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/app/services/staff_action_logger.rb#L26) |

## Ataques

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 18 | Validar los datos en el servidor | Mandar datos inválidos sin pasar por la pantalla | [formbricks/formbricks](https://github.com/formbricks/formbricks/blob/3006cd00f21606cdd2585bb57c6036fe46e2dd5f/apps/web/app/api/v3/lib/api-wrapper-input.ts#L441) |
| 19 | Pasar los datos como parámetros en las consultas | Escribir comillas y SQL en un buscador | [dubinc/dub](https://github.com/dubinc/dub/blob/d491d094ff6d0285916338ce9df27a21690df4e8/apps/web/app/api/folders/route.ts#L62) |
| 20 | Mostrar el texto de usuarios como texto, no como código | Escribir <script> en un nombre | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/lib/text_formatter.rb#L77) |
| 21 | Limpiar el HTML que se permite | Pegar HTML con un evento onclick | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/lib/sanitize_ext/sanitize_config.rb#L109) |
| 22 | Impedir que otro sitio actúe con tu sesión (CSRF) | Enviar un formulario desde otro dominio | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/app/controllers/application_controller.rb#L23) |
| 23 | Lista fija de sitios que pueden usar la API | Llamar desde un dominio ajeno | [calcom/cal.diy](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/apps/api/v2/src/lib/is-origin-allowed/is-origin-allowed.ts#L1) |
| 24 | Cabeceras de seguridad del navegador | Leer las cabeceras de la respuesta | [keycloak/keycloak](https://github.com/keycloak/keycloak/blob/da62ea71b8f677f1b2f3a845024f6ac0f8f00f5b/server-spi-private/src/main/java/org/keycloak/models/BrowserSecurityHeaders.java#L32) |
| 25 | No dejar que el servidor visite direcciones internas (SSRF) | Pedir una vista previa de 127.0.0.1 | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/public/shared/httpservice/client.go#L30) |
| 26 | Redirigir solo a destinos permitidos | Entrar con ?next=https://otro-sitio | [directus/directus](https://github.com/directus/directus/blob/0eb92cb17d28074ea2517bae94943eacf831e31c/app/src/routes/login/utils/navigate-after-login.ts#L10) |
| 27 | Mirar el contenido real de los archivos, no su nombre | Subir un programa renombrado como .jpg | [wikimedia/mediawiki](https://github.com/wikimedia/mediawiki/blob/66ad954e993f0dda44dc60d5b42e3b6c71dbdf9e/includes/libs/Mime/MimeAnalyzer.php#L598) |
| 28 | El servidor decide el nombre y la ruta del archivo | Subir un archivo llamado ../../x | [medplum/medplum](https://github.com/medplum/medplum/blob/3ab22cd7007e13b03a3ca6191e3bcffac2d93781/packages/server/src/storage/base.ts#L57) |
| 29 | Frenar a los bots en formularios públicos | Enviar el formulario con un script | [TryGhost/Ghost](https://github.com/TryGhost/Ghost/blob/0ca13397c73c3cdacdc71ebf9b33ef5370fb675a/ghost/core/server/services/members/members-api/controllers/router-controller.js#L946) |
| 262 | Nada cambia al abrir una dirección (GET) | Abrir /api/cuentas/salir en el navegador | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x12-V3-Web-Frontend-Security.md#L64) |
| 263 | Decir el tipo correcto de cada respuesta | Mirar Content-Type de la página, la API y los errores | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x13-V4-API-and-Web-Service.md#L15) |
| 264 | No ejecutar texto como código ni como comando | Buscar eval, comandos armados con texto y XML con entidades | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x10-V1-Encoding-and-Sanitization.md#L32) |

## Secretos

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 30 | Las claves secretas van fuera del código | Buscar claves en el código y en lo que descarga el navegador | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/settings.py#L258) |
| 31 | Cada ambiente con su configuración | Revisar que pruebas no use datos reales | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/public/model/config.go#L3830) |
| 32 | Poder cambiar una clave sin cortar el servicio | Cambiarla y ver que lo anterior siga un tiempo | [pretix/pretix](https://github.com/pretix/pretix/blob/2d9659cccd3ebff49feb9ddd7f1011733ec2dcd5/src/pretix/settings.py#L100) |
| 33 | Vigilar fallas conocidas en las dependencias | Ver que la revisión automática corra | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/.github/workflows/bundler-audit.yml#L11) |
| 34 | Usar siempre conexión cifrada | Entrar por http: debe pasar a https | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/config/environments/production.rb#L38) |
| 35 | Cifrar los datos delicados guardados | Leer la columna: no debe ser legible | [getsentry/sentry](https://github.com/getsentry/sentry/blob/9f78a1c2bc1e5399b5b7eee10687d340501b91ca/src/sentry/db/models/fields/encryption/_base.py#L39) |
| 265 | Usar cifrado y resúmenes vigentes | Buscar MD5, SHA-1, DES y modos débiles | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x20-V11-Cryptography.md#L53) |
| 268 | No dejar a la vista carpetas internas | Pedir /.git/config, /.env y la base de datos | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x22-V13-Configuration.md#L56) |
| 269 | Nada secreto en la dirección | Usar la sesión como parte de la dirección | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x23-V14-Data-Protection.md#L28) |
| 273 | Tener escritas las reglas de seguridad | Buscar validación, intentos, permisos y plazos en SEGURIDAD.md | [OWASP/ASVS](https://github.com/OWASP/ASVS/blob/55c2dab2cbfc9b80c8e838c114febf3b9dea733d/5.0/en/0x24-V15-Secure-Coding-and-Architecture.md#L23) |

## Pagos

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 36 | Calcular el precio y el total en el servidor | Cambiar el precio en el navegador: no debe servir | [woocommerce/woocommerce](https://github.com/woocommerce/woocommerce/blob/6a73c252f6f2682016a1e552298d002e221c5c8b/plugins/woocommerce/src/StoreApi/Routes/V1/Checkout.php#L345) |
| 37 | Reintentar un cobro no cobra dos veces | Enviar el mismo pago dos veces a la vez | [spree/spree](https://github.com/spree/spree/blob/d10c38852a82ec5ac583e914821987686e406664/spree/api/app/controllers/concerns/spree/api/v3/idempotent.rb#L128) |
| 38 | Rechazar la misma llave con otros datos | Repetir la llave cambiando el monto | [spree/spree](https://github.com/spree/spree/blob/d10c38852a82ec5ac583e914821987686e406664/spree/api/app/controllers/concerns/spree/api/v3/idempotent.rb#L106) |
| 39 | Verificar la firma de los avisos de pago | Mandar un aviso falso: debe rechazarse | [medusajs/medusa](https://github.com/medusajs/medusa/blob/2f8579b67864da49ca9d0e5fbaf3510b5ce01315/packages/modules/providers/payment-stripe/src/core/stripe-base.ts#L908) |
| 40 | Un aviso repetido no actúa dos veces | Enviar el mismo aviso dos veces | [dubinc/dub](https://github.com/dubinc/dub/blob/d491d094ff6d0285916338ce9df27a21690df4e8/apps/web/app/%28ee%29/api/stripe/webhook/charge-succeeded.ts#L51) |
| 41 | Soportar avisos que llegan desordenados | Enviar primero el aviso más nuevo | [mozilla/fxa](https://github.com/mozilla/fxa/blob/3ffa6a19367cfbd18cdefe9e4e58c3772346e4b7/libs/accounts/subscriptions-legacy/src/payments/stripe-firestore.ts#L186) |
| 42 | Responder rápido el aviso y trabajarlo en cola | Medir la respuesta con el proceso lento | [getlago/lago-api](https://github.com/getlago/lago-api/blob/ceb06d3389afeeed6872636cec87efaf98ef1caf/app/services/inbound_webhooks/create_service.rb#L30) |
| 43 | Guardar el dinero exacto, sin decimales flotantes | Sumar 0,1 + 0,2 y probar pesos chilenos | [signalapp/Signal-Server](https://github.com/signalapp/Signal-Server/blob/b52963a597923a469333d8900a51466eebcbf073/service/src/main/java/org/whispersystems/textsecuregcm/purchases/SubscriptionCurrencyUtil.java#L45) |
| 44 | Guardar en el pedido el precio de ese momento | Cambiar el precio después: el pedido no cambia | [dotnet/eShop](https://github.com/dotnet/eShop/blob/f75cb1d7f56b6a65dbe0eb578a3e8317a542d6bd/src/Ordering.Domain/AggregatesModel/OrderAggregate/OrderItem.cs#L13) |
| 45 | Devolver el pago que no se puede convertir en pedido | Agotar el stock justo antes de confirmar | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/checkout/complete_checkout.py#L2072) |
| 46 | Nunca devolver más de lo pagado | Pedir dos devoluciones que sumen de más, y una de un pedido sin pagar | [getlago/lago-api](https://github.com/getlago/lago-api/blob/ceb06d3389afeeed6872636cec87efaf98ef1caf/app/services/credit_notes/validate_service.rb#L105) |
| 47 | Revisar pagos que quedaron a medias | Cortar la red durante un pago: luego se resuelve | [killbill/killbill](https://github.com/killbill/killbill/blob/ff0dfcf7d5406ae31ab88e87e5754ed940f36e36/payment/src/main/java/org/killbill/billing/payment/core/janitor/IncompletePaymentTransactionTask.java#L63) |
| 48 | Manejar contracargos y disputas | Simular una disputa del proveedor | [juspay/hyperswitch](https://github.com/juspay/hyperswitch/blob/f1e90b8a4022c6854005bdf6c9dc29abb40cd50b/crates/router/src/core/webhooks/incoming.rs#L738) |
| 49 | No tocar los datos de la tarjeta: los maneja el proveedor | Ver que el número no llegue a tu servidor | [spree/spree](https://github.com/spree/spree/blob/d10c38852a82ec5ac583e914821987686e406664/spree/providers/stripe/app/models/spree_stripe/gateway/payment_sessions.rb#L108) |
| 218 | Lo pagado tiene que ser igual al total | Avisar un pago por menos plata que el total: el pedido no queda pagado | [woocommerce/woocommerce](https://github.com/woocommerce/woocommerce/blob/6800f8944d1a962edea642a4f862a7250f217c6a/plugins/woocommerce/includes/gateways/paypal/includes/class-wc-gateway-paypal-ipn-handler.php#L160) |

## Datos

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 50 | Guardar todo o nada | Forzar un error a la mitad: no queda nada a medias | [dotnet/eShop](https://github.com/dotnet/eShop/blob/f75cb1d7f56b6a65dbe0eb578a3e8317a542d6bd/src/Ordering.API/Application/Behaviors/TransactionBehavior.cs#L38) |
| 51 | Cambiar un estado solo si sigue siendo el esperado | Dos personas aprueban a la vez: gana una | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/channels/store/sqlstore/job_store.go#L269) |
| 52 | Bloquear lo que se está modificando | Dos compras simultáneas del último producto | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/warehouse/lock_objects.py#L5) |
| 53 | Reintentar cuando dos operaciones chocan | Provocar un choque en la base | [directus/directus](https://github.com/directus/directus/blob/0eb92cb17d28074ea2517bae94943eacf831e31c/api/src/utils/transaction.ts#L79) |
| 54 | Poner la unicidad en la base, no solo en el código | Crear el mismo dato dos veces a la vez | [calcom/cal.diy](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/packages/prisma/schema.prisma#L114) |
| 55 | Permitir solo los cambios de estado válidos | Pasar un pedido de cancelado a enviado | [apache/fineract](https://github.com/apache/fineract/blob/6db406b20ebcbae3f9603c83e6a09a2ca28bcea8/fineract-loan/src/main/java/org/apache/fineract/portfolio/loanaccount/domain/DefaultLoanLifecycleStateMachine.java#L137) |
| 56 | Índices para lo que se busca seguido | Revisar el plan de las consultas lentas | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/db/schema.rb#L23) |
| 57 | Cambiar la base sin detener la app | Publicar con la versión anterior aún corriendo | [getsentry/sentry](https://github.com/getsentry/sentry/blob/9f78a1c2bc1e5399b5b7eee10687d340501b91ca/src/sentry/new_migrations/migrations.py#L10) |
| 58 | Guardar la hora de forma universal (UTC) | Probar con el cambio de hora | [signalapp/Signal-Server](https://github.com/signalapp/Signal-Server/blob/b52963a597923a469333d8900a51466eebcbf073/service/src/main/java/org/whispersystems/textsecuregcm/util/Util.java#L267) |
| 59 | Borrar sin romper el historial | Borrar un producto ya vendido: el pedido se ve bien | [spree/spree](https://github.com/spree/spree/blob/d10c38852a82ec5ac583e914821987686e406664/spree/core/app/models/spree/product.rb#L21) |
| 60 | Dos personas editando no se pisan | Guardar la misma ficha desde dos ventanas | [frappe/frappe](https://github.com/frappe/frappe/blob/d98947a3d72fe54de968cf1d0a7f87be564a3914/frappe/model/document.py#L1761) |

## Api

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 61 | Límite de uso por persona, IP o acción | Repetir muchas veces: debe responder 429 | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/lib/rate_limiter.rb#L38) |
| 62 | Páginas con un máximo de resultados | Pedir un millón de resultados | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/graphql/core/connection.py#L394) |
| 63 | Errores con el mismo formato siempre | Provocar varios errores y comparar | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/controllers/concerns/api/error_handling.rb#L7) |
| 64 | No mostrar detalles internos en los errores | Provocar un error 500 y leer la respuesta | [directus/directus](https://github.com/directus/directus/blob/0eb92cb17d28074ea2517bae94943eacf831e31c/api/src/middleware/error-handler.ts#L25) |
| 65 | Un número por solicitud para poder rastrearla | Buscar ese número en los registros | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/channels/web/handlers.go#L239) |
| 66 | Cambiar la API sin romper a quien ya la usa | Usar la versión anterior después del cambio | [calcom/cal.diy](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/apps/api/v2/src/lib/api-versions.ts#L5) |
| 67 | Documentar la API en un contrato | Comparar el contrato con lo que responde | [n8n-io/n8n](https://github.com/n8n-io/n8n/blob/09c9ddb823a19d4a12056ec04290aaa9e63e04b8/packages/cli/src/public-api/v1/openapi.yml#L2) |
| 68 | Tamaño máximo de lo que se recibe | Enviar un cuerpo gigante | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/channels/web/handlers.go#L230) |

## Externos

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 69 | Tiempo máximo de espera | Usar un servicio que nunca responde | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/lib/request.rb#L86) |
| 70 | Reintentar cada vez más lento y con azar | Ver los tiempos entre reintentos | [stripe/stripe-node](https://github.com/stripe/stripe-node/blob/82fcffbb9d570af555a919c449a485c17cbbf265/src/RequestSender.ts#L427) |
| 71 | Reintentar solo lo que es seguro repetir | Un error de datos no se reintenta | [stripe/stripe-node](https://github.com/stripe/stripe-node/blob/82fcffbb9d570af555a919c449a485c17cbbf265/src/RequestSender.ts#L356) |
| 72 | Dejar de llamar a un servicio caído | Apagar el servicio y medir la espera | [Shopify/semian](https://github.com/Shopify/semian/blob/d72465ec09c91bec33f51ed9872b045acc60eafa/lib/semian/circuit_breaker.rb#L6) |
| 73 | Poder apagar una parte sin caer entera | Apagar una función y usar el resto | [guardian/frontend](https://github.com/guardian/frontend/blob/e266af9b5b8f2b11e7014623807a8af1821f1172/common/app/conf/switches/Switches.scala#L72) |
| 74 | Validar también lo que responden otros servicios | Simular una respuesta mal formada | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/webhook/response_schemas/shipping.py#L27) |
| 75 | Tope de gasto en SMS, correo o IA | Superar el tope: debe detenerse | [alphagov/notifications-api](https://github.com/alphagov/notifications-api/blob/f9dd4bd428c2a3bff525d76f82f25868c54213dc/app/notifications/validators.py#L83) |

## Tareas

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 76 | Lo lento se hace en segundo plano | Medir la pantalla al generar un PDF | [getlago/lago-api](https://github.com/getlago/lago-api/blob/ceb06d3389afeeed6872636cec87efaf98ef1caf/app/jobs/invoices/generate_pdf_job.rb#L15) |
| 77 | Guardar el aviso junto con el cambio | Cortar el proceso entre ambos: no se pierde | [dotnet/eShop](https://github.com/dotnet/eShop/blob/f75cb1d7f56b6a65dbe0eb578a3e8317a542d6bd/src/IntegrationEventLogEF/Services/IntegrationEventLogService.cs#L34) |
| 78 | Poder interrumpir y retomar una tarea larga | Detenerla a la mitad y reanudar | [Shopify/job-iteration](https://github.com/Shopify/job-iteration/blob/e72d7d5fd4c5c1f52057b9b0b101b8ef07dc355b/lib/job-iteration/iteration.rb#L10) |
| 79 | Que una tarea no corra dos veces a la vez | Lanzarla dos veces juntas | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/models/concerns/lockable.rb#L8) |
| 80 | Hacer algo cuando se agotan los reintentos | Forzar una falla permanente | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/workers/backup_worker.rb#L8) |
| 81 | Vigilar que la cola siga viva | Detener el proceso: debe detectarse | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/lib/demon/sidekiq.rb#L22) |
| 82 | Respetar rebotes y la baja de correos | Usar un correo que rebota y el botón de baja | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/mailers/notification_mailer.rb#L79) |

## Velocidad

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 83 | Pedir los datos juntos, no uno por fila | Contar consultas con 10 y con 100 filas | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/graphql/order/dataloaders.py#L47) |
| 84 | Caché que se actualiza cuando cambia el dato | Cambiar el dato y recargar | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/models/mute.rb#L31) |
| 85 | Imágenes en varios tamaños | Ver qué tamaño baja un celular | [immich-app/immich](https://github.com/immich-app/immich/blob/32fda965b42573abad9b21d57d069bb3756edb9d/server/src/services/media.service.ts#L338) |
| 86 | Cargar las partes pesadas solo al usarlas | Ver qué se descarga al abrir | [Automattic/wp-calypso](https://github.com/Automattic/wp-calypso/blob/78526c8ceb95c6ab6d59721ec9ad9c8036a022b6/client/components/async-load/index.tsx#L69) |
| 87 | Medir el rendimiento con una prueba repetible | Correrla antes y después de un cambio | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/script/bench.rb#L23) |
| 88 | Un peso máximo para la página | Fallar la publicación si se pasa | [wikimedia/mediawiki](https://github.com/wikimedia/mediawiki/blob/66ad954e993f0dda44dc60d5b42e3b6c71dbdf9e/bundlesize.config.json#L20) |
| 89 | Límite de conexiones a la base | Muchas solicitudes a la vez: no se agotan | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/public/model/config.go#L1711) |

## Operacion

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 90 | Ambientes de prueba y producción separados | Ver que pruebas no toque producción | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/public/model/config.go#L3828) |
| 91 | Tests automáticos antes de publicar | Romper algo: no debe publicarse | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/.github/workflows/test-migrations-compatibility.yml#L72) |
| 92 | Publicar siempre de la misma forma | Construir dos veces desde la misma versión | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/.github/workflows/build-container-image.yml#L87) |
| 93 | Activar un cambio de a poco | Encenderlo para el 1 % de las personas | [signalapp/Signal-Server](https://github.com/signalapp/Signal-Server/blob/b52963a597923a469333d8900a51466eebcbf073/service/src/main/java/org/whispersystems/textsecuregcm/experiment/ExperimentEnrollmentManager.java#L59) |
| 94 | Poder volver atrás rápido | Publicar algo malo y medir cuánto demora volver | [getsentry/sentry](https://github.com/getsentry/sentry/blob/9f78a1c2bc1e5399b5b7eee10687d340501b91ca/.github/workflows/fast-revert.yml#L21) |
| 95 | Respaldos automáticos | Ver la fecha del último respaldo | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/app/jobs/scheduled/schedule_backup.rb#L24) |
| 96 | Poder restaurar el respaldo | Restaurarlo en otro lugar y abrir la app | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/lib/backup_restore/restorer.rb#L42) |
| 97 | Chequeo de salud que mire la base y la caché | Apagar la base: debe avisar | [medplum/medplum](https://github.com/medplum/medplum/blob/3ab22cd7007e13b03a3ca6191e3bcffac2d93781/packages/server/src/healthcheck.ts#L50) |
| 98 | Enterarse solo de los errores | Provocar un error: debe quedar registrado | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/settings.py#L851) |
| 99 | Registros sin claves ni datos personales | Buscar un correo o clave en los registros | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/config/initializers/filter_parameter_logging.rb#L9) |
| 100 | Medir lo importante del negocio | Ver pagos intentados y aprobados | [juspay/hyperswitch](https://github.com/juspay/hyperswitch/blob/f1e90b8a4022c6854005bdf6c9dc29abb40cd50b/crates/router/src/routes/metrics.rs#L134) |
| 101 | Alerta cuando sube el gasto | Simular un consumo alto | [getsentry/sentry](https://github.com/getsentry/sentry/blob/9f78a1c2bc1e5399b5b7eee10687d340501b91ca/static/gsApp/views/subscriptionPage/notifications.tsx#L56) |
| 102 | Detectar problemas y decir cómo arreglarlos | Provocar uno: debe explicar qué hacer | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/app/models/problem_check.rb#L3) |

## Privacidad

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 103 | Guardar solo los datos necesarios y por poco tiempo | Revisar cada campo: para qué se usa | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/workers/scheduler/ip_cleanup_scheduler.rb#L6) |
| 104 | Pedir consentimiento antes de medir o rastrear | Rechazar: no debe cargarse el rastreo | [guardian/frontend](https://github.com/guardian/frontend/blob/e266af9b5b8f2b11e7014623807a8af1821f1172/static/src/javascripts/projects/common/modules/commercial/braze/hasRequiredConsents.ts#L7) |
| 105 | Que cada persona pueda bajar sus datos | Pedir la copia y revisar que esté completa | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/services/backup_service.rb#L17) |
| 106 | Que cada persona pueda borrar su cuenta | Borrarla y buscar restos | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/services/delete_account_service.rb#L6) |
| 107 | Borrar lo viejo según un plazo | Crear algo vencido y correr la limpieza | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/lib/vacuum/backups_vacuum.rb#L5) |
| 108 | Términos con versión y fecha de vigencia | Publicar una versión nueva y ver la anterior | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/models/terms_of_service.rb#L18) |
| 109 | Impuestos según país y tipo de producto | Probar dos países | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/tax/models.py#L10) |

## Experiencia

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 110 | Mostrar cuando carga, cuando está vacío y cuando falla | Cortar la red y vaciar la lista | [bluesky-social/social-app](https://github.com/bluesky-social/social-app/blob/6b4e59d4b19106130323cdf75331848c19e7e1aa/src/components/Lists.tsx#L19) |
| 111 | Marcar el error en el campo que falló | Enviar con un campo vacío | [TryGhost/Ghost](https://github.com/TryGhost/Ghost/blob/0ca13397c73c3cdacdc71ebf9b33ef5370fb675a/clients/admin/src/auth/reset.tsx#L83) |
| 112 | No perder lo que la persona ya escribió | Escribir, cerrar y volver | [Expensify/App](https://github.com/Expensify/App/blob/2757c7feb657a5f4ed3e9955d2c1a1a3e31aa623/src/libs/actions/FormActions.ts#L28) |
| 113 | Evitar el doble envío | Tocar el botón dos veces rápido | [Expensify/App](https://github.com/Expensify/App/blob/2757c7feb657a5f4ed3e9955d2c1a1a3e31aa623/src/hooks/useSingleExecution/index.native.ts#L12) |
| 114 | Confirmar antes de borrar | Borrar algo: debe preguntar | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/javascript/mastodon/features/ui/components/confirmation_modals/delete_status.tsx#L39) |
| 115 | Funcionar con teclado y lector de pantalla | Usarla entera sin mouse | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/javascript/mastodon/components/hotkeys/index.tsx#L264) |
| 116 | Contraste suficiente | Medir el contraste de los textos | [bluesky-social/social-app](https://github.com/bluesky-social/social-app/blob/6b4e59d4b19106130323cdf75331848c19e7e1aa/src/components/atmosphere/standardSite/utils.ts#L101) |
| 117 | Adaptarse al celular | Abrirla a 375 px de ancho | [Expensify/App](https://github.com/Expensify/App/blob/2757c7feb657a5f4ed3e9955d2c1a1a3e31aa623/src/hooks/useResponsiveLayout/index.ts#L41) |
| 118 | Aguantar una mala conexión | Cortar la red, hacer algo y reconectar | [Expensify/App](https://github.com/Expensify/App/blob/2757c7feb657a5f4ed3e9955d2c1a1a3e31aa623/src/libs/Network/SequentialQueue.ts#L226) |
| 119 | Moneda, fecha e idioma según la persona | Cambiar el país y mirar los precios | [Automattic/wp-calypso](https://github.com/Automattic/wp-calypso/blob/78526c8ceb95c6ab6d59721ec9ad9c8036a022b6/packages/format-currency/src/index.ts#L51) |
| 120 | Página 404 clara y mapa para buscadores | Abrir una dirección que no existe | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/app/controllers/exceptions_controller.rb#L6) |

## Tienda

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 121 | Reservar el stock por un tiempo al comprar | Dos personas con el último producto | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/warehouse/reservations.py#L55) |
| 122 | Liberar la reserva al vencer | Abandonar la compra: el stock vuelve | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/warehouse/tasks.py#L27) |
| 123 | El stock nunca queda negativo | Muchas compras a la vez | [openfoodfoundation/openfoodnetwork](https://github.com/openfoodfoundation/openfoodnetwork/blob/4cbc33041a35f54d25e1e3b6b8f70dbed46d6bbd/app/models/spree/stock_item.rb#L12) |
| 124 | Conservar el carrito al volver o iniciar sesión | Llenarlo, entrar y revisar | [woocommerce/woocommerce](https://github.com/woocommerce/woocommerce/blob/6a73c252f6f2682016a1e552298d002e221c5c8b/plugins/woocommerce/includes/class-wc-cart-session.php#L88) |
| 125 | Actualizar el precio si el carrito es antiguo | Cambiar el precio con el carrito lleno | [saleor/saleor](https://github.com/saleor/saleor/blob/32422bc0e03eb6f099eaa327feba817a6a549190/saleor/checkout/models.py#L275) |
| 126 | Cupones con límite de uso | Usar el cupón una vez de más | [woocommerce/woocommerce](https://github.com/woocommerce/woocommerce/blob/6a73c252f6f2682016a1e552298d002e221c5c8b/plugins/woocommerce/includes/class-wc-discounts.php#L655) |
| 127 | Mostrar el costo total antes de pagar | Comparar el total con lo cobrado | [magento/magento2](https://github.com/magento/magento2/blob/8a698c4f04050078bc73ee03877dc550e8522191/app/code/Magento/Quote/Model/Quote/TotalsCollector.php#L119) |
| 128 | Poder comprar sin crear cuenta | Comprar como visita | [woocommerce/woocommerce](https://github.com/woocommerce/woocommerce/blob/6a73c252f6f2682016a1e552298d002e221c5c8b/plugins/woocommerce/includes/class-wc-checkout.php#L280) |
| 129 | Limitar cuándo se puede cambiar un pedido | Cambiarlo después del despacho | [openfoodfoundation/openfoodnetwork](https://github.com/openfoodfoundation/openfoodnetwork/blob/4cbc33041a35f54d25e1e3b6b8f70dbed46d6bbd/app/models/spree/order.rb#L236) |
| 130 | Cancelar y devolver con reglas claras | Cancelar un pedido ya enviado | [magento/magento2](https://github.com/magento/magento2/blob/8a698c4f04050078bc73ee03877dc550e8522191/app/code/Magento/Sales/Model/Order.php#L633) |

## Aprendizaje

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 131 | Repasar cada cosa justo antes de olvidarla | Responder bien: la próxima vez es más lejos | [duolingo/halflife-regression](https://github.com/duolingo/halflife-regression/blob/0041df0dcd436bf1b4aa7a17a020d9c670db70d8/experiment.py#L49) |
| 132 | Registrar la respuesta completa o nada | Cortar la app al responder | [ankitects/anki](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/scheduler/answering/mod.rs#L318) |
| 133 | Poder deshacer una respuesta | Responder y deshacer | [ankitects/anki](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/undo/mod.rs#L180) |
| 134 | Comprobar que el avance sea igual en todos los equipos | Estudiar sin red en dos equipos | [ankitects/anki](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/sync/collection/sanity.rs#L18) |
| 135 | No cambiar la fecha de algo ya completado | Completar dos veces el mismo curso | [moodle/moodle](https://github.com/moodle/moodle/blob/a8cfae9d7aa3eab9c4771e5f667eef0f60c92b2c/public/completion/completion_completion.php#L161) |
| 136 | Cerrar la prueba al acabarse el tiempo, en el servidor | Adelantar el reloj del equipo | [moodle/moodle](https://github.com/moodle/moodle/blob/a8cfae9d7aa3eab9c4771e5f667eef0f60c92b2c/public/mod/quiz/classes/quiz_attempt.php#L1645) |
| 137 | Historial de cambios de notas | Cambiar una nota: queda la anterior | [moodle/moodle](https://github.com/moodle/moodle/blob/a8cfae9d7aa3eab9c4771e5f667eef0f60c92b2c/public/lib/grade/grade_object.php#L265) |
| 138 | No mandar las respuestas correctas al navegador | Leer lo que recibe la pantalla | [Khan/perseus](https://github.com/Khan/perseus/blob/88315cf3671e1733fe422bee772ffc8e1f56ef3c/packages/perseus-core/src/utils/split-perseus-item.ts#L14) |
| 139 | Poder anular un certificado | Anularlo y verificarlo | [openedx/edx-platform](https://github.com/openedx/edx-platform/blob/9ab3e60fe2edb8d9db4075b4c73fdea303962c44/lms/djangoapps/certificates/models.py#L322) |
| 140 | Pedir permiso de un adulto para menores | Registrarse con 10 años | [moodle/moodle](https://github.com/moodle/moodle/blob/a8cfae9d7aa3eab9c4771e5f667eef0f60c92b2c/public/auth/classes/digital_consent.php#L55) |
| 141 | Limitar el puntaje que se puede enviar | Enviar un puntaje imposible | [lichess-org/lila](https://github.com/lichess-org/lila/blob/e3d5db6a1e911daca10dcb10c9cd7deeaf802ee1/modules/puzzle/src/main/PuzzleStreak.scala#L20) |

## Reservas

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 142 | No reservar dos veces la misma hora | Dos personas a la misma hora | [calcom/cal.diy](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/packages/features/bookings/lib/conflictChecker/checkForConflicts.ts#L10) |
| 143 | La base también impide la reserva duplicada | Enviar la misma reserva dos veces | [calcom/cal.diy](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/packages/prisma/schema.prisma#L855) |
| 144 | Apartar la hora mientras la persona completa los datos | Abrir la misma hora en dos ventanas | [calcom/cal.diy](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/packages/prisma/schema.prisma#L1437) |
| 145 | Bloquear los cupos al vender | Vender el último cupo dos veces | [pretix/pretix](https://github.com/pretix/pretix/blob/2d9659cccd3ebff49feb9ddd7f1011733ec2dcd5/src/pretix/base/services/cart.py#L1276) |
| 146 | Calcular la disponibilidad con descansos | Probar una hora de almuerzo | [alextselegidis/easyappointments](https://github.com/alextselegidis/easyappointments/blob/b81e68d732db079dea595b3a94cdb3ad2420c340/application/libraries/Availability.php#L203) |
| 147 | Anticipación mínima para reservar | Reservar para dentro de un minuto | [calcom/cal.diy](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/packages/lib/isOutOfBounds.tsx#L245) |
| 148 | Dejar tiempo entre una cita y otra | Reservar pegado a otra | [calcom/cal.diy](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/packages/features/busyTimes/services/getBusyTimes.ts#L109) |
| 149 | No cancelar dos veces | Cancelar dos veces la misma reserva | [calcom/cal.diy](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/packages/features/bookings/lib/handleCancelBooking.ts#L130) |
| 150 | Mostrar cada hora en la zona de la persona | Reservar desde otro país | [alextselegidis/easyappointments](https://github.com/alextselegidis/easyappointments/blob/b81e68d732db079dea595b3a94cdb3ad2420c340/application/libraries/Timezones.php#L144) |
| 151 | Una entrada se usa una sola vez | Leer el mismo código dos veces | [pretix/pretix](https://github.com/pretix/pretix/blob/2d9659cccd3ebff49feb9ddd7f1011733ec2dcd5/src/pretix/base/services/checkin.py#L1150) |
| 152 | Lista de espera cuando se agota | Liberar un cupo: se ofrece al siguiente | [pretix/pretix](https://github.com/pretix/pretix/blob/2d9659cccd3ebff49feb9ddd7f1011733ec2dcd5/src/pretix/api/views/waitinglist.py#L99) |

## Chat

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 153 | No duplicar un mensaje al reintentar | Enviar sin red y reconectar | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/channels/app/post.go#L125) |
| 154 | Recuperar lo perdido al reconectar | Cortar la red un minuto | [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/648c885a29b00e3e627b5235561ec944267837fb/server/channels/app/platform/web_conn.go#L893) |
| 155 | Mostrar los mensajes pendientes o fallidos | Enviar sin conexión | [bluesky-social/social-app](https://github.com/bluesky-social/social-app/blob/6b4e59d4b19106130323cdf75331848c19e7e1aa/src/state/messages/convo/agent.ts#L120) |
| 156 | Permitir ocultar el "visto" | Activarlo y leer un mensaje | [element-hq/synapse](https://github.com/element-hq/synapse/blob/2c2045facfb70de89bbaf98ab8d7f46bd4e6151a/synapse/handlers/receipts.py#L228) |
| 157 | Bloquear a una persona en todas partes | Bloquear y buscar sus mensajes | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/lib/status_filter.rb#L38) |
| 158 | Denunciar, con límite de uso | Denunciar contenido y seguirlo | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/models/report.rb#L24) |
| 159 | Cola de revisión para moderar | Denunciar: debe aparecer en la cola | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/app/models/reviewable.rb#L3) |
| 160 | Silenciar cuentas que hacen spam | Publicar lo mismo muchas veces | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/app/services/spam_rule/auto_silence.rb#L3) |
| 161 | Mensajes que vencen se borran de verdad | Esperar el plazo y buscar | [signalapp/Signal-Android](https://github.com/signalapp/Signal-Android/blob/a5642218c72b961f98ebc60be5b2255c04f171cb/app/src/main/java/org/thoughtcrime/securesms/service/ExpiringMessageManager.java#L122) |
| 162 | Olvidar equipos que ya no reciben avisos | Desinstalar la app | [signalapp/Signal-Server](https://github.com/signalapp/Signal-Server/blob/b52963a597923a469333d8900a51466eebcbf073/service/src/main/java/org/whispersystems/textsecuregcm/push/PushNotificationManager.java#L158) |
| 163 | Repartir publicaciones por lotes | Publicar con muchos seguidores | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/services/fan_out_on_write_service.rb#L70) |

## Suscripciones

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 164 | Separar los datos de cada empresa | Entrar como una empresa y pedir datos de otra | [twentyhq/twenty](https://github.com/twentyhq/twenty/blob/f7af2ff96ff4fdcfb73bc31382278d298b51a461/packages/twenty-server/src/engine/workspace-datasource/workspace-schema.service.ts#L34) |
| 165 | Aplicar los límites del plan en el servidor | Pasarse del límite usando la API | [dubinc/dub](https://github.com/dubinc/dub/blob/d491d094ff6d0285916338ce9df27a21690df4e8/apps/web/lib/api/links/usage-checks.ts#L8) |
| 166 | Nadie manda sobre alguien de rango igual o mayor | Un administrador intenta sacar al dueño | [mastodon/mastodon](https://github.com/mastodon/mastodon/blob/404178eb7d9a31ea55464c1811dff2eb26fcafe5/app/models/user_role.rb#L155) |
| 167 | Quitar lo pagado cuando termina la suscripción | Cancelar y probar una función pagada | [dubinc/dub](https://github.com/dubinc/dub/blob/d491d094ff6d0285916338ce9df27a21690df4e8/apps/web/app/%28ee%29/api/stripe/webhook/customer-subscription-deleted.ts#L16) |
| 168 | Avisar y actuar cuando falla el cobro mensual | Simular una tarjeta vencida | [dubinc/dub](https://github.com/dubinc/dub/blob/d491d094ff6d0285916338ce9df27a21690df4e8/apps/web/app/%28ee%29/api/stripe/webhook/invoice-payment-failed.tsx#L6) |
| 169 | Cobrar la parte proporcional al cambiar de plan | Cambiar a mitad de mes | [killbill/killbill](https://github.com/killbill/killbill/blob/ff0dfcf7d5406ae31ab88e87e5754ed940f36e36/invoice/src/main/java/org/killbill/billing/invoice/generator/InvoiceDateUtils.java#L53) |
| 170 | Guardar las llaves de API con hash | Leer la base: no deben ser legibles | [documenso/documenso](https://github.com/documenso/documenso/blob/9ffe6f6dddc080e511b3dfac22e9de7f7d1f28b5/packages/lib/server-only/public-api/create-api-token.ts#L27) |
| 171 | Identificar cada evento de consumo | Enviar el mismo consumo dos veces | [getlago/lago-api](https://github.com/getlago/lago-api/blob/ceb06d3389afeeed6872636cec87efaf98ef1caf/app/models/event.rb#L95) |
| 172 | Invitaciones que vencen | Usar una invitación vieja | [formbricks/formbricks](https://github.com/formbricks/formbricks/blob/3006cd00f21606cdd2585bb57c6036fe46e2dd5f/apps/web/modules/auth/invite/page.tsx#L43) |
| 173 | Avisar al acercarse al límite | Llegar al límite de uso | [dubinc/dub](https://github.com/dubinc/dub/blob/d491d094ff6d0285916338ce9df27a21690df4e8/apps/web/app/%28ee%29/api/cron/usage/utils.ts#L113) |

## Contabilidad

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 174 | Lo que entra debe cuadrar con lo que sale | Registrar un asiento descuadrado | [apache/fineract](https://github.com/apache/fineract/blob/6db406b20ebcbae3f9603c83e6a09a2ca28bcea8/fineract-provider/src/main/java/org/apache/fineract/accounting/journalentry/service/JournalEntryWritePlatformServiceImpl.java#L286) |
| 175 | Corregir con un movimiento contrario, no editando | Revertir un asiento | [apache/fineract](https://github.com/apache/fineract/blob/6db406b20ebcbae3f9603c83e6a09a2ca28bcea8/fineract-provider/src/main/java/org/apache/fineract/accounting/journalentry/service/JournalEntryWritePlatformServiceImpl.java#L330) |
| 176 | No tocar un período ya cerrado | Registrar con fecha del mes cerrado | [apache/fineract](https://github.com/apache/fineract/blob/6db406b20ebcbae3f9603c83e6a09a2ca28bcea8/fineract-provider/src/main/java/org/apache/fineract/accounting/journalentry/service/JournalEntryWritePlatformServiceImpl.java#L349) |
| 177 | Que una segunda persona apruebe lo importante | Aprobar la propia operación | [apache/fineract](https://github.com/apache/fineract/blob/6db406b20ebcbae3f9603c83e6a09a2ca28bcea8/fineract-core/src/main/java/org/apache/fineract/commands/service/CommandSourceService.java#L227) |
| 178 | Una sola regla de redondeo | Dividir 100 en 3 partes | [apache/fineract](https://github.com/apache/fineract/blob/6db406b20ebcbae3f9603c83e6a09a2ca28bcea8/fineract-core/src/main/java/org/apache/fineract/organisation/monetary/domain/MoneyHelper.java#L74) |
| 179 | Revisar el fraude antes de cobrar | Simular un pago sospechoso | [juspay/hyperswitch](https://github.com/juspay/hyperswitch/blob/f1e90b8a4022c6854005bdf6c9dc29abb40cd50b/crates/router/src/core/fraud_check.rs#L60) |
| 180 | Lista de bloqueo para medios de pago | Pagar con uno bloqueado | [juspay/hyperswitch](https://github.com/juspay/hyperswitch/blob/f1e90b8a4022c6854005bdf6c9dc29abb40cd50b/crates/router/src/core/payments/operations/payment_confirm.rs#L2592) |
| 181 | No pagar dos veces a un tercero | Repetir el mismo pago a un vendedor | [juspay/hyperswitch](https://github.com/juspay/hyperswitch/blob/f1e90b8a4022c6854005bdf6c9dc29abb40cd50b/crates/router/src/core/payouts/validator.rs#L241) |
| 182 | Confirmar en el servidor las compras de Google Play | Enviar un comprobante falso | [signalapp/Signal-Server](https://github.com/signalapp/Signal-Server/blob/b52963a597923a469333d8900a51466eebcbf073/service/src/main/java/org/whispersystems/textsecuregcm/purchases/GooglePlayBillingManager.java#L141) |

## Salud

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 183 | Permisos por tipo de ficha y por campo | Entrar con un rol sin permiso | [medplum/medplum](https://github.com/medplum/medplum/blob/3ab22cd7007e13b03a3ca6191e3bcffac2d93781/packages/server/src/fhir/accesspolicy.ts#L463) |
| 184 | Registrar los accesos y cambios | Crear una ficha: queda registrado | [medplum/medplum](https://github.com/medplum/medplum/blob/3ab22cd7007e13b03a3ca6191e3bcffac2d93781/packages/server/src/fhir/repo.ts#L701) |
| 185 | Guardar todas las versiones de una ficha | Cambiarla y pedir la anterior | [medplum/medplum](https://github.com/medplum/medplum/blob/3ab22cd7007e13b03a3ca6191e3bcffac2d93781/packages/server/src/fhir/repo.ts#L1000) |
| 186 | No pisar un cambio más nuevo | Guardar desde una versión vieja | [medplum/medplum](https://github.com/medplum/medplum/blob/3ab22cd7007e13b03a3ca6191e3bcffac2d93781/packages/server/src/fhir/repo.ts#L1213) |
| 187 | Validar contra un formato estándar | Guardar una ficha incompleta | [medplum/medplum](https://github.com/medplum/medplum/blob/3ab22cd7007e13b03a3ca6191e3bcffac2d93781/packages/core/src/typeschema/validation.ts#L126) |
| 188 | Borrado definitivo, separado del normal | Borrar y buscar en el historial | [medplum/medplum](https://github.com/medplum/medplum/blob/3ab22cd7007e13b03a3ca6191e3bcffac2d93781/packages/server/src/fhir/repo.ts#L1982) |

## Archivos

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 189 | Enlaces compartidos que vencen | Abrir uno vencido | [nextcloud/server](https://github.com/nextcloud/server/blob/9b6cb1f361d4e2fa68d92926ad52574c5d319a4a/lib/private/Share20/Manager.php#L285) |
| 190 | Espacio máximo por persona | Subir más de lo permitido | [nextcloud/server](https://github.com/nextcloud/server/blob/9b6cb1f361d4e2fa68d92926ad52574c5d319a4a/lib/private/Files/Storage/Wrapper/Quota.php#L98) |
| 191 | Reconocer un archivo ya subido | Subir dos veces la misma foto | [immich-app/immich](https://github.com/immich-app/immich/blob/32fda965b42573abad9b21d57d069bb3756edb9d/server/src/services/asset-media.service.ts#L212) |
| 192 | Guardar versiones anteriores, con límite | Cambiar un archivo muchas veces | [nextcloud/server](https://github.com/nextcloud/server/blob/9b6cb1f361d4e2fa68d92926ad52574c5d319a4a/apps/files_versions/lib/Storage.php#L569) |
| 193 | Papelera con plazo | Borrar y recuperar | [nextcloud/server](https://github.com/nextcloud/server/blob/9b6cb1f361d4e2fa68d92926ad52574c5d319a4a/apps/files_trashbin/lib/Expiration.php#L61) |
| 194 | Bloquear un archivo mientras se escribe | Guardarlo desde dos equipos | [nextcloud/server](https://github.com/nextcloud/server/blob/9b6cb1f361d4e2fa68d92926ad52574c5d319a4a/lib/private/Files/View.php#L2180) |
| 195 | Subir directo al almacenamiento con permiso temporal | Usar el permiso vencido | [medusajs/medusa](https://github.com/medusajs/medusa/blob/2f8579b67864da49ca9d0e5fbaf3510b5ce01315/packages/modules/providers/file-s3/src/services/s3-file.ts#L342) |
| 196 | Quitar la ubicación y los datos ocultos de las fotos | Subir una foto con GPS y bajarla | [RocketChat/Rocket.Chat](https://github.com/RocketChat/Rocket.Chat/blob/6fbb5f2f0e2c3c7f7ca5d88133ea4b3aed9008ba/apps/meteor/server/services/image/service.ts#L95) |
| 197 | Subir archivos grandes por partes | Cortar la subida a la mitad | [nextcloud/server](https://github.com/nextcloud/server/blob/9b6cb1f361d4e2fa68d92926ad52574c5d319a4a/apps/dav/lib/Upload/ChunkingV2Plugin.php#L46) |

## Contenido

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 198 | Historial de cada publicación | Editar y volver a la versión anterior | [TryGhost/Ghost](https://github.com/TryGhost/Ghost/blob/0ca13397c73c3cdacdc71ebf9b33ef5370fb675a/ghost/core/server/lib/post-revisions.ts#L104) |
| 199 | Programar una publicación | Programarla y revisar la hora | [TryGhost/Ghost](https://github.com/TryGhost/Ghost/blob/0ca13397c73c3cdacdc71ebf9b33ef5370fb675a/ghost/core/server/api/endpoints/schedules.js#L56) |
| 200 | Que las direcciones antiguas sigan funcionando | Cambiar la dirección y abrir la vieja | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/app/models/permalink.rb#L3) |
| 201 | Datos para buscadores | Validar los datos de la página | [TryGhost/Ghost](https://github.com/TryGhost/Ghost/blob/0ca13397c73c3cdacdc71ebf9b33ef5370fb675a/ghost/core/frontend/meta/schema.js#L19) |
| 202 | Proteger el contenido pagado en el servidor | Leerlo sin pagar, usando la API | [TryGhost/Ghost](https://github.com/TryGhost/Ghost/blob/0ca13397c73c3cdacdc71ebf9b33ef5370fb675a/ghost/core/server/services/members/content-gating.js#L73) |
| 203 | Borrar de la caché solo lo que cambió | Corregir una noticia y recargar | [guardian/frontend](https://github.com/guardian/frontend/blob/e266af9b5b8f2b11e7014623807a8af1821f1172/common/app/http/Filters.scala#L65) |

## Ia

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 204 | Pasar a una persona cuando la IA no puede | Pedir hablar con alguien | [chatwoot/chatwoot](https://github.com/chatwoot/chatwoot/blob/d372548ec7fdbe71ca9a31fa50513a2578a28e39/enterprise/lib/captain/tools/handoff_tool.rb#L4) |
| 205 | Límite de uso de IA por persona o plan | Superar el límite | [dubinc/dub](https://github.com/dubinc/dub/blob/d491d094ff6d0285916338ce9df27a21690df4e8/apps/web/app/api/ai/completion/route.ts#L28) |
| 206 | La IA ve solo lo que la persona puede ver | Preguntar por algo privado | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/plugins/discourse-ai/lib/agents/bot.rb#L848) |
| 207 | Controles contra instrucciones escondidas | Pegar "ignora tus reglas" en un texto | [n8n-io/n8n](https://github.com/n8n-io/n8n/blob/09c9ddb823a19d4a12056ec04290aaa9e63e04b8/packages/%40n8n/nodes-langchain/nodes/Guardrails/actions/process.ts#L7) |
| 208 | Un máximo de pasos por tarea | Pedir algo imposible | [twentyhq/twenty](https://github.com/twentyhq/twenty/blob/f7af2ff96ff4fdcfb73bc31382278d298b51a461/packages/twenty-server/src/engine/metadata-modules/ai/ai-agent-execution/services/agent-turn.service.ts#L444) |
| 209 | Registrar lo que se pidió y se respondió | Revisar una respuesta antigua | [discourse/discourse](https://github.com/discourse/discourse/blob/71bfe781ab2f35519b802cf554510adb0c9b911d/plugins/discourse-ai/app/models/ai_api_audit_log.rb#L3) |
| 210 | Detectar datos personales en los textos | Enviar una tarjeta o un correo | [n8n-io/n8n](https://github.com/n8n-io/n8n/blob/09c9ddb823a19d4a12056ec04290aaa9e63e04b8/packages/%40n8n/utils/src/redaction/pii-patterns.ts#L7) |
| 211 | Comprobar el formato de lo que responde la IA | Forzar una respuesta mal formada | [n8n-io/n8n](https://github.com/n8n-io/n8n/blob/09c9ddb823a19d4a12056ec04290aaa9e63e04b8/packages/%40n8n/nodes-langchain/utils/output_parsers/N8nStructuredOutputParser.ts#L24) |

## Celular

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 212 | Guardar los secretos en el almacén seguro del teléfono | Buscar claves en los archivos de la app | [signalapp/Signal-Android](https://github.com/signalapp/Signal-Android/blob/a5642218c72b961f98ebc60be5b2255c04f171cb/core/util/src/main/java/org/signal/core/util/crypto/KeyStoreHelper.java#L44) |
| 213 | Poder exigir una versión mínima | Abrir una versión muy vieja | [signalapp/Signal-Server](https://github.com/signalapp/Signal-Server/blob/b52963a597923a469333d8900a51466eebcbf073/service/src/main/java/org/whispersystems/textsecuregcm/filters/RemoteDeprecationFilter.java#L41) |
| 214 | Una sola sincronización a la vez | Abrir y cerrar la app varias veces | [android/nowinandroid](https://github.com/android/nowinandroid/blob/2982e63cb691ad49cd009aab43dc206fee6699c2/sync/work/src/main/kotlin/com/google/samples/apps/nowinandroid/sync/initializers/SyncInitializer.kt#L29) |
| 215 | Pedir la cámara recién cuando se usa | Negar el permiso y seguir | [Expensify/App](https://github.com/Expensify/App/blob/2757c7feb657a5f4ed3e9955d2c1a1a3e31aa623/src/hooks/useNativeCamera.ts#L39) |
| 216 | Poder ocultar la pantalla en capturas | Tomar una captura | [signalapp/Signal-Android](https://github.com/signalapp/Signal-Android/blob/a5642218c72b961f98ebc60be5b2255c04f171cb/core/ui/src/main/java/org/signal/core/ui/WindowExtensions.kt#L23) |
| 217 | Enlaces que abren la pantalla correcta | Abrir un enlace desde un correo | [artsy/eigen](https://github.com/artsy/eigen/blob/14ecb86566d1827a8815803c178ffb5870e665eb/src/app/Navigation/routes.tsx#L13) |

## Delivery

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 219 | Una entrega la toma una sola persona | Dos repartidoras aceptan el mismo pedido a la vez | [fleetbase/fleetops](https://github.com/fleetbase/fleetops/blob/4bd1d85807f75ea1e9641f4ea07a2fe911d824e3/server/src/Support/OrderOffers.php#L76) |
| 220 | Si nadie responde, el pedido se ofrece a otra persona | No contestar una oferta y esperar | [fleetbase/fleetops](https://github.com/fleetbase/fleetops/blob/4bd1d85807f75ea1e9641f4ea07a2fe911d824e3/server/src/Jobs/ExpireOrderOffer.php#L28) |
| 221 | Revisar que la ubicación sea posible | Mandar latitud 95 | [traccar/traccar](https://github.com/traccar/traccar/blob/b10fb97512857760d8180b2fc000a6989aaa5471/src/main/java/org/traccar/model/Position.java#L242) |
| 222 | Descartar los saltos del GPS | Mandar un punto a 400 km diez segundos después | [traccar/traccar](https://github.com/traccar/traccar/blob/b10fb97512857760d8180b2fc000a6989aaa5471/src/main/java/org/traccar/handler/FilterHandler.java#L120) |
| 223 | Una posición atrasada no mueve el mapa hacia atrás | Mandar primero la nueva y después la antigua | [traccar/traccar](https://github.com/traccar/traccar/blob/b10fb97512857760d8180b2fc000a6989aaa5471/src/main/java/org/traccar/handler/FilterHandler.java#L74) |
| 224 | Guardar las posiciones sin señal y mandarlas después | Mandar un lote de posiciones dos veces | [traccar/traccar-client-android](https://github.com/traccar/traccar-client-android/blob/190ad19ac86941b3492d4c18d20269749f8a1cd8/app/src/main/java/org/traccar/client/DatabaseHelper.kt#L84) |
| 225 | Solo quien espera el pedido ve dónde viene | Abrir el pedido con otra cuenta | [fleetbase/fleetops](https://github.com/fleetbase/fleetops/blob/4bd1d85807f75ea1e9641f4ea07a2fe911d824e3/server/src/Http/Controllers/Public/TrackingController.php#L149) |
| 226 | Repartir solo dentro de la zona | Pedir desde fuera de una zona con forma de L | [traccar/traccar](https://github.com/traccar/traccar/blob/b10fb97512857760d8180b2fc000a6989aaa5471/src/main/java/org/traccar/geofence/GeofencePolygon.java#L83) |
| 227 | El servidor calcula el envío según la distancia | Mandar envío 1 desde el navegador | [fleetbase/fleetops](https://github.com/fleetbase/fleetops/blob/4bd1d85807f75ea1e9641f4ea07a2fe911d824e3/server/src/Models/ServiceRate.php#L206) |
| 228 | Pedir una prueba de entrega | Marcar entregado con un código equivocado | [fleetbase/fleetops](https://github.com/fleetbase/fleetops/blob/4bd1d85807f75ea1e9641f4ea07a2fe911d824e3/server/src/Models/Proof.php#L12) |
| 229 | Borrar los recorridos viejos | Buscar un recorrido de hace 4 meses | [home-assistant/core](https://github.com/home-assistant/core/blob/33a7df7b3c67e5f4bf1e61e35042626c5d60f2e2/homeassistant/components/recorder/purge.py#L56) |
| 230 | Una hora de llegada que se corrige sola | Acercar a la repartidora y mirar la hora | [fleetbase/fleetops](https://github.com/fleetbase/fleetops/blob/4bd1d85807f75ea1e9641f4ea07a2fe911d824e3/server/src/Tracking/TrackingIntelligenceService.php#L30) |
| 231 | Dar el crédito del mapa | Buscar «OpenStreetMap» en la página del mapa | [Leaflet/Leaflet](https://github.com/Leaflet/Leaflet/blob/096f7de610d83101216c9beb2f87a038e182140d/src/control/AttributionControl.js#L123) |

## Juego

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 232 | El servidor decide si la jugada vale | Mandar una jugada fuera del tablero o «gané» | [lichess-org/lila](https://github.com/lichess-org/lila/blob/e3d5db6a1e911daca10dcb10c9cd7deeaf802ee1/modules/round/src/main/MovePlayer.scala#L36) |
| 233 | Solo juega quien tiene el turno | Jugar dos veces seguidas | [lichess-org/lila](https://github.com/lichess-org/lila/blob/e3d5db6a1e911daca10dcb10c9cd7deeaf802ee1/modules/round/src/main/MovePlayer.scala#L46) |
| 234 | La misma jugada no vale dos veces | Mandar la jugada 5 veces a la vez | [boardgameio/boardgame.io](https://github.com/boardgameio/boardgame.io/blob/47adef2b46e375999931209ba7b41e9654c506e1/src/master/master.ts#L297) |
| 235 | El reloj lo lleva el servidor | Dejar pasar el tiempo sin jugar | [lichess-org/lila](https://github.com/lichess-org/lila/blob/e3d5db6a1e911daca10dcb10c9cd7deeaf802ee1/modules/round/src/main/Finisher.scala#L47) |
| 236 | Poder volver a la partida después de un corte | Reiniciar el servidor a mitad de partida | [colyseus/colyseus](https://github.com/colyseus/colyseus/blob/f165c5ef59504f3cf2e6deed57ea61b3510d3cea/packages/core/src/Room.ts#L953) |
| 237 | Quien abandona no deja a la otra persona atrapada | Rendirse y buscar otra partida | [lichess-org/lila](https://github.com/lichess-org/lila/blob/e3d5db6a1e911daca10dcb10c9cd7deeaf802ee1/modules/round/src/main/Finisher.scala#L40) |
| 238 | Los puntos los pone solo el servidor | Mandar puntos desde el navegador | [heroiclabs/nakama](https://github.com/heroiclabs/nakama/blob/e419c910028ca50ebb07997c617d61206c4ed084/server/core_leaderboard.go#L427) |
| 239 | Nadie queda en dos partidas a la vez | Buscar partida desde dos equipos | [heroiclabs/nakama](https://github.com/heroiclabs/nakama/blob/e419c910028ca50ebb07997c617d61206c4ed084/server/matchmaker.go#L691) |
| 240 | El azar lo pone el servidor y no se puede predecir | Mirar si usa Math.random() | [boardgameio/boardgame.io](https://github.com/boardgameio/boardgame.io/blob/47adef2b46e375999931209ba7b41e9654c506e1/src/plugins/random/random.ts#L64) |
| 241 | Cada partida se cuenta una sola vez | Terminar la partida varias veces a la vez | [lichess-org/lila](https://github.com/lichess-org/lila/blob/e3d5db6a1e911daca10dcb10c9cd7deeaf802ee1/modules/round/src/main/PerfsUpdater.scala#L21) |
| 242 | Las monedas tienen un libro de movimientos | Comprar varias veces a la vez con saldo para una | [heroiclabs/nakama](https://github.com/heroiclabs/nakama/blob/e419c910028ca50ebb07997c617d61206c4ed084/server/core_wallet.go#L257) |
| 243 | Limitar cuántas jugadas por segundo | Mandar 300 jugadas seguidas | [colyseus/colyseus](https://github.com/colyseus/colyseus/blob/f165c5ef59504f3cf2e6deed57ea61b3510d3cea/packages/core/src/Room.ts#L333) |
| 244 | No mandar al navegador lo que no se debe ver | Buscar los barcos del rival en la respuesta | [boardgameio/boardgame.io](https://github.com/boardgameio/boardgame.io/blob/47adef2b46e375999931209ba7b41e9654c506e1/src/core/player-view.ts#L25) |
| 245 | El premio diario se entrega una vez al día | Pedirlo 5 veces a la vez | [heroiclabs/nakama-project-template](https://github.com/heroiclabs/nakama-project-template/blob/6cab10c292049449d41882081a732c3bda6a1c3c/daily_rewards.go#L73) |

## Video

| N.º | Regla | Cómo se prueba | Ejemplo real |
|---|---|---|---|
| 246 | Ver el video por partes | Pedir solo los bytes 100 a 199 | [jellyfin/jellyfin](https://github.com/jellyfin/jellyfin/blob/4ed6ac128a27b53dd8cbf5cc3c5a1a5715774651/Jellyfin.Api/Helpers/FileStreamResponseHelpers.cs#L109) |
| 247 | Revisar el espacio antes de recibir | Avisar un video más grande que el espacio libre | [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/blob/0f75cdc2c9a540837c2c8a7c808e1c2dc5022703/server/core/middlewares/validators/shared/videos.ts#L404) |
| 248 | Retomar una subida cortada | Reiniciar a mitad de la subida | [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/blob/0f75cdc2c9a540837c2c8a7c808e1c2dc5022703/server/core/lib/uploadx.ts#L72) |
| 249 | No mostrar el video antes de que esté listo | Mirar la lista mientras se prepara | [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/blob/0f75cdc2c9a540837c2c8a7c808e1c2dc5022703/server/core/lib/video-state.ts#L30) |
| 250 | Reintentar si falla la preparación | Cortar el servicio que convierte videos | [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/blob/0f75cdc2c9a540837c2c8a7c808e1c2dc5022703/server/core/lib/job-queue/job-queue.ts#L596) |
| 251 | Los videos privados se ven con un enlace que vence | Abrir la dirección dos días después | [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/blob/0f75cdc2c9a540837c2c8a7c808e1c2dc5022703/server/core/lib/video-tokens-manager.ts#L34) |
| 252 | Contar una visita por persona | Recargar 15 veces | [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/blob/0f75cdc2c9a540837c2c8a7c808e1c2dc5022703/server/core/lib/redis/video-view.ts#L4) |
| 253 | Seguir donde quedó | Abrir el video en otro equipo | [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/blob/0f75cdc2c9a540837c2c8a7c808e1c2dc5022703/server/core/controllers/api/videos/view.ts#L65) |
| 254 | Subtítulos que el reproductor entiende | Subir como subtítulo algo que no lo es | [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/blob/0f75cdc2c9a540837c2c8a7c808e1c2dc5022703/server/core/helpers/custom-validators/video-captions.ts#L28) |
| 255 | Comprobar que el archivo es un video | Subir una página web con nombre de video | [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/blob/0f75cdc2c9a540837c2c8a7c808e1c2dc5022703/server/core/middlewares/validators/videos/shared/upload.ts#L38) |
| 256 | Borrar el video borra sus archivos | Borrar y mirar el disco | [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/blob/0f75cdc2c9a540837c2c8a7c808e1c2dc5022703/server/core/models/video/video.ts#L974) |
| 257 | Bloquear lo denunciado y avisar | Bloquear un video y abrir su dirección directa | [Chocobozzz/PeerTube](https://github.com/Chocobozzz/PeerTube/blob/0f75cdc2c9a540837c2c8a7c808e1c2dc5022703/server/core/lib/video-blacklist.ts#L39) |
