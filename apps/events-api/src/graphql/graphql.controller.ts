import { readFileSync } from 'node:fs'
import type { FastifyPluginAsync } from 'fastify'
import mercurius, { type IResolvers } from 'mercurius'
import type { AuthService } from '../auth/auth.service.ts'
import type { PartnersService } from '../partners/partners.service.ts'
import { createIdentifyViewer, createLoaders, type LoaderServices } from './graphql.context.ts'
import { createEventsResolvers } from '../events/events.resolvers.ts'
import { createArtistsResolvers } from '../artists/artists.resolvers.ts'

type GraphqlControllerOptions = LoaderServices & {
  authService: AuthService
  partnersService: PartnersService
}

// O contrato da API, o mesmo arquivo que podemos entregar aos parceiros
const schema = readFileSync(new URL('./schema.graphql', import.meta.url), 'utf8')

// Junta os resolvers dos módulos tipo por tipo: dois módulos com Query somam os campos, em vez de um apagar o outro
const mergeResolvers = (...modules: IResolvers[]): IResolvers => {
  const merged: Record<string, object> = {}

  for (const module of modules) {
    for (const [type, fields] of Object.entries(module)) {
      merged[type] = { ...merged[type], ...fields }
    }
  }

  return merged
}

// Um endpoint só: POST /graphql. O playground (GraphiQL) fica em /graphiql.
export const graphqlController: FastifyPluginAsync<GraphqlControllerOptions> = async (app, services) => {
  const identifyViewer = createIdentifyViewer(services.authService, services.partnersService)

  // O zod fica nos controllers REST: aqui quem confere a consulta é o próprio GraphQL
  app.setValidatorCompiler(() => () => true)
  app.setSerializerCompiler(() => (data) => JSON.stringify(data))

  app.register(mercurius, {
    schema,
    resolvers: mergeResolvers(
      createEventsResolvers(services.eventsService),
      createArtistsResolvers(services.artistsService),
    ),
    // Uma rota só: não dá para proteger pela URL. Sem identificação, 401 antes dos resolvers.
    context: async (request) => ({
      viewer: await identifyViewer(request),
      loaders: createLoaders(services),
    }),
    graphiql: true,
    // 7 é o mínimo: a introspecção do GraphiQL já tem profundidade 7
    queryDepth: 7,
  })
}
