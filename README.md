<p align="center">
  <img src="assets/portada.png" alt="Puzel: una app armada con piezas de distintos juegos" width="100%">
</p>

# Puzel

<p align="center">
  <a href="docs/instalacion.md"><img src="https://img.shields.io/badge/Docs-en%20este%20repo-297aa0?style=for-the-badge" alt="Documentación"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Licencia-MIT-297aa0?style=for-the-badge" alt="Licencia MIT"></a>
  <a href="README.en.md"><img src="https://img.shields.io/badge/Lang-English-17485d?style=for-the-badge" alt="English"></a>
</p>

**Cuenta qué necesitas y Puzel arma la app completa, la prueba y te dice qué le falta.** Funciona como un rompecabezas: junta piezas ya hechas de muchas bibliotecas, le pide a la IA que tú elijas solo lo que falta, y después usa el resultado como lo harían mil clientes apurados.

Sirve con la IA que ya tienes: [OpenCode](https://opencode.ai) (con modelos gratis), Claude Code o Codex. Todo corre en tu computador: sin cuenta de Puzel y sin servidor nuestro.

<table>
<tr><td><b>Sin saber programar</b></td><td>Cuentas qué quieres, ves el avance, pruebas la app con pagos y correos de mentira, y la cambias conversando. Cada cambio se puede deshacer. Publicar siempre lo decides tú.</td></tr>
<tr><td><b>Todo en una ventana</b></td><td>Tu app funcionando, su código y la terminal, que flota encima y puedes sacar a otra pantalla sin cortar lo que corre. <a href="docs/escritorio.md">El programa para Windows, Linux y Mac</a>.</td></tr>
<tr><td><b>Parte de una app que ya existe</b></td><td>La eliges mirando su foto. Puzel la conserva entera, le pone debajo cuentas y pagos ya probados, y revisa que no se pierda nada.</td></tr>
<tr><td><b>273 reglas de calidad</b></td><td>No cobrar dos veces, no vender lo que no queda, que nadie vea los datos de otro. Salen de apps grandes de código abierto, y Puzel las prueba de verdad en la tuya.</td></tr>
<tr><td><b>La IA ve solo tu app</b></td><td>Claude Code y OpenCode abren encerrados en la carpeta de tu app: no ven tus otros archivos. <a href="SECURITY.md">Cómo funciona y qué no cubre</a>.</td></tr>
<tr><td><b>Cuesta centavos</b></td><td>En nuestras pruebas, los modelos baratos cumplieron todas las reglas por 2 a 18 centavos de dólar por app. <a href="docs/resultados.md">Los números y sus límites</a>.</td></tr>
</table>

---

## Míralo funcionando

Son grabaciones del programa de verdad, con una tienda de ropa hecha en Puzel.

### La terminal, donde la necesites

Se abre al instante, reconoce qué programa corre, se arrastra y se esconde. «Explícame esto» deja la pregunta escrita: tú decides si la envías.

<p align="center"><img src="assets/terminal.webp" alt="La terminal de Puzel se abre, muestra qué puedes abrir, inicia OpenCode, se arrastra y se minimiza" width="90%"></p>

### Mira una letra puesta antes de elegirla

Letras e íconos se ven al instante en tu propia app, sin usar IA. Los cambios más grandes se hacen en una copia: comparas el antes y el después, y recién ahí decides.

<p align="center"><img src="assets/letras.webp" alt="La misma tienda con cuatro letras distintas" width="90%"></p>

### Te dice qué falta, y lo prueba

Qué falta para usarla de verdad, qué tienen las apps grandes que la tuya no, y cada versión guardada por si quieres volver.

<p align="center"><img src="assets/paseo.webp" alt="Un paseo por Qué falta, Pruebas, Qué agregar, Versiones, Piezas y Mapa" width="90%"></p>

### Empieza con una app que ya existe

Estas dos son de otras personas, con permiso libre. Puzel conservó sus páginas, las pasó al español y les conectó cuentas y datos. Cada una costó entre 10 y 12 centavos de dólar y pasa todas las pruebas que le tocan.

| | |
|---|---|
| <img src="assets/base-blog.webp" alt="Blog con una portada grande"> | <img src="assets/base-proyectos.webp" alt="App de proyectos con la ventana para entrar encima"> |
| [Un blog](https://github.com/codebucks27/Nextjs-tailwindcss-blog-template), de CodeBucks | [Una app de proyectos](https://github.com/moinulmoin/chadnext), de Moinul Moin |

---

## Instalar

### El programa, en Windows, Linux o Mac

Baja el de tu sistema desde [Versiones](https://github.com/jtvvtj/puzel/releases) y revisa su huella con `SHA256SUMS.txt`:

| Sistema | Archivo | Cómo se abre |
|---|---|---|
| Windows 10 u 11 | `Puzel-Instalador.exe` | Doble clic. Si no tienes WSL, la primera vez ofrece prepararlo |
| Linux (Ubuntu 22.04 o más nuevo, Debian 12 o más nuevo) | `Puzel-x86_64.AppImage` o `Puzel-amd64.deb` | El AppImage no se instala: se abre. El `.deb`, con el instalador de programas |
| Mac con Apple Silicon (M1 o más nuevo) | `Puzel-Mac-AppleSilicon.dmg` | Arrastra Puzel a Aplicaciones. La primera vez, ver abajo |
| Mac con Intel | `Puzel-Mac-Intel.dmg` | Igual |

Los pasos de cada sistema, y cómo armarlo tú desde el código: [docs/escritorio.md](docs/escritorio.md#instalarlo).

### Linux, macOS y Windows con WSL

```bash
curl -fsSL https://raw.githubusercontent.com/jtvvtj/puzel/main/install.sh | bash
```

Instala todo en `~/.puzel` (si te falta Node 24, también lo deja ahí) y agrega el comando `puzel`. No usa `sudo`. Ocupa unos 3 GB. Si prefieres mirar antes de correrlo: [install.sh](install.sh). Otras formas: [docs/instalacion.md](docs/instalacion.md).

«Crear» necesita Windows con WSL o Linux, porque ahí se puede aislar al asistente ([en Ubuntu nuevo hay que permitirlo](docs/instalacion.md#ubuntu-2310-o-más-nuevo-sin-wsl)). En macOS, con este comando funciona lo demás; el programa de Mac sí puede crear, porque trae su propio Linux.

Después:

```bash
puzel doctor     # revisa que esté todo
puzel crear      # abre la página para crear tu primera app
```

<p align="center"><img src="assets/crear.png" alt="La página «Crear»: elige qué quieres hacer" width="85%"></p>

---

## Primeros pasos

```bash
puzel crear                       # una app completa, respondiendo preguntas
puzel                             # abre tu asistente ya conectado a Puzel, en la carpeta actual
puzel reglas --comprobar          # prueba de verdad las reglas de tu app
puzel comparar                    # tu app al lado de las grandes
puzel analizar                    # un proyecto que ya existe: qué tiene y qué le falta
puzel infra                       # dónde publicarla y cuánto cuesta
puzel partir usuario/repo --dir d # usa una app abierta como base, entera
puzel studio                      # la misma página de «crear», con las piezas y las apps ya hechas
puzel update                      # baja la última versión
```

¿Ya usas Claude Code, OpenCode, Cursor, Codex o ChatGPT? Puzel también es un servidor MCP: `puzel agents --out tu-proyecto` deja la configuración lista.

## Qué prueba Puzel

`puzel reglas --comprobar` levanta tu app con datos de prueba y servicios simulados, y hace lo que pasa en la vida real. Entrega las fallas de a pocas, con lo que pasó y lo que se espera, para que un modelo barato las corrija sin perderse:

```
110 de 111 reglas cumplen.
✖ 161. Mensajes que vencen se borran de verdad
  Pasó: el mensaje vencido ya no se muestra, pero su texto sigue guardado en la tabla eventos
  Debe: Los mensajes vencidos no se entregan y una tarea cada 30 segundos los borra de la base.
Corrige y vuelve a comprobar.
```

Incluye 68 de los 70 requisitos básicos de [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/); los otros dos dependen de dónde publiques. La lista completa: [docs/reglas.md](docs/reglas.md).

## Documentación

| Guía | De qué trata |
|---|---|
| [Instalación](docs/instalacion.md) | Formas de instalar, actualizar y desinstalar |
| [El programa de escritorio](docs/escritorio.md) | Instalarlo en Windows, Linux o Mac, la ventana y la terminal |
| [Crear una app](docs/crear.md) | De la idea a tenerla andando, sin programar |
| [Puzel en la terminal](packages/puzel/README.md) | Herramientas, agentes y servidor MCP |
| [Reglas de calidad](docs/reglas.md) | Las 273, por grupo, y cómo se comprueban |
| [Resultados](docs/resultados.md) | Con y sin Puzel, y qué no demuestran |
| [Arquitectura](docs/arquitectura.md) | Cómo está hecho por dentro |
| [Licencias de las piezas](docs/licencias.md) | Qué se puede usar y cómo se dan los créditos |

## Colaborar

Se agradecen piezas, reglas, arreglos y reportes. Empieza por [CONTRIBUTING.md](CONTRIBUTING.md). ¿Encontraste una falla de seguridad? No abras un issue: mira [SECURITY.md](SECURITY.md).

## Licencia

El código de Puzel es [MIT](LICENSE). Cada pieza conserva la licencia de su autor: están en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), y Puzel las anota en el `CREDITS.md` de tu proyecto. React Bits, Animate UI y Aceternity UI no permiten redistribuir su código: aquí solo están sus fichas, y cada persona las descarga de su autor si las quiere.
