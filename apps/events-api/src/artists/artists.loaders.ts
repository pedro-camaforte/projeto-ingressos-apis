import DataLoader from 'dataloader'
import type { Artist } from '../db/schema.ts'
import { NotFoundError } from '../errors/http-errors.ts'
import type { ArtistsService } from './artists.service.ts'

// Regra do DataLoader: devolver um resultado por id, na mesma ordem dos ids
export const createArtistsLoaders = (artistsService: ArtistsService) => ({
  artist: new DataLoader<string, Artist>(async (ids) => {
    const artists = await artistsService.findByIds(ids)
    return ids.map((id) => artists.find((artist) => artist.id === id) ?? new NotFoundError(`Artista ${id} não encontrado`))
  }),
})
