import { z } from 'zod'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { ClicksProducer } from './clicks.producer.ts'
import { ErrorResponseDto } from '../errors/error-response.dto.ts'

type ClicksControllerOptions = {
  clicksProducer: ClicksProducer
}

export const clicksController: FastifyPluginAsyncZod<ClicksControllerOptions> = async (app, { clicksProducer }) => {

  // Só clique de quem está logado: sem login ninguém compra.
  // Na abertura da venda chegam muitos: a rota não toca no banco e não espera o Kafka
  app.post('/events/:slug/clicks', {
    onRequest: [app.authenticate],
    logLevel: 'warn', // sem uma linha de log por clique
    schema: {
      params: z.object({ slug: z.string() }),
      response: {
        202: z.null(),
        401: ErrorResponseDto,
      },
    },
  }, async (request, reply) => {
    clicksProducer.publish({
      userId: request.user.sub,
      event: request.params.slug,
      at: new Date().toISOString(),
    })

    return reply.code(202).send(null)
  })
}
