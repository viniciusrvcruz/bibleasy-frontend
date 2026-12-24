import { z } from 'zod'

export const VerseImageSchema = z.object({
  id: z.string(),
  passage_id: z.string(),
  urls: z.object({
    thumb: z.url(),
    card: z.url(),
    full: z.url(),
  }),
  width: z.int().positive(),
  height: z.int().positive(),
  aspect_ratio: z.number().positive(),
  attribution: z.string().nullable(),
})

export const VerseImageListSchema = z.array(VerseImageSchema)
