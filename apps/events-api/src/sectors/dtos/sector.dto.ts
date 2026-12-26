import { createInsertSchema, createSelectSchema } from 'drizzle-orm/zod'
import { z } from 'zod'
import { sectorsTable } from '../../db/schema.ts'

export const SectorResponseDto = createSelectSchema(sectorsTable)

export const PublicSectorResponseDto = SectorResponseDto.omit({ eventId: true })

export const CreateSectorRequestDto = createInsertSchema(sectorsTable, {
  name: z.string().min(1),
  price: z.int().nonnegative(),
}).omit({ id: true, eventId: true })
export type CreateSectorRequestDto = z.infer<typeof CreateSectorRequestDto>
