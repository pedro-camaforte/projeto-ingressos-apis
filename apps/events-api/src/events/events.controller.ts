import { z } from 'zod'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { EventsService } from './events.service.ts'
import { CreateEventRequestDto, EventResponseDto, UpdateEventRequestDto } from './dtos/event.dto.ts'
import { ErrorResponseDto } from '../errors/error-response.dto.ts'
import { PageResponseDto, PaginationQueryDto } from '../pagination/pagination.dto.ts'

type EventsControllerOptions = {
  eventsService: EventsService
}

export const eventsController: FastifyPluginAsyncZod<EventsControllerOptions> = async (app, { eventsService }) => {

  app.get('/admin/events', {
    onRequest: [app.authenticateAdmin],
    schema: {
      querystring: PaginationQueryDto,
      response: {
        200: PageResponseDto(EventResponseDto),
        400: ErrorResponseDto,
        401: ErrorResponseDto,
        403: ErrorResponseDto,
      },
    },
  }, async (request) => {
    return eventsService.findMany(request.query)
  })

  app.get('/admin/events/:id', {
    onRequest: [app.authenticateAdmin],
    schema: {
      params: z.object({ id: z.uuid() }),
      response: {
        200: EventResponseDto,
        401: ErrorResponseDto,
        403: ErrorResponseDto,
        404: ErrorResponseDto,
      },
    },
  }, async (request) => {
    return eventsService.findOne(request.params.id)
  })

  app.post('/admin/events', {
    onRequest: [app.authenticateAdmin],
    schema: {
      body: CreateEventRequestDto,
      response: {
        201: EventResponseDto,
        400: ErrorResponseDto,
        401: ErrorResponseDto,
        403: ErrorResponseDto,
      },
    },
  }, async (request, reply) => {
    const event = await eventsService.create(request.body)

    return reply
      .code(201)
      .header('Location', `/admin/events/${event.id}`)
      .send(event)
  })

  app.patch('/admin/events/:id', {
    onRequest: [app.authenticateAdmin],
    schema: {
      params: z.object({ id: z.uuid() }),
      body: UpdateEventRequestDto,
      response: {
        200: EventResponseDto,
        400: ErrorResponseDto,
        401: ErrorResponseDto,
        403: ErrorResponseDto,
        404: ErrorResponseDto,
      },
    },
  }, async (request) => {
    return eventsService.update(request.params.id, request.body)
  })

  app.delete('/admin/events/:id', {
    onRequest: [app.authenticateAdmin],
    schema: {
      params: z.object({ id: z.uuid() }),
      response: {
        204: z.null(),
        401: ErrorResponseDto,
        403: ErrorResponseDto,
        404: ErrorResponseDto,
        409: ErrorResponseDto,
      },
    },
  }, async (request, reply) => {
    await eventsService.delete(request.params.id)

    return reply.code(204).send(null)
  })
}
