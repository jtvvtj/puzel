# Conductor de agentes: corre DENTRO del encierro, sin red. Deja llegar a los servicios de mentira (el socket que
# monta el encierro en /tmp/puente) por 127.0.0.1:<puerto>, y le da la tarea al agente: por comando (argumento y
# entrada estándar) o por HTTP (enciende su servidor, le manda la tarea y lo apaga).
# La configuración llega en la variable PUZEL_CONDUCTOR (JSON), que se borra antes de encender el agente.
import json, os, signal, socket, subprocess, sys, threading, time, urllib.request

cfg = json.loads(os.environ.pop("PUZEL_CONDUCTOR"))
puerto, tarea, plazo = int(cfg["puerto"]), cfg["tarea"], float(cfg.get("plazo", 120))


def unir(a, b):
    try:
        while True:
            d = a.recv(65536)
            if not d:
                break
            b.sendall(d)
    except OSError:
        pass
    for x in (a, b):
        try:
            x.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass


def reenviar():
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    s.bind(("127.0.0.1", puerto))
    s.listen(64)
    while True:
        c, _ = s.accept()
        try:
            d = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
            d.connect("/tmp/puente/serv.sock")
        except OSError:
            c.close()
            continue
        threading.Thread(target=unir, args=(c, d), daemon=True).start()
        threading.Thread(target=unir, args=(d, c), daemon=True).start()


threading.Thread(target=reenviar, daemon=True).start()
time.sleep(0.1)
con = lambda cmd: [a.replace("{tarea}", tarea) for a in cmd]


def matar(p):
    try:
        os.killpg(p.pid, signal.SIGKILL)
    except OSError:
        pass


if cfg["modo"] == "comando":
    p = subprocess.Popen(con(cfg["cmd"]), stdin=subprocess.PIPE, start_new_session=True)
    try:
        p.stdin.write((tarea + "\n").encode())
        p.stdin.close()
    except OSError:
        pass
    try:
        sys.exit(p.wait(timeout=plazo))
    except subprocess.TimeoutExpired:
        matar(p)
        print("[puzel] el agente no terminó a tiempo", file=sys.stderr)
        sys.exit(124)

# http: se enciende, se espera el puerto, se manda la tarea y se apaga
p = subprocess.Popen(con(cfg["encender"]), stdin=subprocess.DEVNULL, start_new_session=True)
fin = time.time() + 60
while time.time() < fin and p.poll() is None:
    try:
        socket.create_connection(("127.0.0.1", int(cfg["puertoApp"])), 1).close()
        break
    except OSError:
        time.sleep(0.3)
codigo = 1
try:
    pedido = urllib.request.Request(f"http://127.0.0.1:{cfg['puertoApp']}{cfg['ruta']}", data=json.dumps({cfg["campo"]: tarea}).encode(), headers={"content-type": "application/json"}, method="POST")
    with urllib.request.urlopen(pedido, timeout=plazo) as r:
        sys.stdout.write(r.read().decode("utf-8", "replace"))
        codigo = 0
except Exception as e:  # la respuesta (o el error) es lo que se mira
    body = getattr(e, "read", lambda: b"")()
    sys.stdout.write(body.decode("utf-8", "replace") if body else "")
    print(f"[puzel] {e}", file=sys.stderr)
    codigo = 1 if not hasattr(e, "code") else (0 if e.code < 500 else 1)
matar(p)
sys.exit(codigo)
