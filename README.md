<p align="center">
  <img src="assets/banner.svg" alt="Puzel" width="100%">
</p>

<h3 align="center">Arma apps de verdad juntando piezas, como un rompecabezas, sin saber programar.</h3>

<p align="center">
  <a href="https://github.com/jtvvtj/puzel/releases"><img src="https://img.shields.io/badge/Windows-10%20%C2%B7%2011-297aa0?style=flat-square" alt="Windows 10 y 11"></a>
  <a href="https://github.com/jtvvtj/puzel/releases"><img src="https://img.shields.io/badge/Linux-AppImage%20%C2%B7%20.deb-297aa0?style=flat-square" alt="Linux: AppImage y .deb"></a>
  <a href="https://github.com/jtvvtj/puzel/releases"><img src="https://img.shields.io/badge/Mac-Apple%20Silicon%20%C2%B7%20Intel-297aa0?style=flat-square" alt="Mac: Apple Silicon e Intel"></a>
  <a href="https://github.com/jtvvtj/puzel/releases"><img src="https://img.shields.io/badge/versi%C3%B3n-0.7.0-17485d?style=flat-square" alt="Versión 0.7.0"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT-17485d?style=flat-square" alt="Licencia MIT"></a>
  <a href="https://github.com/jtvvtj/puzel/actions/workflows/ci.yml"><img src="https://github.com/jtvvtj/puzel/actions/workflows/ci.yml/badge.svg?branch=main" alt="Pruebas (todo-paso)"></a>
</p>

<p align="center">
  <a href="https://puzelagent.com"><b>puzelagent.com</b></a> ·
  <a href="#instalar"><b>Instalar</b></a> ·
  <a href="#qué-puedes-hacer"><b>Qué hace</b></a> ·
  <a href="#tienda-de-conexiones"><b>Tienda de conexiones</b></a> ·
  <a href="#seguridad"><b>Seguridad</b></a> ·
  <a href="#documentación"><b>Docs</b></a> ·
  <a href="#colaborar"><b>Colaborar</b></a>
</p>

<p align="center">
  <b>Español</b> · <a href="README.en.md">English</a>
</p>

---

**Cuéntale a Puzel qué necesitas y te arma la app completa: la prueba, te muestra qué le falta y te deja cambiarla conversando.** Junta piezas ya hechas por otras personas (cuentas, pagos, correos, páginas) y la IA que elijas escribe solo lo que falta. Todo corre en tu computador: no necesitas una cuenta de Puzel y no hay un servidor nuestro de por medio.

Funciona con la IA que ya tienes: [OpenCode](https://opencode.ai) (tiene modelos gratis), Claude Code o Codex.

<p align="center">
  <img src="assets/capturas/bienvenida.webp" alt="La bienvenida de Puzel: crear una app, empezar con una ya hecha, abrir una carpeta tuya o buscar una pieza" width="70%">
</p>

---

## Qué puedes hacer

<table>
<tr>
<td width="50%" valign="top">

### Crear una app contándola
Respondes unas preguntas simples y ves el avance. Después la pruebas con pagos y correos de mentira, y la cambias conversando. Cada cambio se puede deshacer, y publicar siempre lo decides tú.

</td>
<td width="50%" valign="top">

### Partir de una app que ya existe
Hay **12.433 apps** de código abierto revisadas (actividad, licencia y fallas de seguridad conocidas). Las miras con su foto y eliges una. Antes de gastar en IA, Puzel te muestra cómo quedó la copia, qué le falta y cuánto costaría arreglarla.

</td>
</tr>
<tr>
<td valign="top">

### Agregarle servicios reales
Cobrar, mandar correos y mensajes, enviar paquetes, emitir boletas o usar IA, desde la [Tienda de conexiones](#tienda-de-conexiones): **390 servicios de 79 países**.

</td>
<td valign="top">

### Saber si está lista
Puzel enciende tu app y la usa como lo harían muchos clientes apurados: **273 reglas de calidad** sacadas de apps grandes (no cobrar dos veces, no vender lo que no queda, que nadie vea los datos de otro). También puedes escribir **tus propias reglas**: la IA las sigue y Puzel comprueba las que se pueden.

</td>
</tr>
<tr>
<td valign="top">

### Verla por dentro sin perderte
El **mapa de piezas** muestra de qué está hecha tu app, y la **arquitectura**, dónde vive cada parte. Tu app, su código, sus archivos y la terminal están en una sola ventana.

</td>
<td valign="top">

### Abrir una app tuya, o buscar piezas
Abre una carpeta de tu computador tal como está y trabaja en ella con la misma ventana. O busca entre **9.792 piezas** de 68 bibliotecas (botones, menús, portadas), cada una con su licencia y su crédito.

</td>
</tr>
</table>

<p align="center">
  <img src="assets/capturas/apps-ya-hechas.webp" alt="Apps ya hechas: tarjetas con la foto de cada app, su tipo y qué tan confiable es" width="90%">
  <br><sub>Apps ya hechas: eliges mirando cómo se ven, no leyendo código.</sub>
</p>

<p align="center">
  <img src="assets/capturas/mapa-de-piezas.webp" alt="El mapa de piezas de una app: cuentas, permisos, correos, respaldos, portada y buscador encajados como un rompecabezas" width="90%">
  <br><sub>El mapa de piezas: cada parte de tu app es una pieza. Las punteadas son ideas que podrías agregar.</sub>
</p>

---

## Instalar

Baja el programa de tu sistema desde **[puzelagent.com](https://puzelagent.com)** o desde **[Versiones](https://github.com/jtvvtj/puzel/releases/latest)**. Al lado de cada versión está `SHA256SUMS.txt`, con la huella de cada archivo, para comprobar que llegó entero.

| Sistema | Archivo | Qué necesitas |
|---|---|---|
| **Windows** 10 u 11 | `Puzel-Instalador.exe` | Nada más. Si no tienes WSL (el Linux de Microsoft), Puzel ofrece prepararlo la primera vez |
| **Linux** x86-64 | `Puzel-x86_64.AppImage` o `Puzel-amd64.deb` | Ubuntu 22.04 o más nuevo, Debian 12 o más nuevo, o uno basado en ellos (Mint, Pop!_OS…) |
| **Mac** con chip M1 o más nuevo | `Puzel-Mac-AppleSilicon.dmg` | macOS 13 o más nuevo |
| **Mac** con Intel | `Puzel-Mac-Intel.dmg` | macOS 13 o más nuevo |

> [!NOTE]
> Puzel no está firmado con un certificado pagado, así que cada sistema avisa la primera vez que lo abres. Es normal: abajo están los pasos. El código está entero en este repo para quien quiera revisarlo.

### Windows

1. Abre `Puzel-Instalador.exe`. Si aparece «Windows protegió tu equipo», toca **Más información › Ejecutar de todas formas**.
2. Se instala solo para tu usuario, sin pedir permiso de administrador.
3. La primera vez, si no tienes WSL, Puzel ofrece prepararlo. Eso sí pide permiso de administrador y a veces reiniciar.

### Linux

- **AppImage** (no se instala): clic derecho › Propiedades › «Permitir ejecutar como programa», y doble clic. O en una terminal: `chmod +x Puzel-x86_64.AppImage && ./Puzel-x86_64.AppImage`.
- **.deb**: ábrelo con el instalador de programas, o `sudo apt install ./Puzel-amd64.deb`.

En Ubuntu 23.10 o más nuevo hay que dar un permiso para que Puzel pueda encerrar a la IA: la pantalla «Revisar» lo avisa y [la guía](docs/instalacion.md#ubuntu-2310-o-más-nuevo-sin-wsl) explica cómo.

### Mac: abrirlo la primera vez (sin cuenta de Apple)

¿Cuál bajar? Menú Apple › **Acerca de este Mac**: si dice «Chip» (M1, M2, M3…) es Apple Silicon; si dice «Procesador Intel», es Intel.

1. Abre el `.dmg` y arrastra **Puzel** a **Aplicaciones**.
2. Ábrelo con doble clic. La primera vez, macOS avisa que no puede comprobar quién lo hizo: cierra ese aviso.
3. Ve a **Ajustes del Sistema › Privacidad y seguridad**, baja hasta el mensaje sobre Puzel y toca **Abrir igualmente**. Te pide la clave de tu Mac.
4. Desde ahí se abre normal, con doble clic.

En Mac, Puzel trabaja dentro de un Linux pequeño y aparte que viene incluido. La primera vez lo prepara solo: baja unos 400 MB y ocupa unos 4 GB. Ese Linux **no ve tus archivos del Mac**, salvo una carpeta que tú abras.

<details>
<summary><b>Sin programa de escritorio: instalar desde la terminal</b> (Linux y Windows con WSL)</summary>

<br>

```bash
curl -fsSL https://raw.githubusercontent.com/jtvvtj/puzel/main/install.sh | bash
puzel doctor     # revisa que esté todo
puzel crear      # abre la página para crear tu primera app
```

Deja todo en `~/.puzel` (unos 3 GB), sin `sudo`. En un Mac usa el programa de escritorio: instalado así, Puzel abre, pero no puede encerrar a la IA y «Crear» no la deja trabajar. Más opciones en [docs/instalacion.md](docs/instalacion.md).

</details>

---

## Tienda de conexiones

Lo que le puedes agregar a tu app: cobrar, mandar correos y mensajes, enviar paquetes, emitir boletas y facturas, usar IA y más. Cada ficha dice qué hace, **cómo se prueba sin pagar**, qué necesitas para usarla de verdad y en qué países sirve.

| | |
|---:|---|
| **390** | servicios revisados en su página oficial |
| **79** | países, más los que sirven en todo el mundo |
| **48** | listos para «Agregar a tu app» con un clic |
| **189** | se pueden probar gratis |

Por tipo: 153 de pagos, 72 de boletas y facturas, 64 de envíos, 45 de ventas y tiendas, 24 de mensajes, 17 de datos y calendarios, 7 de IA y otros de automatización, redes y nube.

**«Agregar a tu app»** copia a tu app un archivo pequeño y probado, y anota qué claves hacen falta, **sin su valor**. Las claves de verdad las pones tú en el archivo `.env` de tu app: Puzel no las escribe, no las muestra y no se las pasa a la IA. Cada uno de los 48 viene con un servicio de mentira para probarlo sin cuenta. Hoy están listos, entre otros: Mercado Pago, Transbank Webpay, Flow, Khipu, Stripe, PayPal, Wompi, Conekta, Redsys, Mercado Libre, Shopify, Bsale, OpenFactura, WhatsApp Business, Telegram, Discord, Slack, Twilio, Gmail, Resend, Google Sheets, Google Calendar, Google Maps, Notion, Airtable, n8n, OpenRouter, Groq, Mistral y Google AI Studio.

<p align="center">
  <img src="assets/capturas/tienda-de-conexiones.webp" alt="La Tienda de conexiones: buscador, filtros por tipo y país, y tarjetas de Bsale, Flow, Khipu, Mercado Libre, Mercado Pago y OpenFactura" width="90%">
</p>

### Los que existen pero no tienen una conexión abierta

Muchos servicios importantes (varias empresas de envíos, bancos, servicios del Estado) **sí se pueden conectar a una app, pero no lo dejan hacer a cualquiera**: la conexión se pide como empresa, con contrato, ejecutivo comercial, volumen mínimo o certificación. Puzel no los esconde: los muestra con la marca **«API con contrato de empresa»**, te dice **qué pedir y a quién**, y te ofrece **alternativas que sí puedes usar mientras tanto** (por ejemplo, un agregador de envíos). 173 de los 390 piden algún trámite así, y para 88 es la única forma.

<p align="center">
  <img src="assets/capturas/api-con-contrato.webp" alt="Ficha de Chilexpress: existe, pero su conexión no es pública; qué pedir y a quién, y alternativas como Shipit, Enviame y Bsale" width="75%">
</p>

Los nombres y logos son de sus dueños; Puzel no está asociado con ellos. Un logo solo se muestra cuando la marca lo permite; si no, va un ícono neutro. Los límites gratis cambian seguido, por eso cada ficha lleva su fecha de revisión.

---

## Idiomas

La pantalla, los avisos y los mensajes del programa están en **español, inglés y chino simplificado**. Al abrirlo por primera vez usa el idioma de tu computador, y se cambia cuando quieras en **Ajustes**.

<p align="center">
  <img src="assets/capturas/idioma-chino.webp" alt="La página Apps ya hechas con Puzel en chino simplificado" width="80%">
</p>

Todavía en español: estas guías, los requisitos y condiciones de cada ficha de la Tienda, y parte de las descripciones del catálogo de apps (se están traduciendo).

---

## Cómo funciona

```mermaid
flowchart LR
    T["Tú: cuentas qué quieres"] --> V["La ventana de Puzel"]
    subgraph MOTOR["El motor, en tu computador"]
        P["Piezas ya probadas"] --> A["La IA que elegiste, encerrada en la carpeta de tu app"]
        A --> R["Pruebas: 273 reglas, con pagos y correos de mentira"]
        R -- "falta algo" --> A
    end
    V --> P
    R --> APP["Tu app, lista para probar"]
    APP --> PUB["Publicas solo cuando tú decides"]
```

1. **Cuentas qué quieres** o eliges una app ya hecha.
2. **Puzel pone las piezas** que ya están probadas: cuentas, permisos, correos, pagos, respaldos.
3. **La IA escribe solo lo que falta**, encerrada en la carpeta de tu app.
4. **Puzel la prueba de verdad** y le devuelve a la IA lo que falló, de a poco, hasta que pase.
5. **Tú la miras, la cambias conversando y decides** cuándo publicarla.

---

## Seguridad

| | |
|---|---|
| **La IA trabaja encerrada** | Claude Code y OpenCode ven solo la carpeta de tu app. No ven tus otros archivos, tus discos, tus terminales ni tu red local, y salen a internet solo por https. Si el sistema no permite encerrarla, Puzel no la deja correr código. El encierro se puede apagar, y Codex o una terminal vacía no van encerrados: la pantalla lo dice |
| **Puzel no le da tus claves a la IA** | La Tienda anota qué claves hacen falta, nunca su valor, y Puzel no las escribe ni las muestra. Tú las pones en el `.env` de tu app. Ojo: ese archivo está dentro de la carpeta que la IA sí ve |
| **Tu app se prueba aparte** | Se arma, se prueba y se muestra en otro encierro, sin internet. Pagos, correos e IA son de mentira mientras pruebas |
| **Descargas comprobables** | Cada versión publica la huella SHA-256 de cada instalador, y «Actualizar» no instala nada cuya huella no calce. Desde la versión que sigue a la 0.7.0, además van firmadas con [cosign](docs/escritorio.md) y Puzel no se actualiza a una que no lleve su firma |
| **Piezas con origen** | Cada pieza se copia con su autor y su licencia. Puzel nunca escribe fuera de tu proyecto |

Qué cubre esto y qué no (por ejemplo, la IA sí puede leer la clave del servicio de IA que elegiste, porque la necesita): [SECURITY.md](SECURITY.md). ¿Encontraste una falla de seguridad? No abras un issue: sigue los pasos de ese archivo.

---

### Ciberseguridad: probar tu app antes de publicarla

> **Nueva en la versión 0.7.0.**

1. **Reglas.** Puzel comprueba las reglas de seguridad que le tocan a tu tipo de app (una tienda, un chat, un juego…) y dice cuáles tiene que mirar una persona.
2. **Prueba en una copia.** Si tú lo autorizas, un grupo de agentes de IA busca por dónde entrar a una copia de tu app, en tu computador y con datos inventados. Usa OpenCode: lo que los agentes ven de la copia viaja al modelo de IA que elijas. Tú pones el tiempo y el gasto máximos, y puedes pararlo.
3. **Informe, arreglo y repetición.** Ves qué falló, con su evidencia. Eliges qué arreglar y Puzel repite la prueba para comprobarlo. Si una no se puede repetir sola, te lo dice.

Que no encuentre nada no significa que no haya fallas. No prueba ataques para saturar el sitio, engaños a personas ni los servidores de tu proveedor.

---

## Para quién es

- **Para quien tiene una idea y no sabe programar:** una tienda, reservas para su negocio, un blog, una app para su club. Puzel habla simple y explica cada paso.
- **Para quien está aprendiendo:** ves cómo está hecha una app de verdad, pieza por pieza, y en «Apps ya hechas» hay programas de base terminados (bases de datos, Git, emuladores) para mirar por dentro.
- **Para quien ya programa:** te ahorra lo repetitivo (cuentas, pagos, correos, pruebas) y te avisa lo que se suele descubrir tarde. Puzel también es un servidor MCP para tu asistente de siempre.

Lo que **no** es: no reemplaza una revisión profesional antes de manejar pagos o datos delicados de verdad, y no publica nada sin que tú lo pidas.

---

## Míralo funcionando

<details>
<summary><b>La terminal, donde la necesites</b></summary>
<br>
<p align="center"><img src="assets/terminal.webp" alt="La terminal de Puzel se abre, inicia OpenCode, se arrastra y se minimiza" width="90%"></p>
</details>

<details>
<summary><b>Mira una letra puesta antes de elegirla</b></summary>
<br>
<p align="center"><img src="assets/letras.webp" alt="La misma tienda con cuatro letras distintas" width="90%"></p>
</details>

<details>
<summary><b>Qué falta, pruebas y versiones</b></summary>
<br>
<p align="center"><img src="assets/paseo.webp" alt="Un paseo por Qué falta, Pruebas, Qué agregar, Versiones, Piezas y Mapa" width="90%"></p>
</details>

---

## Documentación

| Guía | De qué trata |
|---|---|
| [El programa de escritorio](docs/escritorio.md) | Instalarlo, la ventana, la terminal y cómo comprobar las descargas |
| [Instalación desde la terminal](docs/instalacion.md) | Otras formas de instalar, actualizar y desinstalar |
| [Crear una app](docs/crear.md) | De la idea a tenerla andando, sin programar |
| [Tienda de conexiones](docs/conexiones.md) | Cómo se revisó cada servicio y qué significa cada dato |
| [Adaptadores](docs/adaptadores.md) | Cómo sumar un servicio nuevo a «Agregar a tu app» |
| [Reglas de calidad](docs/reglas.md) | Las 273, por grupo, y cómo se comprueban |
| [Resultados](docs/resultados.md) | Con y sin Puzel, y qué no demuestran |
| [Puzel en la terminal](packages/puzel/README.md) | Comandos, agentes y servidor MCP |
| [Arquitectura](docs/arquitectura.md) | Cómo está hecho por dentro |
| [Licencias de las piezas](docs/licencias.md) | Qué se puede usar y cómo se dan los créditos |

## Colaborar

Puzel es de código abierto y se agradece la ayuda, también la de quien no programa: avisar de una falla, proponer una regla o corregir una traducción sirve mucho.

- **Algo no funciona o tienes una idea:** [abre un issue](https://github.com/jtvvtj/puzel/issues/new/choose).
- **Quieres cambiar algo:** con Node 24 y pnpm 10,

  ```bash
  git clone https://github.com/jtvvtj/puzel && cd puzel
  corepack enable
  pnpm install
  pnpm dev        # abre http://localhost:5173
  ```

  y sigue con [CONTRIBUTING.md](CONTRIBUTING.md): las pruebas, dónde está cada cosa y cómo proponer el cambio.
- **Una falla de seguridad:** en privado, como dice [SECURITY.md](SECURITY.md).

Pedimos buen trato: [código de conducta](CODE_OF_CONDUCT.md). Qué cambió en cada versión: [CHANGELOG.md](CHANGELOG.md).

## Licencia

El código de Puzel es [MIT](LICENSE). Cada pieza conserva la licencia de su autor: están en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), y Puzel las anota en el `CREDITS.md` de tu proyecto. React Bits, Animate UI y Aceternity UI no permiten redistribuir su código: aquí solo están sus fichas, y cada persona las baja de su autor si las quiere.
