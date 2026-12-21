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

## Lo que queda

- API Extractor, griffe y Are The Types Wrong? como herramientas bajadas (hoy: comparación propia).
- Las reglas que necesitan encender la app, compilar o un simulador (etapa E2).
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
