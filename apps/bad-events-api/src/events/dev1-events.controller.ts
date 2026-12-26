// ⚠️ Exemplo do que NÃO fazer: as rotas de eventos do Dev 1.
// O código de negócio é o mesmo da events-api. O problema está só no desenho das rotas.

import type { FastifyPluginAsync } from 'fastify'
import type { EventsService } from '../../../events-api/src/events/events.service.ts'
import type { CreateEventRequestDto, UpdateEventRequestDto } from '../../../events-api/src/events/dtos/event.dto.ts'

type Dev1EventsControllerOptions = {
  eventsService: EventsService
}

export const dev1EventsController: FastifyPluginAsync<Dev1EventsControllerOptions> = async (app, { eventsService }) => {

  app.post<{ Body: CreateEventRequestDto }>('/cadastrarEvento', { onRequest: [app.authenticateAdmin] }, async (request) => {
    try {
      const evento = await eventsService.create(request.body)
      return { sucesso: true, evento }
    } catch (error: any) {
      return { sucesso: false, erro: error.message }
    }
  })

  app.post('/buscarEventos', { onRequest: [app.authenticateAdmin] }, async () => {
    const eventos = (await eventsService.findMany({ page: 1, limit: 100 })).data
    return { sucesso: true, eventos }
  })

  // O id vem num cabeçalho
  app.post<{ Headers: { id: string } }>('/buscarEventoPorId', { onRequest: [app.authenticateAdmin] }, async (request) => {
    try {
      const evento = await eventsService.findOne(request.headers.id)
      return { sucesso: true, evento }
    } catch (error: any) {
      return { sucesso: false, erro: error.message }
    }
  })

  app.post<{ Body: { name: string } }>('/buscarEventoPorNome', { onRequest: [app.authenticateAdmin] }, async (request) => {
    const eventos = (await eventsService.findMany({ page: 1, limit: 100 })).data
    const evento = eventos.find((evento) => evento.name === request.body.name)

    if (!evento) {
      return { sucesso: false, erro: 'Evento não encontrado' }
    }

    return { sucesso: true, evento }
  })

  app.post<{ Body: UpdateEventRequestDto & { id: string } }>('/atualizarEvento', { onRequest: [app.authenticateAdmin] }, async (request) => {
    try {
      const { id, ...data } = request.body
      const evento = await eventsService.update(id, data)
      return { sucesso: true, evento }
    } catch (error: any) {
      return { sucesso: false, erro: error.message }
    }
  })

  app.post<{ Body: { id: string } }>('/desativarEventoAgora', { onRequest: [app.authenticateAdmin] }, async (request) => {
    try {
      await eventsService.update(request.body.id, { active: false })
      return { sucesso: true }
    } catch (error: any) {
      return { sucesso: false, erro: error.message }
    }
  })

  app.post<{ Body: { id: string } }>('/apagarEvento', { onRequest: [app.authenticateAdmin] }, async (request) => {
    try {
      await eventsService.delete(request.body.id)
      return { sucesso: true }
    } catch (error: any) {
      return { sucesso: false, erro: error.message }
    }
  })

  // Página pública do evento (sem login)
  app.post<{ Body: { slug: string } }>('/verEvento', async (request) => {
    try {
      const evento = await eventsService.findActiveBySlug(request.body.slug)
      return { sucesso: true, evento }
    } catch (error: any) {
      return { sucesso: false, erro: error.message }
    }
  })
}
