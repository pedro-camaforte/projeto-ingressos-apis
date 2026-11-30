import { createSelectSchema } from 'drizzle-orm/zod'
import { z } from 'zod'
import { usersTable } from '../../db/schema.ts'

export const LoginRequestDto = z.object({
  email: z.email(),
  password: z.string().min(1),
})
export type LoginRequestDto = z.infer<typeof LoginRequestDto>

// O token vai no cookie; o corpo devolve só quem logou (sem a senha)
export const LoginResponseDto = createSelectSchema(usersTable).omit({ password: true })
