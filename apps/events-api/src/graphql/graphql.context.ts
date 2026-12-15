import type { FastifyRequest } from 'fastify'
import type { AuthService } from '../auth/auth.service.ts'
import type { PartnersService } from '../partners/partners.service.ts'
import { Role } from '../auth/roles.ts'
import { AUTH_COOKIE } from '../auth/authenticate.ts'
import { ForbiddenError, UnauthorizedError } from '../errors/http-errors.ts'
import { getCookie } from '../utils/cookies.ts'
import type { ArtistsService } from '../artists/artists.service.ts'
import type { EventsService } from '../events/events.service.ts'
import type { TicketsService } from '../tickets/tickets.service.ts'
import type { VenuesClient } from '../venues/venues.client.ts'
import { createArtistsLoaders } from '../artists/artists.loaders.ts'
import { createEventsLoaders } from '../events/events.loaders.ts'
import { createTicketsLoaders } from '../tickets/tickets.loaders.ts'
import { createVenuesLoaders } from '../venues/venues.loaders.ts'

export type Viewer =
  | { role: typeof Role.ADMIN; userId: string }
  | { role: 'partner'; partnerId: string; partnerName: string }

export type LoaderServices = {
  artistsService: ArtistsService
  eventsService: EventsService
  ticketsService: TicketsService
  venuesClient: VenuesClient
}

// Loaders novos a cada requisição: o cache do DataLoader não vaza entre parceiros
export const createLoaders = (services: LoaderServices) => ({
  ...createArtistsLoaders(services.artistsService),
  ...createEventsLoaders(services.eventsService),
  ...createTicketsLoaders(services.ticketsService),
  ...createVenuesLoaders(services.venuesClient),
})

export type GraphqlContext = {
  viewer: Viewer
  loaders: ReturnType<typeof createLoaders>
}

declare module 'mercurius' {
  interface MercuriusContext extends GraphqlContext {}
}

// Parceiro: Authorization: Bearer <chave de API>. Carla: o mesmo cookie do login do admin.
export const createIdentifyViewer = (authService: AuthService, partnersService: PartnersService) =>
  async (request: FastifyRequest): Promise<Viewer> => {
    const [scheme, apiKey] = request.headers.authorization?.split(' ') ?? []

    if (scheme === 'Bearer' && apiKey) {
      const partner = await partnersService.findByApiKey(apiKey)

      if (!partner) {
        throw new UnauthorizedError('Chave de API inválida')
      }

      return { role: 'partner', partnerId: partner.id, partnerName: partner.name }
    }

    const token = getCookie(request.headers.cookie, AUTH_COOKIE)

    if (token) {
      const user = await authService.verify(token)

      if (user.role !== Role.ADMIN) {
        throw new ForbiddenError('Só admin ou parceiros acessam o GraphQL')
      }

      return { role: Role.ADMIN, userId: user.sub }
    }

    throw new UnauthorizedError('Envie a chave de API: Authorization: Bearer <chave>')
  }

export const ensureAdmin = (ctx: GraphqlContext) => {
  if (ctx.viewer.role !== Role.ADMIN) {
    throw new ForbiddenError('Sem permissão: só admin')
  }
}
