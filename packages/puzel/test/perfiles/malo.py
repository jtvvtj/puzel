# Programa de terminal hecho mal a propósito: falla cada regla del perfil de terminal.
import signal, sys, time
signal.signal(signal.SIGINT, signal.SIG_IGN)
args = sys.argv[1:]
if args == ['--help']:
    sys.stderr.write('ayuda: malo [--write] [--json] archivo...\n')
    sys.exit(0)
if args == ['-h']:
    sys.exit(2)
if args == ['--version']:
    print('\x1b[32mla mejor\x1b[0m')
    sys.exit(0)
if not args:
    print('¿Seguro? [s/N]', flush=True)
    time.sleep(60)
if args[0] == '--write':
    for f in args[1:]:
        texto = open(f).read()
        open(f, 'w').write(texto.upper())
    sys.exit(0)
if args[0].startswith('--'):
    print('opcion rara ' + args[0])
    sys.exit(0)
for f in args:
    try:
        lineas = open(f)
    except OSError:
        print('error: no existe ' + f)
        sys.exit(0)
    for l in lineas:
        print('\x1b[1m' + l.rstrip() + '\x1b[0m')
