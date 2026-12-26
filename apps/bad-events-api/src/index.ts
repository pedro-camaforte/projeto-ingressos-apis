// ⚠️ Exemplo do que NÃO fazer.
// Esta API usa o mesmo banco e os mesmos services da events-api.
// A única diferença está nas rotas: aqui elas não seguem o REST.

import { fileURLToPath } from 'node:url'
import Fastify from 'fastify'
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod'
import { db } from './db.ts'
import { AuthService } from '../../events-api/src/auth/auth.service.ts'
import { authController } from '../../events-api/src/auth/auth.controller.ts'
import { createAuthenticate, createAuthenticateAdmin } from '../../events-api/src/auth/authenticate.ts'
import { EventsService } from '../../events-api/src/events/events.service.ts'
import { VenuesClient } from '../../events-api/src/venues/venues.client.ts'
import { ArtistsService } from '../../events-api/src/artists/artists.service.ts'
import { dev1EventsController } from './events/dev1-events.controller.ts'
import { dev2ArtistsController } from './artists/dev2-artists.controller.ts'

// O mesmo .env da events-api (segredo do JWT)
process.loadEnvFile(fileURLToPath(new URL('../../events-api/.env', import.meta.url)))

const app = Fastify({ logger: true })

app.setValidatorCompiler(validatorCompiler)
app.setSerializerCompiler(serializerCompiler)

// Services: os mesmos da events-api
const authService = new AuthService(db, process.env.JWT_SECRET ?? '')
const eventsService = new EventsService(db, new VenuesClient(process.env.VENUES_ADDRESS ?? 'localhost:50051'))
const artistsService = new ArtistsService(db)

// Login igual ao da events-api
app.decorateRequest('user')
app.decorate('authenticate', createAuthenticate(authService))
app.decorate('authenticateAdmin', createAuthenticateAdmin(authService))
app.register(authController, { authService, secureCookie: false })

// Controllers: cada dev com o seu jeito
app.register(dev1EventsController, { eventsService })
app.register(dev2ArtistsController, { artistsService })

app.listen({ port: 3001 })
