import type { FastifyRequest } from 'fastify'
import { UnauthorizedError } from '../errors/http-errors.ts'
import { getCookie } from '../utils/cookies.ts'
import type { AuthService, TokenPayload } from './auth.service.ts'

export const AUTH_COOKIE = 'auth-token'

// Ensina o TypeScript que o Fastify ganhou app.authenticate e request.user
declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest) => Promise<void>
  }
  interface FastifyRequest {
    user: TokenPayload | null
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
