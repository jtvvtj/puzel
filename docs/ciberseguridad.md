# Ciberseguridad y Mis reglas

Cómo revisa Puzel tu app antes de publicarla.

## Ciberseguridad

1. **Reglas.** Puzel comprueba las reglas de seguridad que le tocan a tu tipo de app (una tienda, un chat, un juego…) y dice cuáles tiene que mirar una persona.
2. **Prueba en una copia.** Si tú lo autorizas, un grupo de agentes de IA busca por dónde entrar a una copia de tu app, en tu computador y con datos inventados. Usa OpenCode: lo que los agentes ven de la copia viaja al modelo de IA que elijas. Tú pones el tiempo y el gasto máximos, y puedes pararlo.
3. **Informe, arreglo y repetición.** Ves qué falló, con su evidencia. Eliges qué arreglar y Puzel repite la prueba para comprobarlo. Si una no se puede repetir sola, te lo dice.

También puede mirar tu sitio ya publicado, solo desde afuera y sin cambiar nada. Antes tienes que demostrar que el dominio es tuyo.

### Lo que no hace

Que no encuentre nada no significa que no haya fallas. No prueba ataques para saturar el sitio, engaños a personas ni los servidores de tu proveedor. Si tu app maneja dinero o datos delicados, pide además la revisión de una persona experta.

Cómo se encierra a los agentes y qué no cubre ese encierro: [SECURITY.md](../SECURITY.md).

## Revisar con las reglas de AWS

Si tu app usa AWS, en **Arquitectura** aparece el botón **Revisar con las reglas de AWS**. Una IA lee el código y la infraestructura de tu app y los compara con la guía [Well-Architected](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) de AWS, con el método que AWS publica para asistentes de IA.

- **Rápida:** lo principal de todos los temas. La IA juzga con las preguntas de la guía, sin leer cada página.
- **Un tema:** a fondo en uno, por ejemplo seguridad. Lee la página de cada buena práctica.
- **Completa:** todos los temas a fondo.

Antes de partir ves el costo aproximado y pones el máximo de gasto y de tiempo. Al llegar a uno, se detiene y te muestra lo que alcanzó a ver, dicho como revisión a medias. El gasto puede pasarse un poco, porque el modelo lo informa después de cada paso.

El resultado va por orden: hacer primero, planificar y puede esperar. Cada punto dice qué pasa, por qué importa y en qué archivo está, con un enlace a la página de AWS. **Pedirle a la IA que lo arregle** deja el mensaje escrito en el chat; tú decides si lo envías.

En una app de ejemplo de 5 archivos, con `hy4-flash`, la rápida tardó 3 minutos y costó cerca de US$ 0,01. Los costos de un tema y de la completa son cálculos, todavía sin medir.

### Qué ve y qué no

- Trabaja encerrada, con OpenCode, sobre una copia de solo lectura. No cambia tu app, no publica nada y no entra a tu cuenta de AWS.
- No recibe los archivos `.env`, y Puzel tapa las claves que reconoce en el código. Alguna con un nombre raro puede pasar. Lo que lee viaja al modelo que elijas.
- Solo sale a internet hacia el modelo y, si revisa a fondo, a docs.aws.amazon.com.
- Puzel comprueba que las prácticas, los archivos y los renglones que nombra existan. Lo que no calza se descarta. No comprueba que tenga razón.
- Es una revisión hecha por una IA: no es una certificación ni la hizo AWS. Lo configurado a mano en la consola de AWS no se ve en el código, y ahí dice «No se puede saber».
- Se guarda en tu computador, fuera de la carpeta de la app.

## Mis reglas

Escribes con tus palabras lo que tu app debe cumplir siempre, y eliges dónde vale: en una app, en todas las de su tipo o siempre. La IA la tiene en cuenta cada vez que crea o cambia tu app.

Para comprobarla, la IA propone una prueba y tú la apruebas. Si una regla no se puede comprobar sola, Puzel lo dice y la revisas tú. Están en **Revisar › Mis reglas**, y en la terminal con `puzel reglas mias`.

Las 273 reglas que Puzel ya trae están en [reglas.md](reglas.md).
