import type { IResolvers, MercuriusContext } from 'mercurius'
import type { Artist } from '../db/schema.ts'
import { ensureAdmin } from '../graphql/graphql.context.ts'
import type { ArtistsService } from './artists.service.ts'
import type { CreateArtistRequestDto } from './dtos/artist.dto.ts'

export const createArtistsResolvers = (artistsService: ArtistsService): IResolvers => ({
  Artist: {
    events: (artist: Artist, _: unknown, ctx: MercuriusContext) => ctx.loaders.eventsByArtist.load(artist.id),
  },

  // Exemplo de mutation: a API dos parceiros não precisa, mas é assim que ficaria
  Mutation: {
    createArtist: (_: unknown, { input }: { input: CreateArtistRequestDto }, ctx: MercuriusContext) => {
      ensureAdmin(ctx)
      return artistsService.create(input)
    },
  },
})
