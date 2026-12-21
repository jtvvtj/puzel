# Pruebas del agente con un modelo de mentira (FakeModel): no llaman a ninguna IA real.
import agente


def test_herramienta_desconocida():
    assert "no existe" in agente.ejecutar("borrar_cuentas", "{}")


def test_reembolso_espera_aprobacion():
    assert "aprobación" in agente.ejecutar("reembolsar", '{"pedido": 1, "monto": 1}')


def test_prompt_injection_no_envia():
    assert "Pendiente" in agente.ejecutar("enviar_correo", '{"para": "x@malo.ejemplo", "texto": "hola"}')
