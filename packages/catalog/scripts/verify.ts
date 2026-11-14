/**
 * VERIFY (T2) — clona en el SHA fijado, escanea y trata de instalar + compilar SIN secretos, en sandbox.
 *   pnpm apps:verify <id|owner/repo> [...más] [--timeout 900] [--host] [--scanners-docker] [--compose-up] [--no-tests]
 *   pnpm apps:verify --rotate 5      (tanda rotativa: los N del top con verificación más vieja o ausente)
 *
 * Sandbox: por defecto un contenedor efímero `node:24-bookworm-slim` sin variables del host, sin capacidades
 * y solo con el directorio del clon montado. --host corre en la máquina con entorno vacío e --ignore-scripts.
 * Escáneres: osv-scanner, gitleaks y semgrep desde el PATH; con --scanners-docker, sus imágenes oficiales fijadas.
 * Solo T2/T3 se muestran como "verificado": T2 = compila (o compose healthy) y los escáneres no encontraron
 * problemas bloqueantes. Ninguna herramienta automática garantiza "100 % seguro".
 * Toda la lógica vive en src/verify.ts (testeada con mocks); este script solo conecta el entorno real.
 */
import { DEFAULT_MIN_FREE, resolveTarget } from '../src/clone'
import { readEntry, readTop, writeEntry } from '../src/entry'
import { log, parseArgs } from '../src/paths'
import { computeTier } from '../src/score'
import { DEFAULT_VERIFY_OPTS, pickRotation, verifyTarget, type VerifyOpts } from '../src/verify'
import { realVerifyEnv } from '../src/verify-env'

function main() {
  const { flags, positional } = parseArgs()
  let ids = positional
  if (flags.rotate) {
    const top = readTop().apps
    ids = pickRotation(top.map((a) => ({ id: a.id, verifiedAt: readEntry(a.id)?.verify?.at ?? null })), Number(flags.rotate))
    log(`▶ tanda rotativa: ${ids.join(', ')}`)
  }
  if (!ids.length) {
    console.error('Uso: pnpm apps:verify <id|owner/repo> … [--timeout 900] [--host] [--scanners-docker] [--compose-up] [--no-tests] | --rotate N')
    process.exit(2)
  }
  const opts: VerifyOpts = {
    ...DEFAULT_VERIFY_OPTS,
    timeout: Number(flags.timeout ?? DEFAULT_VERIFY_OPTS.timeout),
    host: !!flags.host,
    scannersDocker: !!flags['scanners-docker'],
    composeUp: !!flags['compose-up'],
    runTests: !flags['no-tests'],
  }
  const minFreeBytes = flags['min-free-gb'] ? Number(flags['min-free-gb']) * 1024 ** 3 : DEFAULT_MIN_FREE
  const env = realVerifyEnv({ minFreeBytes }, log)
  const summary: string[] = []
  let anyError = false
  for (const id of ids) {
    log(`▶ verify ${id}`)
    try {
      const t = resolveTarget(id)
      const v = verifyTarget(t, opts, env)
      const entry = readEntry(t.id)
      if (entry) {
        entry.verify = v
        const top = readTop().apps.find((a) => a.id === t.id)
        entry.tier = computeTier({ score: entry.score, verifiedBuildOk: v.tier === 'T2', reviewed: !!top?.reviewed })
        writeEntry(entry)
      } else log(`  ⚠ ${t.id} no tiene YAML (no está indexado): resultado no persistido`)
      summary.push(
        `${id}: ${v.tier === 'T2' ? '✔ T2 (verificado)' : '✖ sin T2'} (pm=${v.packageManager}, estrategia=${v.strategy}, install=${v.installOk}, build=${v.buildOk}, compose=${v.composeHealthy ?? v.composeOk}, ${v.durationSec}s)`,
      )
    } catch (e) {
      anyError = true
      const msg = (e as Error).message.split('\n')[0] ?? ''
      summary.push(`${id}: ✖ error — ${msg}`)
      if (msg.startsWith('disco casi lleno')) break
    }
  }
  log('\nResumen verify:\n  ' + summary.join('\n  '))
  log('Recuerda regenerar el índice: pnpm --filter @tgh/catalog build')
  if (anyError) process.exitCode = 1
}

main()
