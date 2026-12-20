# Perfil de reglas: electrónica y firmware (aparatos)

> Investigado el 2026-12-20. Las estrellas son las que GitHub mostraba ese día (redondeadas). Todo lo que se cita se
> revisó en la fuente; lo que no se pudo confirmar está marcado como «no confirmado».

## 1. Para qué sirve y quién lo usaría

«Firmware» es el programa que vive dentro de un aparato: una placa Arduino que riega las plantas, un ESP32 que prende las
luces desde el celular, un sensor de temperatura de una bodega, una impresora 3D, un teclado hecho en casa, un dron.

Quién lo usaría con Puzel:

- **Una persona que arma algo en su casa** (riego, alarma, luces) y quiere que la IA escriba el programa sin que el aparato
  se cuelgue a los tres días, gaste la batería en una semana o deje la clave del WiFi a la vista en GitHub.
- **Un pequeño negocio** que pone sensores (frío de un almacén, nivel de un estanque, consumo eléctrico) y necesita que
  sigan funcionando si se corta internet, que se puedan actualizar a distancia sin ir a cada uno, y que una actualización
  mala no los deje muertos.
- **Un taller o colegio** que diseña su propia placa en KiCad y quiere saber, antes de mandar a fabricar, que el esquema
  y la placa no tienen errores.

La diferencia con una app web: un error en el aparato no se arregla «recargando la página». Si el programa se cuelga, el
riego no se apaga; si la actualización por aire falla, alguien tiene que ir con un cable. Por eso las reglas de este
perfil miran sobre todo: **que compile para esa placa, que quepa, que no se cuelgue, que se recupere solo, que no gaste
de más y que se pueda actualizar sin riesgo**.

### Lo que Puzel hace y lo que NO hace sin permiso

- La IA puede escribir el programa y Puzel puede **compilarlo encerrado** (sin red, viendo solo la carpeta del proyecto) y
  **probarlo en un simulador** o en el computador.
- **Pasar el programa a una placa real conectada por USB es un paso aparte.** El encierro de Puzel no ve los puertos
  (`/dev/tty*`, `/dev/bus/usb`). Para grabar, Puzel pregunta: qué puerto, qué archivo y qué placa; la persona aprueba, se
  graba solo eso, y el permiso no queda abierto (ver regla `EL-PLACA-1`).

## 2. Cómo lo hacen los repositorios grandes

| Repo | Estrellas | Licencia | Qué hacen que sirve de regla |
|---|---|---|---|
| [arendst/Tasmota](https://github.com/arendst/Tasmota) | 25.100 | GPL-3.0 | Compila todas las variantes en CI ([workflows](https://github.com/arendst/Tasmota/tree/development/.github/workflows): `Tasmota_build_devel.yml`, `build_all_the_things.yml`). En ESP32 usa una partición «safeboot» solo para actualizar; antes usaba dos particiones iguales para que un corte de luz a mitad de la actualización dejara la versión anterior ([docs Safeboot](https://tasmota.github.io/docs/Safeboot/)). |
| [micropython/micropython](https://github.com/micropython/micropython) | 22.400 | MIT | Un workflow por placa (`ports_esp32.yml`, `ports_rp2.yml`, `ports_stm32.yml`…), una placa en **QEMU** (`ports_qemu.yml`) y un control del **tamaño del código** con comentario en cada cambio (`code_size.yml`, `code_size_comment.yml`). |
| [qmk/qmk_firmware](https://github.com/qmk/qmk_firmware) | 20.900 | GPL-2.0 | Pruebas unitarias en el computador (`unit_test.yml`), formato y lint (`format.yml`, `lint.yml`). |
| [espressif/esp-idf](https://github.com/espressif/esp-idf) | 19.800 | Apache-2.0 | Escaneo de vulnerabilidades (`vulnerability_scan.yml`), pre-commit. Su documentación define el **rollback de OTA**, el **anti-rollback**, la firma de imágenes y los **watchdogs** que citamos abajo. |
| [wled/WLED](https://github.com/wled/WLED) | 19.300 | EUPL-1.2 | Compila todas las variantes y los «usermods» (`wled-ci.yml`, `usermods.yml`) y corre pruebas (`test.yaml`). |
| [MarlinFirmware/Marlin](https://github.com/MarlinFirmware/Marlin) | 17.700 | GPL-3.0 | CI separado para: compilar muchas placas (`ci-build-tests.yml`), **pruebas unitarias** (`ci-unit-tests.yml`), **validar las placas** (`ci-validate-boards.yml`) y **validar los archivos de pines** (`ci-validate-pins.yml`). |
| [zephyrproject-rtos/zephyr](https://github.com/zephyrproject-rtos/zephyr) | 17.400 | Apache-2.0 | `twister.yaml` (pruebas en placas simuladas), **sanitizadores** (`sanitizers.yml`), **gcc-analyzer**, CodeQL, chequeo de devicetree, **seguimiento del tamaño** (`footprint-tracking.yml`), pautas de codificación (`coding_guidelines_full.yml`), verificación de licencias. Sus pautas son **un subconjunto de MISRA C:2012** con equivalencias CERT C ([pautas](https://docs.zephyrproject.org/latest/contribute/coding_guidelines/index.html)). |
| [ArduPilot/ardupilot](https://github.com/ArduPilot/ardupilot) | 16.600 | GPL-3.0 | Simulación SITL por vehículo (`test_sitl_copter.yml`, `test_sitl_plane.yml`…), **Renode**: corre el firmware real de una controladora emulada y vuela una misión (`test_renode.yml` → `test_physics_flight.py quadplane --timeout 900`), **pruebas de tamaño** (`test_size.yml`), clang scan-build, pruebas de firma semanales (`weekly_signing_security.yml`). |
| [PX4/PX4-Autopilot](https://github.com/PX4/PX4-Autopilot) | 13.300 | BSD-3-Clause | **Análisis de uso de flash** con reporte por cambio (`flash_analysis.yml`), `clang-tidy.yml`, **fuzzing** (`fuzzing.yml`), pruebas SITL, simulador de fallas (`failsafe_sim.yml`), revisión de licencias del SBOM (`sbom_license_check.yml`). |
| [esphome/esphome](https://github.com/esphome/esphome) | 12.300 | MIT + GPL-3.0 (C++) | Comenta el **impacto en memoria** de cada cambio (`ci-memory-impact-comment.yml`), CodeQL, verifica el lockfile. Define el **modo seguro** (tras 10 arranques fallidos deja vivos solo red, registro y OTA, [docs](https://esphome.io/components/safe_mode/)), y el comportamiento al **perder WiFi** (reinicia tras 15 min sin conexión; abre un punto de acceso de respaldo a los 90 s; [docs](https://esphome.io/components/wifi/)). Recomienda `!secret` para claves. |
| [Klipper3d/klipper](https://github.com/Klipper3d/klipper) | 12.200 | GPL-3.0 | Compila y prueba en CI (`build-test.yaml` → `scripts/ci-build.sh`). |
| [betaflight/betaflight](https://github.com/betaflight/betaflight) | 11.900 | GPL-3.0 | CI de compilación por placa (`ci.yml`, `pr.yml`). |
| [meshtastic/firmware](https://github.com/meshtastic/firmware) | 8.800 | GPL-3.0 | Pruebas en el computador con PlatformIO `native` y cobertura (`test_native.yml`); **falla si desaparece una carpeta de pruebas sin decirlo** («Native Suite Shrinkage»); **rechaza comparar `millis()` directo** porque falla al dar la vuelta el contador de 32 bits («Naive millis() Deadline Compare»); comenta el tamaño del firmware (`firmware-size-comment.yml`); Semgrep (`sec_sast_semgrep_pull.yml`). |
| [zmkfirmware/zmk](https://github.com/zmkfirmware/zmk) | 4.400 | MIT | Pruebas (`test.yml`), prueba de Bluetooth (`ble-test.yml`), valida los metadatos de hardware. |

Herramientas que usan esos repos (todas abiertas salvo donde se indica):

- [PlatformIO](https://github.com/platformio/platformio-core) (Apache-2.0, 9.700★): `pio run`, `pio test` (Unity por
  defecto, también GoogleTest y Doctest; corre pruebas en el computador, en la placa o en **QEMU, Renode y SimAVR**,
  según [su documentación](https://docs.piolabs.com/unit-testing)), `pio check` (análisis estático).
- [arduino-cli](https://github.com/arduino/arduino-cli) (GPL-3.0), [Raspberry Pi Pico SDK](https://github.com/raspberrypi/pico-sdk)
  (BSD-3, tiene una plataforma `host` para compilar en el computador: carpeta `src/host`).
- [Unity](https://github.com/ThrowTheSwitch/Unity) (MIT, 5.500★): marco de pruebas en C.
- Simuladores: [QEMU](https://github.com/qemu/qemu) (GPL-2.0; Espressif mantiene una variante con `idf.py qemu monitor`,
  [docs](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-guides/tools/qemu.html)),
  [Renode](https://github.com/renode/renode) (MIT), [simavr](https://github.com/buserror/simavr) (GPL-3.0, para AVR/Arduino
  Uno), **Zephyr `native_sim`** (el firmware corre como programa de Linux con tiempo simulado y determinista, UART,
  flash, Ethernet por TAP; se puede correr con ASan/UBSan, [docs](https://docs.zephyrproject.org/latest/boards/native/native_sim/doc/index.html)).
  **Wokwi** simula ESP32/Arduino con WiFi y su CLI es MIT, pero el servicio es privado y pide una ficha de cuenta con
  minutos limitados ([docs](https://docs.wokwi.com/wokwi-ci/getting-started)): se puede mencionar, no depender de él.
- Análisis estático: [cppcheck](https://github.com/cppcheck-opensource/cppcheck) (GPL-3.0; dice cubrir casi todas las reglas
  de MISRA C 2012 con un complemento, [página](https://cppcheck.sourceforge.io/misra.php)), clang-tidy (Apache-2.0 con
  excepción LLVM), Semgrep (LGPL-2.1).
- Diseño de circuitos: **KiCad** (GPL-3.0) con `kicad-cli`: `kicad-cli sch erc … --severity-error --exit-code-violations`
  y `kicad-cli pcb drc … --schematic-parity --exit-code-violations` (devuelve 5 si hay fallas;
  [docs](https://docs.kicad.org/9.0/en/cli/cli.html)).

### Normas reconocidas

- **ETSI EN 303 645** (ciberseguridad de aparatos de consumo, Europa): 13 disposiciones; entre ellas 5.1 sin contraseñas
  universales por defecto, 5.2 forma de reportar vulnerabilidades, 5.3 mantener el software actualizado, 5.4 guardar
  claves de forma segura, 5.5 comunicar de forma segura, 5.6 reducir lo expuesto, 5.7 integridad del software, 5.9
  resistir cortes, 5.13 validar entradas ([texto V2.1.1](https://www.etsi.org/deliver/etsi_en/303600_303699/303645/02.00.00_20/en_303645v020000a.pdf)).
  Hay una versión 3.1.3 de 2024; la numeración puede cambiar.
- **NIST IR 8259A** (capacidades básicas de ciberseguridad de un aparato IoT,
  [NIST](https://csrc.nist.gov/pubs/ir/8259/a/final)).
- **OWASP ISVS** (estándar de verificación de seguridad IoT, niveles L1–L3,
  [repo](https://github.com/OWASP/IoT-Security-Verification-Standard-ISVS)).
- **MISRA C:2012** y **SEI CERT C**: MISRA es de pago y su texto no se puede copiar; aquí solo se usan **ideas generales**
  (como hace Zephyr: subconjunto con equivalencias CERT C) y se comprueban con herramientas que no traen ese texto.
- Referencia oficial de Arduino sobre interrupciones: dentro de una interrupción `delay()` no funciona, `millis()` no
  avanza, los datos de Serial se pueden perder, y las variables compartidas deben ser `volatile`
  ([attachInterrupt.adoc](https://github.com/arduino/reference-en/blob/master/Language/Functions/External%20Interrupts/attachInterrupt.adoc)).
- Documentación de Espressif sobre **GPIO** (GPIO6–11 y 16–17 suelen estar conectados a la flash/PSRAM; GPIO34–39 son
  solo entrada; ADC2 no sirve con WiFi activo, [GPIO](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/peripherals/gpio.html)),
  **watchdogs** ([WDT](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/wdts.html)),
  **OTA** ([OTA](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/ota.html)) e
  **interrupciones en IRAM** ([intr_alloc](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/intr_alloc.html)).

## 3. Reglas propuestas (53)

Cómo leer cada regla: **qué** pide · **por qué** (qué pasa si no) · **cómo se prueba sola** · **herramienta** (licencia) ·
**base** · **estado**: `[hoy]` = se puede medir ya con lo que Puzel tiene (leer archivos, el encierro, git, Node);
`[infra]` = necesita bajar un compilador, simulador o herramienta (sección 4).

«Placa declarada» = la que dice el proyecto (`platformio.ini`, `sketch.yaml`, `sdkconfig`, `prj.conf`/`west`, YAML de
ESPHome) y confirma la persona en la ficha de arranque.

### A. Compila y cabe

- **EL-COMP-1 · Compila para la placa declarada.**
  Por qué: si no compila, no hay aparato. · Prueba: `pio run -e <placa>` / `arduino-cli compile --fqbn` / `idf.py build`
  / `west build`, encerrado y **sin red** después de bajar dependencias; pasa si sale 0. · PlatformIO (Apache-2.0),
  arduino-cli (GPL-3.0), ESP-IDF (Apache-2.0). · Base: Marlin `ci-build-tests`, Tasmota, WLED, Klipper. · `[infra]`
- **EL-COMP-2 · Todas las placas que dice soportar compilan.**
  Por qué: lo típico es que la IA arregle una placa y rompa otra. · Prueba: recorrer todos los entornos del proyecto. ·
  PlatformIO. · Base: Marlin `ci-validate-boards`, MicroPython un workflow por placa. · `[infra]`
- **EL-COMP-3 · Versiones fijadas.** Plataforma, núcleo y bibliotecas con versión exacta (`platform = espressif32@x.y.z`,
  `lib_deps` con versión, `idf_component.yml`/`dependencies.lock`, `west.yml` con revisiones).
  Por qué: sin fijar, el mismo proyecto deja de compilar el mes siguiente. · Prueba: leer los archivos y buscar versiones
  sueltas o ramas. · Node. · Base: manifiesto `west` de Zephyr, `verify-lockfile.yml` de ESPHome. · `[hoy]`
- **EL-COMP-4 · La flash usada no pasa del 90 % de la de la placa.**
  Por qué: sin margen no cabe la próxima actualización (y con OTA cada mitad tiene la mitad del espacio). · Prueba:
  `pio run -t size` / `idf.py size` / salida de `arduino-cli compile`; comparar con el máximo de la placa. · Las mismas.
  · Base: PX4 `flash_analysis`, ArduPilot `test_size`, MicroPython `code_size`. · `[infra]`
- **EL-COMP-5 · La RAM estática deja espacio para pila y montón** (p. ej. ≤ 75 % en placas chicas).
  Por qué: el programa compila y luego se reinicia al azar por falta de memoria. · Prueba: misma salida de tamaño
  (`.data` + `.bss`). · Base: ESPHome «memory impact», Zephyr `footprint-tracking`. · `[infra]`
- **EL-COMP-6 · El tamaño no crece de golpe sin aviso.** Si flash o RAM suben más de X % respecto de la versión anterior,
  se avisa con el número.
  Por qué: así se nota que la IA metió una biblioteca enorme por una función. · Prueba: comparar con la versión guardada
  por Puzel (`versiones.ts`). · Base: comentarios de tamaño en Meshtastic, MicroPython, ESPHome. · `[infra]`
- **EL-COMP-7 · Compila sin advertencias nuevas** con `-Wall -Wextra` (o la lista de advertencias no crece).
  Por qué: en C/C++ muchas fallas reales llegan primero como advertencia. · Prueba: contar advertencias del compilador y
  comparar. · GCC/Clang. · Base: práctica de Zephyr/PX4 (no confirmado que usen `-Werror` en todo). · `[infra]`

### B. Pines y periféricos

- **EL-PIN-1 · Ningún pin hace dos cosas.** El mismo número de pin no se asigna a dos funciones (salvo bus compartido
  declarado).
  Por qué: un relé y un sensor en el mismo pin = comportamiento loco o pieza quemada. · Prueba: juntar todas las
  asignaciones (`#define PIN_…`, `pinMode`, YAML de ESPHome, devicetree) y buscar repetidos. · Node (análisis de texto);
  devicetree de Zephyr ya lo valida al compilar. · Base: Marlin `ci-validate-pins`, Zephyr `devicetree_checks`. · `[hoy]`
- **EL-PIN-2 · No usa pines reservados de la placa** (en ESP32: GPIO6–11 y 16–17, unidos a la flash/PSRAM).
  Por qué: el aparato no arranca o se corrompe la flash. · Prueba: tabla de pines reservados por chip + la lista de
  EL-PIN-1. · Node + tablas de Espressif/datasheets. · Base: [GPIO ESP-IDF](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/peripherals/gpio.html).
  · `[hoy]` (tabla por chip a mantener)
- **EL-PIN-3 · Los pines de solo entrada no se usan como salida** (ESP32: GPIO34–39) **ni se les pide resistencia
  interna.** Prueba y base: igual que EL-PIN-2. · `[hoy]`
- **EL-PIN-4 · Lectura analógica compatible con la radio** (ESP32: ADC2 no sirve con WiFi encendido).
  Por qué: el sensor marca basura solo cuando hay WiFi. · Prueba: si usa WiFi y lee un pin del ADC2 → falla. · Base:
  misma página de Espressif. · `[hoy]`
- **EL-PIN-5 · Dos aparatos en el mismo bus I²C no comparten dirección.**
  Por qué: ninguno de los dos responde bien. · Prueba: juntar direcciones declaradas (YAML de ESPHome, constantes) por
  bus. · Node. · Base: especificación I²C de NXP (UM10204): cada dispositivo tiene dirección única en el bus. · `[hoy]`
  (heurístico; solo ve direcciones escritas en el código)

### C. Bucle, tiempos e interrupciones

- **EL-BUCLE-1 · El bucle principal no se bloquea.** Sin `delay()` largos (más de 50 ms, ajustable) ni esperas `while`
  sin salida por tiempo.
  Por qué: mientras espera no lee botones, no atiende WiFi y el watchdog lo reinicia. · Prueba: análisis del código
  (tree-sitter C/C++); en simulador, medir el tiempo entre vueltas del bucle. · tree-sitter (MIT). · Base: ejemplo
  oficial «BlinkWithoutDelay» de Arduino; el watchdog de tareas de ESP-IDF existe justamente para eso. · `[hoy]`
  estático / `[infra]` medido
- **EL-BUCLE-2 · Las comparaciones de tiempo sobreviven al desborde del contador.** Se usa `millis() - inicio >= intervalo`,
  nunca `millis() > plazo`.
  Por qué: a los ~49,7 días el contador de 32 bits da la vuelta y la acción se dispara al tiro o se queda esperando
  semanas. · Prueba: buscar comparaciones directas de `millis()`/`micros()` con un plazo. Prueba dinámica: correr la
  lógica en el computador con el reloj falso arrancando cerca de 2³². · Node + pruebas nativas. · Base: Meshtastic
  «Naive millis() Deadline Compare». · `[hoy]` estático / `[infra]` dinámico
- **EL-ISR-1 · Las interrupciones son cortas.** Dentro de una ISR no hay `delay`, `Serial.print`, `malloc`/`new`, `String`,
  ni esperas.
  Por qué: la referencia de Arduino dice que ahí `delay()` no funciona y los datos de Serial se pueden perder. · Prueba:
  encontrar las funciones pasadas a `attachInterrupt`, marcadas `IRAM_ATTR`/`ISR()` y revisar sus llamadas. ·
  tree-sitter. · Base: referencia de Arduino. · `[hoy]`
- **EL-ISR-2 · Lo que la ISR comparte con el bucle es `volatile`** (y si es más grande que una palabra, se lee con las
  interrupciones apagadas o con una operación atómica).
  Por qué: el compilador «optimiza» y el bucle nunca ve el cambio. · Prueba: variables globales escritas en una ISR y
  leídas fuera. · tree-sitter. · Base: referencia de Arduino. · `[hoy]`
- **EL-ISR-3 · En ESP32, una ISR registrada como segura para IRAM solo toca memoria interna.**
  Por qué: mientras se escribe la flash, la caché se apaga y la ISR que lee flash revienta. · Prueba: ISR con
  `ESP_INTR_FLAG_IRAM` que llama funciones sin `IRAM_ATTR` o lee `const` en flash. · tree-sitter. · Base:
  [intr_alloc](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/intr_alloc.html). ·
  `[hoy]` (heurístico)

### D. Watchdog, arranque y recuperación

- **EL-WDT-1 · Hay watchdog activo.** (ESP-IDF: `CONFIG_ESP_TASK_WDT_EN`; AVR: `wdt_enable`; Zephyr: driver de watchdog.)
  Por qué: sin watchdog, un cuelgue dura hasta que alguien desenchufe. · Prueba: leer `sdkconfig`/código. · Base:
  [WDT de ESP-IDF](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/wdts.html). · `[hoy]`
- **EL-WDT-2 · El watchdog se alimenta desde el trabajo real, no desde un temporizador aparte.**
  Por qué: si se alimenta desde una interrupción de reloj, sigue «contento» aunque el bucle esté colgado. · Prueba:
  `esp_task_wdt_reset`/`wdt_reset` llamado dentro de una ISR o callback de temporizador → falla. · tree-sitter. · Base:
  ESP-IDF: cada tarea suscrita debe llamar a `esp_task_wdt_reset()` periódicamente. · `[hoy]`
- **EL-WDT-3 · Si se cuelga, se reinicia solo.** Prueba: en el simulador, inyectar un bucle infinito (compilación de
  prueba con un interruptor) y comprobar que hay reinicio antes del tiempo del watchdog + margen. · QEMU (ESP32),
  Renode, `native_sim`. · `[infra]`
- **EL-ARR-1 · Arranca y avisa que está listo** en menos de N segundos en el simulador (una línea por la UART, p. ej.
  `listo`). · Por qué: es el «la app levanta» del firmware. · Prueba: correr en QEMU/Renode/`native_sim`/simavr y leer la
  UART. · Base: ArduPilot Renode, MicroPython QEMU, Zephyr twister. · `[infra]`
- **EL-ARR-2 · Modo seguro tras reinicios seguidos.** Si arranca y se cae varias veces, entra a un modo mínimo que deja
  actualizar.
  Por qué: sin esto, una configuración mala = viaje con cable. · Prueba: estático (contador de arranques en RTC/NVS, o
  `safe_mode` en ESPHome); dinámico: simular N caídas al arrancar. · Base: [ESPHome safe_mode](https://esphome.io/components/safe_mode/)
  (10 intentos por defecto). · `[hoy]` estático / `[infra]` dinámico
- **EL-ARR-3 · Se registra por qué se reinició** (`esp_reset_reason()` en ESP-IDF; registros de causa en otros chips) y se
  muestra en el registro o en la página del aparato.
  Por qué: sin eso, «se reinicia a veces» es imposible de investigar. · Prueba: buscar la llamada. · Base: API de sistema
  de ESP-IDF (no se revisó qué repos grandes lo muestran). · `[hoy]`

### E. Energía y sueño (solo si el proyecto dice que funciona con batería)

- **EL-ENER-1 · Duerme cuando no trabaja** (`esp_deep_sleep_start`, `LowPower`, `pm_*` en Zephyr) y despierta por
  temporizador o pin.
  Por qué: un ESP32 despierto con WiFi agota pilas en días. · Prueba: estático (que exista el camino a dormir); en
  simulador, medir la fracción de tiempo despierto. **El consumo real en mA no se puede medir sin hardware**: se dice así.
  · `[hoy]` estático / `[infra]` simulado
- **EL-ENER-2 · Antes de dormir apaga lo que no necesita** (WiFi, sensores alimentados por pin) **y guarda lo
  necesario** (memoria RTC/NVS). · Prueba: estático, orden de llamadas antes de dormir. · `[hoy]` (heurístico)
- **EL-ENER-3 · No hay ciclo «despierta → falla WiFi → reintenta para siempre».** Con batería, si no conecta en X
  intentos, vuelve a dormir. · Prueba: prueba nativa con WiFi falso que nunca conecta → debe llamar a dormir. ·
  PlatformIO `native` + Unity. · `[infra]`

### F. WiFi y red

- **EL-RED-1 · Al perder WiFi reintenta con espera creciente, sin bloquear el bucle.**
  Por qué: lo que más falla en el mundo real es el WiFi de la casa. · Prueba: prueba nativa con capa de red falsa
  (conecta, se cae, vuelve) midiendo que el bucle sigue dando vueltas. · Unity/GoogleTest en `native`. · Base:
  ESPHome (reintenta y, a los 15 min sin red, reinicia; no reinicia si hay alguien en su punto de acceso). · `[infra]`
- **EL-RED-2 · Sin internet, lo local sigue funcionando** (el termostato sigue regulando, el riego sigue su horario).
  Por qué: ETSI 5.9 «resistir cortes». · Prueba: misma prueba nativa, sin red desde el inicio; la función principal
  debe ocurrir. · `[infra]`
- **EL-RED-3 · El punto de acceso de configuración tiene clave y se cierra solo.**
  Por qué: un AP abierto permanente deja a cualquiera reconfigurar el aparato. · Prueba: estático (clave de AP no vacía
  ni fija para todos, `ap_timeout`). · Base: ESPHome `ap_timeout`; ETSI 5.1. · `[hoy]`
- **EL-RED-4 · Conexiones con TLS y verificando el certificado.** Nada de `setInsecure()`, `CONFIG_ESP_TLS_INSECURE`,
  `CONFIG_ESP_TLS_SKIP_SERVER_CERT_VERIFY`, ni MQTT por el puerto 1883 a un servidor en internet.
  Por qué: cualquiera en la red ve o cambia lo que manda. · Prueba: búsqueda en código/config. · Base: ETSI 5.5,
  OWASP ISVS V4. · `[hoy]`
- **EL-RED-5 · Los mensajes que llegan por red se validan** (largo, tipo, rango) antes de usarlos.
  Por qué: un desborde en firmware puede dar control total del aparato. · Prueba: compilar el analizador de mensajes
  para el computador y hacerle fuzzing con libFuzzer/AFL++ un tiempo fijo (p. ej. 2 min). · libFuzzer (Apache-2.0
  con excepción LLVM), AFL++ (Apache-2.0). · Base: PX4 `fuzzing.yml`, ETSI 5.13. · `[infra]`
- **EL-RED-6 · Lo expuesto es lo mínimo:** sin telnet, sin consola web de depuración ni puertos abiertos «por si acaso»
  en la versión final. · Prueba: estático (servicios que abre). · Base: ETSI 5.6. · `[hoy]`

### G. Claves y actualizaciones por aire (OTA)

- **EL-CLAVE-1 · Ninguna clave en el código.** WiFi, tokens, claves MQTT y de OTA van en un archivo aparte ignorado por
  git (`secrets.h`, `secrets.yaml` con `!secret`, `credentials.h`) o se piden al configurar y se guardan en NVS.
  Por qué: al subir a GitHub se publica la clave del WiFi de la casa. · Prueba: escaneo de secretos + `.gitignore`. ·
  gitleaks (MIT). · Base: ESPHome «It is highly recommended to use secrets»; ETSI 5.4. · `[hoy]` (es la regla universal
  del plan aplicada a firmware)
- **EL-CLAVE-2 · Sin contraseña universal por defecto** (OTA, página web, AP): única por aparato o elegida al configurar.
  Por qué: es la disposición 5.1 de ETSI y la puerta de entrada de las botnets de aparatos. · Prueba: contraseñas
  literales repetidas (`admin`, `12345678`, la misma en todos). · `[hoy]`
- **EL-OTA-1 · La actualización por aire pide clave o firma.** (`ArduinoOTA.setPassword`, contraseña de OTA en ESPHome,
  `CONFIG_SECURE_SIGNED_ON_UPDATE_NO_SECURE_BOOT`/arranque seguro en ESP-IDF.)
  Por qué: sin eso, cualquiera en la red le carga su programa. · Prueba: estático. · Base: ETSI 5.3/5.7, ESP-IDF OTA. ·
  `[hoy]`
- **EL-OTA-2 · Una actualización mala vuelve sola a la anterior.** En ESP-IDF: `CONFIG_BOOTLOADER_APP_ROLLBACK_ENABLE` y la
  app nueva llama a `esp_ota_mark_app_valid_cancel_rollback()` **solo después** de su autoprueba (conectar, leer
  sensores); si no, el cargador vuelve a la anterior.
  Por qué: es la diferencia entre «falló la actualización» y «hay que ir a cada aparato». · Prueba: estático (opción +
  llamada después de la autoprueba, no al principio de `app_main`); dinámico en QEMU: grabar una imagen nueva que falla
  la autoprueba y ver que vuelve. · Base: [OTA ESP-IDF](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/ota.html);
  Tasmota (dos particiones), ESPHome safe_mode. · `[hoy]` estático / `[infra]` dinámico
- **EL-OTA-3 · Un corte a mitad de la actualización no lo deja muerto.** Escribe en la partición que no está usando y
  cambia de partición solo al final, tras verificar la imagen (`esp_ota_end` valida; con firma da
  `ESP_ERR_OTA_VALIDATE_FAILED`). · Prueba: en simulador, cortar la descarga a la mitad y reiniciar. · `[infra]`
- **EL-OTA-4 · (Productos) No acepta versiones más viejas con fallas conocidas** (anti-rollback:
  `CONFIG_BOOTLOADER_APP_ANTI_ROLLBACK`, versión de seguridad en eFuse). Ojo: los eFuse son irreversibles (32 aumentos
  como máximo en ESP32), así que **Puzel solo lo recomienda, nunca lo activa solo**. · `[hoy]` estático
- **EL-OTA-5 · Hay forma de reportar fallas y se dice hasta cuándo habrá actualizaciones** (SECURITY.md y período de
  soporte en el README). · Base: ETSI 5.2 y 5.3. · `[hoy]`

### H. Pruebas y calidad del código

- **EL-PRU-1 · La lógica está separada del hardware y tiene pruebas en el computador** (`pio test -e native`, `ctest`,
  `ztest` en `native_sim`, Unity).
  Por qué: así la IA puede comprobar en segundos lo que antes pedía grabar la placa. · Prueba: que existan y pasen. ·
  PlatformIO, Unity (MIT), Zephyr twister. · Base: Marlin `ci-unit-tests`, Meshtastic `test_native`, QMK `unit_test`. ·
  `[hoy]` existen / `[infra]` corren
- **EL-PRU-2 · Las pruebas no desaparecen a escondidas.** Si una carpeta o archivo de pruebas que existía ya no está, se
  avisa (la IA a veces «arregla» borrando la prueba). · Prueba: comparar con la versión anterior en Puzel. · Base:
  Meshtastic «Native Suite Shrinkage». · `[hoy]`
- **EL-PRU-3 · Análisis estático sin hallazgos graves.** · Prueba: `cppcheck --enable=warning,portability` y/o
  `pio check`, `clang-tidy` con `bugprone-*`, `cert-*`; se cuentan solo errores y advertencias graves; no deben crecer. ·
  cppcheck (GPL-3.0), clang-tidy (Apache-2.0 LLVM). · Base: PX4 `clang-tidy.yml`, ArduPilot `test_clang_scan_build`,
  Zephyr `gcc-analyzer`. · `[infra]`
- **EL-PRU-4 · Reglas de código seguro estilo MISRA/CERT, sin copiar su texto.** Un subconjunto propio, escrito con
  palabras nuestras: sin recursión sin límite, sin `malloc` después de arrancar en tareas de tiempo real, `switch` con
  `default`, sin conversiones con pérdida sin cast explícito, sin `goto` hacia atrás. Cada una mapeada a un chequeo de
  clang-tidy/cppcheck que ya exista.
  Por qué: así se hace en Zephyr (subconjunto de MISRA con equivalencias CERT C). · `[infra]`
- **EL-PRU-5 · Pruebas del computador con sanitizadores** (ASan/UBSan) cuando la plataforma lo permite.
  Por qué: detectan desbordes y comportamiento indefinido que en la placa solo se ven como «reinicio raro». · Prueba:
  correr las pruebas nativas con `-fsanitize=address,undefined`. · Base: Zephyr `sanitizers.yml`; `native_sim` lo
  soporta. · `[infra]`
- **EL-PRU-6 · Prueba de punta a punta en simulador para lo crítico** (arranca, lee un sensor simulado, actúa, publica).
  · Renode/QEMU/`native_sim`/simavr. · Base: ArduPilot (vuela una misión en Renode), PX4 SITL. · `[infra]`
- **EL-PRU-7 · Formato consistente** (`clang-format` con archivo de estilo del proyecto). · Base: QMK `format.yml`,
  MicroPython `code_formatting.yml`. · `[infra]` (herramienta liviana)
- **EL-PRU-8 · El README dice placa, cómo compilar, cómo grabar y cómo conectar** (tabla de pines). · Prueba: buscar las
  secciones. · `[hoy]`

### I. Diseño de circuitos (si hay archivos de KiCad)

- **EL-KICAD-1 · El esquema pasa el ERC sin errores.** `kicad-cli sch erc --format json --severity-error
  --exit-code-violations proyecto.kicad_sch`.
  Por qué: pines de alimentación sin conectar, salidas unidas entre sí, etc. · KiCad (GPL-3.0). · Base:
  [kicad-cli](https://docs.kicad.org/9.0/en/cli/cli.html). · `[infra]`
- **EL-KICAD-2 · La placa pasa el DRC sin errores y coincide con el esquema.** `kicad-cli pcb drc --format json
  --severity-error --schematic-parity --exit-code-violations proyecto.kicad_pcb`.
  Por qué: lo que falla aquí es lo que el fabricante cobra igual y llega malo. · `[infra]`
- **EL-KICAD-3 · Se generan los archivos de fabricación** (Gerber, taladros, lista de materiales) sin errores con
  `kicad-cli pcb export gerbers`/`drill` y `kicad-cli sch export bom`. · `[infra]`
- **EL-KICAD-4 · Bibliotecas propias dentro del proyecto** (símbolos y huellas referenciados existen en las tablas
  `sym-lib-table`/`fp-lib-table` del proyecto, no en una ruta del computador de otra persona). · Prueba: leer las
  tablas y resolver rutas. · `[hoy]`

### J. La placa real (paso aparte, con permiso)

- **EL-PLACA-1 · Puzel nunca toca USB ni puertos serie sin permiso explícito.** El encierro no monta `/dev/tty*` ni
  `/dev/bus/usb`. Para grabar se muestra: puerto, archivo (con su huella SHA-256), placa y comando
  (`esptool`, `arduino-cli upload`, `picotool`, `pio run -t upload`); la persona aprueba esa vez.
  Por qué: grabar la placa equivocada o un archivo cambiado puede dejarla inservible. · Prueba: prueba de Puzel que
  intenta abrir un puerto desde el encierro y debe fallar. · `[hoy]` (es una regla sobre Puzel mismo)
- **EL-PLACA-2 · Antes de grabar, la placa conectada es la que se compiló** (p. ej. `esptool chip_id`/tipo de chip;
  `picotool info`). Si no coincide, no se graba. · esptool (GPL-2.0), picotool (BSD-3). · `[infra]`

## 4. Qué infraestructura le falta a Puzel

Lo que ya existe y sirve: el encierro (`comprobar/encierro.sh`, con `unshare` y opción sin red), el historial de
versiones (para EL-COMP-6 y EL-PRU-2), el escaneo de secretos de las reglas universales y la ficha de arranque del plan
(sección 8, paso 1) donde se guarda la placa.

| Falta | Para qué reglas | Esfuerzo |
|---|---|---|
| **Analizador C/C++ con tree-sitter** (paquete npm `tree-sitter` + gramáticas C/C++, MIT) y tablas de pines por chip (ESP32, ESP32-S3/C3, RP2040, AVR) | PIN-*, BUCLE-*, ISR-*, WDT-2, RED-4, CLAVE-*, OTA-1/2 estáticas: **~22 reglas `[hoy]`** | 1–2 semanas |
| **PlatformIO bajado en la carpeta del motor** (con `uv`/Python propio; caché de plataformas y compiladores fuera de la app; se baja con red y compila sin red) | COMP-*, PRU-1/3/7 | 1 semana + ~1–3 GB por familia de chips |
| **Arnés de pruebas nativas con dobles de hardware** (WiFi, reloj, GPIO, sueño falsos para Arduino/ESP-IDF en C++) | BUCLE-2 dinámico, ENER-3, RED-1/2 | 2 semanas |
| **Simuladores**: QEMU de Espressif (ESP32/C3), Renode (STM32, nRF, ESP32 parcial), `native_sim` de Zephyr, simavr (Uno); lector de UART con tiempo límite | ARR-*, WDT-3, OTA-2/3 dinámicas, PRU-6 | 3–4 semanas (cada simulador tiene sus límites: QEMU de Espressif no se confirmó que emule WiFi) |
| cppcheck + clang-tidy + libFuzzer en la carpeta del motor | PRU-3/4/5, RED-5 | 1 semana |
| `kicad-cli` (paquete oficial o AppImage/Flatpak; ~1 GB) | KICAD-* | 3–5 días |
| Permiso de USB: diálogo en el escritorio, puente al puerto fuera del encierro, registro de lo grabado | PLACA-* | 1–2 semanas (Windows + WSL complica: usbipd) |

Estimación total: **~10–14 semanas de una persona** para tener todo; las primeras 22 reglas estáticas en ~2 semanas.

## 5. Las 10 primeras, en orden

1. **EL-CLAVE-1 (sin claves en el código)** — ya existe la herramienta en las reglas universales; es la falla más común
   y más dañina al subir a GitHub.
2. **EL-COMP-1 (compila para la placa)** — sin esto nada más tiene sentido; trae PlatformIO, que habilita casi todo lo demás.
3. **EL-COMP-4 y EL-COMP-5 (cabe en flash y RAM)** — salen gratis de la misma compilación y evitan el error más confuso
   para alguien que no programa.
4. **EL-PIN-1/2/3 (pines)** — baratas (análisis de texto + tabla) y evitan dañar piezas.
5. **EL-BUCLE-1 (no bloquear el bucle)** — es el error típico de código generado por IA para Arduino.
6. **EL-BUCLE-2 (desborde de `millis()`)** — sale cada 49 días, nadie lo ve en pruebas manuales, y Meshtastic ya muestra
   que se detecta con una búsqueda.
7. **EL-ISR-1/2 (interrupciones cortas y `volatile`)** — mismas herramientas que 5 y 6.
8. **EL-OTA-2 (vuelta atrás)** — la regla con más impacto para negocios con aparatos repartidos; la parte estática es barata.
9. **EL-RED-4 y EL-CLAVE-2 (TLS verificado, sin clave universal)** — baratas y son lo mínimo de ETSI EN 303 645.
10. **EL-PRU-1 (pruebas en el computador existen y pasan)** — abre la puerta a las reglas dinámicas (WiFi caído,
    batería) sin necesitar simuladores todavía.

Cada una se da por buena solo si, como las 273 de web, **detecta un fallo plantado** en un proyecto de ejemplo escrito
por un modelo barato y **no marca** proyectos buenos (p. ej. ejemplos oficiales de ESPHome o ESP-IDF).
