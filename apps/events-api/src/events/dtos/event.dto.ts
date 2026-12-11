import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod'
import { z } from 'zod'
import { eventsTable } from '../../db/schema.ts'

// Os schemas saem da tabela. Só ajustamos o que a API muda.
const isoDate = z.iso.datetime({ offset: true }) // ex.: 2026-08-15T21:00:00-03:00

// Resposta: o evento como está no banco
export const EventResponseDto = createSelectSchema(eventsTable)

// Resposta pública: sem o campo active (o público só vê eventos ativos)
export const PublicEventResponseDto = EventResponseDto.omit({ active: true })

// POST: id, slug e active são decididos pela API, não pelo cliente
export const CreateEventRequestDto = createInsertSchema(eventsTable, { date: isoDate, artistId: z.uuid(), venueId: z.uuid().optional() })
  .omit({ id: true, slug: true, active: true })
export type CreateEventRequestDto = z.infer<typeof CreateEventRequestDto>

// PATCH: tudo opcional. id e slug não mudam.
export const UpdateEventRequestDto = createUpdateSchema(eventsTable, { date: isoDate.optional(), artistId: z.uuid().optional(), venueId: z.uuid().optional() })
  .omit({ id: true, slug: true })
export type UpdateEventRequestDto = z.infer<typeof UpdateEventRequestDto>
