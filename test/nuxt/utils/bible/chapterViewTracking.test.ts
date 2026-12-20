import { afterEach, describe, expect, it, vi } from 'vitest'
import { trackChapterView } from '~/utils/bible/chapterViewTracking'
import { trackFumsView } from '~/utils/bible/fumsTracker'

vi.mock('~/utils/bible/fumsTracker', () => ({
  trackFumsView: vi.fn(),
}))

describe('trackChapterView', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('reports a FUMS chapter view with its token', () => {
    trackChapterView({ provider: 'fums', token: 'token-1' })

    expect(trackFumsView).toHaveBeenCalledExactlyOnceWith('token-1')
  })

  it.each([null, undefined])('does nothing when the chapter has no tracking (%s)', (tracking) => {
    trackChapterView(tracking)

    expect(trackFumsView).not.toHaveBeenCalled()
  })

  it('ignores a provider the reader does not know', () => {
    expect(() => trackChapterView({ provider: 'unknown', token: 'token-1' })).not.toThrow()
    expect(trackFumsView).not.toHaveBeenCalled()
  })

  it('ignores names inherited from Object.prototype', () => {
    expect(() => trackChapterView({ provider: 'constructor', token: 'token-1' })).not.toThrow()
    expect(trackFumsView).not.toHaveBeenCalled()
  })
})
