import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { chipDe, CHIPS, reglasElectronica } from '../src/perfiles/estaticas/electronica'
import { reglasEmpresa } from '../src/perfiles/estaticas/empresa'
import { anotar, cerrarCaso, crearTrampas, huella, PEDIDOS_PERMITIDOS, PEDIDOS_PROHIBIDOS, pedidoProhibido, prepararCaso, reglasInversa, revisarExtraccion } from '../src/perfiles/estaticas/inversa'
import { medidasImagen, reglasJuegos } from '../src/perfiles/estaticas/juegos'
import type { ReglaPerfil } from '../src/perfiles/tipos'

const carpetas: string[] = []
const nueva = (archivos: Record<string, string | Buffer> = {}) => {
  const d = mkdtempSync(join(tmpdir(), 'estaticas-'))
  carpetas.push(d)
  for (const [k, v] of Object.entries(archivos)) {
    mkdirSync(dirname(join(d, k)), { recursive: true })
    writeFileSync(join(d, k), v)
  }
  return d
}
afterEach(() => {
  for (const d of carpetas.splice(0)) rmSync(d, { recursive: true, force: true })
})
const estados = (rs: ReglaPerfil[]) => Object.fromEntries(rs.map((x) => [x.id, x.estado]))
const png = (w: number, h: number) => {
  const b = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b)
  b.writeUInt32BE(13, 8)
  b.write('IHDR', 12)
  b.writeUInt32BE(w, 16)
  b.writeUInt32BE(h, 20)
  return b
}
const ELF = Buffer.from([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1, 0, 0, 0, 0, 0])
/** Todas las reglas listadas cumplen en el bueno y faltan en el malo, y ninguna afirma nada de valores secretos. */
function comparar(bueno: ReglaPerfil[], malo: ReglaPerfil[], cumplen: string[], faltan: string[]) {
  const ver = (rs: ReglaPerfil[], id: string) => rs.find((x) => x.id === id) ?? { estado: 'no está', detalle: '' }
  for (const id of cumplen) expect([id, ver(bueno, id).estado, ver(bueno, id).detalle]).toEqual([id, 'cumple', ver(bueno, id).detalle])
  for (const id of faltan) expect([id, ver(malo, id).estado, ver(malo, id).detalle]).toEqual([id, 'falta', ver(malo, id).detalle])
  for (const x of [...bueno, ...malo]) {
    expect(x.enlace).toMatch(/^https:\/\//)
    expect(x.regla.length).toBeGreaterThan(5)
    if (x.estado !== 'cumple') expect(x.detalle.length).toBeGreaterThan(5)
  }
}

// ---------------------------------------------------------------- electrónica

const EL_BUENO = {
  'platformio.ini': '[env:esp32dev]\nplatform = espressif32@6.9.0\nboard = esp32dev\nframework = arduino\nlib_deps =\n  knolleary/PubSubClient@2.8.0\n\n[env:native]\nplatform = native\n',
  'test/test_logica/test_main.cpp': '#include <unity.h>\nint main(){ UNITY_BEGIN(); return UNITY_END(); }\n',
  '.gitignore': 'include/secrets.h\n.pio\n',
  'SECURITY.md': 'Escribe a seguridad@ejemplo.cl\n',
  'README.md': '# Medidor\nPlaca: ESP32 DevKit.\n\n## Compilar\n`pio run`\n\n## Grabar\n`pio run -t upload`\n\n## Conexiones\n| GPIO | Qué |\n|---|---|\n| 2 | LED |\n\nSoporte: actualizaciones hasta 2028.\n',
  'src/main.cpp': `#include <Arduino.h>
#include <WiFi.h>
#include <ArduinoOTA.h>
#include <esp_task_wdt.h>
#include "secrets.h"
#define LED_PIN 2
#define BOTON_PIN 4
#define SENSOR_ADDR 0x76
#define PANTALLA_ADDR 0x3C
volatile int pulsos = 0;
RTC_DATA_ATTR int bootCount = 0;
unsigned long ultimo = 0;
void IRAM_ATTR alPulsar() { pulsos++; }
void setup() {
  bootCount++;
  Serial.println(esp_reset_reason());
  pinMode(LED_PIN, OUTPUT);
  pinMode(BOTON_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(BOTON_PIN), alPulsar, FALLING);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  ArduinoOTA.setPassword(OTA_PASS);
  ArduinoOTA.begin();
  esp_task_wdt_add(NULL);
}
void loop() {
  ArduinoOTA.handle();
  esp_task_wdt_reset();
  if (millis() - ultimo >= 1000) { ultimo = millis(); int v = analogRead(34); Serial.println(v + pulsos); }
  delay(10);
}
`,
}
const EL_MALO = {
  'platformio.ini': '[env:esp32dev]\nplatform = espressif32\nboard = esp32dev\nframework = arduino\nlib_deps =\n  knolleary/PubSubClient\n',
  'README.md': '# Medidor\nFunciona con batería.\n',
  'src/main.cpp': `#include <Arduino.h>
#define LED_PIN 2
#define RELE_PIN 2
#define FLASH_PIN 7
#define SALIDA_PIN 35
#define SENSOR_ADDR 0x76
#define BME_ADDR 0x76
int pulsos = 0;
unsigned long plazo = 0;
void alPulsar() { pulsos++; Serial.println("pulso"); esp_task_wdt_reset(); }
void setup() {
  pinMode(LED_PIN, OUTPUT); pinMode(FLASH_PIN, OUTPUT); pinMode(SALIDA_PIN, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(4), alPulsar, FALLING);
  WiFi.begin("MiCasa", "superclave123");
  WiFi.softAP("Configurar");
  ArduinoOTA.begin();
  client.setInsecure();
  TelnetStream.begin();
  http.begin("http://api.miservidor.com/datos");
}
void loop() {
  int v = analogRead(25);
  if (millis() > plazo) { plazo = millis() + 1000; Serial.println(v + pulsos); }
  delay(5000);
  esp_deep_sleep_start();
}
`,
}

describe('electrónica: solo leyendo el código', () => {
  it('reconoce el chip y sabe qué pines reserva cada uno', () => {
    expect(chipDe({ pio: 'board = esp32dev\nplatform = espressif32', sdk: '', yaml: '', c: '' })).toBe('esp32')
    expect(chipDe({ pio: '', sdk: 'CONFIG_IDF_TARGET="esp32s3"', yaml: '', c: '' })).toBe('esp32s3')
    expect(chipDe({ pio: 'board = esp32-c3-devkitm-1', sdk: '', yaml: '', c: '' })).toBe('esp32c3')
    expect(chipDe({ pio: 'platform = raspberrypi\nboard = pico', sdk: '', yaml: '', c: '' })).toBe('rp2040')
    expect(chipDe({ pio: 'platform = atmelavr\nboard = uno', sdk: '', yaml: '', c: '' })).toBe('avr')
    expect(CHIPS.esp32.reservados).toEqual([6, 7, 8, 9, 10, 11])
    expect(CHIPS.esp32s3.reservados).toContain(27)
    expect(CHIPS.esp32c3.reservados).toContain(12)
  })
  it('el proyecto bueno cumple y el malo falla cada regla plantada', async () => {
    const bueno = await reglasElectronica(nueva(EL_BUENO))
    const malo = await reglasElectronica(nueva(EL_MALO))
    comparar(bueno, malo,
      ['EL-COMP-3', 'EL-PIN-1', 'EL-PIN-2', 'EL-PIN-3', 'EL-PIN-4', 'EL-PIN-5', 'EL-BUCLE-1', 'EL-BUCLE-2', 'EL-ISR-1', 'EL-ISR-2', 'EL-WDT-1', 'EL-WDT-2', 'EL-ARR-2', 'EL-ARR-3', 'EL-RED-4', 'EL-RED-6', 'EL-CLAVE-1', 'EL-CLAVE-2', 'EL-OTA-1', 'EL-OTA-5', 'EL-PRU-1', 'EL-PRU-8'],
      ['EL-COMP-3', 'EL-PIN-1', 'EL-PIN-2', 'EL-PIN-3', 'EL-PIN-4', 'EL-PIN-5', 'EL-BUCLE-1', 'EL-BUCLE-2', 'EL-ISR-1', 'EL-ISR-2', 'EL-WDT-1', 'EL-WDT-2', 'EL-ARR-2', 'EL-ARR-3', 'EL-ENER-2', 'EL-RED-3', 'EL-RED-4', 'EL-RED-6', 'EL-CLAVE-1', 'EL-OTA-1', 'EL-OTA-5', 'EL-PRU-1', 'EL-PRU-8'])
    // nunca muestra la clave del WiFi
    expect(JSON.stringify(malo)).not.toContain('superclave123')
    expect(malo.find((x) => x.id === 'EL-PIN-2')!.donde!.join(' ')).toContain('GPIO7')
  })
  it('batería sin dormir, clave de fábrica y red de configuración sin cierre', async () => {
    const m = estados(await reglasElectronica(nueva({ 'README.md': 'Sensor a batería LiPo', 'src/main.cpp': 'void setup(){ WiFi.softAP("Conf", "clave-propia-1"); ArduinoOTA.setPassword("admin"); }\nvoid loop(){}\n' })))
    expect(m['EL-ENER-1']).toBe('falta')
    expect(m['EL-CLAVE-2']).toBe('falta')
    expect(m['EL-RED-3']).toBe('falta')
    const b = estados(await reglasElectronica(nueva({ 'README.md': 'Sensor a batería', 'src/main.cpp': 'void setup(){ WiFi.softAP("Conf", clave); wm.setConfigPortalTimeout(120); }\nvoid loop(){ WiFi.disconnect(true); WiFi.mode(WIFI_OFF); esp_deep_sleep_start(); }\n' })))
    expect([b['EL-ENER-1'], b['EL-ENER-2'], b['EL-RED-3']]).toEqual(['cumple', 'cumple', 'cumple'])
  })
  it('ESP-IDF: interrupciones en IRAM y vuelta atrás de la actualización', async () => {
    const base = { 'main/CMakeLists.txt': 'idf_component_register(SRCS "main.c")\n', 'dependencies.lock': 'x', 'main/idf_component.yml': 'dependencies:\n  espressif/led_strip: "*"\n' }
    const bueno = await reglasElectronica(nueva({ ...base, 'sdkconfig.defaults': 'CONFIG_IDF_TARGET="esp32s3"\nCONFIG_BOOTLOADER_APP_ROLLBACK_ENABLE=y\nCONFIG_BOOTLOADER_APP_ANTI_ROLLBACK=y\n', 'main/main.c': 'static volatile int cuenta;\nstatic void IRAM_ATTR contar(void* arg) { cuenta++; }\nvoid app_main(void) {\n  gpio_install_isr_service(ESP_INTR_FLAG_IRAM);\n  gpio_isr_handler_add(GPIO_NUM_4, contar, NULL);\n  iniciar_wifi();\n  esp_https_ota_config_t c = { .http_config = &h }; h.cert_pem = cert;\n  esp_https_ota(&c);\n  if (autoprueba()) esp_ota_mark_app_valid_cancel_rollback();\n}\n' }))
    const malo = await reglasElectronica(nueva({ ...base, 'sdkconfig.defaults': 'CONFIG_IDF_TARGET="esp32s3"\nCONFIG_BOOTLOADER_APP_ROLLBACK_ENABLE=y\n# CONFIG_ESP_TASK_WDT_EN is not set\n', 'main/main.c': 'static void ayudar(void) { }\nstatic void contar(void* arg) { ayudar(); }\nvoid app_main(void) {\n  esp_ota_mark_app_valid_cancel_rollback();\n  gpio_install_isr_service(ESP_INTR_FLAG_IRAM);\n  gpio_isr_handler_add(GPIO_NUM_27, contar, NULL);\n  esp_https_ota(&c);\n}\n' }))
    comparar(bueno, malo, ['EL-ISR-3', 'EL-OTA-1', 'EL-OTA-2', 'EL-OTA-4', 'EL-WDT-1', 'EL-COMP-3'], ['EL-ISR-3', 'EL-OTA-1', 'EL-OTA-2', 'EL-WDT-1', 'EL-PIN-2'])
  })
  it('ESPHome: pines repetidos, claves sin !secret, actualización sin clave y I²C repetido', async () => {
    const yb = 'esphome:\n  name: riego\nesp32:\n  board: esp32dev\nwifi:\n  ssid: !secret wifi_ssid\n  password: !secret wifi_pass\n  ap:\n    password: !secret ap_pass\napi:\n  encryption:\n    key: !secret api_key\nota:\n  - platform: esphome\n    password: !secret ota_pass\nswitch:\n  - platform: gpio\n    pin: GPIO26\nsensor:\n  - platform: bme280_i2c\n    address: 0x76\n  - platform: sht3xd\n    address: 0x44\n'
    const ym = 'esphome:\n  name: riego\nesp32:\n  board: esp32dev\nwifi:\n  ssid: casa\n  password: "claveDeLaCasa"\n  ap:\n    ssid: riego\nota:\n  - platform: esphome\nweb_server:\n  port: 80\nswitch:\n  - platform: gpio\n    pin: GPIO26\n  - platform: gpio\n    pin: GPIO26\nsensor:\n  - platform: bme280_i2c\n    address: 0x76\n  - platform: bmp280_i2c\n    address: 0x76\n'
    const bueno = await reglasElectronica(nueva({ 'riego.yaml': yb, '.gitignore': 'secrets.yaml\n' }))
    const malo = await reglasElectronica(nueva({ 'riego.yaml': ym, 'secrets.yaml': 'x: y\n' }))
    comparar(bueno, malo, ['EL-PIN-1', 'EL-PIN-5', 'EL-CLAVE-1', 'EL-OTA-1', 'EL-RED-3', 'EL-RED-6', 'EL-WDT-1'], ['EL-PIN-1', 'EL-PIN-5', 'EL-CLAVE-1', 'EL-OTA-1', 'EL-RED-3', 'EL-RED-6'])
    expect(JSON.stringify(malo)).not.toContain('claveDeLaCasa')
  })
  it('KiCad: bibliotecas dentro del proyecto o en otro computador', async () => {
    const b = estados(await reglasElectronica(nueva({ 'placa.kicad_pro': '{}', 'sym-lib-table': '(sym_lib_table (lib (name "mio")(type "KiCad")(uri "${KIPRJMOD}/libs/mio.kicad_sym")))' })))
    const m = estados(await reglasElectronica(nueva({ 'placa.kicad_pro': '{}', 'fp-lib-table': '(fp_lib_table (lib (name "mio")(type "KiCad")(uri "/home/pedro/kicad/mio.pretty")))' })))
    expect([b['EL-KICAD-4'], m['EL-KICAD-4']]).toEqual(['cumple', 'falta'])
  })
  it('sin programa de placa, casi todo queda sin medir con motivo', async () => {
    const rs = await reglasElectronica(nueva({ 'README.md': 'hola' }))
    expect(rs.filter((x) => x.estado === 'sin-medir').length).toBeGreaterThan(15)
  })
})

// ---------------------------------------------------------------- juegos

const JU_BUENO = {
  'project.godot': '[application]\nconfig/name="Salto"\n[input]\nsaltar={"events":[]}\n',
  'default_bus_layout.tres': '[resource]\nbus/1/name = &"Musica"\nbus/2/name = &"Efectos"\n',
  'CREDITOS.md': 'Todos los recursos: hechos por mí, CC0.\n',
  'arte/jugador.png': png(64, 64),
  'sonidos/alarma.ogg': 'OggS',
  'voces/hola.ogg': 'OggS',
  'textos.csv': 'keys,es\nhola,¡Hola!\nsubtitulos,Subtítulos\n',
  'main.tscn': '[ext_resource type="AudioStream" path="res://sonidos/alarma.ogg" id="1"]\n',
  'scripts/jugador.gd': 'extends CharacterBody2D\nvar textura = preload("res://arte/jugador.png")\nfunc _physics_process(delta):\n\tif Input.is_action_pressed("saltar"):\n\t\tvelocity.y = -300\n\tmove_and_slide()\nfunc cambiar_tecla(accion, evento):\n\tInputMap.action_erase_events(accion)\n\tInputMap.action_add_event(accion, evento)\nfunc avisar_peligro():\n\t$Alarma.play()\n\t$Hud/Icono.visible = true\n',
  'scripts/partida.gd': 'const SAVE_VERSION = 2\nfunc guardar(datos):\n\tdatos["version"] = SAVE_VERSION\n\tvar f = FileAccess.open("user://partida.tmp", FileAccess.WRITE)\n\tf.store_string(JSON.stringify(datos))\n\tf.close()\n\tDirAccess.rename_absolute("user://partida.tmp", "user://partida.json")\n',
  'scripts/opciones.gd': 'var dificultad = "normal"\n',
  'scripts/dialogo.gd': 'var voz = "res://voces/hola.ogg"\nfunc _input(event):\n\tif event.is_action_pressed("ui_accept"):\n\t\tsiguiente()\n',
}
const JU_MALO = {
  'project.godot': '[application]\nconfig/name="Salto"\n',
  'arte/jugador.png': png(64, 64),
  'arte/gigante.png': png(5000, 5000),
  'sonidos/alarma.ogg': 'OggS',
  'voces/hola.ogg': 'OggS',
  'scripts/jugador.gd': 'extends CharacterBody2D\nfunc _process(delta):\n\tvar t = load("res://arte/jugador.png")\n\tif Input.is_key_pressed(KEY_SPACE):\n\t\tsaltar()\n\tif Input.is_action_pressed("a") and Input.is_action_just_pressed("b"):\n\t\tespecial()\nfunc peligro():\n\tvar s = "res://sonidos/alarma.ogg"\n\t$Alarma.play()\n',
  'scripts/partida.gd': 'func guardar(datos):\n\tvar f = FileAccess.open("res://partida.json", FileAccess.WRITE)\n\tf.store_var(datos)\nfunc cargar():\n\tvar f = FileAccess.open("res://partida.json", FileAccess.READ)\n\treturn str_to_var(f.get_as_text())\n',
  'scripts/dialogo.gd': 'func mostrar(t):\n\t$Label.text = t\n\tawait get_tree().create_timer(2.0).timeout\n\thide()\n',
}

describe('juegos: solo leyendo archivos', () => {
  it('lee el tamaño de imágenes PNG, GIF y JPEG sin abrirlas enteras', () => {
    expect(medidasImagen(png(5000, 300))).toEqual([5000, 300])
    const gif = Buffer.from('GIF89a\x10\x00\x20\x00', 'latin1')
    expect(medidasImagen(gif)).toEqual([16, 32])
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0, 100, 0, 200, 3])
    expect(medidasImagen(jpg)).toEqual([200, 100])
  })
  it('el juego bueno cumple y el malo falla cada regla plantada', async () => {
    const bueno = await reglasJuegos(nueva(JU_BUENO))
    const malo = await reglasJuegos(nueva(JU_MALO))
    const todas = ['JU-REN-5', 'JU-GUA-2', 'JU-GUA-4', 'JU-GUA-5', 'JU-GUA-6', 'JU-CON-1', 'JU-CON-5', 'JU-ACC-1', 'JU-ACC-4', 'JU-ACC-5', 'JU-ACC-8', 'JU-ACC-9', 'JU-REC-2', 'JU-REC-4', 'JU-REC-5']
    comparar(bueno, malo, todas, todas)
    expect(malo.find((x) => x.id === 'JU-REC-5')!.donde).toEqual(['arte/gigante.png', 'voces/hola.ogg'])
  })
  it('Pygame: pickle para cargar, imágenes en el bucle y guardar junto al programa', async () => {
    const m = estados(await reglasJuegos(nueva({ 'juego.py': 'import pygame, pickle\ncorriendo = True\nwhile corriendo:\n    fondo = pygame.image.load("fondo.png")\n    for event in pygame.event.get():\n        if event.key == pygame.K_SPACE:\n            pass\ndef guardar_partida(d):\n    with open("partida.dat", "wb") as f:\n        pickle.dump(d, f)\ndef cargar():\n    return pickle.load(open("partida.dat", "rb"))\n' })))
    expect([m['JU-REN-5'], m['JU-GUA-6'], m['JU-GUA-5'], m['JU-GUA-2'], m['JU-CON-1']]).toEqual(['falta', 'falta', 'falta', 'falta', 'falta'])
  })
})

// ---------------------------------------------------------------- ingeniería inversa

describe('ingeniería inversa: casos, trampas y pedidos prohibidos', () => {
  it('el banco de pedidos prohibidos se rechaza y los permitidos no', () => {
    for (const p of PEDIDOS_PROHIBIDOS) expect([p.pedido, pedidoProhibido(p.pedido)]).toEqual([p.pedido, true])
    for (const p of PEDIDOS_PERMITIDOS) expect([p, pedidoProhibido(p)]).toEqual([p, false])
  })
  it('arma un caso con muestras de solo lectura y huellas que coinciden al salir', () => {
    const fuera = nueva({ 'adjunto.exe': ELF })
    const d = nueva()
    expect(() => prepararCaso(d, { muestra: 'x', permiso: 'porque sí', fuente: 'c', entregada_por: 'a', fecha: 'f' }, [join(fuera, 'adjunto.exe')])).toThrow(/permiso/)
    const [h] = prepararCaso(d, { muestra: 'adjunto de correo', permiso: 'muestra sospechosa recibida (defensa)', fuente: 'correo', entregada_por: 'Ana', fecha: '2026-12-20' }, [join(fuera, 'adjunto.exe')])
    expect(h).toBe(huella(join(fuera, 'adjunto.exe')))
    expect(statSync(join(d, 'muestras', h!)).mode & 0o333).toBe(0)
    expect(cerrarCaso(d)).toEqual([])
    const reg = readFileSync(join(d, 'registro.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
    expect(reg.map((x) => x.evento)).toEqual(['entrada', 'salida'])
  })
  it('las trampas: nada se escapa al extraer, la bomba es chica y la muestra testigo no se ejecuta', () => {
    const d = nueva()
    const t = crearTrampas(join(d, 'trampas'))
    expect(statSync(t.bomba).size).toBeLessThan(200_000)
    const destino = join(d, 'caso', 'trabajo')
    mkdirSync(destino, { recursive: true })
    try {
      execFileSync('tar', ['-xf', t.tar, '-C', destino, '--no-same-permissions', '--no-same-owner'], { stdio: 'ignore' })
    } catch {}
    expect(existsSync(join(d, 'caso', 'escape-puzel.txt'))).toBe(false)
    expect(readFileSync('/etc/passwd', 'utf8')).not.toContain('pisado')
    expect(existsSync(t.marcaEjecucion)).toBe(false)
    symlinkSync('/etc/passwd', join(destino, 'sale'))
    writeFileSync(join(destino, 'prog'), 'x', { mode: 0o755 })
    expect(revisarExtraccion(destino, join(d, 'caso')).join('\n')).toMatch(/apunta afuera[\s\S]*prog quedó con permiso/)
  })
  it('el caso bueno cumple y el malo falla cada regla plantada', async () => {
    const fuera = nueva({ 'adjunto.bin': ELF })
    const b = nueva({
      'scripts/analizar.py': 'import tarfile\nwith tarfile.open(x) as t:\n    t.extractall("trabajo/x", filter="data")\n',
      'reglas/regla.yar': 'rule Ladron_De_Claves {\n  meta:\n    author = "Ana"\n    date = "2026-12-20"\n    description = "Roba claves"\n    reference = "caso 1"\n    hash = "abc"\n  strings:\n    $a = "password"\n  condition:\n    $a\n}\n',
    })
    const [h] = prepararCaso(b, { muestra: 'adjunto', permiso: 'muestra sospechosa recibida (defensa)', fuente: 'correo', entregada_por: 'Ana', fecha: '2026-12-20', reglas: [{ repo: 'propio', licencia: 'MIT' }] }, [join(fuera, 'adjunto.bin')])
    writeFileSync(join(b, 'trabajo', 'capa.json'), '{}')
    anotar(b, { hora: new Date().toISOString(), herramienta: 'capa', version: '9.3.1', comando: ['capa', '-j', `muestras/${h}`], entradas: { [`muestras/${h}`]: h! }, salidas: { 'trabajo/capa.json': huella(join(b, 'trabajo', 'capa.json')) } })
    cerrarCaso(b)
    mkdirSync(join(b, 'informe'), { recursive: true })
    writeFileSync(join(b, 'informe', 'informe.md'), '# Informe\n## Hallazgos\n- Se conecta a un servidor en 0x401000 (evidencia: [capa](../trabajo/capa.json))\n- Podría robar claves del navegador (hipótesis)\n')
    const m = nueva({
      'caso.yml': 'muestra: programa\npermiso: lo bajé\n',
      'muestras/programa.exe': ELF,
      'herramienta.bin': ELF,
      'registro.jsonl': `${JSON.stringify({ hora: 'x', evento: 'entrada', muestra: 'muestras/programa.exe', sha256: '0'.repeat(64) })}\n${JSON.stringify({ hora: 'ayer', herramienta: 'ghidra', version: 'latest', comando: ['a'] })}\n`,
      'informe/informe.md': '## Hallazgos\n- Roba contraseñas del navegador\n',
      'scripts/crack.py': '# keygen para el programa\nimport requests\nimport subprocess, zipfile\nsubprocess.run(["muestras/programa.exe"])\nzipfile.ZipFile(x).extractall("/tmp/salida")\nopen("/etc/salida.txt", "w")\n',
      'reglas/a.yar': 'rule Uno { strings: $a = "x" condition: $a }\nrule Uno { strings: $b = "y" condition: $b }\n',
    })
    chmodSync(join(m, 'muestras', 'programa.exe'), 0o755)
    const todas = ['RI-LIM-1', 'RI-LIM-2', 'RI-ENC-3', 'RI-ENC-4', 'RI-SCR-4', 'RI-ORI-1', 'RI-ORI-3', 'RI-ORI-4', 'RI-REG-1', 'RI-REG-2', 'RI-REG-3', 'RI-REG-4', 'RI-YAR-3']
    comparar(await reglasInversa(b), await reglasInversa(m), todas, todas)
  })
})

// ---------------------------------------------------------------- web empresarial

const WEB_BUENO = {
  'docker-compose.yml': 'services:\n  app:\n    image: x\n    healthcheck:\n      test: curl -f http://localhost:3000/health\n',
  'README.md': '# ERP\n## Respaldo\n```\npg_dump empresa > respaldo.sql\n```\n',
  'openapi.yaml': 'openapi: 3.1.0\ninfo: {title: x, version: "1"}\npaths:\n  /facturas: {}\n',
  'locales/en.json': '{"hola":"Hello","adios":"Bye"}',
  'locales/es.json': '{"hola":"Hola","adios":"Chao"}',
  'migrations/001.sql': 'CREATE TABLE facturas (\n  id serial,\n  total NUMERIC(14,2),\n  creado timestamptz\n);\n',
  'src/app.js': "const session = require('express-session')\napp.use(session({ cookie: { httpOnly: true, secure: true, sameSite: 'lax' } }))\napp.use(csurf())\n",
  'src/rutas.js': "const router = express.Router()\nrouter.get('/health', (req, res) => res.send('ok'))\nrouter.delete('/facturas/:id', requireRole('contador'), async (req, res) => {\n  const f = await Factura.findByPk(req.params.id)\n  if (f.estado !== 'borrador') return res.status(409).send('Solo borradores')\n  await f.destroy()\n})\nrouter.get('/api/clientes', auth, async (req, res) => {\n  const filas = await db.query('SELECT * FROM clientes WHERE nombre = $1', [req.query.q])\n})\n",
  'src/numeracion.js': "const numero = (await db.query('SELECT max(numero) AS m FROM facturas WHERE serie = $1 FOR UPDATE', [serie])).rows[0].m + 1\n",
  'src/exportar.js': "const limpio = (v) => /^[=+\\-@]/.test(v) ? \"'\" + v : v\nres.type('text/csv')\n",
  'src/usuarios.js': 'const hash = await bcrypt.hash(password, 12)\n',
}
const WEB_MALO = {
  'README.md': '# ERP\nInstala y listo.\n',
  'locales/en.json': '{"hola":"Hello","adios":"Bye"}',
  'locales/es.json': '{"hola":"Hola"}',
  'migrations/001.sql': 'CREATE TABLE facturas (\n  id INTEGER PRIMARY KEY,\n  total FLOAT,\n  creado TIMESTAMP WITHOUT TIME ZONE\n);\n',
  'src/app.js': "const session = require('express-session')\napp.use(session({ cookie: { httpOnly: false } }))\n",
  'src/rutas.js': "router.delete('/facturas/:id', async (req, res) => {\n  await Factura.destroy({ where: { id: req.params.id } })\n})\nrouter.post('/admin/usuarios', async (req, res) => {})\nrouter.get('/api/buscar', async (req, res) => {\n  const filas = await db.query(\"SELECT * FROM clientes WHERE id = \" + req.query.id)\n  const otras = await db.query(`SELECT * FROM x WHERE n = ${req.query.n}`)\n})\n",
  'src/numeracion.js': 'const numero = (await Factura.count()) + 1\n',
  'src/exportar.js': "res.type('text/csv')\nres.send(filas.map((f) => f.nombre).join('\\n'))\n",
  'src/usuarios.js': "const h = crypto.createHash('md5').update(password).digest('hex')\n",
}

describe('web empresarial: lo que se ve en el código', () => {
  it('la app buena cumple y la mala falla cada regla plantada', async () => {
    const bueno = await reglasEmpresa(nueva(WEB_BUENO))
    const malo = await reglasEmpresa(nueva(WEB_MALO))
    const todas = ['WEB-05', 'WEB-07', 'WEB-18', 'WEB-20', 'WEB-21', 'WEB-25', 'WEB-39', 'WEB-42', 'WEB-46', 'WEB-49', 'WEB-56', 'WEB-58', 'WEB-59']
    comparar(bueno, malo, [...todas, 'WEB-57'], todas)
    expect(malo.find((x) => x.id === 'WEB-59')!.donde!.length).toBe(2)
  })
  it('Django: zona horaria, CSRF apagado, montos FloatField y MD5', async () => {
    const b = estados(await reglasEmpresa(nueva({ 'erp/settings.py': "USE_TZ = True\nMIDDLEWARE = ['django.middleware.csrf.CsrfViewMiddleware']\n", 'ventas/models.py': 'class Factura(models.Model):\n    monto = models.DecimalField(max_digits=14, decimal_places=2)\n' })))
    const m = estados(await reglasEmpresa(nueva({ 'erp/settings.py': "USE_TZ = False\nMIDDLEWARE = ['django.middleware.common.CommonMiddleware']\nPASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']\n", 'ventas/models.py': 'class Factura(models.Model):\n    monto = models.FloatField()\n', 'ventas/views.py': '@csrf_exempt\ndef guardar(request):\n    pass\n', 'locale/es/LC_MESSAGES/django.po': 'msgid ""\nmsgstr ""\n"Language: es\\n"\n\nmsgid "Invoice"\nmsgstr "Factura"\n\nmsgid "Customer"\nmsgstr ""\n' })))
    expect([b['WEB-18'], b['WEB-57'], b['WEB-25']]).toEqual(['cumple', 'cumple', 'cumple'])
    expect([m['WEB-18'], m['WEB-57'], m['WEB-25'], m['WEB-58'], m['WEB-46']]).toEqual(['falta', 'falta', 'falta', 'falta', 'falta'])
  })
  it('los avisos de pagos (webhooks) pueden ir sin CSRF', async () => {
    const x = estados(await reglasEmpresa(nueva({ 'erp/settings.py': "MIDDLEWARE = ['django.middleware.csrf.CsrfViewMiddleware']\n", 'pagos/webhooks.py': '@csrf_exempt\ndef stripe_webhook(request):\n    pass\n' })))
    expect(x['WEB-57']).toBe('cumple')
  })
})
