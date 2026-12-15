import { count, inArray, sum } from 'drizzle-orm'
import type { Db } from '../db/client.ts'
import { ticketsTable } from '../db/schema.ts'

export type TicketStats = {
  eventId: string
  sold: number
  revenue: number // em centavos
}

export class TicketsService {
  constructor(private readonly db: Db) {}

  // Evento sem venda não aparece no resultado
  async statsByEventIds(eventIds: readonly string[]): Promise<TicketStats[]> {
    const rows = await this.db
      .select({
        eventId: ticketsTable.eventId,
        sold: count(),
        revenue: sum(ticketsTable.price),
      })
      .from(ticketsTable)
      .where(inArray(ticketsTable.eventId, [...eventIds]))
      .groupBy(ticketsTable.eventId)

    return rows.map((row) => ({ ...row, revenue: Number(row.revenue ?? 0) }))
  }
}
