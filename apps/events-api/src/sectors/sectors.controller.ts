import { z } from 'zod'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { SectorsService } from './sectors.service.ts'
import { CreateSectorRequestDto, PublicSectorResponseDto, SectorResponseDto, UpdateSectorRequestDto } from './dtos/sector.dto.ts'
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

  app.get('/admin/events/:id/sectors', {
    onRequest: [app.authenticateAdmin],
    schema: {
      params: z.object({ id: z.uuid() }),
      response: {
        200: z.array(SectorResponseDto),
        401: ErrorResponseDto,
        403: ErrorResponseDto,
        404: ErrorResponseDto,
      },
    },
  }, async (request) => {
    return sectorsService.findManyByEventId(request.params.id)
  })

  app.patch('/admin/events/:id/sectors/:sectorId', {
    onRequest: [app.authenticateAdmin],
    schema: {
      params: z.object({ id: z.uuid(), sectorId: z.uuid() }),
      body: UpdateSectorRequestDto,
      response: {
        200: SectorResponseDto,
        400: ErrorResponseDto,
        401: ErrorResponseDto,
        403: ErrorResponseDto,
        404: ErrorResponseDto,
      },
    },
  }, async (request) => {
    return sectorsService.update(request.params.id, request.params.sectorId, request.body)
  })

  app.delete('/admin/events/:id/sectors/:sectorId', {
    onRequest: [app.authenticateAdmin],
    schema: {
      params: z.object({ id: z.uuid(), sectorId: z.uuid() }),
      response: {
        204: z.null(),
        401: ErrorResponseDto,
        403: ErrorResponseDto,
        404: ErrorResponseDto,
      },
    },
  }, async (request, reply) => {
    await sectorsService.delete(request.params.id, request.params.sectorId)

    return reply.code(204).send(null)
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
