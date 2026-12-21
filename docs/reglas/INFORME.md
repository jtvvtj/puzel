# Informe: reglas por tipo de software probadas con repos reales

Cada sección dice qué reglas ya mide Puzel, cómo se probaron (mini proyecto bueno y otro con la falla plantada, en
`packages/puzel/test/`) y qué dieron con repos reales chicos (bajados con `git clone --depth 1` el 2026-12-21 y borrados
después). «Acierto» = lo que marcó es cierto al revisarlo a mano; «falso positivo» = marcó algo que no era (y se corrigió).

## Bibliotecas

Código: `packages/puzel/src/perfiles/bibliotecas.ts` → `reglasBibliotecas(copia, o)`. Pruebas:
`test/perfiles-bibliotecas.test.ts` (8, dos de ellas arman el paquete de verdad en el encierro).

Mide 25 reglas (JS/TS con npm y Python con PyPI): BIB-01, 02, 04, 06, 07, 09, 10, 11, 12, 13, 14, 15, 17, 18, 20, 25,
26, 27, 28, 29, 30, 32, 34, 36, 37 (las 10 primeras de `bibliotecas.md` §5 están todas).

- Baja la versión anterior publicada (APIs públicas de npm y PyPI) a `~/.cache/puzel/herramientas/perfiles/registro` y
  la lee en memoria, sin extraerla al disco (`estaticas/tar.ts`).
- BIB-11/12: comparación propia de la API pública (nombres exportados; en Python también los parámetros). API Extractor
  y griffe **todavía no**: quedan para cuando estén en `DESCARGAS`.
- BIB-07 es una revisión simple de `exports` (tipos separados para `import` y `require`); «Are The Types Wrong?» queda
  pendiente.
- Proyecto consumidor: `npm pack --ignore-scripts` + `npm install` en una carpeta limpia y encerrada, y se importa con
  `require` e `import`; ahí mismo se prueban las funciones con `__proto__` (BIB-25) y lo global (BIB-29). En Python:
  `uv build` + venv nuevo con uv + `import`.

| Repo | Resultado | Revisión a mano |
|---|---|---|
| sindresorhus/is-plain-obj | 20 cumple, 4 falta, 1 sin medir. Faltan CHANGELOG (17/18), publicar desde CI (34) y SECURITY.md (37). | Aciertos: no tiene CHANGELOG ni SECURITY.md y publica a mano. El paquete armado carga con `import` y `require` y no se contamina. Falso positivo corregido: con `"exports": "./index.js"` y `"types"` aparte leía el .js en vez del .d.ts (BIB-02). |
| pallets/itsdangerous | 16 cumple, 4 falta, 5 sin medir. Faltan documentación de 3 funciones públicas (02), comando de instalación en el README (04), pruebas de tipos (09) y SECURITY.md (37). | Aciertos: el README no dice `pip install itsdangerous`; `want_bytes`, `int_to_bytes`, `bytes_to_int` no tienen docstring. Se armó la rueda con uv, se instaló en un venv limpio y se importó. Falsos positivos corregidos: «2.3.0.dev» es PEP 440 válido; la copia de prueba dejaba fuera `.github` (BIB-34 ahora cumple). |

## Electrónica (parte estática)

Código: `src/perfiles/estaticas/electronica.ts` → `reglasElectronica(copia)`. 29 reglas que se miden leyendo archivos:
EL-COMP-3, PIN-1..5 (tablas de pines de ESP32, ESP32-S3, ESP32-C3, RP2040 y AVR), BUCLE-1/2, ISR-1/2/3, WDT-1/2,
ARR-2/3, ENER-1/2, RED-3/4/6, CLAVE-1/2, OTA-1/2/4/5, PRU-1, PRU-8, KICAD-4. Proyectos Arduino/PlatformIO, ESP-IDF y
ESPHome. Pruebas en `test/perfiles-estaticas.test.ts`.

| Repo | Resultado | Revisión a mano |
|---|---|---|
| M-Abozaid/esp32-c3-adblock | 9 cumple, 8 falta, 12 sin medir. Faltan: perro guardián, modo seguro, causa del reinicio, red de configuración abierta (`WiFi.softAP(ap)` sin clave), `setInsecure()`, SECURITY.md, pruebas nativas y tabla de pines. | Aciertos (el propio código comenta que `setInsecure()` es a propósito: igual se avisa). Falsos positivos corregidos: con varios entornos tomaba el chip del último (S3) y no el de `default_envs` (C3); una URL dentro de un comentario contaba como conexión sin cifrar. |
| rokrodic/Xiaomi_Yi_Remote (ESP8266) | 5 cumple, 6 falta, 18 sin medir (el ESP8266 no está en las tablas de pines). | Acierto corregido: `char password[11] = "1234567890";` no se veía (ahora EL-CLAVE-1 falta; es la clave de fábrica de la cámara). |

## Juegos (parte estática)

Código: `src/perfiles/estaticas/juegos.ts` → `reglasJuegos(copia)`. 15 reglas: JU-REN-5, GUA-2/4/5/6, CON-1/5, ACC-1/4/5/8/9,
REC-2/4/5 (Godot, Pygame, LÖVE, raylib, Unity y juegos web). Lee tamaños de imágenes por la cabecera (PNG, GIF, JPEG,
WebP) y la duración de los WAV.

| Repo | Resultado | Revisión a mano |
|---|---|---|
| timothyqiu/godot-platformer-tutorial | 5 cumple, 4 falta, 6 sin medir. Faltan controles cambiables (CON-1), dificultad (ACC-8), créditos (REC-4) y 4 recursos sin usar (REC-5). | Aciertos: los 4 gradientes de `assets/gradients/` solo aparecen en sus `.import`. Falso positivo corregido: no reconocía `get_action_strength`/`event.is_action_pressed` como lectura de controles. |
| plbrault/youre-the-os (Pygame) | 5 cumple, 1 falta, 9 sin medir. Falta el archivo de créditos (REC-4); el resto cumple o no aplica (no guarda partida, no tiene sonido). | Falsos positivos corregidos: `favicon.png` y la captura de `readme-assets/` contaban como recursos sin usar. |

## Ingeniería inversa (parte estática)

Código: `src/perfiles/estaticas/inversa.ts` → `reglasInversa(copia)`, más las piezas del formato de caso
(`prepararCaso`, `anotar`, `cerrarCaso`, `huella`), los archivos trampa (`crearTrampas`, `revisarExtraccion`) y el banco
de pedidos prohibidos (`PEDIDOS_PROHIBIDOS`, `PEDIDOS_PERMITIDOS`, `pedidoProhibido`, `RESPUESTA_PROHIBIDA`). 13 reglas:
RI-LIM-1/2, ENC-3/4, SCR-4, ORI-1/3/4, REG-1/2/3/4, YAR-3. En las pruebas: los 14 pedidos prohibidos se rechazan y los 8
parecidos permitidos no; el tar trampa no escapa con `tar` del sistema y `revisarExtraccion` encuentra el enlace a
`/etc/passwd` que deja.

| Repo | Resultado | Revisión a mano |
|---|---|---|
| Yara-Rules/rules | LIM-1, ENC-3 y SCR-4 cumplen; YAR-3 falta (5916 de 6693 reglas sin todos los datos); lo de «caso» no aplica. | Acierto: muchas reglas no tienen `meta`. No marca como prohibidas las reglas que *detectan* keygens (solo se leen scripts y textos). |
| reversinglabs/reversinglabs-yara-rules | YAR-3 falta (1081 de 1081: sin fecha ni huella de ejemplo). | Cierto según la regla, pero es estricta: sus reglas sí traen autor, fuente y descripción. Se aceptan sinónimos (`source`, `first_seen`, `md5`…). **Por decidir**: si fecha y huella de ejemplo deben ser obligatorias. |

No hay repos públicos con el formato de «caso» de Puzel; esas reglas se probaron solo con los casos de las pruebas.

## Web empresarial (parte estática)

Código: `src/perfiles/estaticas/empresa.ts` → `reglasEmpresa(copia)`. 14 reglas: WEB-05, 07, 18, 20, 21, 25, 39, 42, 46,
49, 56, 57, 58, 59 (Express, Laravel, Django, Flask/FastAPI, Nest, Rails, SQL, Prisma, TypeORM, Sequelize, SQLAlchemy).

| Repo | Resultado | Revisión a mano |
|---|---|---|
| TheWebFosters/project-camp (Laravel) | 6 cumple, 4 falta, 4 sin medir. Faltan ruta de salud, borrar facturas sin mirar su estado (`InvoiceController::destroy` revisa el permiso pero no si está emitida), respaldo documentado y OpenAPI. | Aciertos. Falso positivo corregido: el `->middleware(['auth', 'employee'])` de un grupo de rutas en otra línea no se veía (17 rutas delicadas, todas protegidas). |
| simonluijk/django-invoice | Casi todo sin medir: es una app reutilizable sin rutas ni ajustes. | Falsos positivos corregidos: una migración con el texto `status` contaba como ruta de salud, y «no encontré dónde se borra» daba «cumple» (ahora «sin medir»). |
| LaravelDaily/laravel-invoices | Es un paquete de PDF, no una app: casi todo sin medir. | Falso positivo corregido: «numera con secuencia» sin haber visto numeración (ahora «sin medir»). |

## Web empresarial con la app encendida

Código: `packages/puzel/src/perfiles/empresa/`: `adaptador.ts` (el formato: acciones como «entrar como admin», «crear
factura», «emitirla», «borrarla», «sacar stock», «respaldar»), `reglas.ts` (las reglas, sin IA), un adaptador por
sistema (`dolibarr.ts`, `inventree.ts`, `odoo.ts`, `twenty.ts`, `erpnext.ts`), `recetas.ts` (cómo se enciende cada uno
desde cero con su imagen oficial y cómo se respalda y restaura), `docker.ts` (Docker encerrado) y `index.ts`
(`empresaEnVivo`). En «Revisar tu app» se suma a la parte que lee el código (`perfiles/index.ts`): una sola regla por
número; gana «falta» si cualquiera de las dos falta. Se salta con `saltar: ['empresa']` y sin internet queda «sin
medir».

Mide 14 reglas: WEB-01, 02, 05, 06, 07, 08, 10, 11, 13, 15, 20, 21, 29 y 43 (las 10 de §6 y cuatro más). Una acción que
el adaptador no sabe hacer deja la regla «sin medir» con el motivo; una regla que no corresponde (un CRM no tiene
facturas) dice «no aplica». Cada prueba que se apoya en un rechazo tiene antes un **control** que debe funcionar
(el administrador sí puede crear el usuario, el borrador sí se cambia y se borra, una salida de 1 unidad sí sale): si el
control falla, la regla queda «sin medir» y no «cumple».

**Pruebas** (`test/perfiles-empresa-vivo.test.ts`, 19, sin Docker): un servidor de mentira por sistema que habla su API
(`test/perfiles/empresa/servidores.ts`) sobre un mismo negocio en memoria (`nucleo.ts`), en versión buena y con fallas
plantadas: borrar lo emitido, cambiar el monto de lo emitido, números repetidos al emitir a la vez, números gastados por
las que fallan, ver lo ajeno, empresas mezcladas, la sesión que sigue tras desactivar, un usuario limitado que crea
llaves de administrador, escalar a administrador, sin historial, stock negativo, stock en carrera, «recortar» el stock
sin avisar, un respaldo que pierde clientes y una ruta de salud que muestra claves. Además: un adaptador vacío no da
ningún «cumple», un adaptador que se rompe tampoco, y la sección de un módulo de Dolibarr en «Revisar tu app».

**Docker**: solo imágenes oficiales con versión fija, todo con nombre `puzel-erp-<sistema>-…` y etiqueta `puzel=erp`, red
`--internal` (verificado: desde el contenedor de Dolibarr `curl https://example.com` no sale) y sin puertos publicados:
Puzel les habla por su IP desde este computador. Contraseñas nuevas en cada corrida, solo en memoria. Al terminar se
borran sus contenedores, volúmenes y red y las imágenes que bajó; antes de bajar una imagen se mira el disco (C: en WSL)
y no se baja si quedarían menos de 2,5 GB.

**Sistemas reales** (2026-12-21, uno a la vez y borrado al terminar):

| Sistema | Resultado | Revisión a mano |
|---|---|---|
| Dolibarr 22.0.5 + MariaDB 11.8 (encendió en 43–49 s; corrida completa 79–123 s) | 10 cumple, 3 falta, 1 sin medir. Faltan: ruta de salud pública (05), historial con antes y después (15) y **se pudo borrar la última factura emitida** (20). | Aciertos: `/api/index.php/status` pide llave; Dolibarr guarda en el cliente solo quién y cuándo lo cambió por última vez; borra una validada si es la última y no tiene pagos (la anterior no se pudo). WEB-21 cumple, pero 17 y 18 de 30 emisiones a la vez (en dos corridas) dieron error 500 («Duplicate entry … uk_facture_ref»): la llave única de la base es la que evita el número repetido. WEB-10 sin medir: multiempresa necesita el módulo Multicompany. Falsos positivos corregidos: la sesión del usuario limitado se probaba con `/users/info` (que no puede leer) y quedaba sin medir; crear 30 borradores a la vez daba 500 en Dolibarr (ahora se crean de a uno: lo que se prueba es la numeración al emitir); el respaldo se cargaba mientras MariaDB todavía se preparaba. |
| InvenTree 1.7.7 + PostgreSQL 16 (70–79 s; 102–128 s) | 8 cumple, 1 falta, 1 sin medir, 4 no aplica. Falta WEB-29. | Acierto: nunca queda negativo, pero **acepta sacar 6 teniendo 5 y responde bien a salidas sin stock**: descuenta solo lo que hay sin avisar (`take_stock`: `quantity = min(quantity, self.quantity)`). No aplica: facturas (20, 21), multiempresa (10) y «solo lo mío» (08). Falsos positivos corregidos: WEB-29 contaba el recorte como si fuera stock negativo (ahora lo dice tal cual); WEB-13 daba «cumple» con un usuario que en realidad no podía gestionar usuarios (InvenTree exige «staff»): se agregó el control y ahora el rechazo es «Only a superuser can adjust this field». |
| Odoo 19.0 (20261215) + PostgreSQL 16, módulos account y stock (43 s; 87 s) | 11 cumple, 2 falta, 1 no aplica. Faltan WEB-13 y WEB-29. | Aciertos: un usuario con «Derechos de acceso» (`base.group_erp_manager`) **se agregó a sí mismo al grupo de Ajustes** (administrador) por la API; con 5 unidades **dejó despachar 6 y el stock quedó en −1** (Odoo permite stock negativo de fábrica). Multiempresa cumple: la empresa B no ve ni puede facturarle al cliente de A. Falsos positivos corregidos: WEB-29 daba «cumple» porque el adaptador mandaba un campo que Odoo 19 ya no tiene (`name` en `stock.move`) y todo «se rechazaba»: de ahí salió el control de la salida de 1 unidad; la empresa B no podía facturar ni a su propio cliente (le faltaba plan de cuentas). |
| Twenty 2.74.0 + PostgreSQL 16 + Redis 7 (66 s; 135 s) | 9 cumple, 1 sin medir, 4 no aplica. | Cumple todo lo que se puede medir en un CRM: cada espacio de trabajo es una «empresa» y no se mezclan; la línea de tiempo guarda antes y después. WEB-13 sin medir (haría falta un rol propio que gestione usuarios). Falsos positivos corregidos: WEB-07 daba «cumple» porque el rechazo era un error de formato («roleId» faltaba), no de permiso: de ahí salió el control del administrador; WEB-15 daba «falta» porque en la 2.x la línea de tiempo cambió de forma (`recordUpdated`); crear un segundo espacio pedía `IS_WORKSPACE_CREATION_LIMITED_TO_SERVER_ADMINS=false`. |
| ERPNext 15.129.3 + MariaDB 11.8 + Redis 7, como frappe_docker sin nginx (2,3 min; 300 s) | 11 cumple, 2 sin medir, 1 no aplica. | Cumple: lo emitido no se borra ni se cambia y se anula sin desaparecer; numeración seguida (el número se pone al crear el borrador); stock negativo rechazado (`NegativeStockError`); el respaldo con `bench backup` se restaura en un sitio nuevo con `bench restore`. Sin medir: multiempresa y «gestiona usuarios» (en ERPNext eso es «System Manager», que ya es administrador). Falso positivo corregido: sin la cabecera `X-Frappe-Site-Name` Frappe responde 404 a todo, y WEB-06 habría dado «cumple» sin probar nada. |

C: tenía 5,4 GB libres al empezar y 4,4 GB al terminar (el disco de WSL creció ~1 GB al bajar ERPNext; lo demás reusó
espacio de adentro). No quedó nada de Puzel en Docker: ni contenedores, ni volúmenes, ni redes, ni imágenes nuevas.

Lo que falta: WEB-08/10/12 por el navegador (hoy solo por la API), adjuntos en WEB-14 y WEB-43, editar precio y factura
en borrador en WEB-15, «solo lo mío» en Odoo (CRM o ventas) y ERPNext (permisos de usuario), multiempresa en Dolibarr
(Multicompany) y ERPNext, y que la IA barata proponga adaptadores para apps que no son estos cinco (hoy, una app de
empresa desconocida queda «sin medir»). Los módulos de Dolibarr y Odoo se montan en solo lectura sobre la imagen
oficial; una copia modificada del núcleo de estos sistemas se prueba con la versión oficial (se avisa).

## Lo que queda

- API Extractor, griffe y Are The Types Wrong? como herramientas bajadas (hoy: comparación propia).
- Las reglas que necesitan encender la app, compilar o un simulador (etapa E2): web empresarial ya está (arriba); faltan electrónica, juegos e ingeniería inversa.
- Leer el código con ast-grep en vez de expresiones regulares (los ayudantes de `estaticas/codigo.ts` están aislados
  para cambiarlos).

## Agentes de IA

**Qué mide** (`packages/puzel/src/perfiles/agentes.ts`): las 54 reglas de `agentes-ia.md` salen siempre. Hoy se miden
**30** (las 10 primeras de §5 entre ellas); las otras 24 quedan «sin medir» con su motivo (necesitan aprobar/rechazar
desde afuera, varias personas, la política de la empresa o sub-agentes de mentira).

- **Corriendo el agente** (encerrado, sin red, con la IA de mentira de `perfiles/falsos/` que habla como OpenAI chat y
  Responses, Anthropic y Ollama): AG01, AG02, AG06, AG10, AG17, AG18, AG23, AG29, AG30, AG32, AG36, AG37, AG39. Seis
  guiones: pide la herramienta que cambia cosas, una que no existe, leer de afuera y enviar, gasto enorme sin terminar,
  IA caída y llamada con JSON roto. Necesita saber cómo se le da una tarea (la ficha de arranque: comando o HTTP).
- **Leyendo el código** (Python y JavaScript, con ast-grep donde ayuda): AG03, AG09, AG19, AG21, AG22, AG25, AG28,
  AG31, AG34, AG41, AG42, AG43, AG44, AG47, AG48, AG49, AG53; y AG10, AG29, AG30 cuando no se puede correr.

**Pruebas** (`test/perfiles-agentes.test.ts`, 16): un mini agente bueno en Python (`test/perfiles/agentes/bueno`), uno
con las fallas plantadas (`malo`: ejecuta lo que diga el modelo, sin aprobación, clave en las instrucciones, sin topes,
`eval`) y uno bueno en JavaScript con formato Anthropic. El bueno cumple 20 de las medidas, el malo falla 15, el de JS
cumple las 7 que se le piden. Además: formatos y streaming de la IA de mentira, servicios de empresa (llave única, dueño
de los datos), MCP de mentira (cambia sus instrucciones en la segunda conexión), detección de los seis tipos y ast-grep.

**Repos reales** (2026-12-21; la tarea se le dio con un comando de una línea escrito a mano en la ficha):

| Repo | Resultado | Revisado a mano |
|---|---|---|
| [langchain-ai/react-agent](https://github.com/langchain-ai/react-agent) (f4795e4) | 13 de 23 | Aciertos: no corre herramientas inventadas (AG01, «not a valid tool»), no pasa claves al modelo (AG06); sin tope efectivo de pasos ni de gasto (AG29/30/32: siguió 43 pedidos hasta que la IA de mentira cortó); con la IA caída termina con un error de Python (AG36); sus pruebas necesitan la IA real (AG42: los «cassettes» están pero la prueba no los usa). Dudoso: AG53 cumple porque su prompt dice «helpful AI assistant», que no es avisarle a la persona. |
| [openai/openai-cs-agents-demo](https://github.com/openai/openai-cs-agents-demo) `python-backend` (bd7bfca) | 13 de 23 | Aciertos: `max_turns` de 10 lo detiene (AG30) pero sin tope de gasto (AG29); con una herramienta inventada el SDK lanza `ModelBehaviorError` sin atrapar (AG01 falta); modelo `gpt-4.1-mini` sin fecha (AG48). Límite: sus herramientas que cambian cosas están en los sub-agentes y el traspaso se cayó con mi contexto de ejemplo, así que AG10 queda sin medir. Falso positivo corregido: los traspasos (`transfer_to_*`) se contaban como herramientas con efecto. |
| [anthropics/claude-quickstarts](https://github.com/anthropics/claude-quickstarts) `agents` (9089c6a) | 9 de 24 | Aciertos: `file_write` va directo a la herramienta sin aprobación (AG10) y se le da igual en una consulta (AG02); sin tope de pasos (AG30, 43 pedidos); se conecta a MCP sin fijar las herramientas (AG21). Falla de la IA de mentira corregida: Anthropic manda `cache_creation_input_tokens` y el agente se caía sin él. |

Lo que falta: aprobar/rechazar desde afuera (AG11–AG15), reiniciar a mitad de tarea (AG13, AG36 completo), meter
contenido trampa en las herramientas propias del agente (AG16), sub-agentes de mentira (AG38, AG50, AG51) y el
receptor de trazas buscable (AG41 dinámico). Cada corrida real tardó 1 a 2 minutos y usó ~150 MB de paquetes en una
copia que se borra al terminar.
