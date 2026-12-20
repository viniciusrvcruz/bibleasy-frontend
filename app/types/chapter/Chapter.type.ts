import { z } from 'zod'
import { chapterSelectionSchema, chapterSchema, chapterTrackingSchema } from './Chapter.schema'

export type Chapter = z.infer<typeof chapterSchema>
export type ChapterSelection = z.infer<typeof chapterSelectionSchema>
export type ChapterTracking = z.infer<typeof chapterTrackingSchema>
