import { and, eq } from 'drizzle-orm'
import type { Db } from '../db/client.ts'
import { artistsTable, eventsTable, type Event } from '../db/schema.ts'
import { BadRequestError, InternalServerError, NotFoundError } from '../errors/http-errors.ts'
import { slugify } from '../utils/slugify.ts'
import type { CreateEventRequestDto, UpdateEventRequestDto } from './dtos/event.dto.ts'

export class EventsService {
  constructor(private readonly db: Db) {}

  async findMany(): Promise<Event[]> {
    return this.db.select().from(eventsTable)
  }

  async findManyActive(): Promise<Event[]> {
    return this.db
      .select()
      .from(eventsTable)
      .where(eq(eventsTable.active, true))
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

  async create(data: CreateEventRequestDto): Promise<Event> {
    await this.ensureArtistExists(data.artistId)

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

    await this.findOne(id)

    if (data.artistId) {
      await this.ensureArtistExists(data.artistId)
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

    await this.db
      .delete(eventsTable)
      .where(eq(eventsTable.id, id))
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
}
