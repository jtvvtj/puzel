# Cómo colaborar

Gracias por querer mejorar Puzel. No hace falta programar: avisar de una falla, proponer una regla o corregir una traducción también ayuda. Puedes escribir en español o en inglés (*you can write issues and pull requests in English*).

## Sin programar

- **Algo no funciona, o tienes una idea:** [abre un issue](https://github.com/jtvvtj/puzel/issues/new/choose). Mira antes si alguien ya lo contó.
- **Una falla de seguridad:** no abras un issue. Sigue [SECURITY.md](SECURITY.md).
- **Una traducción que suena mal:** los textos están en `data/idiomas/{es,en,zh}`. Se pueden corregir desde la misma página de GitHub, con el lápiz.

## Preparar el entorno

Necesitas Git, Node 24 o más nuevo y pnpm 10. Todo corre en tu computador: no hay un servidor nuestro. En Windows, trabaja dentro de WSL.

```bash
git clone https://github.com/jtvvtj/puzel && cd puzel    # o tu copia (fork)
corepack enable                                          # deja listo pnpm, en la versión del repo
pnpm install
pnpm registry:build && pnpm puzel build-index            # arma la biblioteca de piezas y su índice
pnpm exec playwright install chromium                    # el navegador que usan algunas pruebas
```

| Para | Comando |
|---|---|
| Ver las páginas en http://localhost:5173 | `pnpm dev` |
| Usar tu copia de Puzel en la terminal | `pnpm puzel help` |
| Abrir «Crear» con el motor | `pnpm puzel crear` |
| Revisar los tipos | `pnpm typecheck` |
| Correr las pruebas | `pnpm test` |
| Solo las de una parte | `pnpm --filter @puzel/puzel test` |

En Ubuntu 23.10 o más nuevo, las pruebas del encierro piden [un permiso del sistema](docs/instalacion.md#ubuntu-2310-o-más-nuevo-sin-wsl). Armar los instaladores se explica en [docs/escritorio.md](docs/escritorio.md#armarlo).

## Dónde está cada cosa

| Quieres cambiar | Carpeta | Guía |
|---|---|---|
| Las páginas que se ven | `apps/studio` | [arquitectura.md](docs/arquitectura.md) |
| El programa de escritorio | `apps/escritorio` | [escritorio.md](docs/escritorio.md) |
| El motor: crear, reglas, ciberseguridad | `packages/puzel` | [README del motor](packages/puzel/README.md) |
| Una conexión de la Tienda | `data/conexiones`, `packages/puzel/src/adaptadores` | [adaptadores.md](docs/adaptadores.md) |
| Una regla de calidad | `data/reglas/reglas.json`, `packages/puzel/src/comprobar` | [reglas.md](docs/reglas.md) |
| Textos y traducciones | `data/idiomas` | [idiomas.md](docs/idiomas.md) |
| Una biblioteca de piezas | `packages/registry/items` | [agregar-libreria.md](docs/agregar-libreria.md) |
| El catálogo de apps | `data/apps` | [catalog.md](docs/catalog.md) |

Para un cambio grande, abre primero un issue y cuéntalo: así no trabajas de más.

## Código de otras personas

Antes de copiar algo, lee el archivo LICENSE de su repo (no basta con lo que diga el README) y mira [docs/licencias.md](docs/licencias.md).

- **Licencia libre (MIT, ISC, Apache, BSD) o que pide crédito:** el código puede estar aquí, con su `LICENSE` original completo.
- **No permite redistribuir:** aquí va solo la ficha. Cada persona baja el código de su autor con `pnpm registry:fetch <librería>`. Nunca subas ese código.
- **De pago o sin licencia:** no se incluye.

Completa bien `source` en cada `item.json` (enlace, repo, autor y licencia): de ahí salen los créditos.

## Piezas

- Dentro de una pieza se importa con `@reg/lib/utils` y `@reg/<librería>/<nombre>/<archivo-sin-extensión>`, nunca con `@/...`.
- Usa solo paquetes que ya estén en `packages/registry/package.json`. Si falta uno, propónlo en un cambio aparte.
- `demo.tsx` exporta `default` y se entiende sola, con textos de ejemplo creíbles.

```bash
pnpm registry:validate                                    # tiene que dar 0 errores
pnpm --filter @puzel/studio smoke -- --lib <librería>     # abre cada pieza y anota si funciona
```

## Proponer el cambio

1. Haz una copia del repo en tu cuenta (**Fork**) y crea una rama.
2. Haz un cambio por tema, con commits pequeños y con [este formato](#mensajes-de-commit). Si arreglas una falla, agrega una prueba que la detecte.
3. Corre `pnpm typecheck && pnpm test`.
4. Abre un pull request contra `main`. Cuenta qué cambia, por qué y cómo lo probaste. Si cambia algo que se ve, agrega una captura.
5. GitHub corre las pruebas de las partes que tocaste. Tiene que quedar en verde el resultado `todo-paso`. Si es tu primera vez, alguien del proyecto tiene que autorizar esa corrida.

### Mensajes de commit

Van en inglés y con este formato, igual que el título del pull request:

```
type(context): description
```

- **type:** `feat` (algo nuevo), `fix` (corrige una falla), `docs`, `style`, `refactor`, `perf`, `test` o `chore`.
- **context:** la parte que cambia, en minúsculas y con guiones: `chat`, `create`, `rules`, `registry`… Si ayuda, con el componente: `fix(canvas/BlockPreview): …`.
- **description:** un verbo en imperativo («add», no «added»), sin mayúscula al comienzo, sin punto final y de hasta 100 caracteres en toda la línea.

```
feat(chat): talk to Codex with permissions, diffs and undo
fix(connect): detect the Codex session
```

El porqué, si hace falta, va en el cuerpo. El formato viene de la [guía de Platanus](https://github.com/platanus/la-guia/blob/HEAD/setup/configuracion_de_proyectos/git.md). Si no te manejas en inglés, escríbelo como puedas y lo ajustamos contigo.

Si usaste IA para escribirlo, está bien: revísalo tú antes y asegúrate de entenderlo.

Nunca subas claves, archivos `.env` ni datos de personas. Lo que aportas queda con la licencia [MIT](LICENSE) del proyecto.

## Trato

Sé amable y concreto: se critican las ideas y el código, no a las personas. Lo demás está en el [código de conducta](CODE_OF_CONDUCT.md).
