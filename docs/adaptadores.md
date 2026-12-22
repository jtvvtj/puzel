# Adaptadores de la Tienda de conexiones

Un **adaptador** es lo que hace que una conexión de la Tienda (`data/conexiones/conexiones.yml`) tenga el botón
**«Agregar a tu app»**. Al tocarlo, Puzel:

1. copia el módulo del adaptador a la app abierta: `servidor/conexiones/<archivo>` si la app tiene `servidor/` (las de
   Puzel), o `conexiones/<archivo>` en cualquier otra carpeta;
2. anota sus claves **sin valor** y con su explicación en `.env.ejemplo` (si la app ya lo usa) o `.env.example`, entre las
   marcas `# --- puzel:<id> ---` y `# --- fin puzel:<id> ---` (si se agrega otra vez, se reemplaza el bloque);
3. deja un pendiente en **Terminar → Lo obligatorio**: «Conectar tu cuenta de <nombre>», hasta que las claves
   obligatorias estén puestas en `.env`. Puzel nunca escribe `.env` ni claves de verdad.

Código: `packages/puzel/src/adaptadores/index.ts` (formato, descubrimiento, agregar, pendientes). Los adaptadores **se
descubren solos**: agregar uno es crear su carpeta; no hay un índice que editar.

## Archivos de un adaptador

```
packages/puzel/src/adaptadores/<id>/      <id> = el id de la conexión en conexiones.yml (y estado: activo)
  adaptador.json     qué se copia, cómo se llama en la app, qué claves pide
  modulo.ts          el código que va al servidor de la app de la persona
  falso.ts           servidor de mentira para probar sin cuenta (sobre comprobar/arnes.ts)
  prueba.test.ts     prueba del módulo contra su servidor de mentira
data/idiomas/{es,en,zh}/adaptador-<id>.json   sus textos, en los tres idiomas
```

Referencias completas para copiar: `correo-resend` (el más simple), `transbank-webpay` (pagos con ida y vuelta, claves
de prueba públicas) y `openrouter` (IA, con límites y modelos gratis).

### adaptador.json

```json
{
  "id": "correo-resend",
  "modulo": "modulo.ts",
  "archivo": "resend.ts",
  "claves": [
    { "nombre": "RESEND_API_KEY", "obligatoria": true, "secreta": true, "explica": "adaptador.correo_resend.clave.api_key" },
    { "nombre": "CORREO_DESDE", "obligatoria": true, "secreta": false, "explica": "adaptador.correo_resend.clave.desde" }
  ],
  "uso": "adaptador.correo_resend.uso"
}
```

- `archivo`: nombre corto en minúsculas con guiones, `.ts` (`webpay.ts`, `mercado-pago.ts`).
- `claves[].nombre`: variable de entorno en MAYÚSCULAS. Si la app de Puzel ya usa un nombre para lo mismo, usa ese
  (Resend: `RESEND_API_KEY` y `CORREO_DESDE`; Mercado Pago: `MP_ACCESS_TOKEN`).
- `obligatoria: true` = sin ella no funciona con la cuenta real; «Terminar» la pide. Las opcionales salen marcadas
  «(Opcional.)» en `.env.example`.
- `grupos` (opcional) = «una de estas formas», para servicios que se conectan de varias maneras. Cada grupo es una forma
  completa; basta con que estén puestas todas las claves de **una** forma (además de las `obligatoria: true`). Las claves
  de los grupos van con `obligatoria: false`, existen en `claves`, no se repiten y hay al menos dos formas. En
  `.env.example` salen marcadas «(Forma 1 de 2.)»; en la Tienda, «Forma 1»; y «Terminar» (`conexionesAgregadas` →
  `clavesQueFaltan`) solo pide lo que falta de la forma más avanzada si ninguna está completa. Ejemplo (Gmail):

  ```json
  "grupos": [
    ["GMAIL_CLIENTE_ID", "GMAIL_CLIENTE_SECRETO", "GMAIL_TOKEN_REFRESCO"],
    ["GMAIL_CUENTA_SERVICIO_CORREO", "GMAIL_CUENTA_SERVICIO_LLAVE"]
  ]
  ```
- `secreta: true` = clave, token o firma: nunca se muestra en la pantalla ni se escribe con valor.
- `explica` y `uso`: **claves de texto**, no texto. Formato `adaptador.<id con _ en vez de ->.<qué>`.
  `explica` dice qué es y **dónde se saca** («Se crea en resend.com, en API Keys»). `uso` dice qué función llamar.

### modulo.ts (lo que se copia a la app)

Reglas (la prueba común `packages/puzel/test/adaptadores.test.ts` revisa varias):

- **Sin dependencias**: solo `fetch`, `AbortSignal`, `URLSearchParams` y módulos `node:*` (`node:crypto`). Nada de npm.
- **TypeScript que Node corre directo** (sin compilar): nada de `enum`, `namespace` ni `constructor(private x)`.
- Lee las claves de `process.env`, pero cada función acepta `env` como último parámetro (para las pruebas).
- Comentario de arriba: qué es, enlace a la documentación oficial, ejemplo de uso de 2–3 líneas, qué claves pide, y el
  límite gratis con la fecha en que se revisó.
- Errores **en español simple** que digan qué hacer («falta RESEND_API_KEY en .env (se saca en resend.com, API Keys)»).
  El 429 (límite) con su explicación. Nunca poner la clave en el mensaje de error.
- `fetch` siempre con `signal: AbortSignal.timeout(15_000)`.
- Validar lo que entra (montos enteros, largos máximos, correos) antes de llamar al servicio.
- Dirección del servicio fija. Para probar se permite cambiarla con `<SERVICIO>_URL`, **solo** si es
  `http://127.0.0.1:<puerto>` o `http://localhost:<puerto>` (así una variable mal puesta no manda la clave a otro lado).
  En pagos, además, nunca en producción.
- **Nada de claves reales**. Solo se permiten claves de prueba **publicadas por el proveedor en su documentación** (como
  las de integración de Transbank), con el enlace de dónde salen.
- Si el servicio tiene modo de prueba y modo real, el modo real se elige con una variable explícita
  (`WEBPAY_AMBIENTE=produccion`), nunca por defecto.
- **Todo adaptador que cobra devuelve `clave` estable del pago confirmado y su ejemplo usa
  `r.pagado && primeraVez(r.clave)`** (o `r.aprobado`). La `clave` va en el resultado de la consulta o confirmación del
  pago (`<servicio>:<id del pago u orden>`) y sale de lo que respondió la API o de datos firmados, nunca de cabeceras
  sin firma ni de un aviso sin firma. Así una app que confirma por dos caminos (la vuelta del navegador y el aviso) o
  recibe avisos repetidos o inventados entrega una sola vez. Primero `pagado`, después `primeraVez`: una consulta antes
  de pagar no gasta la clave. El módulo exporta `primeraVez(clave)`, y su prueba confirma por la vuelta y luego por el
  aviso del mismo pago (la segunda vez `primeraVez(r.clave)` es `false`). La prueba común lo revisa en los de categoría
  `pagos`.

### falso.ts (servidor de mentira)

Exporta `montarFalso(s: Servicios)` y devuelve al menos `{ env }`: las variables para que el módulo hable con el falso.

```ts
import type { Servicios } from '../../comprobar/arnes'
export function montarFalso(s: Servicios) {
  s.extra['POST /emails'] = (cuerpo, ruta) => ({ id: '…' })   // «MÉTODO /ruta» (también calza /ruta/…)
  return { env: { RESEND_API_KEY: CLAVE_FALSA, RESEND_URL: s.url } }
}
```

- Usa `Servicios` de `packages/puzel/src/comprobar/arnes.ts`: un servidor en 127.0.0.1 que anota cada llamada en
  `s.llamadas` (con cabeceras) y puede fallar a propósito con `s.modo[<primer tramo de la ruta>] = 'falla' | 'lento' |
  'cuelga' | 'basura'`. Los correos de mentira van a `s.correos`.
- Las respuestas de `extra` salen siempre con estado 200: para imitar un error, devuelve el cuerpo de error del servicio
  real (p. ej. `{ error_message: '…' }`) y que el módulo lo reconozca.
- Revisa la clave de la cabecera mirando `s.llamadas.at(-1)?.h` y responde el error real si no calza.
- Imita la forma real de las respuestas (mismos nombres de campos), copiada de la documentación oficial.
- Para IA con formato OpenAI, Anthropic u Ollama también está `IaFalsa` en `perfiles/falsos/ia.ts`.

### prueba.test.ts

Contra el falso, sin red ni cuentas: el camino feliz, que la clave va en la cabecera, un error del servicio, una
validación de entrada, y lo propio del servicio (idempotencia, firma de avisos, límite 429…). Mira las tres de referencia.

### Textos (data/idiomas/{es,en,zh}/adaptador-<id>.json)

Un archivo **propio** por adaptador (así varios agentes trabajan a la vez sin pisarse), con las mismas claves en los tres
idiomas, ordenadas. Español simple para alguien que no programa; inglés con «you»; chino simplificado con 你. Las marcas,
nombres de variables y de funciones no se traducen. Ver `docs/idiomas.md`.

## Paso a paso para hacer uno nuevo

1. Lee la conexión en `data/conexiones/conexiones.yml` (`docs`, `requisitos`, `pruebas`) y su documentación oficial.
   Si no hay API pública o pide acuerdo comercial sin ambiente de prueba, **no hagas adaptador**: dilo en tu informe.
2. Copia la carpeta de la referencia más parecida a `packages/puzel/src/adaptadores/<id>/`.
3. Escribe `modulo.ts` con 2–4 funciones con nombres en español (`crearPago`, `confirmarPago`, `enviarMensaje`…).
4. Escribe `falso.ts` imitando las respuestas reales y `prueba.test.ts`.
5. Escribe `adaptador.json` y los textos en `data/idiomas/{es,en,zh}/adaptador-<id>.json`.
6. Corre, desde `packages/puzel`:
   `npx vitest run --maxWorkers=2 test/adaptadores.test.ts src/adaptadores/<id>` y `pnpm typecheck`.
7. No toques `index.ts`, otros adaptadores, ni `conexiones.yml` (si un dato está mal ahí, dilo en el informe).

## Lo que ve la persona

En la Tienda (`/conexiones`), las conexiones con adaptador muestran «Agregar a tu app»; las demás, «Ver la guía» (la
documentación oficial). El detalle muestra las claves que se van a anotar con su explicación, y el aviso de que las
claves de verdad van solo en `.env`.
