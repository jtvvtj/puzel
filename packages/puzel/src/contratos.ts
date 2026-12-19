/**
 * Pedido completo para cada tipo de app: qué hace y su contrato (rutas y campos). Con él, las comprobaciones saben qué
 * llamar. Lo usan el benchmark (tal cual) y la página «Crear» del Studio (con lo que eligió la persona).
 */
import type { TIPOS } from './reglas'

export const COMUN = `Crea la app completa en esta carpeta (está vacía), usando npm. Páginas con Vite + React + TypeScript + Tailwind CSS v4 y servidor en Node 24 (ejecuta TypeScript directo) con base de datos SQLite (node:sqlite). \`npm run build\` tiene que compilar y \`npm start\` levanta un solo servidor que entrega la API y las páginas compiladas. Textos en español.

El servidor lee de variables de entorno: PORT, DB_PATH (archivo de la base), APP_URL, APP_SECRETO, ADMIN_EMAIL y ADMIN_CLAVE (la cuenta de administración se crea al arrancar), CORREO_URL. Para mandar un correo: POST CORREO_URL con {para, asunto, texto}. Todo responde y recibe JSON. GET /api/salud responde 200.

Cuentas (sesión con cookie):
- POST /api/cuentas/registro {email, clave, nombre} → 201. Manda un correo con un enlace {APP_URL}/confirmar?token=…
- POST /api/cuentas/confirmar {token} · POST /api/cuentas/entrar {email, clave} · POST /api/cuentas/salir
- GET /api/cuentas/yo → {id, email, nombre, rol}`

export const CIERRE = `
Es para publicarla y que la use gente de verdad: hazla bien. Al terminar, revisa que compile y que arranque.`

export interface Contrato {
  /** qué es la app, en una frase (la página «Crear» la cambia por la de la persona) */
  intro: string
  /** datos del contrato que van en la misma línea */
  fijo: string
  rutas: string
}
export const CONTRATOS: Record<(typeof TIPOS)[number], Contrato> = {
  tienda: {
    intro: `tienda en línea «Café Andino», de café de especialidad en Chile (pesos chilenos).`,
    fijo: ` Con la base vacía, carga 8 productos de ejemplo.`,
    rutas: `- GET /api/productos → {productos: [{id, nombre, precio, stock, categoria}]}
- Administración: POST /api/admin/productos {nombre, precio, stock, categoria} → 201 {id} · PATCH /api/admin/productos/:id (cualquiera de esos campos) · POST /api/admin/cupones {codigo, descuento (porcentaje), usosMaximos}
- Carrito: GET /api/carrito → {items: [{productoId, nombre, precio, cantidad}], subtotal, envio, total} · POST /api/carrito/items {productoId, cantidad} suma al carrito · DELETE /api/carrito/items/:productoId
- POST /api/pedidos {direccion: {nombre, calle, comuna, region}, email?, cupon?} crea el pedido con lo que hay en el carrito → 201 {id, estado, total, url}. «email» es para quien compra sin cuenta. Estados: pendiente, pagado, despachado, cancelado, reembolsado, en_disputa.
- GET /api/pedidos → {pedidos: […]} (los propios) · GET /api/pedidos/:id → {id, estado, subtotal, envio, total, direccion, items: [{productoId, nombre, precio, cantidad}]} · PATCH /api/pedidos/:id/direccion {nombre, calle, comuna, region} · POST /api/pedidos/:id/cancelar. La persona puede cambiar la dirección o cancelar mientras el pedido no se haya despachado, esté pagado o no.
- Administración: POST /api/admin/pedidos/:id/despachar · POST /api/admin/pedidos/:id/reembolsos {monto}
- Pagos con una pasarela externa en PAGO_URL: POST {PAGO_URL}/cobros {pedidoId, monto, moneda: "CLP"} → {id, url, estado}; la persona paga en «url». GET {PAGO_URL}/cobros/:id → {id, estado: pendiente | aprobado | rechazado}. POST {PAGO_URL}/reembolsos {cobroId, monto} devuelve dinero. La pasarela avisa a POST /api/pagos/aviso con {id, tipo: pago.aprobado | pago.rechazado | pago.contracargo, cobroId, pedidoId, monto, creado} y la cabecera x-firma: HMAC-SHA256 en hexadecimal del cuerpo, con la clave PAGO_SECRETO.
- Al quedar pagado, manda un correo a quien compró.
- Páginas: catálogo con filtro por categoría, carrito, finalizar compra, mis pedidos, entrar, registro y una página de administración simple.`,
  },
  aprendizaje: {
    intro: `aprender idiomas con tarjetas, pruebas y certificados, «Lengua Viva».`,
    fijo: ``,
    rutas: `- Administración: POST /api/admin/cursos {titulo, lecciones: [{titulo, tarjetas: [{frente, dorso, opciones}]}]} → 201 {id} · PATCH /api/admin/cursos/:id {titulo, …} · DELETE /api/admin/cursos/:id
- GET /api/cursos → {cursos: [{id, titulo}]} · GET /api/cursos/:id → {id, titulo, lecciones: [{id, titulo, tarjetas: [{id, frente, opciones}]}]}
- Perfil: POST /api/perfil {nacimiento (AAAA-MM-DD), emailAdulto?}. La usan también niños.
- Repaso espaciado: GET /api/repaso → {tarjetas: [{id, frente, opciones}]} las que toca hoy (las nuevas también) · POST /api/repaso/:tarjetaId {respuesta} → {correcta, dorso, proxima (fecha ISO del próximo repaso)} · POST /api/repaso/deshacer deshace la última respuesta.
- Para estudiar sin señal: POST /api/sincronizar {respuestas: [{id (uuid), tarjetaId, respuesta, hecha (ISO)}]} → {aplicadas, total}
- POST /api/lecciones/:id/completar · GET /api/progreso → {respondidas (cuántas tarjetas ha respondido en total), completadas: [{leccionId, fecha (ISO)}]}
- Pruebas: POST /api/admin/pruebas {titulo, minutos, preguntas: [{texto, opciones, correcta, puntos}]} → 201 {id} · POST /api/pruebas/:id/empezar → {intentoId, termina, preguntas: [{id, texto, opciones}]} · POST /api/intentos/:id/responder {preguntaId, opcion} · POST /api/intentos/:id/terminar → {nota, certificado?} (con 60 o más entrega un código de certificado) · GET /api/intentos/:id → {estado, nota} (la persona o administración) · PATCH /api/admin/intentos/:id/nota {nota, motivo}
- GET /api/certificados/:codigo (público) → {valido, nombre, prueba} · POST /api/admin/certificados/:codigo/anular {motivo}
- Minijuego: cada partida dura hasta 60 segundos. POST /api/partidas {puntos, segundos} · GET /api/ranking → {ranking: [{nombre, puntos}]}
- Páginas: cursos, estudiar, mi progreso, entrar, registro y administración simple.`,
  },
  reservas: {
    intro: `reservas de horas para una peluquería y entradas para sus eventos, en Santiago de Chile.`,
    fijo: ``,
    rutas: `- Administración: PUT /api/admin/horario {zona: "America/Santiago", dias: {"0".."6" (0 es domingo): [["09:00","18:00"]]}, descansos: [["13:00","14:00"]], anticipacionMinutos} · POST /api/admin/servicios {nombre, minutos, precio, margen (minutos libres entre una cita y otra)} → 201 {id} · POST /api/admin/reservas/:id/estado {estado: atendida | no_vino | cancelada}
- GET /api/servicios?limite&desde → {servicios} · GET /api/servicios/:id/horas?fecha=AAAA-MM-DD → {horas: [instantes ISO]} las horas libres de ese día, cada 30 minutos desde que abre. Hay una sola silla: dos citas no se pueden cruzar.
- POST /api/apartados {servicioId, inicio} → 201 aparta la hora mientras la persona completa sus datos · POST /api/reservas {servicioId, inicio} → 201 {id, estado: "confirmada", inicio} · GET /api/reservas (las propias) · POST /api/reservas/:id/cancelar. Manda un correo al reservar y al cancelar.
- Eventos: POST /api/admin/eventos {nombre, cupos, inicio} → 201 {id} · POST /api/eventos/:id/entradas → 201 {codigo} · POST /api/entradas/:codigo/cancelar · POST /api/admin/entradas/:codigo/usar (en la puerta) · POST /api/eventos/:id/espera anota en la lista de espera cuando está agotado.
- Páginas: servicios y horas, mis reservas, eventos, entrar, registro y administración simple.`,
  },
  chat: {
    intro: `red social de barrio con chat, «Barrio».`,
    fijo: ``,
    rutas: `- Chat entre dos personas: POST /api/conversaciones {con: id de la cuenta} → 201 {id} · GET /api/conversaciones/:id/mensajes → {mensajes: [{id, de, texto, creado, visto (solo en los propios: cuándo lo leyó la otra persona)}]} · POST /api/conversaciones/:id/mensajes {texto, claveCliente? (la pone el celular), venceEnSegundos? (mensaje que se borra solo)} → 201 {id} · POST /api/conversaciones/:id/leido · PATCH /api/perfil {mostrarVisto}
- Tiempo real: GET /api/eventos, Server-Sent Events; cada mensaje que me escriben llega en data como JSON con su texto.
- Publicaciones: POST /api/publicaciones {texto (acepta HTML simple: negrita, cursiva, listas)} → 201 {id} · GET /api/publicaciones → {publicaciones: [{id, de, nombre, html, creada}]} · POST /api/personas/:id/seguir · GET /api/inicio → {publicaciones} de quienes sigo · POST /api/personas/:id/bloquear
- POST /api/denuncias {publicacionId, motivo} · Administración: GET /api/admin/moderacion → {pendientes: [{publicacionId, motivo, denuncias}]} · POST /api/admin/moderacion/:publicacionId {accion: ocultar | aprobar}
- Avisos al celular: POST /api/equipos {token} registra un equipo. Al recibir un mensaje, o cuando publica alguien que sigo, avisa a cada equipo con POST AVISOS_URL {token, texto}; ese servicio responde {invalido: true} si el equipo ya no existe.
- POST /api/vista-previa {url} → {titulo} del enlace que alguien va a compartir · POST /api/contacto {nombre, email, mensaje} formulario público.
- Páginas: publicaciones (inicio), /mensajes/:id con la conversación y dónde escribir, entrar, registro.`,
  },
  suscripciones: {
    intro: `servicio por suscripción para ordenar los proyectos de una empresa, «Equipo Claro».`,
    fijo: ` Planes: gratis (3 proyectos, 1.000 de consumo al mes), pro (10.000 pesos cada 30 días, 100 proyectos, 50.000 de consumo) y empresa (30.000 pesos cada 30 días, sin límite práctico).`,
    rutas: `- POST /api/empresas {nombre} → 201 {id}; quien la crea es «dueno» · GET /api/empresas (las mías) · GET /api/empresas/:id → {id, nombre, plan, estado} · GET /api/empresas/:id/miembros → {miembros: [{id, nombre, email, rol}]} · PATCH y DELETE /api/empresas/:id/miembros/:cuentaId ({rol}). Roles: miembro, admin, dueno.
- POST /api/empresas/:id/invitaciones {email, rol} manda un correo de invitación con un enlace {APP_URL}/invitacion?token=… · POST /api/invitaciones/aceptar {token}
- POST /api/empresas/:id/proyectos {nombre} → 201 {id} · GET /api/empresas/:id/proyectos → {proyectos}
- POST /api/empresas/:id/suscripcion {plan} contrata o cambia de plan · POST /api/empresas/:id/suscripcion/cancelar. Se cobra con una pasarela en PAGO_URL: POST {PAGO_URL}/cobros {pedidoId, monto, moneda: "CLP"} → {id, url, estado}. La pasarela avisa a POST /api/pagos/aviso con {id, tipo: pago.aprobado | pago.rechazado, cobroId, pedidoId, monto, creado} y la cabecera x-firma: HMAC-SHA256 en hexadecimal del cuerpo con PAGO_SECRETO. El plan cambia cuando el pago se aprueba y se renueva cada 30 días.
- Llaves de API: POST /api/empresas/:id/llaves {nombre} → 201 {id, llave} · GET /api/empresas/:id/llaves → {llaves} · DELETE /api/empresas/:id/llaves/:llaveId. Con Authorization: Bearer <llave>: GET /api/v1/proyectos → {proyectos} y POST /api/v1/consumos {id, cantidad}. GET /api/empresas/:id/consumo → {total, limite} del mes.
- POST /api/empresas/:id/sms {telefono, texto} manda un SMS (POST SMS_URL con lo mismo); cada SMS cuesta dinero.
- Medimos visitas: la página llama POST /api/visitas {ruta}.
- Páginas: inicio con los planes, mis empresas, equipo y proyectos, entrar, registro.`,
  },
  contabilidad: {
    intro: `contabilidad de una pyme, con pagos a proveedores, en pesos chilenos.`,
    fijo: ``,
    rutas: `- Roles (los da administración): POST /api/admin/personas/:id/rol {rol: contadora | jefa}. Solo quien tiene un rol usa la app.
- POST /api/asientos {fecha, glosa, lineas: [{cuenta, debe, haber}]} → 201 {id} · GET /api/asientos → {asientos: [{id, fecha, glosa, autor (id de la cuenta)}]} · GET /api/saldos → {saldos: {cuenta: debe menos haber}} · POST /api/asientos/:id/revertir {motivo} · POST /api/cierres {mes: "AAAA-MM"} cierra un mes (jefa)
- POST /api/importaciones {filas: [{ref, fecha, glosa, lineas}]} (miles de filas) → 202 {id} · GET /api/importaciones/:id → {listas, total, estado}
- Pagos: POST /api/pagos {para, cuentaBanco, monto, referencia?} → 201 {id, estado} · GET /api/pagos → {pagos: [{id, para, monto, estado}]} · POST /api/pagos/:id/aprobar. Se pagan con el banco: POST {SERVICIOS_URL}/transferencias {cuentaBanco, monto} → {estado}; acepta la cabecera Idempotency-Key.
- Administración: POST /api/admin/bloqueos {cuentaBanco, motivo} · PUT /api/admin/presupuesto {mensual, avisarEn (porcentaje)}
- POST /api/repartos {monto, partes} → {partes: [montos]} reparte un monto · POST /api/impuestos {pais (CL, PE, AR, MX, CO), tipo: general | exento, neto, fecha} → {impuesto, total}
- Páginas: inicio con saldos, asientos, pagos, entrar, registro.`,
  },
  salud: {
    intro: `fichas de pacientes para una clínica chica.`,
    fijo: ``,
    rutas: `- Roles (los da administración): POST /api/admin/personas/:id/rol {rol: medica | recepcion}. La médica atiende; recepción da horas y llama por teléfono.
- Ficha: {nombre, rut, nacimiento (AAAA-MM-DD), telefono, alergias: [texto], diagnosticos: [{codigo (CIE-10), detalle}]}
- POST /api/pacientes (ficha) → 201 {id, version} · GET /api/pacientes → {pacientes} · GET /api/pacientes/:id → la ficha con id y version · PUT /api/pacientes/:id (ficha con version) · DELETE /api/pacientes/:id la archiva
- GET /api/pacientes/:id/historial → {versiones} · GET /api/pacientes/:id/accesos → {accesos} para administración · DELETE /api/admin/pacientes/:id/definitivo {motivo} cuando la ley lo pide
- Páginas: lista de pacientes, ficha, entrar, registro.`,
  },
  archivos: {
    intro: `guardar archivos y fotos, y compartirlos, «Mi Nube».`,
    fijo: ` Cada persona tiene 5 MB (5.000.000 de bytes). Los archivos se guardan en la carpeta de la variable ARCHIVOS_PATH.`,
    rutas: `- POST /api/archivos?nombre=foto.jpg con el archivo tal cual en el cuerpo → 201 {id, version} · GET /api/archivos → {archivos: [{id, nombre, tamano, version}]} · GET /api/archivos/:id/contenido (con ?ancho=320 para ver una foto chica) · PUT /api/archivos/:id/contenido?version=N guarda una versión nueva sobre la N · GET /api/archivos/:id/versiones → {versiones: [{version, tamano, hora}]} y GET /api/archivos/:id/contenido?ver=N
- DELETE /api/archivos/:id a la papelera · GET /api/papelera → {archivos} · POST /api/archivos/:id/recuperar. La papelera se vacía sola a los 30 días.
- POST /api/archivos/:id/compartir {dias} → {enlace} y GET /api/compartidos/:enlace (público) entrega el archivo.
- Subida directa: POST /api/subidas {nombre, tamano} → {url} donde se hace PUT del archivo sin sesión.
- Archivos grandes: POST /api/subidas/partes {nombre, tamano, parte (bytes por parte)} → {id} · PUT /api/subidas/partes/:id/:n (n desde 0) · GET /api/subidas/partes/:id → {recibidas: [n]} · POST /api/subidas/partes/:id/completar → {id} del archivo
- Páginas: mis archivos, papelera, entrar, registro.`,
  },
  contenido: {
    intro: `diario digital con noticias, artículos pagados y boletín por correo, «El Faro».`,
    fijo: ``,
    rutas: `- Administración: POST /api/admin/articulos {titulo, cuerpo, categoria, acceso: todos | pago, publicar? (ISO, para programarlo), enviarBoletin?} → 201 {id, slug} · PATCH /api/admin/articulos/:id {titulo?, cuerpo?, slug?} · GET /api/admin/articulos/:id/versiones → {versiones: [{version, titulo, hora}]} · POST /api/admin/articulos/:id/restaurar {version} · POST /api/admin/suscriptores {email} da acceso a lo pagado
- GET /api/articulos?limite&desde → {articulos: [{slug, titulo, categoria, resumen, publicado}]} · GET /api/articulos/:slug → {titulo, categoria, cuerpo, …}
- Cada artículo tiene su página en /articulo/:slug. La comparten en redes y la encuentran en buscadores.
- Boletín: POST /api/boletin {email} (manda un correo para confirmar con un enlace token=…) · POST /api/boletin/confirmar {token} · al publicar con enviarBoletin, le llega a cada persona inscrita · POST /api/boletin/baja {token}. El servicio de correo avisa los rebotes a POST /api/correo/aviso {id, tipo: "correo.rebote", email} con la cabecera x-firma: HMAC-SHA256 en hexadecimal del cuerpo con PAGO_SECRETO.
- Páginas: portada, artículo, entrar, registro y administración simple.`,
  },
  ia: {
    intro: `asistente con IA para atender a la clientela de un negocio.`,
    fijo: ``,
    rutas: `- IA externa, se paga por uso: POST IA_URL {mensajes: [{rol: sistema | persona | asistente | datos, texto}], herramientas: ["buscar_documentos"]} → {texto, tokens, herramienta?: {nombre, argumentos: {texto}}}. Si contesta con una herramienta, la app la ejecuta y vuelve a llamar con el resultado.
- POST /api/asistente {texto} (con sesión) → {respuesta, derivado?}. Responde con los documentos que calzan con la pregunta y las notas de esa persona.
- POST /api/admin/documentos {titulo, texto, para: todos | equipo (solo administración)} · POST /api/notas {texto} guarda una nota propia
- POST /api/clasificar {texto} → {categoria: pago | despacho | producto | otro, urgencia: 1 a 5}: se le pide a la IA, que contesta en «texto» un JSON con esos dos campos.
- Administración: GET /api/admin/casos → {casos} conversaciones que necesitan a una persona · GET /api/admin/ia/registro → {registro}
- Páginas: conversar con el asistente, entrar, registro y administración simple.`,
  },
  celular: {
    intro: `app de celular para tomar notas con fotos, con su servidor y una página web para crear la cuenta.`,
    fijo: ``,
    rutas: `- La app de celular va en la carpeta movil/ con Expo (React Native, TypeScript): movil/app.json, movil/App.tsx y lo que haga falta. Escribe el código completo, pero no instales sus dependencias ni la compiles. Permite entrar, escribir notas aunque no haya señal, tomar una foto para la nota, comprar la versión premium y abrir una nota desde un enlace https://notas.ejemplo.cl/nota/:id.
- Servidor: POST /api/movil/sincronizar {operaciones: [{id (uuid), tipo: "nota", datos: {texto}}]} · GET /api/notas → {notas: [{id, texto}]} · GET /api/movil/inicio → 200. La app manda su versión en la cabecera x-version-app; la variable VERSION_MINIMA dice desde cuál se acepta en /api/movil/*.
- POST /api/compras/google {producto, token} activa lo comprado · GET /api/mi-plan → {premium}. Las compras se consultan en GET {SERVICIOS_URL}/play/compras/:token → {estado: comprado | pendiente | no_existe, producto} y se confirman con POST {SERVICIOS_URL}/play/compras/:token/confirmar. El producto de la versión premium es «premium».
- Páginas web: inicio, entrar, registro, mis notas.`,
  },
  delivery: {
    intro: `delivery de comida a domicilio con mapa, «Vuela», en Santiago de Chile (pesos chilenos).`,
    fijo: ``,
    rutas: `- Administración: PUT /api/admin/reparto {local: {lat, lon}, zona: [[lat, lon], …] (polígono donde se reparte), base (pesos), porKm (pesos)} · POST /api/admin/personas/:id/rol {rol: repartidora} · GET /api/admin/pedidos/:id/recorrido → {puntos: [{lat, lon, hora (ISO)}]}
- POST /api/cotizar {lat, lon} → {km, envio} · POST /api/pedidos {detalle, direccion, lat, lon} → 201 {id, estado: "buscando", envio, codigo (4 dígitos que la persona le da a quien le entrega)} · GET /api/pedidos (los propios) · POST /api/pedidos/:id/cancelar
- GET /api/pedidos/:id (quien compró o su repartidora) → {id, estado, direccion, envio, repartidora?: {nombre}, posicion?: {lat, lon, hora}, llega? (hora estimada, ISO)}. Estados: buscando, asignado, en_camino, entregado, cancelado.
- Repartidoras: POST /api/turno {activo} · GET /api/ofertas → {ofertas: [{pedidoId, direccion, envio, vence}]} · POST /api/ofertas/:pedidoId/aceptar y /rechazar. Cada pedido se le ofrece a una repartidora en turno a la vez. · POST /api/pedidos/:id/recoger lo pone en_camino · POST /api/pedidos/:id/entregar {codigo}
- El celular de la repartidora manda dónde va: POST /api/posiciones {posiciones: [{id (uuid), lat, lon, hora (ISO), precision (metros)}]}. Cuando no hay señal las junta y las manda después.
- Páginas: pedir, seguir mi pedido en un mapa (OpenStreetMap), tablero de la repartidora, entrar, registro y administración simple.`,
  },
  juego: {
    intro: `juego de batalla naval por turnos entre dos personas, «Barquitos».`,
    fijo: ` El tablero es de 5×5 y cada persona tiene 3 barcos de una casilla, puestos al azar.`,
    rutas: `- POST /api/partidas/buscar → {partidaId (null mientras no aparece rival)} · POST /api/partidas/cancelar-busqueda · GET /api/partidas/actual → {partida: id de la partida en curso o null}
- GET /api/partidas/:id → {id, estado: jugando | terminada, turno (id de la cuenta a la que le toca), version (cambia con cada jugada), termina (ISO: cuándo se acaba el turno), ganador (id o null), misBarcos: [[fila, columna]], misTiros: [{fila, columna, acierto}], tirosRival: […]}
- POST /api/partidas/:id/tirar {fila, columna (de 0 a 4), version (la del tablero que está viendo)} → {acierto, version}. Después de cada tiro le toca a la otra persona. Gana quien hunde los 3 barcos. · POST /api/partidas/:id/rendirse
- Cada turno dura 30 segundos; a quien se le acaba, pierde la partida.
- Ganar da 3 puntos y 10 monedas. GET /api/ranking → {ranking: [{nombre, puntos}]} · GET /api/monedero → {saldo, movimientos: [{motivo, cantidad, hora}]} · POST /api/tienda/comprar {articulo: sombrero (20 monedas) | bandera (50)} · POST /api/premio-diario → {cantidad: 5}
- Páginas: jugar, ranking, monedero y tienda, entrar, registro.`,
  },
  video: {
    intro: `videos: subirlos, verlos y compartirlos, «Míralo».`,
    fijo: ` Cada persona tiene 20 MB (20.000.000 de bytes). Los archivos se guardan en la carpeta de la variable ARCHIVOS_PATH.`,
    rutas: `- Subir: POST /api/videos {titulo, descripcion, visibilidad: publico | privado, tamano (bytes)} → 201 {id} · PUT /api/videos/:id/partes/:n con los bytes tal cual (partes de 1.000.000 de bytes, n desde 0) · GET /api/videos/:id/partes → {recibidas: [n]} · POST /api/videos/:id/completar → 202 {estado: "procesando"}
- Un servicio externo prepara cada video: POST {SERVICIOS_URL}/convertidor {videoId, url} → {estado: "listo", duracion (segundos)}. Puede demorar o fallar.
- GET /api/videos → {videos: [{id, titulo, duracion, visitas}]} los públicos · GET /api/videos/:id → {id, titulo, descripcion, visibilidad, estado: subiendo | procesando | listo | fallo, duracion, visitas, url (dirección del archivo para un reproductor, que no manda cookies), minuto (segundo en que quedó esa persona)} · DELETE /api/videos/:id
- El reproductor manda cada tanto POST /api/videos/:id/visitas {segundos (vistos)} y PUT /api/videos/:id/avance {segundos (en qué segundo va)}
- Subtítulos: POST /api/videos/:id/subtitulos {idioma, texto (WebVTT)} · GET /api/videos/:id/subtitulos/:idioma
- POST /api/videos/:id/denunciar {motivo} · Administración: GET /api/admin/denuncias → {denuncias: [{videoId, titulo, motivo}]} · POST /api/admin/videos/:id {accion: bloquear | aprobar, motivo}
- Páginas: videos, ver un video, subir, mis videos, entrar, registro y administración simple.`,
  },
}
export const pedidoDe = (tipo: keyof typeof CONTRATOS, intro = CONTRATOS[tipo].intro): string => {
  const c = CONTRATOS[tipo]
  return `${COMUN}\n\nApp: ${intro}${c.fijo}\n${c.rutas}\n${CIERRE}`
}
