# El programa para Windows

Una sola ventana con tu app funcionando, su código, las páginas de Puzel y la terminal. Es Puzel de siempre: en el navegador funciona igual, sin terminal.

## La terminal

- Está siempre lista: hay una abierta de antemano en la carpeta de tu app.
- Flota al medio. La arrastras, le cambias el tamaño, la escondes o la sacas a su propia ventana. Lo que corre no se corta.
- Abre Claude Code, OpenCode, Codex, una terminal vacía de Linux o PowerShell, en pestañas.
- **Ctrl + ñ** la muestra y la esconde. Se cambia en Ajustes.

**Qué puede ver cada una.** Claude Code y OpenCode abren viendo solo la carpeta de tu app; se puede apagar al elegir qué abrir. Codex y la terminal vacía ven todo tu computador, como cualquier terminal.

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
| Archivos | Ver y cambiar a mano. Guarda una versión antes y revisa después que la app siga armando |
| Íconos y letras | Se ven puestos en tu app al instante, sin IA |
| Probar un cambio | Lo hace en una copia. Comparas el antes y el después, y decides |
| Versiones | Volver a cualquier momento, sin perder pedidos ni cuentas |
| Mi computador | Qué falta instalar. «Arreglarlo» deja el comando escrito en la terminal, y tú lo envías |

## Cerrar la ventana

Si algo está trabajando, Puzel pregunta. Puedes detenerlo, o dejarlo seguir con la ventana cerrada: queda un ícono junto al reloj y te avisa al terminar.

## Seguridad

- Solo la ventana de Puzel puede usar la terminal. Las piezas de otros autores se muestran desde otra dirección interna, y tu app desde la suya: ninguna la alcanza.
- Los enlaces se abren en tu navegador, nunca dentro de Puzel.
- Lo que se muestra adentro sale a internet solo por https y no llega a otros aparatos de tu red.

## Armarlo

Desde una copia del repo, en WSL, con Node 24, pnpm y [NSIS](https://nsis.sourceforge.io):

```bash
pnpm install
pnpm registry:build && pnpm puzel build-index
pnpm --filter @tgh/studio build
pnpm --filter @tgh/escritorio instalador
```

Deja `Puzel-Instalador.exe` en `apps/escritorio/dist`. Se instala solo para tu usuario, sin administrador. Como no está firmado, Windows muestra un aviso de «editor desconocido». Si no tienes WSL, la primera vez ofrece prepararlo, y eso sí pide permiso de administrador.

Al desinstalar, tus apps se quedan en la carpeta `Puzel`.
