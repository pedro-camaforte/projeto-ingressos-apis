import { z } from 'zod'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { PurchasesService } from './purchases.service.ts'
import { PurchaseRequestDto, PurchaseResponseDto } from './dtos/purchase.dto.ts'
import { ErrorResponseDto } from '../errors/error-response.dto.ts'

type PurchasesControllerOptions = {
  purchasesService: PurchasesService
}

export const purchasesController: FastifyPluginAsyncZod<PurchasesControllerOptions> = async (app, { purchasesService }) => {

  // A compra cria os ingressos e avisa o broker. O e-mail sai depois, em outro serviço.
  app.post('/events/:slug/purchases', {
    onRequest: [app.authenticate],
    schema: {
      params: z.object({ slug: z.string() }),
      body: PurchaseRequestDto,
      response: {
        201: PurchaseResponseDto,
        400: ErrorResponseDto,
        401: ErrorResponseDto,
        404: ErrorResponseDto,
        409: ErrorResponseDto,
        503: ErrorResponseDto,
        504: ErrorResponseDto,
      },
    },
  }, async (request, reply) => {
    const purchase = await purchasesService.create({
      slug: request.params.slug,
      sectors: request.body.sectors,
      userId: request.user.sub,
    })

    return reply.code(201).send(purchase)
  })
}
