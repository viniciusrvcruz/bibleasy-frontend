import type { z } from 'zod'
import { VerseImageSchema } from './VerseImage.schema'

export type VerseImage = z.infer<typeof VerseImageSchema>
