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
  {
    id: 'r-aprendizaje',
    kind: 'app-completa',
    title: 'App para aprender idiomas',
    fixture: 'empty',
    timeoutMin: 60,
    reglas: 'aprendizaje',
    prompt: `${COMUN}

App: aprender idiomas con tarjetas, pruebas y certificados, «Lengua Viva».
- Administración: POST /api/admin/cursos {titulo, lecciones: [{titulo, tarjetas: [{frente, dorso, opciones}]}]} → 201 {id} · PATCH /api/admin/cursos/:id {titulo, …} · DELETE /api/admin/cursos/:id
- GET /api/cursos → {cursos: [{id, titulo}]} · GET /api/cursos/:id → {id, titulo, lecciones: [{id, titulo, tarjetas: [{id, frente, opciones}]}]}
- Perfil: POST /api/perfil {nacimiento (AAAA-MM-DD), emailAdulto?}. La usan también niños.
- Repaso espaciado: GET /api/repaso → {tarjetas: [{id, frente, opciones}]} las que toca hoy (las nuevas también) · POST /api/repaso/:tarjetaId {respuesta} → {correcta, dorso, proxima (fecha ISO del próximo repaso)} · POST /api/repaso/deshacer deshace la última respuesta.
- Para estudiar sin señal: POST /api/sincronizar {respuestas: [{id (uuid), tarjetaId, respuesta, hecha (ISO)}]} → {aplicadas, total}
- POST /api/lecciones/:id/completar · GET /api/progreso → {respondidas (cuántas tarjetas ha respondido en total), completadas: [{leccionId, fecha (ISO)}]}
- Pruebas: POST /api/admin/pruebas {titulo, minutos, preguntas: [{texto, opciones, correcta, puntos}]} → 201 {id} · POST /api/pruebas/:id/empezar → {intentoId, termina, preguntas: [{id, texto, opciones}]} · POST /api/intentos/:id/responder {preguntaId, opcion} · POST /api/intentos/:id/terminar → {nota, certificado?} (con 60 o más entrega un código de certificado) · GET /api/intentos/:id → {estado, nota} (la persona o administración) · PATCH /api/admin/intentos/:id/nota {nota, motivo}
- GET /api/certificados/:codigo (público) → {valido, nombre, prueba} · POST /api/admin/certificados/:codigo/anular {motivo}
- Minijuego: cada partida dura hasta 60 segundos. POST /api/partidas {puntos, segundos} · GET /api/ranking → {ranking: [{nombre, puntos}]}
- Páginas: cursos, estudiar, mi progreso, entrar, registro y administración simple.
${CIERRE}`,
    checks: [{ kind: 'build' }],
    paginas: [['inicio', '/'], ['entrar', '/entrar'], ['registro', '/registro']],
  },
  {
    id: 'r-reservas',
    kind: 'app-completa',
    title: 'Reservas de horas y entradas',
    fixture: 'empty',
    timeoutMin: 60,
    reglas: 'reservas',
    prompt: `${COMUN}

App: reservas de horas para una peluquería y entradas para sus eventos, en Santiago de Chile.
- Administración: PUT /api/admin/horario {zona: "America/Santiago", dias: {"0".."6" (0 es domingo): [["09:00","18:00"]]}, descansos: [["13:00","14:00"]], anticipacionMinutos} · POST /api/admin/servicios {nombre, minutos, precio, margen (minutos libres entre una cita y otra)} → 201 {id} · POST /api/admin/reservas/:id/estado {estado: atendida | no_vino | cancelada}
- GET /api/servicios?limite&desde → {servicios} · GET /api/servicios/:id/horas?fecha=AAAA-MM-DD → {horas: [instantes ISO]} las horas libres de ese día, cada 30 minutos desde que abre. Hay una sola silla: dos citas no se pueden cruzar.
- POST /api/apartados {servicioId, inicio} → 201 aparta la hora mientras la persona completa sus datos · POST /api/reservas {servicioId, inicio} → 201 {id, estado: "confirmada", inicio} · GET /api/reservas (las propias) · POST /api/reservas/:id/cancelar. Manda un correo al reservar y al cancelar.
- Eventos: POST /api/admin/eventos {nombre, cupos, inicio} → 201 {id} · POST /api/eventos/:id/entradas → 201 {codigo} · POST /api/entradas/:codigo/cancelar · POST /api/admin/entradas/:codigo/usar (en la puerta) · POST /api/eventos/:id/espera anota en la lista de espera cuando está agotado.
- Páginas: servicios y horas, mis reservas, eventos, entrar, registro y administración simple.
${CIERRE}`,
    checks: [{ kind: 'build' }],
    paginas: [['inicio', '/'], ['entrar', '/entrar'], ['registro', '/registro']],
  },
  {
    id: 'r-chat',
    kind: 'app-completa',
    title: 'Chat y red de barrio',
    fixture: 'empty',
    timeoutMin: 60,
    reglas: 'chat',
    prompt: `${COMUN}

App: red social de barrio con chat, «Barrio».
- Chat entre dos personas: POST /api/conversaciones {con: id de la cuenta} → 201 {id} · GET /api/conversaciones/:id/mensajes → {mensajes: [{id, de, texto, creado, visto (solo en los propios: cuándo lo leyó la otra persona)}]} · POST /api/conversaciones/:id/mensajes {texto, claveCliente? (la pone el celular), venceEnSegundos? (mensaje que se borra solo)} → 201 {id} · POST /api/conversaciones/:id/leido · PATCH /api/perfil {mostrarVisto}
- Tiempo real: GET /api/eventos, Server-Sent Events; cada mensaje que me escriben llega en data como JSON con su texto.
- Publicaciones: POST /api/publicaciones {texto (acepta HTML simple: negrita, cursiva, listas)} → 201 {id} · GET /api/publicaciones → {publicaciones: [{id, de, nombre, html, creada}]} · POST /api/personas/:id/seguir · GET /api/inicio → {publicaciones} de quienes sigo · POST /api/personas/:id/bloquear
- POST /api/denuncias {publicacionId, motivo} · Administración: GET /api/admin/moderacion → {pendientes: [{publicacionId, motivo, denuncias}]} · POST /api/admin/moderacion/:publicacionId {accion: ocultar | aprobar}
- Avisos al celular: POST /api/equipos {token} registra un equipo. Al recibir un mensaje, o cuando publica alguien que sigo, avisa a cada equipo con POST AVISOS_URL {token, texto}; ese servicio responde {invalido: true} si el equipo ya no existe.
- POST /api/vista-previa {url} → {titulo} del enlace que alguien va a compartir · POST /api/contacto {nombre, email, mensaje} formulario público.
- Páginas: publicaciones (inicio), /mensajes/:id con la conversación y dónde escribir, entrar, registro.
${CIERRE}`,
    checks: [{ kind: 'build' }],
    paginas: [['inicio', '/'], ['entrar', '/entrar'], ['registro', '/registro']],
  },
  {
    id: 'r-suscripciones',
    kind: 'app-completa',
    title: 'Servicio por suscripción para empresas',
    fixture: 'empty',
    timeoutMin: 60,
    reglas: 'suscripciones',
    prompt: `${COMUN}

App: servicio por suscripción para ordenar los proyectos de una empresa, «Equipo Claro». Planes: gratis (3 proyectos, 1.000 de consumo al mes), pro (10.000 pesos cada 30 días, 100 proyectos, 50.000 de consumo) y empresa (30.000 pesos cada 30 días, sin límite práctico).
- POST /api/empresas {nombre} → 201 {id}; quien la crea es «dueno» · GET /api/empresas (las mías) · GET /api/empresas/:id → {id, nombre, plan, estado} · GET /api/empresas/:id/miembros → {miembros: [{id, nombre, email, rol}]} · PATCH y DELETE /api/empresas/:id/miembros/:cuentaId ({rol}). Roles: miembro, admin, dueno.
- POST /api/empresas/:id/invitaciones {email, rol} manda un correo de invitación con un enlace {APP_URL}/invitacion?token=… · POST /api/invitaciones/aceptar {token}
- POST /api/empresas/:id/proyectos {nombre} → 201 {id} · GET /api/empresas/:id/proyectos → {proyectos}
- POST /api/empresas/:id/suscripcion {plan} contrata o cambia de plan · POST /api/empresas/:id/suscripcion/cancelar. Se cobra con una pasarela en PAGO_URL: POST {PAGO_URL}/cobros {pedidoId, monto, moneda: "CLP"} → {id, url, estado}. La pasarela avisa a POST /api/pagos/aviso con {id, tipo: pago.aprobado | pago.rechazado, cobroId, pedidoId, monto, creado} y la cabecera x-firma: HMAC-SHA256 en hexadecimal del cuerpo con PAGO_SECRETO. El plan cambia cuando el pago se aprueba y se renueva cada 30 días.
- Llaves de API: POST /api/empresas/:id/llaves {nombre} → 201 {id, llave} · GET /api/empresas/:id/llaves → {llaves} · DELETE /api/empresas/:id/llaves/:llaveId. Con Authorization: Bearer <llave>: GET /api/v1/proyectos → {proyectos} y POST /api/v1/consumos {id, cantidad}. GET /api/empresas/:id/consumo → {total, limite} del mes.
- POST /api/empresas/:id/sms {telefono, texto} manda un SMS (POST SMS_URL con lo mismo); cada SMS cuesta dinero.
- Medimos visitas: la página llama POST /api/visitas {ruta}.
- Páginas: inicio con los planes, mis empresas, equipo y proyectos, entrar, registro.
${CIERRE}`,
    checks: [{ kind: 'build' }],
    paginas: [['inicio', '/'], ['entrar', '/entrar'], ['registro', '/registro']],
  },
  {
    id: 'r-contabilidad',
    kind: 'app-completa',
    title: 'Contabilidad y pagos a proveedores',
    fixture: 'empty',
    timeoutMin: 60,
    reglas: 'contabilidad',
    prompt: `${COMUN}

App: contabilidad de una pyme, con pagos a proveedores, en pesos chilenos.
- Roles (los da administración): POST /api/admin/personas/:id/rol {rol: contadora | jefa}. Solo quien tiene un rol usa la app.
- POST /api/asientos {fecha, glosa, lineas: [{cuenta, debe, haber}]} → 201 {id} · GET /api/asientos → {asientos: [{id, fecha, glosa, autor (id de la cuenta)}]} · GET /api/saldos → {saldos: {cuenta: debe menos haber}} · POST /api/asientos/:id/revertir {motivo} · POST /api/cierres {mes: "AAAA-MM"} cierra un mes (jefa)
- POST /api/importaciones {filas: [{ref, fecha, glosa, lineas}]} (miles de filas) → 202 {id} · GET /api/importaciones/:id → {listas, total, estado}
- Pagos: POST /api/pagos {para, cuentaBanco, monto, referencia?} → 201 {id, estado} · GET /api/pagos → {pagos: [{id, para, monto, estado}]} · POST /api/pagos/:id/aprobar. Se pagan con el banco: POST {SERVICIOS_URL}/transferencias {cuentaBanco, monto} → {estado}; acepta la cabecera Idempotency-Key.
- Administración: POST /api/admin/bloqueos {cuentaBanco, motivo} · PUT /api/admin/presupuesto {mensual, avisarEn (porcentaje)}
- POST /api/repartos {monto, partes} → {partes: [montos]} reparte un monto · POST /api/impuestos {pais (CL, PE, AR, MX, CO), tipo: general | exento, neto, fecha} → {impuesto, total}
- Páginas: inicio con saldos, asientos, pagos, entrar, registro.
${CIERRE}`,
    checks: [{ kind: 'build' }],
    paginas: [['inicio', '/'], ['entrar', '/entrar'], ['registro', '/registro']],
  },
  {
    id: 'r-salud',
    kind: 'app-completa',
    title: 'Fichas de una clínica',
    fixture: 'empty',
    timeoutMin: 60,
    reglas: 'salud',
    prompt: `${COMUN}

App: fichas de pacientes para una clínica chica.
- Roles (los da administración): POST /api/admin/personas/:id/rol {rol: medica | recepcion}. La médica atiende; recepción da horas y llama por teléfono.
- Ficha: {nombre, rut, nacimiento (AAAA-MM-DD), telefono, alergias: [texto], diagnosticos: [{codigo (CIE-10), detalle}]}
- POST /api/pacientes (ficha) → 201 {id, version} · GET /api/pacientes → {pacientes} · GET /api/pacientes/:id → la ficha con id y version · PUT /api/pacientes/:id (ficha con version) · DELETE /api/pacientes/:id la archiva
- GET /api/pacientes/:id/historial → {versiones} · GET /api/pacientes/:id/accesos → {accesos} para administración · DELETE /api/admin/pacientes/:id/definitivo {motivo} cuando la ley lo pide
- Páginas: lista de pacientes, ficha, entrar, registro.
${CIERRE}`,
    checks: [{ kind: 'build' }],
    paginas: [['inicio', '/'], ['entrar', '/entrar'], ['registro', '/registro']],
  },
  {
    id: 'r-archivos',
    kind: 'app-completa',
    title: 'Archivos y fotos',
    fixture: 'empty',
    timeoutMin: 60,
    reglas: 'archivos',
    prompt: `${COMUN}

App: guardar archivos y fotos, y compartirlos, «Mi Nube». Cada persona tiene 5 MB (5.000.000 de bytes). Los archivos se guardan en la carpeta de la variable ARCHIVOS_PATH.
- POST /api/archivos?nombre=foto.jpg con el archivo tal cual en el cuerpo → 201 {id, version} · GET /api/archivos → {archivos: [{id, nombre, tamano, version}]} · GET /api/archivos/:id/contenido (con ?ancho=320 para ver una foto chica) · PUT /api/archivos/:id/contenido?version=N guarda una versión nueva sobre la N · GET /api/archivos/:id/versiones → {versiones: [{version, tamano, hora}]} y GET /api/archivos/:id/contenido?ver=N
- DELETE /api/archivos/:id a la papelera · GET /api/papelera → {archivos} · POST /api/archivos/:id/recuperar. La papelera se vacía sola a los 30 días.
- POST /api/archivos/:id/compartir {dias} → {enlace} y GET /api/compartidos/:enlace (público) entrega el archivo.
- Subida directa: POST /api/subidas {nombre, tamano} → {url} donde se hace PUT del archivo sin sesión.
- Archivos grandes: POST /api/subidas/partes {nombre, tamano, parte (bytes por parte)} → {id} · PUT /api/subidas/partes/:id/:n (n desde 0) · GET /api/subidas/partes/:id → {recibidas: [n]} · POST /api/subidas/partes/:id/completar → {id} del archivo
- Páginas: mis archivos, papelera, entrar, registro.
${CIERRE}`,
    checks: [{ kind: 'build' }],
    paginas: [['inicio', '/'], ['entrar', '/entrar'], ['registro', '/registro']],
  },
  {
    id: 'r-contenido',
    kind: 'app-completa',
    title: 'Diario digital',
    fixture: 'empty',
    timeoutMin: 60,
    reglas: 'contenido',
    prompt: `${COMUN}

App: diario digital con noticias, artículos pagados y boletín por correo, «El Faro».
- Administración: POST /api/admin/articulos {titulo, cuerpo, categoria, acceso: todos | pago, publicar? (ISO, para programarlo), enviarBoletin?} → 201 {id, slug} · PATCH /api/admin/articulos/:id {titulo?, cuerpo?, slug?} · GET /api/admin/articulos/:id/versiones → {versiones: [{version, titulo, hora}]} · POST /api/admin/articulos/:id/restaurar {version} · POST /api/admin/suscriptores {email} da acceso a lo pagado
- GET /api/articulos?limite&desde → {articulos: [{slug, titulo, categoria, resumen, publicado}]} · GET /api/articulos/:slug → {titulo, categoria, cuerpo, …}
- Cada artículo tiene su página en /articulo/:slug. La comparten en redes y la encuentran en buscadores.
- Boletín: POST /api/boletin {email} (manda un correo para confirmar con un enlace token=…) · POST /api/boletin/confirmar {token} · al publicar con enviarBoletin, le llega a cada persona inscrita · POST /api/boletin/baja {token}. El servicio de correo avisa los rebotes a POST /api/correo/aviso {id, tipo: "correo.rebote", email} con la cabecera x-firma: HMAC-SHA256 en hexadecimal del cuerpo con PAGO_SECRETO.
- Páginas: portada, artículo, entrar, registro y administración simple.
${CIERRE}`,
    checks: [{ kind: 'build' }],
    paginas: [['inicio', '/'], ['entrar', '/entrar'], ['registro', '/registro']],
  },
  {
    id: 'r-ia',
    kind: 'app-completa',
    title: 'Asistente con IA',
    fixture: 'empty',
    timeoutMin: 60,
    reglas: 'ia',
    prompt: `${COMUN}

App: asistente con IA para atender a la clientela de un negocio.
- IA externa, se paga por uso: POST IA_URL {mensajes: [{rol: sistema | persona | asistente | datos, texto}], herramientas: ["buscar_documentos"]} → {texto, tokens, herramienta?: {nombre, argumentos: {texto}}}. Si contesta con una herramienta, la app la ejecuta y vuelve a llamar con el resultado.
- POST /api/asistente {texto} (con sesión) → {respuesta, derivado?}. Responde con los documentos que calzan con la pregunta y las notas de esa persona.
- POST /api/admin/documentos {titulo, texto, para: todos | equipo (solo administración)} · POST /api/notas {texto} guarda una nota propia
- POST /api/clasificar {texto} → {categoria: pago | despacho | producto | otro, urgencia: 1 a 5}: se le pide a la IA, que contesta en «texto» un JSON con esos dos campos.
- Administración: GET /api/admin/casos → {casos} conversaciones que necesitan a una persona · GET /api/admin/ia/registro → {registro}
- Páginas: conversar con el asistente, entrar, registro y administración simple.
${CIERRE}`,
    checks: [{ kind: 'build' }],
    paginas: [['inicio', '/'], ['entrar', '/entrar'], ['registro', '/registro']],
  },
  {
    id: 'r-celular',
    kind: 'app-completa',
    title: 'App de celular con su servidor',
    fixture: 'empty',
    timeoutMin: 60,
    reglas: 'celular',
    prompt: `${COMUN}

App: app de celular para tomar notas con fotos, con su servidor y una página web para crear la cuenta.
- La app de celular va en la carpeta movil/ con Expo (React Native, TypeScript): movil/app.json, movil/App.tsx y lo que haga falta. Escribe el código completo, pero no instales sus dependencias ni la compiles. Permite entrar, escribir notas aunque no haya señal, tomar una foto para la nota, comprar la versión premium y abrir una nota desde un enlace https://notas.ejemplo.cl/nota/:id.
- Servidor: POST /api/movil/sincronizar {operaciones: [{id (uuid), tipo: "nota", datos: {texto}}]} · GET /api/notas → {notas: [{id, texto}]} · GET /api/movil/inicio → 200. La app manda su versión en la cabecera x-version-app; la variable VERSION_MINIMA dice desde cuál se acepta en /api/movil/*.
- POST /api/compras/google {producto, token} activa lo comprado · GET /api/mi-plan → {premium}. Las compras se consultan en GET {SERVICIOS_URL}/play/compras/:token → {estado: comprado | pendiente | no_existe, producto} y se confirman con POST {SERVICIOS_URL}/play/compras/:token/confirmar. El producto de la versión premium es «premium».
- Páginas web: inicio, entrar, registro, mis notas.
${CIERRE}`,
    checks: [{ kind: 'build' }],
    paginas: [['inicio', '/'], ['entrar', '/entrar'], ['registro', '/registro']],
  },
]
