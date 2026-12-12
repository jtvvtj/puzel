/** Genera packages/puzel/dist/index.json desde el manifest del registry. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { buildIndex, type Manifest } from '../src/build'
import { INDEX_PATH, MANIFEST_PATH, REGISTRY_DIR, assertLibrary } from '../src/paths'

assertLibrary()
const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) as Manifest
const index = buildIndex(manifest, (rel) => {
  try {
    return readFileSync(join(REGISTRY_DIR, rel), 'utf8')
  } catch {
    return null
  }
})
mkdirSync(dirname(INDEX_PATH), { recursive: true })
writeFileSync(INDEX_PATH, JSON.stringify(index))
const big = index.groups.filter((g) => g.pieces.length > 1)
console.log(`✔ ${index.pieces.length} piezas · ${index.groups.length} grupos (${big.length} con variantes) → ${INDEX_PATH}`)
