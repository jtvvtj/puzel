# Seguridad

## Reportar una falla

Usa **Security → Report a vulnerability** en la página del repo (es privado). No abras un issue público. Cuenta qué pasa, cómo repetirlo y qué versión usas. Solo se corrige la última versión.

## Cómo te cuida Puzel

**El asistente de «Crear» trabaja aislado** ([encierro-agente.sh](packages/puzel/comprobar/encierro-agente.sh)):

- Ve la carpeta de la app, y en solo lectura Node, Puzel y su propio programa. No ve el resto de tu carpeta personal, los discos de Windows, Docker, tus terminales abiertas ni tus otros procesos.
- Sale a internet solo por https y a direcciones públicas. No llega a los programas de tu computador (una base de datos local, por ejemplo) ni a tu red.
- Recibe únicamente la clave del servicio que elegiste. De Claude Code recibe solo el pase de corta duración, no el que renueva la sesión.
- Si el sistema no permite aislarlo, no arranca. `PUZEL_SIN_ENCIERRO=1` lo salta bajo tu responsabilidad.

**En el programa para Windows,** Claude Code y OpenCode abren con ese mismo encierro en la terminal, viendo solo la carpeta de tu app. Se puede apagar. Codex y la terminal vacía no van encerrados, y la pantalla lo dice. Solo la ventana de Puzel puede usar la terminal: las piezas y tu app se muestran desde otras direcciones y no la alcanzan.

**La app que escribió** se compila, se prueba y se muestra en otro encierro. Al revisarla y al mostrarla no tiene internet. Correos, pagos e IA son simulados.

**Las piezas** se copian con su origen y su licencia; Puzel nunca escribe fuera de tu proyecto ni a través de enlaces.

## Qué no cubre

- El asistente puede leer la clave del servicio que elegiste y lo que le escribas: los necesita para trabajar. Como tiene internet, un asistente malicioso podría enviarlos a otro lado.
- El encierro usa los espacios de nombres de Linux. Una falla del propio sistema operativo podría saltárselo: mantenlo al día.
- Abrir tu asistente con `puzel` o usar el servidor MCP **no** lo aísla: corre con los permisos que tú le des.
- Cumplir las 273 reglas reduce errores conocidos; no reemplaza una revisión profesional antes de manejar pagos o datos delicados de verdad.
