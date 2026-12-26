import type { FastifyRequest } from 'fastify'
import { ForbiddenError, UnauthorizedError } from '../errors/http-errors.ts'
import { getCookie } from '../utils/cookies.ts'
import type { AuthService, TokenPayload } from './auth.service.ts'
import { Role } from './roles.ts'

export const AUTH_COOKIE = 'auth-token'

// Ensina o TypeScript que o Fastify ganhou app.authenticate, app.authenticateAdmin e request.user
declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest) => Promise<void>
    authenticateAdmin: (request: FastifyRequest) => Promise<void>
  }
  interface FastifyRequest {
    user: TokenPayload // preenchido pelo authenticate: só use em rota privada
  }
}

// Hook que roda antes da rota: lê o cookie auth-token e confere o token.
// Uso na rota: app.get('/events', { onRequest: [app.authenticate] }, ...)
export function createAuthenticate(authService: AuthService) {
  return async (request: FastifyRequest) => {
    const token = getCookie(request.headers.cookie, AUTH_COOKIE)

    if (!token) {
      throw new UnauthorizedError('Faça login: cookie auth-token ausente')
    }

    request.user = await authService.verify(token)
  }
}

// Para as rotas /admin: além do login, exige o papel de admin. A Ana logada recebe 403.
export function createAuthenticateAdmin(authService: AuthService) {
  const authenticate = createAuthenticate(authService)

  return async (request: FastifyRequest) => {
    await authenticate(request)

    if (request.user.role !== Role.ADMIN) {
      throw new ForbiddenError('Só admin')
    }
  }
}
