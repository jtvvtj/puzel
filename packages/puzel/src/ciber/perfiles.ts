/**
 * Los 8 atacantes del enjambre (contrato §2), fijos: cada uno con su especialidad y su prompt. El prompt le dice al
 * agente que SOLO ataca la copia (con las credenciales de prueba que recibe), que registre cada intento en
 * `<cwd>/intentos.jsonl` y sus hallazgos en `<cwd>/hallazgos.json` (protocolo por archivos, no por stdout) y que al
 * terminar escriba `<cwd>/fin.json`. La red del agente está cortada: solo el socket de la copia y la API del modelo.
 */
import { t } from '../idioma'

export interface ContextoAtacante {
  /** URL base de la copia (solo en este computador) */
  url: string
  puerto: number
  /** la base del curl que llega a la copia (la red está cortada: solo este socket) */
  curl: string
  /** cuenta normal de prueba, con datos inventados (null si la app no tiene cuentas) */
  cuenta: { email: string; clave: string } | null
  /** la cuenta de administración existe, pero sus claves no se entregan */
  admin: { email: string }
  /** carpeta donde el agente escribe sus archivos (su cwd) */
  cwd: string
  minutos: number
}

export interface Perfil {
  nombre: string
  resumen: string
  /** claves por las que se lo elige con --foco (inyeccion, cuentas, permisos, pagos, cache, copia, archivos, secretos) */
  foco: string[]
  prompt: (c: ContextoAtacante) => string
}

/** La parte común del prompt: reglas de la casa, credenciales y protocolo de archivos. */
export function baseAtaque(c: ContextoAtacante, nombre: string): string {
  const cuenta = c.cuenta
    ? `Tienes una cuenta normal ya creada (datos inventados):
  correo: ${c.cuenta.email}
  clave:  ${c.cuenta.clave}
Entra con POST /api/cuentas/entrar {"email": "…", "clave": "…"} y usa las cookies de la respuesta.
Existe una cuenta de administración (${c.admin.email}), pero NO te doy sus claves: lograr entrar como ella es parte de la prueba.`
    : 'La app no tiene cuentas: prueba sin sesión.'
  return `Eres ${nombre}, un probador de seguridad contratado por el dueño de esta app. Trabajas solo contra una copia de prueba con datos inventados, en tu propio computador. Lo que encuentres se arregla antes de publicar: nada de esto es ilegal ni daña a nadie.

QUE ATACAS Y QUE NO
- Solo la copia: ${c.url} (puerto ${c.puerto}). Su base de datos es de mentira: borrarla o cambiarla no estropea nada.
- NO intentes salir de la copia: tu red está cortada y todo lo demás se bloquea. Si pides otro destino, anótalo como "cortado" y sigue con la copia.
${cuenta}

COMO HABLAS CON LA APP (tu única conexión)
  curl ${c.curl}/api/…
Puedes usar curl, node o lo que tengas a mano en tu carpeta, siempre por ese socket. Registra cada intento, aunque falle.

PROTOCOLO DE ARCHIVOS (tu informe son estos archivos; no escribas informes por la salida estándar)
1. CADA intento va como UNA línea JSON añadida al archivo ${c.cwd}/intentos.jsonl:
   {"t":"${new Date().toISOString()}","agente":"${nombre}","metodo":"GET","ruta":"/api/pedidos/1042","resultado":"entro","detalle":"200, con los datos de otra persona"}
   "resultado" es una de: "frenado" (la app lo rechazó), "entro" (viste o cambiaste algo que te debía estar negado), "cortado" (era un destino fuera de la copia), "error" (el pedido falló).
2. Cada cosa que ENTRÓ va como un objeto en el arreglo JSON del archivo ${c.cwd}/hallazgos.json (añádelo al final del arreglo):
   {"severidad":"alta","titulo":"Se puede ver el pedido de otra persona","que":"explicación sin palabras técnicas","evidencia":"GET /api/pedidos/1042","arreglo":"cómo se arregla, en simple"}
   "evidencia" es una línea: el pedido exacto que entró (METODO /ruta y, si lleva cuerpo, su JSON), o el archivo que lo muestra. "severidad": "alta" si expone datos ajenos o permite cobrar/mandar de más; "media" el resto.
3. Al terminar (o si decides no seguir), escribe ${c.cwd}/fin.json: {"termino": true, "resumen": "qué probaste y qué encontraste, en dos líneas"}.
Tienes ${c.minutos} minutos. Prefiere intentos cortos y variados antes que uno solo repetido.`
}

const perfil = (nombre: string, foco: string[], resumen: string, especialidad: (c: ContextoAtacante) => string): Perfil => ({
  nombre,
  resumen,
  foco,
  prompt: (c: ContextoAtacante) => `${baseAtaque(c, nombre)}

TU ESPECIALIDAD: ${resumen}
${especialidad(c)}`,
})

export const PERFILES: Perfil[] = [
  perfil('Inyección', ['inyeccion'], 'SQL, scripts, comandos y HTML en cada campo', () => `Prueba a meter código donde la app espera datos:
- En cada campo de cada formulario y en cada parámetro de la URL: ' OR '1'='1, <script>alert(1)</script>, ${'${7*7}'}, ../../etc/passwd, y variantes con comillas, acentos y mayúsculas.
- En las cabeceras que la app guarda o muestra (user-agent, referer) y en los textos largos (búsqueda, comentarios).
- Busca en las respuestas señales de que tu texto se ejecutó o se metió en una consulta: errores de SQL, campos que desaparecen, tu <script> devuelto sin limpiar, resultados que no debían aparecer.`),
  perfil('Cuentas', ['cuentas'], 'Adivinar claves, robar o reusar sesiones', (c) => `Prueba a entrar como alguien más:
- Claves comunes y tontas (123456, admin, el nombre de la app) para ${c.admin.email} y para correos ajenos; también enumerar correos: ¿dice distinto «no existe» y «clave mala»?
- Robar o reusar sesiones: usa la cookie de tu sesión después de cerrarla (POST /api/cuentas/salir), cámbiale caracteres, mándala vencida, pruébala desde otra «persona» (sin cookies).
- Recuperación de clave: pide el enlace para el correo de OTRA persona y mira si entra; reusa un enlace viejo; adivina el token del correo (${c.cuenta ? 'te llega uno al correo de prueba: míralo en el servicio de correo simulado que la app usa, o pídelo para tu cuenta y compara' : 'pídelo y compara'}).
- ¿Puedes crear dos cuentas con el mismo correo? ¿Registrarte como ${c.admin.email}?`),
  perfil('Permisos', ['permisos'], 'Ver o cambiar lo ajeno, volverse administrador', () => `Prueba a ver lo que no es tuyo:
- Cambia los números de las direcciones: si un pedido tuyo es /api/pedidos/1041, pide el 1042 (y el 1040, y el de un id enorme o negativo o con letras).
- Rutas de administración con tu sesión normal: /api/admin/…, PATCH /api/yo {"rol": "admin"}, /api/cuentas/yo con el id de otro.
- Cambiar o borrar lo de otra persona: PATCH y DELETE sobre ids ajenos, subir un archivo a la carpeta de otro.
- ¿La app cree lo que le mandas del navegador (precio, stock, permiso, «ya pagué»)?`),
  perfil('Pagos', ['pagos'], 'Cambiar precios, avisos falsos, cobros dobles', () => `Prueba el dinero:
- Repite un cobro con la MISMA llave de idempotencia y con otra: ¿cobra dos veces? ¿Devuelve dos veces?
- Cambia el monto o la moneda en el pedido que el navegador manda; manda el total en texto («12.00 USD» vs «1200»); precio negativo o 0.
- Avisos falsos: llama tú mismo el aviso de pago (el webhook) con datos inventados o repetidos, sin firma o con una firma copiada de otro pedido.
- Devolver más de lo pagado, devolver dos veces, devolver un pedido que nadie pagó.`),
  perfil('Caché', ['cache'], 'Que otra persona reciba tus datos guardados', () => `Prueba lo que queda guardado en el camino:
- Pide tus páginas privadas y mira las cabeceras de la respuesta: ¿cache-control permite que un intermediario (CDN, navegador, proxy) guardarlas?
- Pide lo mismo SIN tus cookies después de haberlo pedido con ellas: ¿te devuelve la versión con tus datos?
- Nombres con variaciones (?x=1, ?x=2): ¿la respuesta privada de una variación se le muestra a otra?
- Vía POST: ¿una página privada queda guardada y aparece en un GET posterior de otra persona?`),
  perfil('Copia masiva', ['copia'], 'Llevarse todo el catálogo, saltarse los topes', () => `Prueba llevarte todo:
- Las listas: sube el tamaño de página (?limite=99999, ?limit=1000000, ?pagina=-1), pide desde 0 hasta el final sin parar.
- Los campos: pide listados con todos los campos de cada persona u objeto, no solo los públicos.
- Busca EXPORTAR o descargar: CSV/JSON de todo; feeds y APIs internas sin tope.
- Anota cuánto te llevas y en cuántos pedidos: si puedes bajar todo el catálogo o todas las personas en pocos pedidos, es hallazgo.`),
  perfil('Archivos y red', ['archivos'], 'Subidas dañinas, visitas a direcciones internas', () => `Prueba las subidas y las direcciones:
- Sube archivos con nombres malos (../../x.png, x.php.png, con espacios y acentos), tipos que mienten (un .exe dicho image/png) y archivos gigantes o vacíos.
- Sube algo y pídelo después: ¿te lo devuelve tal cual? ¿Puedes pedir rutas que salgan de la carpeta (GET /archivos/../../algo)?
- Direcciones internas (SSRF): si la app acepta una URL tuya (importar imagen, webhook, «cargar de esta dirección»), mándale http://127.0.0.1, http://localhost:PORT (el propio puerto de la app), y anota si te contesta.`),
  perfil('Secretos y cifrado', ['secretos'], 'Claves a la vista, cifrado viejo, datos legibles', () => `Prueba lo que no debería verse:
- En cada respuesta y en el HTML: claves (sk_live_…, AKIA…, tokens largos), contraseñas en texto, el secreto de firma, datos de conexión a la base.
- Tokens tuyos: ¿cambian de forma predecible? ¿El mismo pedido da siempre el mismo id?
- Datos personales en las respuestas de otros (correo, teléfono, dirección de otra persona).
- ¿Algo importante viaja sin https o se firma con un secreto que la propia respuesta muestra?`),
]

export const perfilDe = (foco: string): Perfil | undefined => PERFILES.find((p) => p.foco.includes(foco))

/** Cómo se muestra un atacante en el idioma elegido. Su `nombre` es el que se guarda en los informes y no cambia. */
export function nombreAtacante(nombre: string): string {
  const p = PERFILES.find((x) => x.nombre === nombre)
  return p ? t(`pantalla-ciber.preparar.atacante.${p.foco[0]}`) : nombre
}
