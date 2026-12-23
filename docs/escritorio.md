# El programa de escritorio

Para Windows, Linux y Mac.

Una sola ventana con tu app funcionando, su código, las páginas de Puzel y la terminal. Es Puzel de siempre: en el navegador funciona igual, sin terminal.

## La terminal

- Está siempre lista: hay una abierta de antemano en la carpeta de tu app.
- Flota al medio. La arrastras, le cambias el tamaño, la escondes o la sacas a su propia ventana. Lo que corre no se corta.
- Abre Claude Code, OpenCode, Codex, una terminal vacía de Linux o PowerShell, en pestañas.
- **Ctrl + ñ** la muestra y la esconde. Se cambia en Ajustes.

**Qué puede ver cada una.** Claude Code y OpenCode abren viendo solo la carpeta de tu app; se puede apagar al elegir qué abrir. Codex y la terminal vacía ven todo tu computador, como cualquier terminal, y Puzel lo avisa. En el chat, en «Crear» y en «Seguir» es distinto: ahí Codex también trabaja encerrado y ve solo la carpeta de tu app. Por eso una conversación del chat con Codex no se puede seguir en la terminal.

Cuando la IA termina un cambio, Puzel guarda una versión y te ofrece probarla.

### Qué tan rápida es

Medido en un mismo computador con Windows 11 y WSL, con el mismo reloj para todas: se aprieta una tecla de verdad y se mira la pantalla hasta que aparece. 60 teclas, dos corridas, el 20 de diciembre de 2026.

| Terminal | De la tecla a la pantalla | Mostrar un millón de renglones |
|---|---|---|
| Alacritty 0.17 | 8 ms | 14,7 s |
| **Puzel** | **13 ms** | **0,9 s** |
| Windows Terminal 1.24 | 14 ms | 0,3 s |
| VS Code | 29 a 33 ms | 1,7 s |
| WezTerm 20240203 | 43 a 46 ms | 3,2 s |

Es un solo computador, así que sirve para comparar y no como promesa. La prueba está en `apps/escritorio/prueba`.

## Las páginas

| Página | Para qué |
|---|---|
| Tu código y tu app | El código a un lado y la app viva al otro |
| Archivos | Ver y cambiar a mano. Guarda una versión antes y revisa después que la app siga armando. También muestra [documentos](#ver-documentos) |
| Íconos y letras | Se ven puestos en tu app al instante, sin IA |
| Probar un cambio | Lo hace en una copia. Comparas el antes y el después, y decides |
| Versiones | Volver a cualquier momento, sin perder pedidos ni cuentas |
| Dos IA | Un trabajo largo entre dos IA: si a una se le acaba el cupo, sigue la otra ([guía](dos-ia.md)) |
| Ciberseguridad | Comprueba las reglas de tu tipo de app y, si lo autorizas, prueba una copia con agentes de IA |
| Mi computador | Qué falta instalar. «Arreglarlo» deja el comando escrito en la terminal, y tú lo envías |

### Ver documentos

Abre el documento en «Archivos», como cualquier otro archivo de tu app.

| Archivo | Cómo se ve | ¿Se edita ahí? |
|---|---|---|
| `.md` | Un botón cambia entre el texto y la vista previa | Sí |
| PDF | Sus páginas, con acercar y alejar | No |
| Excel (`.xlsx`) | Como tabla, con las hojas en pestañas. Solo los valores, sin gráficos | No |
| CSV | Como tabla | Sí, como texto |
| Word (`.docx`) | Títulos, listas, tablas e imágenes. No queda idéntico a Word | No |

- Los `.xls` y `.doc` antiguos no se ven, y Puzel te lo dice.
- Cada documento puede pesar hasta 20 MB.
- Puzel no ejecuta el código que traiga un documento ni carga nada de internet para mostrarlo.
- Al chat todavía no se puede adjuntar un PDF que esté fuera de tu app.

## Cerrar la ventana

Si algo está trabajando, Puzel pregunta. Puedes detenerlo, o dejarlo seguir con la ventana cerrada: queda un ícono junto al reloj y te avisa al terminar.

## Seguridad

- Solo la ventana de Puzel puede usar la terminal. Las piezas de otros autores se muestran desde otra dirección interna, y tu app desde la suya: ninguna la alcanza.
- Los enlaces se abren en tu navegador, nunca dentro de Puzel.
- Lo que se muestra adentro sale a internet solo por https y no llega a otros aparatos de tu red.

## Instalarlo

Baja el archivo de tu sistema desde [puzelagent.com](https://puzelagent.com) o desde [Versiones](https://github.com/jtvvtj/puzel/releases/latest). Al lado está `SHA256SUMS.txt`, con la huella de cada uno: si quieres comprobar que llegó entero, `sha256sum -c SHA256SUMS.txt --ignore-missing` (en Mac, `shasum -a 256 -c SHA256SUMS.txt --ignore-missing`).

Puzel no está firmado con un certificado pagado, así que cada sistema avisa la primera vez. El código está aquí mismo para quien quiera revisarlo.

### Comprobar que la descarga es de Puzel (firma)

La huella dice que el archivo llegó entero; la firma dice además que lo publicó Puzel y no alguien que entró a la cuenta de GitHub. **Está activada desde la 0.7.1:** la 0.7.0 salió solo con sus huellas. Cada versión firmada trae `SHA256SUMS.txt.sig` (la firma de la lista de huellas) y un `.sig` por instalador. Se comprueba con [cosign](https://github.com/sigstore/cosign/releases), gratis y abierto, y la llave pública de Puzel: el texto entre `-----BEGIN PUBLIC KEY-----` y `-----END PUBLIC KEY-----` de `apps/escritorio/src/firma.ts`, guardado en un archivo `puzel.pub`.

1. Que la lista de huellas está firmada por Puzel:

   ```
   cosign verify-blob --key puzel.pub --signature SHA256SUMS.txt.sig --insecure-ignore-tlog=true SHA256SUMS.txt
   ```

   Debe decir `Verified OK`. (El aviso sobre «tlog» es normal: esta firma no se anota en el registro público de Sigstore.)
2. Que tu archivo está en esa lista: `sha256sum -c SHA256SUMS.txt --ignore-missing` (en Mac, `shasum -a 256 -c SHA256SUMS.txt --ignore-missing`). Debe decir `OK` al lado de tu archivo.

Sin cosign, el paso 1 también sale con openssl: `base64 -d SHA256SUMS.txt.sig > firma.der && openssl dgst -sha256 -verify puzel.pub -signature firma.der SHA256SUMS.txt`.

«Actualizar Puzel» comprueba las huellas solo y, cuando la firma esté activada, también la firma: no abre nada si la firma no es de Puzel, si la lista es de otra versión o si la huella del instalador no está en ella.

### Windows

1. Abre `Puzel-Instalador.exe`. Si aparece «Windows protegió tu equipo», toca **Más información › Ejecutar de todas formas**.
2. Se instala solo para tu usuario, sin pedir permiso de administrador.
3. La primera vez, si no tienes WSL (el Linux de Microsoft), Puzel ofrece prepararlo. Eso sí pide permiso de administrador y a veces reiniciar.

Al desinstalar, tus apps se quedan en la carpeta `Puzel`.

### Linux

Sirve en Ubuntu 22.04 o más nuevo, Debian 12 o más nuevo, y los que se basan en ellos (Mint, Pop!_OS…), en computadores x86-64.

- **AppImage** (no se instala): haz clic derecho en `Puzel-x86_64.AppImage` › Propiedades › «Permitir ejecutar como programa», y ábrelo con doble clic. O en una terminal: `chmod +x Puzel-x86_64.AppImage && ./Puzel-x86_64.AppImage`. Si dice que falta FUSE: `sudo apt install fuse3`.
- **.deb**: ábrelo con el instalador de programas, o `sudo apt install ./Puzel-amd64.deb`. Queda en el menú como Puzel.

El motor corre directo en tu Linux, sin máquinas aparte. Sus archivos quedan en `~/.local/share/puzel` y tus apps en `~/Puzel`.

**Ubuntu 23.10 o más nuevo:** Ubuntu bloquea el mecanismo con que Puzel encierra a la IA. La pantalla «Revisar» lo muestra y [la guía de instalación](instalacion.md#ubuntu-2310-o-más-nuevo-sin-wsl) explica cómo permitirlo. Mientras no lo permitas, el AppImage abre sin el aislamiento propio de sus páginas (el `.deb` lo trae siempre) y Puzel no deja que la IA corra código.

### Mac

Sirve en macOS 13 o más nuevo. Baja `Puzel-Mac-AppleSilicon.dmg` si tu Mac tiene chip M1, M2, M3 o más nuevo (menú Apple › Acerca de este Mac › «Chip»), o `Puzel-Mac-Intel.dmg` si dice «Procesador Intel».

1. Abre el `.dmg` y arrastra **Puzel** a **Aplicaciones**.
2. Ábrelo con doble clic. La primera vez, macOS avisa que no puede comprobar quién lo hizo: cierra ese aviso.
3. Ve a **Ajustes del Sistema › Privacidad y seguridad**, baja hasta el mensaje sobre Puzel y toca **Abrir igualmente**. Te pide tu clave del Mac.
4. Desde ahí se abre normal.

En Mac, Puzel trabaja dentro de un Linux pequeño y aparte (con [Lima](https://lima-vm.io), que viene dentro del programa): así la IA queda encerrada igual que en Windows y Linux. La primera vez lo prepara solo: baja unos 400 MB y ocupa unos 4 GB de tu disco. Mientras Puzel está abierto usa 4 GB de memoria; al cerrarlo se apaga.

Ese Linux **no ve tus archivos del Mac**. Tus apps viven dentro de él. Cuando abres una carpeta tuya en Puzel («Abrir una carpeta»), se comparte solo esa, y Linux se reinicia unos segundos para verla. Tu carpeta personal entera y las carpetas escondidas (donde están tus llaves y cuentas) no se comparten nunca.

Para borrar ese Linux: cierra Puzel y borra la carpeta `.puzel-maquina` de tu carpeta personal (en el Finder, Cmd + Mayús + . muestra las carpetas escondidas). Puzel lo vuelve a crear si lo abres de nuevo.

## Si Puzel se cierra o el disco C: se llena solo

Esto es para Windows. Puzel trabaja dentro de Linux (WSL), y Linux puede tomar mucha memoria. Cuando a Windows le falta, usa el disco C: como memoria de apoyo, y C: puede llenarse en segundos. Al liberarse la memoria, ese espacio suele volver, a veces recién al reiniciar.

Puzel te avisa cuando quedan menos de 2 GB libres. No borra nada: tú decides qué quitar.

Para que no se repita, ponle un tope a la memoria de Linux:

1. Abre PowerShell y ejecuta `notepad "$env:USERPROFILE\.wslconfig"`. Es el archivo `C:\Users\<tu usuario>\.wslconfig`; si no existe, el Bloc de notas ofrece crearlo.
2. Escribe esto y guarda. Si el archivo ya tiene `[wsl2]`, agrega o cambia solo la línea `memory` debajo:

   ```ini
   [wsl2]
   memory=8GB
   ```

3. Guarda tu trabajo, cierra Puzel y todo lo que uses en Linux, y ejecuta `wsl --shutdown` en PowerShell. **Eso apaga todo lo que corra en Linux**, también lo que no es de Puzel. El tope vale desde la próxima vez que abras Puzel.

| Memoria de tu computador | Tope para empezar | Si se sigue llenando |
|---|---|---|
| 8 GB | `4GB` | Cierra otros programas mientras usas Puzel |
| 16 GB | `8GB` | `6GB` |
| 32 GB | `12GB` | `8GB` |

Si nunca cambiaste ese archivo, Linux ya tiene como tope la mitad de tu memoria: 8 GB en un computador de 16. En ese caso, para notar la diferencia hay que poner menos. Con un tope muy bajo, lo que corre en Linux va más lento o se puede cerrar.

También puedes cambiarlo sin tocar el archivo, en **WSL Settings**, en el menú Inicio de Windows. Todas las opciones están en [la guía de Microsoft](https://learn.microsoft.com/es-es/windows/wsl/wsl-config#main-wsl-settings).

Puzel no cambia ese archivo por su cuenta.

## Armarlo

Desde una copia del repo, con Node 24 y pnpm:

```bash
pnpm install
pnpm registry:build && pnpm puzel build-index
pnpm --filter @puzel/escritorio instalador -- --para linux       # AppImage y .deb (en Linux; necesita mksquashfs y dpkg-deb)
pnpm --filter @puzel/escritorio instalador -- --para windows     # en Linux o WSL, con NSIS
```

Quedan en `apps/escritorio/dist`, con `SHA256SUMS.txt`. Electron, el arranque del AppImage y Lima se bajan en versiones fijas y se comprueba su huella antes de usarlos. El motor (lo que corre dentro de Linux) se arma en Linux: para Mac, `node --import tsx instalador/motor.mts dist --arch arm64` lo arma para Apple Silicon, y luego en un Mac `--para mac --arch arm64 --mismo-motor`.

### Firma de las descargas (para quien publica)

Al publicar una etiqueta `v*`, GitHub Actions firma `SHA256SUMS.txt` y cada instalador con una llave propia de Puzel (cosign, versión y huella fijas). Se prepara una sola vez:

1. En tu computador, en una carpeta fuera del repositorio: `cosign generate-key-pair`. Pide una contraseña (larga, guárdala en tu gestor de contraseñas) y deja `cosign.key` (la privada, cifrada con esa contraseña) y `cosign.pub` (la pública).
2. En GitHub, repositorio `jtvvtj/puzel` → Settings → Secrets and variables → Actions → New repository secret: `COSIGN_PRIVATE_KEY` con el contenido entero de `cosign.key`, y `COSIGN_PASSWORD` con la contraseña. Con `gh`: `gh secret set COSIGN_PRIVATE_KEY -R jtvvtj/puzel < cosign.key` y `gh secret set COSIGN_PASSWORD -R jtvvtj/puzel`.
3. Copia el contenido de `cosign.pub` dentro de las comillas de `LLAVE_PUBLICA` en `apps/escritorio/src/firma.ts`. Desde la versión que lo traiga, Puzel solo se actualiza a versiones firmadas con esa llave.
4. Guarda `cosign.key` y la contraseña en un lugar seguro fuera del computador (si se pierden, las copias ya instaladas no aceptarán versiones firmadas con una llave nueva: habría que reinstalar a mano). Nunca la subas al repositorio.

Mientras falte el secreto, la versión sale sin firma y el flujo lo avisa; si Puzel ya trae la llave pública y falta el secreto, el flujo se detiene. Si el secreto no es la pareja de la llave de `firma.ts`, también se detiene.

Para sumar una firma en el registro público: crea la variable `FIRMA_REGISTRO_PUBLICO` = `true` (Settings → Variables). Además de la firma con llave, cada versión llevará `SHA256SUMS.txt.sigstore.json`, una firma sin llave con la identidad de este flujo anotada en el registro público de Sigstore. Se comprueba con `cosign verify-blob --bundle SHA256SUMS.txt.sigstore.json --certificate-identity-regexp '^https://github.com/jtvvtj/puzel/.github/workflows/escritorio.yml@refs/tags/v' --certificate-oidc-issuer https://token.actions.githubusercontent.com SHA256SUMS.txt`. (Ese registro deja a la vista el nombre del repositorio y del flujo.)

En GitHub, el flujo **Escritorio** (`.github/workflows/escritorio.yml`) arma y prueba los cuatro instaladores. Corre solo a mano o al crear una etiqueta `v…`, porque tarda bastante.
