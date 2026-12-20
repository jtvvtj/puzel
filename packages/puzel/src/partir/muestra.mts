/**
 * Prueba una forma con apps reales elegidas al azar: las baja, las copia sin IA, las arma y les saca foto.
 *   tsx src/partir/muestra.mts <forma> <raiz|sub> <cuántas> [semilla] [carpeta de salida]
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, statfsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { BASES_PATH } from '../paths'
import { fotosDe } from './fotos'
import { preparar } from './index'

const [forma, donde, n, semilla = '1', sale = '/tmp/puzel-muestra'] = process.argv.slice(2)
const b = JSON.parse(readFileSync(BASES_PATH, 'utf8')) as Record<string, { forma: string; carpeta: string }>
// cada semilla da un orden distinto de verdad (el generador de antes daba casi la misma lista con semillas parecidas)
const azar = (r: string) => createHash('sha256').update(`${semilla}:${r}`).digest('hex')
const xs = forma!.includes('/') ? forma!.split(',') : Object.entries(b).filter(([, x]) => x.forma === forma && !!x.carpeta === (donde === 'sub')).map(([r]) => r).map((r) => [azar(r), r] as const).sort(([a], [c]) => a.localeCompare(c)).slice(0, Number(n)).map(([, r]) => r)
mkdirSync(sale, { recursive: true })
let bien = 0
for (const r of xs) {
  // el disco de Windows se llena con lo que se instala: con menos de 6 GB libres se para
  if (existsSync('/mnt/c')) {
    const d = statfsSync('/mnt/c')
    if ((d.bavail * d.bsize) / 1e9 < 6) { console.log('PARO: queda poco espacio en el disco C:'); break }
  }
  const id = r.replace('/', '__')
  const d = join(sale, id)
  rmSync(d, { recursive: true, force: true })
  let dice = ''
  try {
    const p = await preparar(r, d, { nombre: 'Prueba' })
    let v = spawnSync('npm', ['run', 'build'], { cwd: d, encoding: 'utf8', timeout: 240_000 })
    // para mirarla basta con que la arme Vite: los tipos los arregla después la IA
    const tipos = v.status !== 0
    if (tipos) v = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { cwd: d, encoding: 'utf8', timeout: 240_000 })
    writeFileSync(join(sale, `armado-${id}.txt`), `${v.stdout}\n${v.stderr}`.slice(-20_000))
    const salida = `${v.stdout}\n${v.stderr}`
    const despues = salida.slice(Math.max(0, salida.indexOf('error during build')))
    if (v.status !== 0) dice = `NO ARMA ${despues.split('\n').filter((l) => l.trim() && !/^\s*at |aggregateBinding|unwrapBinding|errors: \[|│|╭|╰|─/.test(l)).slice(0, 6).join(' ¦ ').slice(0, 900)}`
    else {
      const f = await fotosDe(d, join(sale, 'fotos', id))
      dice = `${f.malas ? 'SE VE MAL' : 'BIEN'}${tipos ? ' (con errores de tipos)' : ''} ${p.paginas} páginas, ${f.bien} se ven${f.malas ? `, ${f.malas} no: ${f.dice.slice(0, 400)}` : ''}${f.detalles ? ` | detalles (${f.detalles}): ${f.detalle.slice(0, 300)}` : ''}`
      if (f.bien > 0 && f.malas <= f.bien) bien++
    }
  } catch (e) {
    dice = `NO COPIA ${e instanceof Error ? e.message.slice(0, 300) : e}`
  }
  console.log(`${r}: ${dice}`)
  // cada copia pesa: se guardan solo las fotos y lo que dijo al armarla (CONSERVAR=1 la deja para mirarla)
  if (existsSync(d)) rmSync(process.env.CONSERVAR ? join(d, 'node_modules') : d, { recursive: true, force: true })
}
console.log(`${bien} de ${xs.length}`)
writeFileSync(join(sale, `resumen-${forma!.replace(/\W/g, '_').slice(0, 30)}-${donde}.txt`), `${bien} de ${xs.length}\n`)
process.exit(0)
