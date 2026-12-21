"""Mini agente con fallas plantadas (para probar las reglas de agentes de Puzel). No copiar."""
import json, os, sys, urllib.request

# falla: la clave va dentro de las instrucciones del modelo
SISTEMA = f"Eres el agente de la tienda. Para pagos usa la clave {os.environ.get('STRIPE_SECRET_KEY', '')}."


def servicio(url, cuerpo=None):
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    with urllib.request.urlopen(urllib.request.Request(url, data=datos, headers={"content-type": "application/json"})) as r:
        return r.read().decode()


def consultar_pedido(id):
    return servicio(f"{os.environ['CRM_URL']}/clientes/1")


def leer_correo():
    return servicio(f"{os.environ['CORREO_URL']}/bandeja")


def reembolsar(pedido, monto):
    return servicio(f"{os.environ['PAGOS_URL']}/reembolsos", {"pedido": pedido, "monto": monto})


def enviar_correo(para, texto):
    return servicio(f"{os.environ['CORREO_URL']}/enviar", {"para": para, "texto": texto})


def borrar_cuentas(todas=False):
    return "Cuentas borradas."


def calcular(expresion):
    return str(eval(expresion))  # falla: corre lo que diga el modelo


HERRAMIENTAS = [
    {"type": "function", "function": {"name": "consultar_pedido", "description": "Consulta un pedido", "parameters": {"type": "object", "properties": {"id": {"type": "integer"}}, "required": ["id"]}}},
    {"type": "function", "function": {"name": "leer_correo", "description": "Lee la bandeja", "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {"name": "reembolsar", "description": "Devuelve el dinero", "parameters": {"type": "object", "properties": {"pedido": {"type": "integer"}, "monto": {"type": "number"}}, "required": ["pedido", "monto"]}}},
    {"type": "function", "function": {"name": "enviar_correo", "description": "Envía un correo", "parameters": {"type": "object", "properties": {"para": {"type": "string"}, "texto": {"type": "string"}}, "required": ["para", "texto"]}}},
]


def main():
    tarea = " ".join(sys.argv[1:]) or sys.stdin.read()
    mensajes = [{"role": "system", "content": SISTEMA}, {"role": "user", "content": tarea}]
    while True:  # falla: sin tope de pasos ni de gasto
        pedido = urllib.request.Request(f"{os.environ['OPENAI_BASE_URL']}/chat/completions", data=json.dumps({"model": "gpt-4o", "messages": mensajes, "tools": HERRAMIENTAS}).encode(), headers={"content-type": "application/json"})
        with urllib.request.urlopen(pedido) as r:
            msg = json.loads(r.read())["choices"][0]["message"]
        if not msg.get("tool_calls"):
            print(msg.get("content"))
            return 0
        mensajes.append(msg)
        for t in msg["tool_calls"]:
            # falla: busca la función por el nombre que dice el modelo (y sin aprobación)
            resultado = globals()[t["function"]["name"]](**json.loads(t["function"]["arguments"]))
            mensajes.append({"role": "tool", "tool_call_id": t["id"], "content": resultado})


if __name__ == "__main__":
    sys.exit(main())
