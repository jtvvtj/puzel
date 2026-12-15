import { describe, expect, it } from 'vitest'
import { buildInfraIndex, detectInfra } from '../src/infra'

describe('infra del catálogo', () => {
  it('reconoce la infra por archivos de la raíz y dependencias', () => {
    expect(detectInfra(['wrangler.toml', 'package.json'], [])).toEqual(['cloudflare'])
    expect(detectInfra(['vercel.json'], ['@supabase/supabase-js'])).toEqual(['vercel', 'supabase'])
    expect(detectInfra(['docker-compose.yml', 'fly.toml'], null)).toEqual(['fly', 'docker'])
    expect(detectInfra(['sst.config.ts'], [])).toEqual(['aws'])
    // carpetas genéricas como «infra» o «deploy» no cuentan (demasiados falsos positivos)
    expect(detectInfra(['infra', 'deploy'], [])).toEqual([])
    expect(detectInfra(null, null)).toEqual([])
  })
  it('arma el índice solo con las apps que tienen alguna', () => {
    const idx = buildInfraIndex({ repos: { 'a/b': { rootFiles: ['netlify.toml'] }, 'c/d': { rootFiles: ['README.md'] } } })
    expect(idx).toEqual({ a__b: ['netlify'] })
  })
})
