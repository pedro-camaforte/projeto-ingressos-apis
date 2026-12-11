import { z } from 'zod'

// O layout que vem do venues (gRPC) e sai para a Ana em JSON
const SeatDto = z.object({
  id: z.number(),
  sector: z.string(),
  row: z.string(),
  number: z.number(),
  category: z.string(),
  x: z.number(),
  y: z.number(),
  accessible: z.boolean(),
})

export const LayoutResponseDto = z.object({
  venueId: z.string(),
  name: z.string(),
  seats: z.array(SeatDto),
})
