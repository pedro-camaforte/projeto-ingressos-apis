import DataLoader from 'dataloader'
import type { TicketsService, TicketStats } from './tickets.service.ts'

export const createTicketsLoaders = (ticketsService: TicketsService) => ({
  ticketStats: new DataLoader<string, TicketStats>(async (eventIds) => {
    const stats = await ticketsService.statsByEventIds(eventIds)
    return eventIds.map((eventId) => stats.find((s) => s.eventId === eventId) ?? { eventId, sold: 0, revenue: 0 })
  }),
})
