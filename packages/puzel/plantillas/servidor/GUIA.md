Servidor listo en servidor/ (Node ejecuta TypeScript directo, SQLite, Hono). Tus rutas van en servidor/rutas.ts; puedes crear más archivos. No edites servidor/base: impórtalo (con extensión .ts).
- Cuentas completas en /api/cuentas (registro con correo, confirmar, entrar, código para admin, salir, yo, recuperar, nueva-clave, cambiar-clave, mis-datos, borrar). La cuenta admin sale de ADMIN_EMAIL y ADMIN_CLAVE.
- base/cuentas.ts: persona(c) | null, exigirPersona(c), exigirAdmin(c), visitante(c) (id estable de quien no ha entrado), alEntrar((persona, visitante) => …), anotar(c, 'accion', {…}) bitácora, alExportar(nombre, f), alBorrarCuenta(f).
- base/db.ts: migrar('nombre_1', 'CREATE TABLE …'), todos(sql, ...datos), uno(sql, ...datos), correr(sql, ...datos) → { cambios, id }, transaccion(() => {…}) todo o nada, función síncrona (sin await adentro). Los montos, en enteros. Pon CHECK y UNIQUE en las tablas.
- base/errores.ts: validar(c, z.strictObject({…})), throw new ErrorApp(estado, 'codigo', 'mensaje'), noExiste('El pedido'), conflicto('codigo', 'mensaje'), prohibido(), pagina(c) → { limite, desde }.
- base/cola.ts: encolar('tipo', datos, { clave, enSegundos }) (dentro de la transacción), alTrabajar('tipo', async (datos, id) => …), cada(60, 'nombre', f) tarea periódica.
- base/correo.ts: enviarCorreo(para, asunto, texto, 'clave-unica') sale en segundo plano.
- base/externo.ts: await llamar(url, formaZod, { cuerpo, llave }) con tiempo máximo, reintentos y formato validado.
- base/idempotencia.ts: unaVez(c, deQuien, cuerpo, async () => ({ estado: 201, json })) para la cabecera Idempotency-Key; recibirAviso(c, { secreto, firma }) verifica y encola avisos de otros servicios, alLlegarAviso((aviso) => …) los aplica una vez.
- base/seguridad.ts: limite('nombre', max, segundos) para una ruta, usar(clave, max, segundos).
Cambiar solo si sigue en el estado esperado: correr("UPDATE t SET estado = 'b' WHERE id = ? AND estado = 'a'", id).cambios === 1.
