import { and, count, eq, inArray } from 'drizzle-orm'
import type { Db } from '../db/client.ts'
import { artistsTable, eventsTable, sectorsTable, ticketsTable, type Event } from '../db/schema.ts'
import { BadRequestError, ConflictError, InternalServerError, NotFoundError } from '../errors/http-errors.ts'
import { slugify } from '../utils/slugify.ts'
import type { CreateEventRequestDto, UpdateEventRequestDto } from './dtos/event.dto.ts'
import type { VenuesClient } from '../venues/venues.client.ts'
import type { Layout } from '../gen/venues.ts'
import { toPage, type Page, type PaginationQueryDto } from '../pagination/pagination.dto.ts'

export class EventsService {
  constructor(
    private readonly db: Db,
    private readonly venuesClient: VenuesClient,
  ) {}

  // UUID v7 começa pela data: ordenar pelo id é ordenar pela data de cadastro
  async findMany(query: PaginationQueryDto): Promise<Page<Event>> {
    const [data, [{ total }]] = await Promise.all([
      this.db
        .select()
        .from(eventsTable)
        .orderBy(eventsTable.id)
        .limit(query.limit)
        .offset((query.page - 1) * query.limit),
      this.db.select({ total: count() }).from(eventsTable),
    ])

    return toPage(data, total, query)
  }

  async findManyActive(filter: { city?: string; limit?: number } = {}): Promise<Event[]> {
    const query = this.db
      .select()
      .from(eventsTable)
      .where(
        and(
          eq(eventsTable.active, true),
          filter.city ? eq(eventsTable.city, filter.city) : undefined,
        )
      )
      .orderBy(eventsTable.date)

    return filter.limit ? query.limit(filter.limit) : query
  }

  async findManyActiveByArtistIds(artistIds: readonly string[]): Promise<Event[]> {
    return this.db
      .select()
      .from(eventsTable)
      .where(
        and(
          inArray(eventsTable.artistId, [...artistIds]),
          eq(eventsTable.active, true),
        )
      )
      .orderBy(eventsTable.date)
  }

  async findOne(id: string): Promise<Event> {
    const [event] = await this.db
      .select()
      .from(eventsTable)
      .where(eq(eventsTable.id, id))
      .limit(1)

    if (!event) {
      throw new NotFoundError(`Evento ${id} não encontrado`)
    }

    return event
  }

  async findActiveBySlug(slug: string): Promise<Event> {
    const [event] = await this.db
      .select()
      .from(eventsTable)
      .where(
        and(
          eq(eventsTable.slug, slug), 
          eq(eventsTable.active, true)
        )
      )
      .limit(1)

    if (!event) {
      throw new NotFoundError(`Evento ${slug} não encontrado`)
    }

    return event
  }

  async findSeatMap(slug: string): Promise<Layout> {
    const event = await this.findActiveBySlug(slug)

    if (!event.venueId) {
      throw new NotFoundError(`O evento ${slug} ainda não tem local`)
    }

    return this.venuesClient.getLayout(event.venueId)
  }

  async create(data: CreateEventRequestDto): Promise<Event> {
    await this.ensureArtistExists(data.artistId)

    if (data.venueId) {
      await this.ensureVenueExists(data.venueId)
    }

    const slug = slugify(data.name)

    const [sameSlug] = await this.db
      .select({ id: eventsTable.id })
      .from(eventsTable)
      .where(eq(eventsTable.slug, slug))
      .limit(1)

    if (sameSlug) {
      throw new BadRequestError(`Já existe um evento com o slug ${slug}`)
    }

    const [event] = await this.db
      .insert(eventsTable)
      .values({ ...data, slug })
      .returning()

    if (!event) {
      throw new InternalServerError('Não foi possível cadastrar o evento')
    }

    return event
  }

  async update(id: string, data: UpdateEventRequestDto): Promise<Event> {
    if (Object.keys(data).length === 0) {
      throw new BadRequestError('Envie pelo menos um campo para atualizar')
    }

    const current = await this.findOne(id)

    if (data.artistId) {
      await this.ensureArtistExists(data.artistId)
    }

    if (data.venueId) {
      await this.ensureVenueExists(data.venueId)
    }

    // O ingresso guarda o assento: em outro local, o mesmo id seria outro lugar
    if (data.venueId !== undefined && data.venueId !== current.venueId && await this.hasTickets(id)) {
      throw new ConflictError('O evento já tem ingressos vendidos: o local não pode mudar')
    }

    const [event] = await this.db
      .update(eventsTable)
      .set(data)
      .where(eq(eventsTable.id, id))
      .returning()

    if (!event) {
      throw new InternalServerError('Não foi possível atualizar o evento')
    }

    return event
  }

  async delete(id: string): Promise<void> {
    await this.findOne(id)

    if (await this.hasTickets(id)) {
      throw new ConflictError('O evento já tem ingressos vendidos: desative em vez de remover')
    }

    // Os setores são do evento: saem junto com ele
    this.db.transaction((tx) => {
      tx.delete(sectorsTable).where(eq(sectorsTable.eventId, id)).run()
      tx.delete(eventsTable).where(eq(eventsTable.id, id)).run()
    })
  }

  private async hasTickets(eventId: string): Promise<boolean> {
    const [ticket] = await this.db
      .select({ id: ticketsTable.id })
      .from(ticketsTable)
      .where(eq(ticketsTable.eventId, eventId))
      .limit(1)

    return ticket !== undefined
  }

  private async ensureArtistExists(artistId: string): Promise<void> {
    const [artist] = await this.db
      .select({ id: artistsTable.id })
      .from(artistsTable)
      .where(and(eq(artistsTable.id, artistId), eq(artistsTable.active, true)))
      .limit(1)

    if (!artist) {
      throw new BadRequestError(`Artista ${artistId} não existe ou está desativado`)
    }
  }

  // O local mora no venues: perguntamos a ele por gRPC (GetVenue, sem os assentos)
  private async ensureVenueExists(venueId: string): Promise<void> {
    const venue = await this.venuesClient.findVenue(venueId)

    if (!venue) {
      throw new BadRequestError(`Local ${venueId} não existe`)
    }
  }
}
