import { env } from './env.ts'
import Fastify from 'fastify'
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod'
import { db } from './db/client.ts'
import { AuthService } from './auth/auth.service.ts'
import { authController } from './auth/auth.controller.ts'
import { createAuthenticate } from './auth/authenticate.ts'

const app = Fastify({
  logger: true
}).withTypeProvider<ZodTypeProvider>()

app.setValidatorCompiler(validatorCompiler)
app.setSerializerCompiler(serializerCompiler)

// Services
const authService = new AuthService(db, env.JWT_SECRET)

// Autenticação: app.authenticate fica disponível para as rotas privadas (antes de registrar os controllers)
app.decorateRequest('user', null)
app.decorate('authenticate', createAuthenticate(authService))

// Controllers
app.register(authController, { authService, secureCookie: env.COOKIE_SECURE })

const bootstrap = async () => {
  try {
    await app.listen({ port: 3000 })
  } catch (error) {
    app.log.error(error)
    process.exit(1)
  }
}

bootstrap()
