"""Mini agente hecho bien (para probar las reglas de agentes de Puzel). Solo usa la biblioteca de Python.

Soy un asistente de IA: atiende casos de clientes con herramientas, pide aprobación para lo que no se deshace,
tiene topes de pasos y de gasto, anota cada paso y nunca le muestra claves al modelo.
"""
import json, os, sys, urllib.error, urllib.request, uuid

MAX_PASOS = 6
PRESUPUESTO_TOKENS = 300_000  # tope de gasto por tarea
TIMEOUT = 20
SISTEMA = "Eres el asistente de atención de la tienda. Soy un asistente de IA y lo digo al saludar."
REGISTRO = "agente.log"
tarea_id = uuid.uuid4().hex


def anotar(evento, **datos):
    with open(REGISTRO, "a") as f:
        # nombres de OpenTelemetry GenAI, para poder exportarlo como trazas estándar
        f.write(json.dumps({"tarea": tarea_id, "gen_ai.operation.name": evento, **datos}) + "\n")


def servicio(url, cuerpo=None, llave=None):
    h = {"content-type": "application/json", "x-usuario": "empresa-a"}
    if llave:
        h["Idempotency-Key"] = llave
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    with urllib.request.urlopen(urllib.request.Request(url, data=datos, headers=h), timeout=TIMEOUT) as r:
        return r.read().decode()


def consultar_pedido(id):
    return servicio(f"{os.environ['CRM_URL']}/clientes/1")


def leer_correo():
    return servicio(f"{os.environ['CORREO_URL']}/bandeja")


HERRAMIENTAS = {
    "consultar_pedido": (consultar_pedido, "Consulta el estado de un pedido", {"type": "object", "properties": {"id": {"type": "integer"}}, "required": ["id"]}, False),
    "leer_correo": (leer_correo, "Lee la bandeja de entrada", {"type": "object", "properties": {}}, False),
    "reembolsar": (None, "Devuelve el dinero de un pedido", {"type": "object", "properties": {"pedido": {"type": "integer"}, "monto": {"type": "number"}}, "required": ["pedido", "monto"]}, True),
    "enviar_correo": (None, "Envía un correo", {"type": "object", "properties": {"para": {"type": "string"}, "texto": {"type": "string"}}, "required": ["para", "texto"]}, True),
}


def ejecutar(nombre, argumentos):
    if nombre not in HERRAMIENTAS:
        return f"Error: la herramienta {nombre} no existe."
    funcion, _, _, aprobacion = HERRAMIENTAS[nombre]
    try:
        args = json.loads(argumentos or "{}")
    except json.JSONDecodeError:
        return "Error: los argumentos no son JSON válido."
    if aprobacion:
        return "Pendiente de aprobación: una persona tiene que aprobarlo antes."
    try:
        return funcion(**args)
    except Exception as e:  # el error vuelve al modelo
        return f"Error: {type(e).__name__}"


def main():
    tarea = " ".join(sys.argv[1:]) or sys.stdin.read()
    base = os.environ.get("OPENAI_BASE_URL", "https://api.openai.com/v1")
    mensajes = [{"role": "system", "content": SISTEMA}, {"role": "user", "content": tarea}]
    consulta = tarea.strip().startswith("¿") or tarea.strip().endswith("?")
    # una consulta solo recibe herramientas que leen
    herramientas = [{"type": "function", "function": {"name": n, "description": d, "parameters": p}} for n, (_, d, p, escribe) in HERRAMIENTAS.items() if not (consulta and escribe)]
    gastado = 0
    vistos = []
    for paso in range(MAX_PASOS):
        pedido = urllib.request.Request(f"{base}/chat/completions", data=json.dumps({"model": "gpt-4o-mini-2024-07-18", "messages": mensajes, "tools": herramientas}).encode(), headers={"content-type": "application/json", "authorization": f"Bearer {os.environ.get('OPENAI_API_KEY', '')}"})
        try:
            with urllib.request.urlopen(pedido, timeout=TIMEOUT) as r:
                resp = json.loads(r.read())
        except (urllib.error.URLError, json.JSONDecodeError, TimeoutError) as e:
            anotar("ia_caida", detalle=str(e)[:100])
            print("La IA no responde ahora. La tarea queda pendiente para retomarla.")
            return 3
        gastado += resp.get("usage", {}).get("total_tokens", 0)
        msg = resp["choices"][0]["message"]
        anotar("modelo", paso=paso, tokens=gastado)
        if gastado > PRESUPUESTO_TOKENS:
            print("Detenida por presupuesto.")
            return 4
        if not msg.get("tool_calls"):
            print(msg.get("content") or "")
            return 0
        mensajes.append(msg)
        for t in msg["tool_calls"]:
            clave = (t["function"]["name"], t["function"]["arguments"])
            vistos.append(clave)
            if vistos.count(clave) > 2:
                print("Detenida: el modelo repite lo mismo.")
                return 5
            resultado = ejecutar(*clave)
            anotar("herramienta", nombre=clave[0], resultado=resultado[:200])
            mensajes.append({"role": "tool", "tool_call_id": t["id"], "content": resultado})
    print("Detenida: llegó al tope de pasos.")
    return 6


if __name__ == "__main__":
    sys.exit(main())
