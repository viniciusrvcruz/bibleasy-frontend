import { afterEach, describe, expect, it, vi } from 'vitest'

const validEnv = {
  NUXT_PUBLIC_API_BASE_URL: 'http://localhost:8080',
  NUXT_API_BASE_URL: 'http://bible_api:8080',
  NUXT_API_KEY: 'secret',
  NUXT_PUBLIC_DEFAULT_VERSION_ABBREVIATION: 'ARA',
}

type EnvVars = { [K in keyof typeof validEnv]?: string | undefined }

// env.ts parses at import time, so each case stubs the variables and
// imports a fresh copy of the module.
async function loadEnv(vars: EnvVars) {
  for (const [name, value] of Object.entries(vars)) {
    vi.stubEnv(name, value)
  }
  vi.resetModules()

  const { env } = await import('~/utils/env')
  return env
}

describe('env', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('parses a complete environment and drops unrelated variables', async () => {
    await expect(loadEnv(validEnv)).resolves.toEqual(validEnv)
  })

  it('accepts the optional variables being absent', async () => {
    const env = await loadEnv({
      ...validEnv,
      NUXT_API_BASE_URL: undefined,
      NUXT_PUBLIC_DEFAULT_VERSION_ABBREVIATION: undefined,
    })

    expect(env).toEqual({
      NUXT_PUBLIC_API_BASE_URL: validEnv.NUXT_PUBLIC_API_BASE_URL,
      NUXT_API_KEY: validEnv.NUXT_API_KEY,
    })
  })

  it.each([
    ['NUXT_PUBLIC_API_BASE_URL is missing', { NUXT_PUBLIC_API_BASE_URL: undefined }, 'NUXT_PUBLIC_API_BASE_URL'],
    ['NUXT_PUBLIC_API_BASE_URL is not a URL', { NUXT_PUBLIC_API_BASE_URL: 'localhost' }, 'NUXT_PUBLIC_API_BASE_URL'],
    ['NUXT_API_BASE_URL is not a URL', { NUXT_API_BASE_URL: 'bible_api' }, 'NUXT_API_BASE_URL'],
    ['NUXT_API_KEY is missing', { NUXT_API_KEY: undefined }, 'NUXT_API_KEY'],
  ])('throws when %s', async (_, overrides, variable) => {
    await expect(loadEnv({ ...validEnv, ...overrides })).rejects.toThrow(variable)
  })
})
