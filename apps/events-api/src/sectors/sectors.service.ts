import { and, eq } from 'drizzle-orm'
import type { Db } from '../db/client.ts'
import { sectorsTable, type Sector } from '../db/schema.ts'
import { BadRequestError, InternalServerError } from '../errors/http-errors.ts'
import type { EventsService } from '../events/events.service.ts'
import type { CreateSectorRequestDto } from './dtos/sector.dto.ts'

export class SectorsService {
  constructor(
    private readonly db: Db,
    private readonly eventsService: EventsService,
  ) {}

  async create(eventId: string, data: CreateSectorRequestDto): Promise<Sector> {
    await this.eventsService.findOne(eventId)

    const [sameName] = await this.db
      .select({ id: sectorsTable.id })
      .from(sectorsTable)
      .where(and(eq(sectorsTable.eventId, eventId), eq(sectorsTable.name, data.name)))
      .limit(1)

    if (sameName) {
      throw new BadRequestError(`O evento já tem o setor ${data.name}`)
    }

    const [sector] = await this.db
      .insert(sectorsTable)
      .values({ ...data, eventId })
      .returning()

    if (!sector) {
      throw new InternalServerError('Não foi possível cadastrar o setor')
    }

    return sector
  }

  async findManyBySlug(slug: string): Promise<Sector[]> {
    const event = await this.eventsService.findActiveBySlug(slug)

    return this.db
      .select()
      .from(sectorsTable)
      .where(eq(sectorsTable.eventId, event.id))
      .orderBy(sectorsTable.id)
  }
}
