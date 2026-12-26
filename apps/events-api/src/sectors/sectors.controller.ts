import { z } from 'zod'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { SectorsService } from './sectors.service.ts'
import { CreateSectorRequestDto, PublicSectorResponseDto, SectorResponseDto } from './dtos/sector.dto.ts'
import { ErrorResponseDto } from '../errors/error-response.dto.ts'

type SectorsControllerOptions = {
  sectorsService: SectorsService
}

export const sectorsController: FastifyPluginAsyncZod<SectorsControllerOptions> = async (app, { sectorsService }) => {

  // A Carla define o preço de cada setor do evento
  app.post('/admin/events/:id/sectors', {
    onRequest: [app.authenticateAdmin],
    schema: {
      params: z.object({ id: z.uuid() }),
      body: CreateSectorRequestDto,
      response: {
        201: SectorResponseDto,
        400: ErrorResponseDto,
        401: ErrorResponseDto,
        403: ErrorResponseDto,
        404: ErrorResponseDto,
      },
    },
  }, async (request, reply) => {
    const sector = await sectorsService.create(request.params.id, request.body)
    return reply.code(201).send(sector)
  })

  // O público vê os setores e os preços
  app.get('/events/:slug/sectors', {
    schema: {
      params: z.object({ slug: z.string() }),
      response: {
        200: z.array(PublicSectorResponseDto),
        404: ErrorResponseDto,
      },
    },
  }, async (request) => {
    return sectorsService.findManyBySlug(request.params.slug)
  })
}
