import type { IResolvers, MercuriusContext } from 'mercurius'
import type { Event } from '../db/schema.ts'
import { BadRequestError, NotFoundError } from '../errors/http-errors.ts'
import { ensureAdmin } from '../graphql/graphql.context.ts'
import type { EventsService } from './events.service.ts'

const MAX_LIMIT = 100

// Resolver: (pai, argumentos, context). Campos sem resolver (name, date...) são lidos direto do pai.
export const createEventsResolvers = (eventsService: EventsService): IResolvers => ({
  Query: {
    // Na Query não existe pai, por isso o _
    event: async (_: unknown, { slug }: { slug: string }) => {
      try {
        return await eventsService.findActiveBySlug(slug)
      } catch (error) {
        if (error instanceof NotFoundError) return null
        throw error
      }
    },

    events: (_: unknown, { city, limit }: { city?: string; limit: number }) => {
      if (limit < 1 || limit > MAX_LIMIT) {
        throw new BadRequestError(`limit vai de 1 a ${MAX_LIMIT}`)
      }

      return eventsService.findManyActive({ city, limit })
    },
  },

  Event: {
    artist: (event: Event, _: unknown, ctx: MercuriusContext) => ctx.loaders.artist.load(event.artistId),

    venue: (event: Event, _: unknown, ctx: MercuriusContext) =>
      event.venueId ? ctx.loaders.venue.load(event.venueId) : null,

    ticketsSold: async (event: Event, _: unknown, ctx: MercuriusContext) => {
      ensureAdmin(ctx)
      return (await ctx.loaders.ticketStats.load(event.id)).sold
    },

    revenue: async (event: Event, _: unknown, ctx: MercuriusContext) => {
      ensureAdmin(ctx)
      return (await ctx.loaders.ticketStats.load(event.id)).revenue
    },
  },
})
