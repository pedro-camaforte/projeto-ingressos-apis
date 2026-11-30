import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod'
import { z } from 'zod'
import { artistsTable } from '../../db/schema.ts'

// Resposta: o artista como está no banco
export const ArtistResponseDto = createSelectSchema(artistsTable)

// POST: id, registeredAt e active são decididos pela API
export const CreateArtistRequestDto = createInsertSchema(artistsTable)
  .omit({ id: true, registeredAt: true, active: true })
export type CreateArtistRequestDto = z.infer<typeof CreateArtistRequestDto>

// PATCH: tudo opcional; id e registeredAt não mudam
export const UpdateArtistRequestDto = createUpdateSchema(artistsTable)
  .omit({ id: true, registeredAt: true })
export type UpdateArtistRequestDto = z.infer<typeof UpdateArtistRequestDto>
