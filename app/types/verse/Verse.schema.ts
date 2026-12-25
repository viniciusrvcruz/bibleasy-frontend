import { z } from 'zod'
import { BookAbbreviation } from '~/utils/bible/book'
import { verseReferenceSchema } from '../verseReference/VerseReference.schema'
import { verseTitleSchema } from '../verseTitle/verseTitle.schema'

export const verseSchema = z.object({
  id: z.int(),
  number: z.int(),
  number_end: z.int().nullish(),
  prefix: z.string().nullish(),
  text: z.string(),
  references: z.array(verseReferenceSchema).optional(),
  titles: z.array(verseTitleSchema).optional(),
})

export const verseSelectionSchema = z.object({
  book: z.enum(BookAbbreviation),
  chapter: z.number().int().positive(),
  verse: z.number().int().positive(),
})
