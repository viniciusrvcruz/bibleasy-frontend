import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { useSupportService, type SupportCreatePayload } from '~/composables/services/useSupportService'

const { post } = vi.hoisted(() => ({
  post: vi.fn(),
}))

// The test runtime can't forward a multipart body to registerEndpoint, so the
// FormData is inspected at the useApi boundary instead.
mockNuxtImport('useApi', () => () => ({ post }))

function create(overrides: Partial<SupportCreatePayload> = {}) {
  useSupportService().create({
    type: 'bug',
    description: 'Texto quebrado',
    files: [],
    ...overrides,
  })

  expect(post).toHaveBeenCalledOnce()
  const [url, body] = post.mock.calls[0]!

  return { url, body: body as FormData }
}

describe('useSupportService', () => {
  afterEach(() => {
    post.mockReset()
  })

  it('posts the report as multipart form data to the support endpoint', () => {
    const { url, body } = create()

    expect(url).toBe('support')
    expect(body).toBeInstanceOf(FormData)
    expect(body.get('type')).toBe('bug')
    expect(body.get('description')).toBe('Texto quebrado')
  })

  it('returns the request promise so callers can await it', async () => {
    post.mockResolvedValueOnce({ ok: true })

    await expect(useSupportService().create({ type: 'bug', description: 'x', files: [] }))
      .resolves.toEqual({ ok: true })
  })

  it('trims the description', () => {
    const { body } = create({ description: '  com espaços \n' })

    expect(body.get('description')).toBe('com espaços')
  })

  it('sends the trimmed email when provided', () => {
    const { body } = create({ email: '  leitor@exemplo.com ' })

    expect(body.get('email')).toBe('leitor@exemplo.com')
  })

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['blank', '   '],
  ])('omits the email when it is %s', (_, email) => {
    const { body } = create({ email })

    expect(body.has('email')).toBe(false)
  })

  it('appends every file under files[]', () => {
    const first = new File(['a'], 'print.png', { type: 'image/png' })
    const second = new File(['b'], 'log.txt', { type: 'text/plain' })

    const { body } = create({ files: [first, second] })

    expect(body.getAll('files[]').map(file => (file as File).name)).toEqual(['print.png', 'log.txt'])
  })

  it('sends no files[] entry without attachments', () => {
    const { body } = create({ files: [] })

    expect(body.has('files[]')).toBe(false)
  })
})
