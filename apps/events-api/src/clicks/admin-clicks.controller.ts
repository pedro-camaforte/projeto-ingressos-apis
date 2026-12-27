import { Readable } from 'node:stream'
import { setTimeout as sleep } from 'node:timers/promises'
import { z } from 'zod'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import type { ClicksPanel } from './clicks-panel.ts'
import { ErrorResponseDto } from '../errors/error-response.dto.ts'

type AdminClicksControllerOptions = {
  clicksPanel: ClicksPanel
}

export const adminClicksController: FastifyPluginAsyncZod<AdminClicksControllerOptions> = async (app, { clicksPanel }) => {

  // SSE (server-sent events): a resposta fica aberta e a API manda uma foto do painel por segundo
  app.get('/admin/clicks/live', {
    onRequest: [app.authenticateAdmin],
    schema: {
      response: {
        200: z.any(), // text/event-stream
        401: ErrorResponseDto,
        403: ErrorResponseDto,
      },
    },
  }, async (_request, reply) => {
    async function* snapshots() {
      while (true) {
        yield `data: ${JSON.stringify(await clicksPanel.snapshot())}\n\n`
        await sleep(1000)
      }
    }

    reply.header('Cache-Control', 'no-cache')
    return reply.type('text/event-stream').send(Readable.from(snapshots()))
  })
}
