# De dónde sale esta carpeta

Copia fija del skill **aws-well-architected-review** (versión 5) de
[aws/agent-toolkit-for-aws](https://github.com/aws/agent-toolkit-for-aws), en `skills/core-skills/`.

- Commit: el de `COMMIT`.
- Licencia: Apache-2.0 (`LICENSE`). Aviso de derechos: `NOTICE`. © Amazon.com, Inc. o sus filiales.
- Puzel no es de AWS ni está respaldado por AWS.

## Qué cambió Puzel

La revisión de Puzel solo lee. Por eso se quitó todo lo que crea o despliega algo:

| Archivo | Cambio |
| --- | --- |
| `references/guardrails.md` | No se incluye |
| `SKILL.md` | Sin la parte de *guardrails* (descripción, resumen, lista de archivos y ofertas del paso 8) y sin la oferta de generar plantillas |
| `references/security-considerations.md` | Sin la última sección (*Guardrails requests*) ni su mención |

Los dos archivos cambiados lo dicen arriba. Los demás están tal cual.

## Qué hace Puzel en vez de la IA

Está en `packages/puzel/src/revision-aws/`. No cambia estos archivos: se lo dice a la IA al pedirle la revisión.

- **Paso 4 (índice):** lo baja y lo lee Puzel de docs.aws.amazon.com. La IA recibe la lista ya hecha.
- **Pasos 5 a 7:** Puzel reparte el trabajo, comprueba lo que la IA escribe y arma el informe. Ella deja solo archivos JSON
  con los campos `findings` y filas (`rows`) equivalentes a `questions` y `ledger` del esquema del skill.
- **Paso 8 (ofertas):** no se hace.
- El servidor MCP de AWS no se usa. Las páginas se leen por https.

## Para actualizarla

Baja el commit nuevo, repite los cambios de la tabla y anota el commit en `COMMIT`.
