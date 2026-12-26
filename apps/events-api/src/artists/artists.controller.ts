import { z } from 'zod'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { ArtistsService } from './artists.service.ts'
import { ArtistResponseDto, CreateArtistRequestDto, UpdateArtistRequestDto } from './dtos/artist.dto.ts'
import { ErrorResponseDto } from '../errors/error-response.dto.ts'
import { PageResponseDto, PaginationQueryDto } from '../pagination/pagination.dto.ts'

type ArtistsControllerOptions = {
  artistsService: ArtistsService
}

export const artistsController: FastifyPluginAsyncZod<ArtistsControllerOptions> = async (app, { artistsService }) => {

  app.get('/admin/artists', {
    onRequest: [app.authenticateAdmin],
    schema: {
      querystring: PaginationQueryDto,
      response: {
        200: PageResponseDto(ArtistResponseDto),
        400: ErrorResponseDto,
        401: ErrorResponseDto,
        403: ErrorResponseDto,
      },
    },
  }, async (request) => {
    return artistsService.findMany(request.query)
  })

  app.get('/admin/artists/:id', {
    onRequest: [app.authenticateAdmin],
    schema: {
      params: z.object({ id: z.uuid() }),
      response: {
        200: ArtistResponseDto,
        401: ErrorResponseDto,
        403: ErrorResponseDto,
        404: ErrorResponseDto,
      },
    },
  }, async (request) => {
    return artistsService.findOne(request.params.id)
  })

  app.post('/admin/artists', {
    onRequest: [app.authenticateAdmin],
    schema: {
      body: CreateArtistRequestDto,
      response: {
        201: ArtistResponseDto,
        400: ErrorResponseDto,
        401: ErrorResponseDto,
        403: ErrorResponseDto,
      },
    },
  }, async (request, reply) => {
    const artist = await artistsService.create(request.body)

    return reply
      .code(201)
      .header('Location', `/admin/artists/${artist.id}`)
      .send(artist)
  })

  app.patch('/admin/artists/:id', {
    onRequest: [app.authenticateAdmin],
    schema: {
      params: z.object({ id: z.uuid() }),
      body: UpdateArtistRequestDto,
      response: {
        200: ArtistResponseDto,
        400: ErrorResponseDto,
        401: ErrorResponseDto,
        403: ErrorResponseDto,
        404: ErrorResponseDto,
      },
    },
  }, async (request) => {
    return artistsService.update(request.params.id, request.body)
  })

  app.delete('/admin/artists/:id', {
    onRequest: [app.authenticateAdmin],
    schema: {
      params: z.object({ id: z.uuid() }),
      response: {
        204: z.null(),
        401: ErrorResponseDto,
        403: ErrorResponseDto,
        404: ErrorResponseDto,
      },
    },
  }, async (request, reply) => {
    // DELETE não apaga: desativa o artista (soft delete)
    await artistsService.softDelete(request.params.id)

    return reply.code(204).send(null)
  })
}
