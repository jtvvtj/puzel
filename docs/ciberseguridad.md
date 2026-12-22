# Ciberseguridad y Mis reglas

Las dos secciones con que Puzel revisa tu app antes de publicarla. Llegaron en la versión 0.7.0.

## Ciberseguridad

1. **Reglas.** Puzel comprueba las reglas de seguridad que le tocan a tu tipo de app (una tienda, un chat, un juego…) y dice cuáles tiene que mirar una persona.
2. **Prueba en una copia.** Si tú lo autorizas, un grupo de agentes de IA busca por dónde entrar a una copia de tu app, en tu computador y con datos inventados. Usa OpenCode: lo que los agentes ven de la copia viaja al modelo de IA que elijas. Tú pones el tiempo y el gasto máximos, y puedes pararlo.
3. **Informe, arreglo y repetición.** Ves qué falló, con su evidencia. Eliges qué arreglar y Puzel repite la prueba para comprobarlo. Si una no se puede repetir sola, te lo dice.

También puede mirar tu sitio ya publicado, solo desde afuera y sin cambiar nada. Antes tienes que demostrar que el dominio es tuyo.

### Lo que no hace

Que no encuentre nada no significa que no haya fallas. No prueba ataques para saturar el sitio, engaños a personas ni los servidores de tu proveedor. Si tu app maneja dinero o datos delicados, pide además la revisión de una persona experta.

Cómo se encierra a los agentes y qué no cubre ese encierro: [SECURITY.md](../SECURITY.md).

## Mis reglas

Escribes con tus palabras lo que tu app debe cumplir siempre, y eliges dónde vale: en una app, en todas las de su tipo o siempre. La IA la tiene en cuenta cada vez que crea o cambia tu app.

Para comprobarla, la IA propone una prueba y tú la apruebas. Si una regla no se puede comprobar sola, Puzel lo dice y la revisas tú. Están en **Revisar › Mis reglas**, y en la terminal con `puzel reglas mias`.

Las 273 reglas que Puzel ya trae están en [reglas.md](reglas.md).
