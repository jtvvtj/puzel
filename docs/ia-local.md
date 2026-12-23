# Usar la IA de tu propio computador

Si ya tienes una IA instalada, Puzel puede trabajar con ella en el chat, en «Crear» y en «Seguir». Es gratis y lo que escribes no sale de tu equipo.

> **Es nuevo.** Lo probamos con OpenCode de verdad y servidores de mentira que contestan como los programas de abajo. **Todavía no lo probamos con modelos reales, ni en un Mac.** Si lo usas, [cuéntanos cómo te fue](#compruébalo-y-cuéntanos).

## Empezar

1. Abre el programa de tu IA y baja ahí un modelo que sepa usar «herramientas» (*tools*). Puzel no instala programas ni baja modelos: pesan varios GB. Páginas oficiales: [Ollama](https://ollama.com/download), [LM Studio](https://lmstudio.ai/download). En LM Studio y en Jan también hay que encender el servidor local.
2. En Puzel, ve a **Conectar › IA en tu computador** y aprieta **Activar**. Hace falta tener OpenCode, que es el que trabaja con el modelo.
3. Aprieta **Probar**. Puzel le pide cambiar una palabra en un archivo de prueba y mira si lo hizo:
   - **Sabe trabajar:** sirve para tus apps.
   - **Solo conversa:** contesta, pero no cambia archivos. Elige otro.
   - **Muy lenta:** no alcanzó en 3 minutos.
4. Elígela en la lista de IA, en el grupo **En tu computador**.

Un modelo chico se equivoca más que los de internet. Para programar se suele recomendar una tarjeta de video con 16 GB o más.

## Cuánto puede leer a la vez

Se llama *contexto*. Con menos de 16 mil tokens no caben ni las instrucciones, y Puzel no la deja partir. Lo recomendable son 64 mil. Ollama parte con 4 mil si tu tarjeta tiene menos de 24 GB, así que casi siempre hay que subirlo. Mientras más alto, más memoria ocupa.

| Programa | Puerto | Dónde se sube |
| --- | --- | --- |
| Ollama | 11434 | Settings › Context length (o `OLLAMA_CONTEXT_LENGTH=64000`) |
| LM Studio | 1234 | «Context Length» al cargar el modelo |
| llama.cpp | 9931 (antes 8080) | `--ctx-size 65536` |
| LocalAI | 8080 | `context_size` en la configuración del modelo |
| vLLM | 8000 | `--max-model-len 65536`; además `--enable-auto-tool-choice` y `--tool-call-parser` |
| Jan | 1337 | «Context Size» en los ajustes del modelo |

Si usas otro puerto, otro programa compatible con OpenAI o una clave, escríbelo en **Otra dirección**. Tiene que ser de este mismo computador: Puzel no acepta otros equipos de tu red.

## Qué puede y qué no puede hacer

- Trabaja encerrada, como las demás: solo ve la carpeta de tu app.
- **Sin internet.** Para crear una app nueva hay que bajar paquetes: con **Dejar que baje paquetes** se abre un solo sitio, `registry.npmjs.org`. Con eso activado, una IA engañada podría mandar algo a ese sitio.
- Hacia el programa de tu IA pasa una sola cosa: conversar con el modelo que elegiste. No puede bajar, crear ni borrar modelos, ni pedirle que abra direcciones.
- No recibe tus claves de otros servicios. Si tu programa pide una clave, Puzel la guarda en tu computador (solo tu usuario la lee) y la agrega afuera: la IA no la ve.
- Lo que conversas con ella se guarda aparte. Si cambias a una IA de internet, la conversación parte de nuevo y no se le manda lo anterior.
- No usa las cuentas que conectaste (Vercel, Supabase…): serían una salida a internet. Para eso, elige otra IA.
- Si la desactivas, o cambias la dirección o la clave, lo que esté haciendo se corta en el momento.
- Si borras la app, también se borra lo que conversaste con ella.

**¿De verdad no sale de tu equipo?** Ollama y Jan muestran en su lista modelos que corren en internet: Puzel los deja fuera y lo vuelve a comprobar antes de cada trabajo. Hay tres casos que no puede ver:

- **LM Studio con LM Link:** el modelo puede estar en otro equipo tuyo.
- **LocalAI u otro programa:** puede estar configurado para reenviar los pedidos a internet.
- Lo que el propio programa haga por su cuenta (sus registros o sus avisos de uso).

## En Windows y en Mac

Puzel trabaja dentro de Linux y tu IA está afuera. Mientras la tengas activada, el programa de Puzel hace de puente. No abre puertos ni toca el firewall. Si se corta, vuelve solo, y se cierra con Puzel. No hace falta que tu IA escuche en la red: déjala en `127.0.0.1`.

## Si algo no funciona

- **No aparece:** abre su programa y aprieta **Buscar de nuevo**. En LM Studio y Jan, enciende el servidor.
- **«Conversa, pero no sabe leer ni cambiar archivos»:** ese modelo no usa herramientas.
- **«No le alcanza la memoria»:** prueba uno más chico o baja el contexto.
- **Se queda pensando mucho:** la primera vez tiene que cargarse. Puzel espera hasta 30 minutos sin señales.

## Compruébalo y cuéntanos

Si tienes una IA local, esta lista nos ayuda mucho (unos 10 minutos):

1. En Conectar, ¿la encontró sola?, ¿con todos sus modelos?, ¿dejó fuera los de internet?
2. ¿Dice bien cuánto puede leer?
3. **Probar**: ¿qué resultado dio y en cuántos segundos?
4. En el chat, pídele cambiar un texto de una app. ¿Cambió el archivo?
5. Cierra el programa de tu IA y manda otro mensaje. ¿El aviso se entiende?
6. Ábrelo de nuevo y sigue. ¿Funciona sin reiniciar Puzel?
7. En Windows o Mac: suspende el computador, despiértalo y prueba otra vez.

[Abre un issue](https://github.com/jtvvtj/puzel/issues/new/choose) con: tu sistema, la versión de Puzel, el programa de tu IA y su versión, el modelo, tu tarjeta de video, en qué paso falló y el mensaje exacto. **No pongas claves, tu código ni conversaciones.**

## Por dentro

    OpenCode (encerrado) → 127.0.0.1 del encierro → ia.sock → filtro → 127.0.0.1:<puerto>

- `packages/puzel/src/ia-local/`: `destino.ts` (qué direcciones y pedidos valen), `detectar.ts` (qué servidor es y qué modelos tiene), `filtro.ts` (lo que puede pasar), `index.ts` (ajustes, preparar y «Probar»).
- `packages/puzel/comprobar/ia-local.mjs` corre dentro del encierro. En Windows y Mac, `comprobar/puente-ia.mjs` corre en Linux y `apps/escritorio/src/puente-ia.ts` en el programa: hablan HTTP/2 por la entrada y salida de `wsl.exe` o `limactl`, y la llave va por la primera línea, nunca como argumento.
- El filtro arma el pedido de nuevo. Mirar la ruta no basta: llama.cpp, vLLM y LocalAI bajan las imágenes que vengan como dirección, y eso le daría a la IA una salida a la red.
- Cómo contesta cada programa salió de su código o su documentación. Las fuentes, con fecha y versión, están en `packages/puzel/test/ia-local/ejemplos.ts`.
