import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { TOKEN_TTL_SECONDS, type AuthService } from './auth.service.ts'
import { AUTH_COOKIE } from './authenticate.ts'
import { LoginRequestDto, LoginResponseDto } from './dtos/auth.dto.ts'
import { ErrorResponseDto } from '../errors/error-response.dto.ts'
import { serializeCookie } from '../utils/cookies.ts'

type AuthControllerOptions = {
  authService: AuthService
  secureCookie: boolean
}

export const authController: FastifyPluginAsyncZod<AuthControllerOptions> = async (app, { authService, secureCookie }) => {

  app.post('/auth/login', {
    schema: {
      body: LoginRequestDto,
      response: {
        200: LoginResponseDto,
        401: ErrorResponseDto,
      },
    },
  }, async (request, reply) => {
    const { user, token } = await authService.login(request.body)

    reply.header('Set-Cookie', serializeCookie(AUTH_COOKIE, token, { maxAge: TOKEN_TTL_SECONDS, secure: secureCookie }))
    return user
  })
}
