import { z } from 'zod'

export enum VerseTitleTypeEnum {
  SECTION = 'section',
  REFERENCE = 'reference',
  TABLE_HEADER = 'table_header',
}

export enum VerseTitlePositionEnum {
  START = 'start',
  END = 'end',
  CUSTOM = 'custom',
}

export const verseTitleSchema = z.object({
  text: z.string(),
  type: z.enum(VerseTitleTypeEnum),
  position: z.enum(VerseTitlePositionEnum).optional(),
  slug: z.string().nullable(),
})