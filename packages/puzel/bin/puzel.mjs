#!/usr/bin/env node
// Puzel corre directo desde el TypeScript del monorepo de tgh (tsx), sin paso de build.
import { register } from 'tsx/esm/api'
register()
await import('../src/cli.ts')
