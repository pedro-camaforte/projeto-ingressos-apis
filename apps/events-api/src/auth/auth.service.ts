import { eq } from 'drizzle-orm'
import { jwtVerify, SignJWT } from 'jose'
import { z } from 'zod'
import type { Db } from '../db/client.ts'
import { usersTable } from '../db/schema.ts'
import { UnauthorizedError } from '../errors/http-errors.ts'
import type { LoginRequestDto } from './dtos/auth.dto.ts'
import { verifyPassword } from './password.ts'
import { Role } from './roles.ts'

export const TOKEN_TTL_SECONDS = 24 * 60 * 60 // 24 horas

// O que vai dentro do token. O zod confere isso no verify.
const TokenPayload = z.object({
  sub: z.uuid(), // id do usuário
  role: z.enum(Role),
  iat: z.number(),
  exp: z.number(),
})
export type TokenPayload = z.infer<typeof TokenPayload>

export class AuthService {
  private readonly secret: Uint8Array

  constructor(private readonly db: Db, jwtSecret: string) {
    this.secret = new TextEncoder().encode(jwtSecret)
  }

  // Confere e-mail e senha na tabela users e devolve o usuário e um JWT de 24 horas
  async login({ email, password }: LoginRequestDto) {
    const [user] = await this.db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1)

    if (!user || !(await verifyPassword(password, user.password))) {
      throw new UnauthorizedError('E-mail ou senha inválidos')
    }

    const token = await new SignJWT({ role: user.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime(`${TOKEN_TTL_SECONDS}s`)
      .sign(this.secret)

    const { password: _, ...userWithoutPassword } = user
    return { user: userWithoutPassword, token }
  }

  // Confere assinatura e validade e devolve o que está dentro do token. Qualquer problema vira 401.
  async verify(token: string): Promise<TokenPayload> {
    try {
      const { payload } = await jwtVerify(token, this.secret)
      return TokenPayload.parse(payload)
    } catch {
      throw new UnauthorizedError('Token inválido ou expirado')
    }
  }
}
