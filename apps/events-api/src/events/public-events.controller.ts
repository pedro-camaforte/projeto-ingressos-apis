import { z } from 'zod'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { EventsService } from './events.service.ts'
import { PublicEventResponseDto } from './dtos/event.dto.ts'
import { ErrorResponseDto } from '../errors/error-response.dto.ts'

type PublicEventsControllerOptions = {
  eventsService: EventsService
}

export const publicEventsController: FastifyPluginAsyncZod<PublicEventsControllerOptions> = async (app, { eventsService }) => {

  app.get('/events', {
    schema: {
      response: { 200: z.array(PublicEventResponseDto) },
    },
  }, async () => {
    return eventsService.findManyActive()
  })

  app.get('/events/:slug', {
    schema: {
      params: z.object({ slug: z.string() }),
      response: {
        200: PublicEventResponseDto,
        404: ErrorResponseDto,
      },
    },
  }, async (request, reply) => {
    const event = await eventsService.findActiveBySlug(request.params.slug)

    // O evento muda pouco: navegador e caches no caminho podem guardar a resposta por 60 segundos
    reply.header('Cache-Control', 'public, max-age=60')
    return event
  })
}
