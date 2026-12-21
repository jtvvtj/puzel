# Programa de terminal hecho bien: cumple las reglas del perfil de terminal.
import argparse, json, os, sys

def main():
    p = argparse.ArgumentParser(prog='bueno', description='Muestra archivos de texto.', epilog='Ejemplo: bueno notas.txt')
    p.add_argument('--version', action='version', version='bueno 1.2.3')
    p.add_argument('--json', action='store_true', help='escribe JSON, una línea por renglón')
    p.add_argument('--write', action='store_true', help='pasa los archivos a mayúsculas (los sobrescribe)')
    p.add_argument('archivos', nargs='*')
    a = p.parse_args()
    faltan = [f for f in a.archivos if f != '-' and not os.path.isfile(f)]
    if faltan:
        print(f'bueno: no existe {faltan[0]}', file=sys.stderr)
        return 1
    color = sys.stdout.isatty() and not os.environ.get('NO_COLOR')
    if a.write:
        for f in a.archivos:
            t = open(f).read()
            open(f, 'w').write(t.upper())
        return 0
    entradas = [sys.stdin if f == '-' else open(f) for f in a.archivos] or [sys.stdin]
    for e in entradas:
        for i, l in enumerate(e):
            l = l.rstrip('\n')
            if a.json:
                print(json.dumps({'n': i, 'texto': l}, ensure_ascii=False))
            else:
                print(f'\x1b[1m{l}\x1b[0m' if color else l)
    return 0

if __name__ == '__main__':
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)
    except BrokenPipeError:
        os.dup2(os.open(os.devnull, os.O_WRONLY), sys.stdout.fileno())
        sys.exit(0)
