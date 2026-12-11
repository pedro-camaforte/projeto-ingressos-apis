import { env } from './env.ts'
import Fastify from 'fastify'
import fastifySwagger from '@fastify/swagger'
import fastifySwaggerUi from '@fastify/swagger-ui'
import { jsonSchemaTransform, serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod'
import { db } from './db/client.ts'
import { AuthService } from './auth/auth.service.ts'
import { authController } from './auth/auth.controller.ts'
import { createAuthenticate } from './auth/authenticate.ts'
import { EventsService } from './events/events.service.ts'
import { eventsController } from './events/events.controller.ts'
import { publicEventsController } from './events/public-events.controller.ts'
import { ArtistsService } from './artists/artists.service.ts'
import { artistsController } from './artists/artists.controller.ts'
import { VenuesClient } from './venues/venues.client.ts'

const app = Fastify({
  logger: true
}).withTypeProvider<ZodTypeProvider>()

app.setValidatorCompiler(validatorCompiler)
app.setSerializerCompiler(serializerCompiler)

// Swagger: os schemas das rotas viram a documentação OpenAPI, e a página fica em /docs
app.register(fastifySwagger, {
  openapi: {
    info: { title: 'API de eventos', version: '1.0.0' },
  },
  transform: jsonSchemaTransform,
})
app.register(fastifySwaggerUi, { routePrefix: '/docs' })

// Services
const authService = new AuthService(db, env.JWT_SECRET)
const venuesClient = new VenuesClient(env.VENUES_ADDRESS)
const eventsService = new EventsService(db, venuesClient)
const artistsService = new ArtistsService(db)

// Autenticação: app.authenticate fica disponível para as rotas privadas (antes de registrar os controllers)
app.decorateRequest('user', null)
app.decorate('authenticate', createAuthenticate(authService))

// Controllers
app.register(authController, { authService, secureCookie: env.COOKIE_SECURE })
app.register(eventsController, { eventsService })
app.register(publicEventsController, { eventsService })
app.register(artistsController, { artistsService })

const bootstrap = async () => {
  try {
    await app.listen({ port: 3000 })
  } catch (error) {
    app.log.error(error)
    process.exit(1)
  }
}

bootstrap()
