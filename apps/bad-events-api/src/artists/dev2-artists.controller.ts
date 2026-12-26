// ⚠️ Exemplo do que NÃO fazer: as rotas de artistas do Dev 2.
// Ele chegou depois do Dev 1 e seguiu o próprio padrão.

import type { FastifyPluginAsync } from 'fastify'
import type { ArtistsService } from '../../../events-api/src/artists/artists.service.ts'
import type { CreateArtistRequestDto } from '../../../events-api/src/artists/dtos/artist.dto.ts'

type Dev2ArtistsControllerOptions = {
  artistsService: ArtistsService
}

export const dev2ArtistsController: FastifyPluginAsync<Dev2ArtistsControllerOptions> = async (app, { artistsService }) => {

  app.put<{ Body: CreateArtistRequestDto }>('/artista_novo', { onRequest: [app.authenticateAdmin] }, async (request) => {
    try {
      const artist = await artistsService.create(request.body)
      return { status: 'ok', data: artist }
    } catch (error: any) {
      return { status: 'erro', mensagem: error.message }
    }
  })

  app.get('/Artistas/Listar', { onRequest: [app.authenticateAdmin] }, async () => {
    return { status: 'ok', data: (await artistsService.findMany({ page: 1, limit: 100 })).data }
  })

  app.get<{ Querystring: { id: string } }>('/removeArtist', { onRequest: [app.authenticateAdmin] }, async (request) => {
    try {
      await artistsService.softDelete(request.query.id)
      return { status: 'ok' }
    } catch (error: any) {
      return { status: 'erro', mensagem: error.message }
    }
  })
}
