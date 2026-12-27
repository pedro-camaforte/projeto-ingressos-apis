import { z } from 'zod'
import { UserStatus } from '../user-status.ts'

export const UserResponseDto = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  status: z.enum(UserStatus),
})
export type UserResponseDto = z.infer<typeof UserResponseDto>

export const UpdateUserRequestDto = z.object({
  status: z.enum(UserStatus),
})
