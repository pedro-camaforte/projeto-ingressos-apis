import { and, eq } from 'drizzle-orm'
import type { Db } from '../db/client.ts'
import { sectorsTable, type Sector } from '../db/schema.ts'
import { BadRequestError, InternalServerError, NotFoundError } from '../errors/http-errors.ts'
import type { EventsService } from '../events/events.service.ts'
import type { CreateSectorRequestDto, UpdateSectorRequestDto } from './dtos/sector.dto.ts'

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

    return this.findManyByEvent(event.id)
  }

  // Para a Carla: vale também para evento desativado
  async findManyByEventId(eventId: string): Promise<Sector[]> {
    await this.eventsService.findOne(eventId)

    return this.findManyByEvent(eventId)
  }

  // O ingresso guarda o valor pago: mudar o preço não mexe no que já foi vendido
  async update(eventId: string, id: string, data: UpdateSectorRequestDto): Promise<Sector> {
    const [sector] = await this.db
      .update(sectorsTable)
      .set(data)
      .where(and(eq(sectorsTable.id, id), eq(sectorsTable.eventId, eventId)))
      .returning()

    if (!sector) {
      throw new NotFoundError(`Setor ${id} não encontrado neste evento`)
    }

    return sector
  }

  async delete(eventId: string, id: string): Promise<void> {
    const [sector] = await this.db
      .delete(sectorsTable)
      .where(and(eq(sectorsTable.id, id), eq(sectorsTable.eventId, eventId)))
      .returning()

    if (!sector) {
      throw new NotFoundError(`Setor ${id} não encontrado neste evento`)
    }
  }

  private findManyByEvent(eventId: string): Promise<Sector[]> {
    return this.db
      .select()
      .from(sectorsTable)
      .where(eq(sectorsTable.eventId, eventId))
      .orderBy(sectorsTable.id)
  }
}
