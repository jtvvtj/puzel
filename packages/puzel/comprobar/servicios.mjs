// Corre dentro del encierro de la IA: une su entrada y salida con el relevo del puente de servicios de Puzel
// (src/puente-servicios.ts). Para la IA es un MCP más; la sesión de cada cuenta queda afuera.
//   node servicios.mjs <socket>
import { connect } from 'node:net'

const s = connect(process.argv[2] ?? '/tmp/red/servicios.sock')
s.on('error', (e) => (console.error(`No llego a los servicios de Puzel: ${e.message}. ¿Puzel está abierto?`), process.exit(1)))
process.stdin.pipe(s)
s.pipe(process.stdout)
s.on('close', () => process.exit(0))
process.stdin.on('end', () => s.end())
