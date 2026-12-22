/**
 * VERIFY (T2) — clona en el SHA fijado, escanea y trata de instalar + compilar SIN secretos, en sandbox.
 *   pnpm apps:verify <id|owner/repo> [...más] [--timeout 900] [--host] [--scanners-docker] [--compose-up] [--no-tests]
 *   pnpm apps:verify --rotate 5      (tanda rotativa: los N del top con verificación más vieja o ausente)
 *   --min-free-gb N: se mide antes de cada app · --max-size-mb N: salta repos más grandes · --keep: no borra los clones
 *
 * Sandbox: por defecto un contenedor efímero `node:24-bookworm-slim` sin variables del host, sin capacidades
 * y solo con el directorio del clon montado. --host corre en la máquina con entorno vacío e --ignore-scripts.
 * Escáneres: osv-scanner, gitleaks y semgrep desde el PATH; con --scanners-docker, sus imágenes oficiales fijadas.
 * Solo T2/T3 se muestran como "verificado": T2 = compila (o compose healthy) y los escáneres no encontraron
 * problemas bloqueantes. Ninguna herramienta automática garantiza "100 % seguro".
 * Toda la lógica vive en src/verify.ts (testeada con mocks); este script solo conecta el entorno real.
 */
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { DEFAULT_MIN_FREE, effectiveFreeBytes, hostDiskPath, resolveTarget } from '../src/clone'
import { startDiskWatchdog, watchdogLimit } from '../src/disk-watchdog'
import { readEntry, readTop, writeEntry } from '../src/entry'
import { ghRest } from '../src/github'
import { VENDOR_DIR, log, parseArgs } from '../src/paths'
import { computeTier } from '../src/score'
import { DEFAULT_VERIFY_OPTS, pickRotation, verifyTarget, type VerifyOpts } from '../src/verify'
import { readBuildRecipes, readOsvReviews, readSemgrepReviews } from '../src/semgrep-reviews'
import { runVerifyBatch } from '../src/verify-batch'
import { minimalHostEnv, realVerifyEnv } from '../src/verify-env'

const USO =
  'Uso: pnpm apps:verify <id|owner/repo> … [--timeout 900] [--host] [--scanners-docker] [--compose-up] [--no-tests]\n' +
  '                      [--min-free-gb 2] [--max-size-mb N] [--keep] | --rotate N'

async function main() {
  const { flags, positional } = parseArgs()
  let ids = positional
  if (flags.rotate) {
    const top = readTop().apps
    // lista completa en orden de rotación: la tanda avanza hasta intentar N apps (los saltos por tamaño no cuentan)
    ids = pickRotation(top.map((a) => ({ id: a.id, verifiedAt: readEntry(a.id)?.verify?.at ?? null })), top.length)
    log(`▶ tanda rotativa: ${flags.rotate} apps de ${ids.length} candidatas`)
  }
  if (!ids.length) {
    console.error(USO)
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
  // vigía durante los builds: el disco del clon y el del anfitrión (C: en WSL), que es el que se llena de verdad
  mkdirSync(VENDOR_DIR, { recursive: true })
  const watched = [VENDOR_DIR, hostDiskPath()].filter((p): p is string => !!p && existsSync(p))
  const stopWatchdog = startDiskWatchdog(watched, minFreeBytes, minimalHostEnv())
  process.on('exit', stopWatchdog)
  log(`▶ vigía de disco: ${watched.join(' y ')} (detiene los contenedores de verify bajo ${(watchdogLimit(minFreeBytes) / 1024 ** 3).toFixed(1)} GiB)`)
  const reviews = readSemgrepReviews()
  const recipes = readBuildRecipes()
  const osvReviews = readOsvReviews()
  const { outcomes, stoppedForDisk } = await runVerifyBatch(
    ids,
    {
      minFreeBytes,
      maxSizeMb: flags['max-size-mb'] ? Number(flags['max-size-mb']) : undefined,
      keep: !!flags.keep,
      limit: flags.rotate ? Number(flags.rotate) : undefined,
    },
    {
      resolve: (id) => resolveTarget(id),
      verify: (t) => verifyTarget(t, { ...opts, semgrepReviewed: reviews[t.id] ?? [], recipe: recipes[t.id], osvReviewed: osvReviews[t.id] ?? [] }, env),
      persist: (t, v) => {
        const entry = readEntry(t.id)
        if (!entry) return log(`  ⚠ ${t.id} no tiene YAML (no está indexado): resultado no persistido`)
        entry.verify = v
        const top = readTop().apps.find((a) => a.id === t.id)
        entry.tier = computeTier({ score: entry.score, verifiedBuildOk: v.tier === 'T2', reviewed: !!top?.reviewed })
        writeEntry(entry)
      },
      // el sandbox corre con el uid del usuario, así que el clon (node_modules incluidos) se puede borrar
      removeClone: (t) => rmSync(join(VENDOR_DIR, t.id), { recursive: true, force: true }),
      freeBytes: () => effectiveFreeBytes(VENDOR_DIR) ?? effectiveFreeBytes('.'),
      repoSizeKb: async (t) => (await ghRest<{ size: number }>(`/repos/${t.repo}`).catch(() => null))?.data.size ?? null,
      log,
    },
  )
  const summary = outcomes.map((o) => {
    if (o.kind === 'skipped') return `${o.id}: ⤼ saltado — ${o.reason}`
    if (o.kind === 'error') return `${o.id}: ✖ error — ${o.message}`
    const v = o.result
    return `${o.id}: ${v.tier === 'T2' ? '✔ T2 (verificado)' : '✖ sin T2'} (pm=${v.packageManager}, estrategia=${v.strategy}, install=${v.installOk}, build=${v.buildOk}, compose=${v.composeHealthy ?? v.composeOk}, ${v.durationSec}s)`
  })
  if (stoppedForDisk) summary.push('⏹ tanda detenida por disco: libera espacio y vuelve a correrla (retoma por los no verificados)')
  log('\nResumen verify:\n  ' + summary.join('\n  '))
  log('Recuerda regenerar el índice: pnpm --filter @puzel/catalog build')
  if (stoppedForDisk || outcomes.some((o) => o.kind === 'error')) process.exitCode = 1
}

void main()
