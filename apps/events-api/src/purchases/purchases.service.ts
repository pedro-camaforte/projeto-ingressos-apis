import { and, eq, inArray } from 'drizzle-orm'
import type { Db } from '../db/client.ts'
import { purchasesTable, sectorsTable, ticketsTable, usersTable, type Event, type Sector } from '../db/schema.ts'
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from '../errors/http-errors.ts'
import type { EventsService } from '../events/events.service.ts'
import type { Seat } from '../gen/venues.ts'
import type { MessagePublisher } from '../messaging/message-publisher.ts'
import { UserStatus } from '../users/user-status.ts'
import type { VenuesClient } from '../venues/venues.client.ts'
import type { PurchaseResponseDto, SelectedSector } from './dtos/purchase.dto.ts'
import { PURCHASE_CREATED, type PurchaseCreatedMessage } from './purchase-created.message.ts'

type PurchaseData = {
  slug: string
  sectors: SelectedSector[]
  userId: string
}

type PricedSeat = Seat & { price: number }

export class PurchasesService {
  constructor(
    private readonly db: Db,
    private readonly eventsService: EventsService,
    private readonly venuesClient: VenuesClient,
    private readonly publisher: MessagePublisher,
  ) {}

  async create({ slug, sectors: selection, userId }: PurchaseData): Promise<PurchaseResponseDto> {
    const event = await this.eventsService.findActiveBySlug(slug)
    const buyer = await this.findBuyer(userId)
    const sectors = await this.findSectors(event, selection.map(({ id }) => id))

    // Síncrono: sem saber qual é o assento, não dá para vender
    const seats = await this.findSeats(event, selection.flatMap(({ seatIds }) => seatIds))
    const pricedSeats = this.checkSelection(selection, sectors, seats)
    const purchase = this.savePurchase(event, userId, pricedSeats)

    const message: PurchaseCreatedMessage = {
      purchaseId: purchase.id,
      buyer,
      event: { name: event.name, date: event.date, city: event.city },
      tickets: purchase.tickets.map(({ sector, row, number, price }) => ({ sector, row, number, price })),
    }

    // Assíncrono, sem await: a Ana não espera o broker. Se a publicação falhar aqui, a compra existe
    // e o e-mail se perde. A solução para isso é o padrão outbox.
    this.publisher
      .publish(PURCHASE_CREATED, purchase.id, message)
      .catch((error) => this.publisher.logFailure(error, purchase.id))

    return purchase
  }

  private findSectors(event: Event, sectorIds: string[]): Promise<Sector[]> {
    return this.db
      .select()
      .from(sectorsTable)
      .where(and(eq(sectorsTable.eventId, event.id), inArray(sectorsTable.id, sectorIds)))
  }

  // Os assentos moram no venues: uma chamada gRPC só, com todos os assentos da compra
  private async findSeats(event: Event, seatIds: number[]): Promise<Seat[]> {
    if (!event.venueId) {
      throw new NotFoundError(`O evento ${event.slug} ainda não tem local`)
    }

    return this.venuesClient.findSeats(event.venueId, seatIds)
  }

  // Confere o que o cliente mandou. Sem isto, daria para pagar o preço da Pista num assento do Camarote
  private checkSelection(selection: SelectedSector[], sectors: Sector[], seats: Seat[]): PricedSeat[] {
    return selection.flatMap(({ id, seatIds }) => {
      const sector = sectors.find((sector) => sector.id === id)

      if (!sector) {
        throw new BadRequestError(`O setor ${id} não é deste evento`)
      }

      return seatIds.map((seatId) => {
        const seat = seats.find((seat) => seat.id === seatId)

        if (!seat || seat.sector !== sector.name) {
          throw new BadRequestError(`O assento ${seatId} não existe no setor ${sector.name}`)
        }

        return { ...seat, price: sector.price }
      })
    })
  }

  // Conferir e gravar na mesma transação: ou a compra leva todos os assentos, ou nenhum.
  // O better-sqlite3 é síncrono, por isso a transação não usa await.
  private savePurchase(event: Event, userId: string, seats: PricedSeat[]): PurchaseResponseDto {
    return this.db.transaction((tx) => {
      const sold = tx
        .select({ seatId: ticketsTable.seatId })
        .from(ticketsTable)
        .where(
          and(
            eq(ticketsTable.eventId, event.id), 
            inArray(ticketsTable.seatId, seats.map(({ id }) => id))
          )
        )
        .all()

      if (sold.length > 0) {
        throw new ConflictError(`Assento já vendido: ${sold.map(({ seatId }) => seatId).join(', ')}`)
      }

      const purchase = tx.insert(purchasesTable).values({ userId }).returning().get()

      const tickets = seats.map(({ id: seatId, sector, row, number, price }) => {
        const ticket = tx
          .insert(ticketsTable)
          .values({ purchaseId: purchase.id, eventId: event.id, seatId, price })
          .returning()
          .get()

        return { id: ticket.id, seatId, sector, row, number, price }
      })

      return { 
        id: purchase.id, 
        purchasedAt: purchase.purchasedAt, 
        tickets 
      }
    }, { behavior: 'immediate' })
  }

  private async findBuyer(userId: string): Promise<{ name: string; email: string }> {
    const [buyer] = await this.db
      .select({ name: usersTable.name, email: usersTable.email, status: usersTable.status })
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1)

    if (!buyer) {
      throw new UnauthorizedError('Usuário do token não existe mais')
    }

    // Vem do banco, não do token: o token vale 24 horas, e o bloqueio precisa valer agora
    if (buyer.status === UserStatus.BLOCKED) {
      throw new ForbiddenError('Conta bloqueada por atividade suspeita')
    }

    return { name: buyer.name, email: buyer.email }
  }
}
