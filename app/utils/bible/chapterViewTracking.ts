import type { ChapterTracking } from '~/types/chapter/Chapter.type'
import { trackFumsView } from './fumsTracker'

type ChapterViewTracker = (token: string) => void

// A provider the frontend doesn't know yet is skipped rather than breaking reading.
const trackersByProvider = new Map<string, ChapterViewTracker>([
  ['fums', trackFumsView],
])

export function trackChapterView(tracking: ChapterTracking | null | undefined): void {
  if (!import.meta.client || !tracking) return

  trackersByProvider.get(tracking.provider)?.(tracking.token)
}
