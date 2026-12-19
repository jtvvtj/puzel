# Seguridad

## Qué datos se aceptan
Todo se valida en el servidor, con `validar(c, z.strictObject({…}))`: se aceptan solo los campos esperados, con su tipo, largo y rango. Lo demás se rechaza con 400. Las páginas también validan, pero solo para ayudar a la persona.
- Correo: formato válido, hasta 200 caracteres. Clave: entre 8 y 200 caracteres, sin exigir símbolos, y que no esté entre las 3.000 más usadas.
- Cuerpo: hasta 256 KB, salvo las rutas que reciben archivos.

## Cómo se frenan los ataques a las claves
- Tras 5 intentos fallidos en una cuenta, la espera crece (5 s, 10 s, 20 s… hasta 1 hora). No se bloquea la cuenta para siempre: la persona puede recuperarla por correo.
- Además hay un límite por dirección de internet y por código enviado.
- La administración entra con un segundo paso: un código por correo.

## Quién puede ver y hacer qué (permisos)
Se decide siempre en el servidor. Completa esta tabla si agregas roles.

| Quién | Puede |
| --- | --- |
| Visitante | Ver lo público, crear una cuenta |
| Persona con cuenta | Ver y cambiar solo lo suyo |
| Administración | Las rutas `/api/admin`, y cada cambio queda en la bitácora |

## Plazos para corregir librerías (dependencias)
La revisión automática avisa cada semana de las fallas conocidas.

| Gravedad | Plazo |
| --- | --- |
| Crítica | 2 días |
| Alta | 7 días |
| Media | 30 días |
| Baja, o actualización normal | 90 días |

## Si encuentras una falla
Escribe a la cuenta de administración. No la publiques antes de que esté corregida.
