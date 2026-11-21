import { existsSync, readFileSync } from 'node:fs'

import { parse as parseYaml } from 'yaml'
import { z } from 'zod'

import { P } from './paths'
import type { BuildRecipe, SemgrepReview } from './verify'

/**
 * `data/semgrep-reviews.yml`: hallazgos Semgrep ERROR que una persona revisó y marcó como falsos positivos.
 * Cada uno se ata a regla + archivo + huella (archivo completo + posición): si el archivo cambia, vuelve a bloquear T2.
 */
const ReviewFile = z.record(
  z.string(),
  z.array(z.object({ rule: z.string(), path: z.string(), hash: z.string(), reason: z.string().min(10), reviewedAt: z.string() })),
)

export function parseSemgrepReviews(text: string): Record<string, SemgrepReview[]> {
  return ReviewFile.parse(parseYaml(text) ?? {})
}

export function readSemgrepReviews(path = P.semgrepReviews): Record<string, SemgrepReview[]> {
  return existsSync(path) ? parseSemgrepReviews(readFileSync(path, 'utf8')) : {}
}

/** `data/build-recipes.yml`: ajustes de build por app, revisados a mano y con motivo. */
const RecipeFile = z.record(
  z.string(),
  z.object({ build: z.string().optional(), env: z.record(z.string(), z.string()).optional(), reason: z.string().min(10) }),
)

export function parseBuildRecipes(text: string): Record<string, BuildRecipe> {
  return RecipeFile.parse(parseYaml(text) ?? {})
}

export function readBuildRecipes(path = P.buildRecipes): Record<string, BuildRecipe> {
  return existsSync(path) ? parseBuildRecipes(readFileSync(path, 'utf8')) : {}
}
