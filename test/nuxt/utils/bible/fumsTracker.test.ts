import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { FUMS_SCRIPT_URL, trackFumsView } from '~/utils/bible/fumsTracker'

let appendChild: MockInstance<(node: Node) => Node>

function queuedCalls(): unknown[][] {
  return (window.fumsData ?? []).map(args => Array.from(args as ArrayLike<unknown>))
}

describe('trackFumsView', () => {
  beforeEach(() => {
    // Keeps happy-dom from fetching the real third-party script.
    appendChild = vi.spyOn(document.head, 'appendChild').mockImplementation(node => node)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    delete window.fums
    delete window.fumsData
  })

  it('loads the FUMS script asynchronously on the first view', () => {
    trackFumsView('token-1')

    expect(appendChild).toHaveBeenCalledOnce()
    const script = appendChild.mock.calls[0]![0] as HTMLScriptElement
    expect(script.tagName).toBe('SCRIPT')
    expect(script.src).toBe(FUMS_SCRIPT_URL)
    expect(script.async).toBe(true)
  })

  it('queues the view until the script takes over', () => {
    trackFumsView('token-1')

    expect(queuedCalls()).toEqual([['trackView', 'token-1']])
  })

  it('loads the script only once across views', () => {
    trackFumsView('token-1')
    trackFumsView('token-2')

    expect(appendChild).toHaveBeenCalledOnce()
    expect(queuedCalls()).toEqual([
      ['trackView', 'token-1'],
      ['trackView', 'token-2'],
    ])
  })

  it('hands views to the loaded script instead of the queue', () => {
    const fums = vi.fn()
    window.fums = fums

    trackFumsView('token-1')

    expect(fums).toHaveBeenCalledExactlyOnceWith('trackView', 'token-1')
    expect(appendChild).not.toHaveBeenCalled()
  })
})
