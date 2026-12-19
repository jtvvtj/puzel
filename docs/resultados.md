# Resultados

Diciembre de 2026. 14 apps completas, dos modelos baratos (hy4-flash y muse-ember 1.1, con OpenCode), el mismo pedido con y sin Puzel. Un juez abre cada app y prueba regla por regla.

| | hy4 sin | hy4 con | muse sin | muse con |
|---|---|---|---|---|
| Reglas que cumplen todas las apps donde aplican (de 273) | 113 | **273** | 129 | **273** |
| Pruebas que nadie le avisó al modelo | 94/100 | 89/90 | 93/100 | 90/90 |
| Tokens, 14 apps | 57,9 M | 87,9 M | 41,0 M | 103,4 M |
| Costo, 14 apps | US$0,53 | US$0,64 | US$0,49 | US$0,69 |
| Minutos, 14 apps | 201 | 214 | 89 | 196 |

## Qué no demuestran

- **La ventaja se mide en reglas que Puzel conoce.** El modelo recibe, mientras trabaja, casi las mismas pruebas que usa el juez. En las pruebas no avisadas la diferencia es chica.
- **No ahorra tokens en apps completas:** gasta más, porque hace más.
- **Es una corrida final por app y modelo,** no un promedio. Varias se repitieron después de corregir Puzel, así que la mejora también viene de haber visto esas fallas.
- Sin Puzel, parte de lo no cumplido es «no se pudo probar» (la app no respondió como decía el pedido), no una falla vista.
- Pagos, correos, mapas e IA externos fueron simulados.
- Con Puzel, la tienda de hy4 devolvía dinero de un pedido sin pagar (una prueba no avisada). Después de esa medición se sumó a la regla 46; la tabla no se volvió a medir con ella.

Para repetirlo: [packages/bench](../packages/bench/README.md).
