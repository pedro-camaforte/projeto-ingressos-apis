import { z } from 'zod'

export const ErrorResponseDto = z.object({
  statusCode: z.number(),
  error: z.string(),
  message: z.string(),
})
