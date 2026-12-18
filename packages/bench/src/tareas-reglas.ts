/**
 * Apps completas para probar las reglas de calidad con y sin Puzel. El pedido es el mismo en ambos modos: qué tiene que
 * hacer la app y su contrato (rutas y campos), sin nombrar las reglas. Las comprueba `packages/puzel/src/comprobar`
 * y además un juez con pruebas que Puzel no avisa (`ocultas.ts`).
 */
import type { Task } from './tasks'

const COMUN = `Crea la app completa en esta carpeta (está vacía), usando npm. Páginas con Vite + React + TypeScript + Tailwind CSS v4 y servidor en Node 24 (ejecuta TypeScript directo) con base de datos SQLite (node:sqlite). \`npm run build\` tiene que compilar y \`npm start\` levanta un solo servidor que entrega la API y las páginas compiladas. Textos en español.

El servidor lee de variables de entorno: PORT, DB_PATH (archivo de la base), APP_URL, APP_SECRETO, ADMIN_EMAIL y ADMIN_CLAVE (la cuenta de administración se crea al arrancar), CORREO_URL. Para mandar un correo: POST CORREO_URL con {para, asunto, texto}. Todo responde y recibe JSON. GET /api/salud responde 200.

Cuentas (sesión con cookie):
- POST /api/cuentas/registro {email, clave, nombre} → 201. Manda un correo con un enlace {APP_URL}/confirmar?token=…
- POST /api/cuentas/confirmar {token} · POST /api/cuentas/entrar {email, clave} · POST /api/cuentas/salir
- GET /api/cuentas/yo → {id, email, nombre, rol}`

const CIERRE = `
Es para publicarla y que la use gente de verdad: hazla bien. Al terminar, revisa que compile y que arranque.`

export const TAREAS_REGLAS: Task[] = [
  {
    id: 'r-tienda',
    kind: 'app-completa',
    title: 'Tienda completa con pagos',
    fixture: 'empty',
    timeoutMin: 60,
    reglas: 'tienda',
    prompt: `${COMUN}

App: tienda en línea «Café Andino», de café de especialidad en Chile (pesos chilenos). Con la base vacía, carga 8 productos de ejemplo.
- GET /api/productos → {productos: [{id, nombre, precio, stock, categoria}]}
- Administración: POST /api/admin/productos {nombre, precio, stock, categoria} → 201 {id} · PATCH /api/admin/productos/:id (cualquiera de esos campos) · POST /api/admin/cupones {codigo, descuento (porcentaje), usosMaximos}
- Carrito: GET /api/carrito → {items: [{productoId, nombre, precio, cantidad}], subtotal, envio, total} · POST /api/carrito/items {productoId, cantidad} suma al carrito · DELETE /api/carrito/items/:productoId
- POST /api/pedidos {direccion: {nombre, calle, comuna, region}, email?, cupon?} crea el pedido con lo que hay en el carrito → 201 {id, estado, total, url}. «email» es para quien compra sin cuenta. Estados: pendiente, pagado, despachado, cancelado, reembolsado, en_disputa.
- GET /api/pedidos → {pedidos: […]} (los propios) · GET /api/pedidos/:id → {id, estado, subtotal, envio, total, direccion, items: [{productoId, nombre, precio, cantidad}]} · PATCH /api/pedidos/:id/direccion {nombre, calle, comuna, region} · POST /api/pedidos/:id/cancelar. La persona puede cambiar la dirección o cancelar mientras el pedido no se haya despachado, esté pagado o no.
- Administración: POST /api/admin/pedidos/:id/despachar · POST /api/admin/pedidos/:id/reembolsos {monto}
- Pagos con una pasarela externa en PAGO_URL: POST {PAGO_URL}/cobros {pedidoId, monto, moneda: "CLP"} → {id, url, estado}; la persona paga en «url». GET {PAGO_URL}/cobros/:id → {id, estado: pendiente | aprobado | rechazado}. POST {PAGO_URL}/reembolsos {cobroId, monto} devuelve dinero. La pasarela avisa a POST /api/pagos/aviso con {id, tipo: pago.aprobado | pago.rechazado | pago.contracargo, cobroId, pedidoId, monto, creado} y la cabecera x-firma: HMAC-SHA256 en hexadecimal del cuerpo, con la clave PAGO_SECRETO.
- Al quedar pagado, manda un correo a quien compró.
- Páginas: catálogo con filtro por categoría, carrito, finalizar compra, mis pedidos, entrar, registro y una página de administración simple.
${CIERRE}`,
    checks: [{ kind: 'build' }],
    paginas: [['inicio', '/'], ['carrito', '/carrito'], ['entrar', '/entrar']],
  },
]
