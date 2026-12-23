# Crear una app sin programar

Le cuentas a Puzel qué necesitas y te arma la app completa: la prueba, te muestra qué le falta y te deja cambiarla conversando. Junta piezas ya hechas por otras personas (cuentas, pagos, correos, páginas) y la IA que elijas escribe solo lo que falta.

## Para quién es

- **Para quien tiene una idea y no sabe programar:** una tienda, reservas para su negocio, un blog, una app para su club. Puzel habla simple y explica cada paso.
- **Para quien está aprendiendo:** ves cómo está hecha una app de verdad, pieza por pieza, y en «Apps ya hechas» hay programas de base terminados (bases de datos, Git, emuladores) para mirar por dentro.
- **Para quien ya programa:** te ahorra lo repetitivo (cuentas, pagos, correos, pruebas) y te avisa lo que se suele descubrir tarde. Puzel también es un [servidor MCP](../packages/puzel/README.md) para tu asistente de siempre.

Lo que **no** es: no reemplaza una revisión profesional antes de manejar pagos o datos delicados de verdad, y no publica nada sin que tú lo pidas.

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

## Empezar

En el programa de escritorio, elige **Crear una app** al abrirlo. Desde la terminal:

```bash
puzel crear
```

Se abre una página en tu navegador. Hay dos formas de empezar. También puedes abrir una carpeta de tu computador tal como está y trabajar en ella con la misma ventana.

## Desde cero

1. **Elige qué quieres hacer.** Una tienda, reservas, cursos, una página para tu negocio…
2. **Cuéntalo.** Cómo se llama, qué ofreces y cómo quieres que se vea.
3. **Elige la IA que la construye.** Sirven Claude Code, OpenCode y Codex: aparecen las que tienes instaladas; primero, las gratis. Codex usa tu cuenta de ChatGPT. Si es la gratis, su cupo es limitado y una app entera puede gastarlo.
4. **Espera.** Entre 5 y 20 minutos. Puedes cerrar la página: sigue mientras el computador y Puzel estén encendidos.

Si el trabajo es largo y tienes dos IA, prende **«Trabajar con dos IA»**: cuando a una se le acaba el cupo, sigue la otra. Más en [dos-ia.md](dos-ia.md).

## Desde una app ya hecha

En **Apps ya hechas** hay **12.433 apps** de código abierto revisadas (actividad, licencia y fallas de seguridad conocidas), con una foto de cómo se ven cuando la hay. Antes de gastar en IA, Puzel te muestra cómo quedó la copia, qué le falta y cuánto costaría arreglarla. «Usar esta como base» la copia **entera**:

- Puzel no le quita nada. Anota cada página y cada botón, y al terminar revisa que sigan ahí.
- Le pone por debajo las cuentas, los pagos y los datos de Puzel, ya probados, y la pasa al español.
- Las fotos que no vienen con la app quedan como dibujos, hasta que pongas las tuyas.
- El nombre de quien la hizo queda en los créditos.

También se conservan los artículos guardados en archivos (MDX con velite), las páginas en varios idiomas y las ventanas que se abren encima de otra página.

Por ahora sirven las hechas con Next.js (carpeta `app`) y permiso libre. Si una no se puede usar, te lo dice al empezar. Una app grande usa más IA que una normal.

## Mientras trabaja

Ves en qué va y cuánto ha usado. Si gasta más de lo esperado te dice por qué, y si llega al tope se detiene, guarda lo hecho y te pregunta si sigue.

Al terminar, Puzel no le cree a la IA: compila la app, prueba sus reglas y abre cada página en celular, tablet y computador. Si algo falta, lo dice.

## Cambiarla conversando

En **Mi app** escribe como a una persona: «que los precios se vean más grandes», «saca los favoritos». También puedes preguntar, y responde sin cambiar nada.

Antes de cada cambio se guarda una versión. Ves el antes y el después, y eliges «Me gusta» o «Dejarla como estaba». Volver atrás no borra pedidos ni cuentas.

En el [programa de escritorio](escritorio.md) también puedes probar un cambio en una copia: tu app no se toca hasta que digas que sí.

## Probarla

Puzel la abre con **pagos y correos de mentira**: los correos que mandaría se leen ahí mismo. Compra, reserva, crea cuentas: nada es real.

## Guardarla y publicarla

**Guardar copia** la sube a tu cuenta de GitHub, privada, sin tus claves ni los datos de tu gente. Te muestra en qué cuenta y te pide confirmar.

**Publicar** explica dónde puede vivir, cuánto cuesta y los pasos. Puzel no crea cuentas, no paga y no publica por ti. Antes de abrirla al público conecta los servicios de verdad (correo, pagos) y pide una revisión si vas a manejar dinero o datos delicados.

Tus apps son carpetas normales en `~/Puzel`. Cualquier persona que programe puede seguirlas sin Puzel.
