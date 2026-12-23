# Tienda de conexiones

Lo que le puedes agregar a tu app: cobrar, mandar correos y mensajes, enviar paquetes, emitir boletas y facturas, usar IA y más. Cada ficha dice qué hace, **cómo se prueba sin pagar**, qué necesitas para usarla de verdad y en qué países sirve.

| | |
|---:|---|
| **392** | servicios revisados en su página oficial. Lo que no se pudo confirmar ahí lo dice la ficha |
| **79** | países, más los que sirven en todo el mundo |
| **51** | listos para «Agregar a tu app» con un clic |
| **191** | se pueden probar gratis |

Por tipo: 153 de pagos, 66 de boletas y facturas, 64 de envíos, 45 de ventas y tiendas, 24 de mensajes, 17 de datos y calendarios, 7 de IA, 8 de clientes y gestión, 4 de automatización, 2 de redes y 2 de nube.

## «Agregar a tu app»

Copia a tu app un archivo pequeño y probado, y anota qué claves hacen falta, **sin su valor**. Las claves de verdad las pones tú en el archivo `.env` de tu app: Puzel no las escribe, no las muestra y no se las pasa a la IA. Ojo: ese archivo está dentro de la carpeta que la IA sí ve.

Cada uno de los 51 viene con un servicio de mentira para probarlo sin cuenta. Entre otros: Mercado Pago, Transbank Webpay, Flow, Khipu, Stripe, PayPal, Wompi, Conekta, Redsys, Mercado Libre, Shopify, Bsale, OpenFactura, WhatsApp Business, Telegram, Discord, Slack, Twilio, Gmail, Resend, Google Sheets, Google Calendar, Google Maps, Notion, Airtable, n8n, OpenRouter, Groq, Mistral y Google AI Studio. Para sumar uno: [adaptadores.md](adaptadores.md).

### Tus clientes y tu gestión (CRM y ERP)

| Servicio | Qué puede hacer tu app |
|---|---|
| **HubSpot** | Guardar a quien llena un formulario y anotar una venta posible |
| **Odoo** (19 o más nuevo) | Guardar clientes, crear pedidos sin repetirlos y ver el stock |
| **Salesforce** | Guardar como prospecto a quien llena un formulario |

- **No se repiten.** Si el correo ya está, se usa ese cliente. Tampoco se cambian sus datos: solo se completa lo que estaba vacío, porque en un formulario público cualquiera puede escribir el correo de otra persona.
- **Si el servicio no contesta,** el error dice si se puede reintentar. Guarda siempre el formulario en tu app antes de mandarlo.
- **Las llaves de Odoo duran 3 meses como máximo.** Anota cuándo renovar la tuya.

## Los que existen pero no tienen una conexión abierta

Muchos servicios importantes (varias empresas de envíos, bancos, servicios del Estado) **sí se pueden conectar a una app, pero no lo dejan hacer a cualquiera**: la conexión se pide como empresa, con contrato, ejecutivo comercial, volumen mínimo o certificación. Puzel no los esconde: los muestra con la marca **«API con contrato de empresa»**, te dice **qué pedir y a quién**, y te ofrece **alternativas que sí puedes usar mientras tanto** (por ejemplo, un agregador de envíos). 173 de los 392 piden algún trámite así, y para 88 es la única forma.

<p align="center">
  <img src="../assets/capturas/api-con-contrato.webp" alt="Ficha de Chilexpress: existe, pero su conexión no es pública; qué pedir y a quién, y alternativas como Shipit, Enviame y Bsale" width="75%">
</p>

## Marcas y fechas

Los nombres y logos son de sus dueños; Puzel no está asociado con ellos. Un logo solo se muestra cuando la marca lo permite; si no, va un ícono neutro. Los límites gratis cambian seguido, por eso cada ficha lleva su fecha de revisión.

---

# La investigación detrás de la Tienda (2026-12-21)

Catálogo: `data/conexiones/conexiones.yml` más las regiones de `data/conexiones/regiones/` (392 conexiones activas, tras unir las repetidas). Lo revisa `packages/puzel/src/conexiones.ts`
(prueba: `packages/puzel/test/conexiones.test.ts`). La pantalla es la **Tienda de conexiones** (`/conexiones`, en el menú
«Para tu app»; código en `apps/studio/src/routes/conexiones/TiendaPage.tsx`), que el motor alimenta con `GET /conexiones`
(`packages/puzel/src/conexiones-rutas.ts`). Las que tienen adaptador muestran «Agregar a tu app»: formato y paso a paso en
`docs/adaptadores.md`. Los textos traducidos de «qué hace» están en `data/idiomas/*/conexiones-catalogo.json` (el español
debe ser igual al de `conexiones.yml`: la prueba lo revisa); requisitos y condiciones todavía van solo en español.

Cada dato salió de la página oficial del servicio en esta fecha. Lo que no se pudo leer dice «sin confirmar».
Los límites gratis cambian seguido: hay que volver a revisarlos antes de mostrarlos.

## En números

| | |
|---|---|
| Conexiones | 57 (56 activas; GitHub Models quedó **retirado**) |
| Se pueden probar gratis | 41 |
| Verificadas por completo / en parte / sin fuente oficial | 10 / 31 / 16 |
| Logos: se pueden usar ya | 5 activos (Telegram, Resend, Stripe, OpenRouter, Hugging Face) + GitHub, que ya estaba |
| Logos: hay que pedir permiso | 35 |
| Logos: prohibido | 1 (WooCommerce) |
| Logos: sin confirmar (ícono neutro) | 15 |

## Por categoría y país

| Categoría | Global | Chile | Otros países |
|---|---|---|---|
| Pagos | Stripe, PayPal, Mercado Pago (7 países) | Transbank Webpay Plus, Flow, Khipu, Getnet, Compraquí, Cardda | Conekta (MX), Wompi (CO), Redsys y Bizum (ES) |
| Envíos | — | Correos de Chile, Blue Express, Chilexpress, Starken | Andreani y OCA (AR), Estafeta (MX), Servientrega (CO), Correos (ES) |
| Mensajes | WhatsApp Business, Telegram, Discord, Slack, Twilio, Resend, Gmail | — | — |
| Redes | Instagram, Facebook/Messenger | — | — |
| Ventas | Shopify, WooCommerce, Mercado Libre (7 países) | Bsale | Rappi, PedidosYa (varios) |
| Facturación | — | OpenFactura (Haulmer), LibreDTE | — |
| IA | OpenRouter, Google AI Studio, Groq, Mistral, Cloudflare Workers AI, Hugging Face, Cerebras | — | — |
| Nube | Google Cloud, Azure | — | — |
| Automatización | n8n, Zapier, Make | — | — |
| Datos | Google Sheets, Google Calendar, Google Maps, Notion, Airtable | — | — |

## Hallazgos importantes

- **GitHub Models ya no existe** (retirado el 30 de julio de 2026). No ofrecerlo.
- **Las capas gratis de IA no son un «pase a todas las pruebas».** Los sitios que prometen juntar pruebas gratis de muchos
  modelos suelen ser OpenRouter (una clave, modelos `:free`). Lo legítimo es: una cuenta por persona en cada proveedor.
  **No abrir cuentas repetidas para juntar pruebas**: OpenRouter lo prohíbe por escrito («create multiple accounts ... for
  purposes of bypassing or circumventing use limits») y los demás cierran las cuentas.
- **Datos para entrenar:** en lo gratis de Google AI Studio, Google usa lo enviado para mejorar sus productos y puede leerlo
  una persona; en la UE, Suiza y Reino Unido solo se permite la versión pagada. Mistral puede usar las llamadas (se apaga en
  Admin > Privacy). OpenRouter avisa que algunos modelos guardan o entrenan con lo enviado. La tienda debe mostrar este aviso
  y recomendar no enviar datos personales a modelos gratis.
- Límites gratis vistos hoy: OpenRouter 50 pedidos al día (1.000 si compraste 10 dólares alguna vez); Cloudflare 10.000
  «Neurons» al día; Cerebras 5 dólares por 30 días; Hugging Face ya **no** da crédito a cuentas gratis; Groq y Mistral con
  límites por modelo en su consola.
- **n8n** es un programa para armar automatizaciones con cajitas conectadas («llega un pedido → aviso por WhatsApp → fila en
  la planilla»). Se usa en su nube o se instala uno mismo (Docker). Su MCP oficial se activa en Ajustes > Instance-level MCP
  y luego en cada flujo; la dirección termina en `/mcp-server/http`. Ojo: su licencia no es libre OSI («Sustainable Use»).
- **Google Cloud** tiene MCP remotos administrados por producto (el de gcloud está en vista previa). **Azure** tiene un MCP
  oficial local (`npx -y @azure/mcp@latest server start`, usa tu `az login`).
- **WhatsApp:** cada número tiene 1.000 mensajes de servicio gratis al mes; un negocio nuevo puede escribir a 250 personas al
  día fuera de la ventana de 24 h, y verificar el negocio con Meta lo sube a 2.000.
- **Chile, envíos:** Correos de Chile, Blue Express, Chilexpress y Starken **no** tienen portal público de API. Hay que pedir
  la integración como empresa, o usar un agregador. Las «APIs» que salen en buscadores son de terceros (TrackingMore, AfterShip).
- **Cardda** no es un medio de cobro: es una plataforma chilena de tarjetas corporativas y gastos de empresa. Sin API pública.
- **Compraquí (BancoEstado)** no tiene API pública conocida; no sirve como adaptador por ahora.
- **Mercado Libre** no tiene sandbox: se prueba en producción con hasta 10 usuarios de prueba.
- **LibreDTE**: su biblioteca es AGPL-3.0 (si se mete en el código de la app, la app también queda AGPL). Mejor usarla como
  servicio externo o elegir OpenFactura.

## Qué se puede probar sin cuenta real ni plata

Sin crear nada con datos reales (claves de prueba públicas o programa local):
- **Transbank Webpay Plus**: código de comercio y clave de prueba públicos, tarjetas de prueba. El mejor caso de Chile.
- **WooCommerce** y **n8n**: se instalan en tu computador.
- **LibreDTE** (biblioteca local) y **OpenFactura** (claves públicas de prueba en su documentación; valores sin confirmar).

Con una cuenta gratis de desarrollador (sin cobrar nada):
Stripe, PayPal, Mercado Pago, Shopify (tiendas de desarrollo), Mercado Libre (usuarios de prueba), Bsale (cuenta sandbox),
Wompi, Conekta, Khipu, Flow, Andreani, Twilio (30 días), Resend, Telegram, Discord, Slack, Notion, Airtable, Google
Sheets/Calendar/Maps, Gmail, Instagram, Facebook, WhatsApp, Zapier, Make, Google Cloud, Azure, y las IA con capa gratis.

Para los servicios de mentira de Puzel (`packages/puzel/src/comprobar/arnes.ts` y `perfiles/falsos/`) conviene imitar
primero los que tienen ambiente de prueba documentado (Webpay, Mercado Pago, Stripe, Wompi, Bsale), porque se puede
comparar lo falso con lo real.

## Logos

**Se pueden usar ya** (su página de marca lo deja, sin cambiar el archivo):
Telegram («make sure people understand you're not representing Telegram officially»), Resend, Stripe y GitHub (ya
estaban en `data/infra/logos/logos.yml`), OpenRouter (solo pide no deformarlos ni cambiarles el color) y Hugging Face
(«Download the official ... brand assets to use in your projects»). Falta bajarlos a `data/infra/logos/` y anotarlos.

**Hay que pedir permiso** (correos listos en `docs/permisos-logos.md`, sección «Tienda de conexiones»):
Meta (Facebook), Shopify, Discord, Twilio, Microsoft Azure, todo Google, Cloudflare, y todas las empresas de Latinoamérica y
España (ninguna tiene página de marca pública con reglas para terceros).

**Prohibido:** WooCommerce («You may not use the WooCommerce and Woo logos for any purpose»); el nombre en texto sí.

**Sin confirmar** (ícono neutro hasta aclarar): WhatsApp e Instagram (sus reglas no hablan de integraciones), Slack,
Mercado Libre, PayPal y Mercado Pago (páginas bloqueadas), Notion, Airtable, n8n, Zapier, Make, Groq, Mistral, Cerebras,
Transbank.

## Propuesta: los 10 adaptadores para hacer primero

Elegidos por: cuánto lo usa la gente que vende por internet en Chile y Latinoamérica, si se puede probar gratis, y si la
integración es estable.

1. **Mercado Pago**: cobra en 7 países, cuentas y tarjetas de prueba, y tiene MCP oficial.
2. **Transbank Webpay Plus**: el pago de Chile; claves de prueba públicas, se puede probar sin cuenta.
3. **WhatsApp Business**: lo que más piden los comercios (avisos de pedido, atención). Requiere verificar el negocio para crecer.
4. **Google Sheets**: la «base de datos» de los negocios chicos; gratis y simple.
5. **Resend** (correo): confirmaciones y recibos; plan gratis y logo permitido.
6. **Stripe**: pagos globales y suscripciones; ambiente de prueba y MCP oficial (ojo: abrir cuenta en Chile, sin confirmar).
7. **Mercado Libre**: vender donde ya están los compradores; usuarios de prueba.
8. **Shopify**: muchos ya tienen tienda; tiendas de desarrollo para probar.
9. **OpenRouter**: IA con una sola clave y modelos gratis, logo permitido; con el aviso de datos y «una cuenta por persona».
10. **n8n**: deja conectar casi todo lo demás sin un adaptador propio para cada servicio (incluidos los de envíos chilenos
    cuando den acceso), y tiene MCP oficial.

Quedan para después: envíos chilenos (sin API pública, hay que conseguir acceso comercial o usar un agregador),
facturación electrónica (OpenFactura primero) y Bsale.
