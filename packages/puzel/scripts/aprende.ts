/**
 * Arma data/aprende.json desde el README de codecrafters-io/build-your-own-x (CC0: la lista es de dominio público).
 * Solo guarda tema, título, lenguajes y enlace de cada tutorial; los tutoriales se enlazan, no se copian.
 *   npx tsx scripts/aprende.ts [README.md local]
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { APRENDE_PATH, FUENTE, leerTutoriales, temas, type AprendeArchivo } from '../src/aprende'

const local = process.argv[2]
const md = local ? readFileSync(local, 'utf8') : await (await fetch('https://raw.githubusercontent.com/codecrafters-io/build-your-own-x/master/README.md')).text()
if (!/To the extent possible under law[\s\S]*waived all copyright/.test(md)) throw new Error('La lista ya no dice que es de dominio público (CC0): revisar antes de usarla.')
const tutoriales = leerTutoriales(md)
const a: AprendeArchivo = { fuente: FUENTE, licencia: 'CC0-1.0', generado: new Date().toISOString().slice(0, 10), tutoriales }
writeFileSync(APRENDE_PATH, JSON.stringify(a, null, 1) + '\n')
console.log(`${tutoriales.length} tutoriales en ${temas(a).length} temas → ${APRENDE_PATH}`)
