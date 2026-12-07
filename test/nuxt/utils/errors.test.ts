import { describe, expect, it } from 'vitest'
import { isNuxtError } from '#app'
import { createAppError } from '~/utils/errors'

describe('createAppError', () => {
  it('creates a Nuxt error with the message, defaulting to 404', () => {
    const error = createAppError('Capítulo não encontrado')

    expect(isNuxtError(error)).toBe(true)
    expect(error.message).toBe('Capítulo não encontrado')
    expect(error.statusCode).toBe(404)
  })

  it('uses the given status code', () => {
    expect(createAppError('Erro interno', 500).statusCode).toBe(500)
  })

  it('is fatal on the client so the error page replaces the app', () => {
    expect(createAppError('Erro').fatal).toBe(true)
  })
})
