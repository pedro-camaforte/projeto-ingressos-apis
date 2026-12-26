import { env } from './env.ts'
import Fastify from 'fastify'
import fastifySwagger from '@fastify/swagger'
import fastifySwaggerUi from '@fastify/swagger-ui'
import { createJsonSchemaTransform, serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod'
import { db } from './db/client.ts'
import { AuthService } from './auth/auth.service.ts'
import { authController } from './auth/auth.controller.ts'
import { createAuthenticate, createAuthenticateAdmin } from './auth/authenticate.ts'
import { EventsService } from './events/events.service.ts'
import { eventsController } from './events/events.controller.ts'
import { publicEventsController } from './events/public-events.controller.ts'
import { ArtistsService } from './artists/artists.service.ts'
import { artistsController } from './artists/artists.controller.ts'
import { VenuesClient } from './venues/venues.client.ts'
import { TicketsService } from './tickets/tickets.service.ts'
import { SectorsService } from './sectors/sectors.service.ts'
import { sectorsController } from './sectors/sectors.controller.ts'
import { PurchasesService } from './purchases/purchases.service.ts'
import { purchasesController } from './purchases/purchases.controller.ts'
import { MessagePublisher } from './messaging/message-publisher.ts'
import { PartnersService } from './partners/partners.service.ts'
import { graphqlController } from './graphql/graphql.controller.ts'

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
  // O /graphql descreve o corpo sem zod, e o conversor quebra com ele: fica fora do Swagger
  transform: createJsonSchemaTransform({ skipList: ['/graphql'] }),
})
app.register(fastifySwaggerUi, { routePrefix: '/docs' })

// Services
const authService = new AuthService(db, env.JWT_SECRET)
const venuesClient = new VenuesClient(env.VENUES_ADDRESS)
const eventsService = new EventsService(db, venuesClient)
const artistsService = new ArtistsService(db)
const ticketsService = new TicketsService(db)
const partnersService = new PartnersService(db)
const sectorsService = new SectorsService(db, eventsService)
const publisher = new MessagePublisher(env.RABBITMQ_URL, app.log)
const purchasesService = new PurchasesService(db, eventsService, venuesClient, publisher)

// Autenticação: app.authenticate (logado) e app.authenticateAdmin (só admin) ficam disponíveis para as rotas privadas (antes de registrar os controllers)
app.decorateRequest('user')
app.decorate('authenticate', createAuthenticate(authService))
app.decorate('authenticateAdmin', createAuthenticateAdmin(authService))

// Controllers
app.register(authController, { authService, secureCookie: env.COOKIE_SECURE })
app.register(eventsController, { eventsService })
app.register(publicEventsController, { eventsService })
app.register(artistsController, { artistsService })
app.register(sectorsController, { sectorsService })
app.register(purchasesController, { purchasesService })

// GraphQL dos parceiros: usa os mesmos services do REST
app.register(graphqlController, { authService, partnersService, eventsService, artistsService, ticketsService, venuesClient })

const bootstrap = async () => {
  try {
    await publisher.connect()
    await app.listen({ port: 3000 })
  } catch (error) {
    app.log.error(error)
    process.exit(1)
  }
}

bootstrap()
