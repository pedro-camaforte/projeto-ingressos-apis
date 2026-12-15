import { count, eq, inArray } from 'drizzle-orm'
import type { Db } from '../db/client.ts'
import { artistsTable, type Artist } from '../db/schema.ts'
import { BadRequestError, InternalServerError, NotFoundError } from '../errors/http-errors.ts'
import type { CreateArtistRequestDto, UpdateArtistRequestDto } from './dtos/artist.dto.ts'
import { toPage, type Page, type PaginationQueryDto } from '../pagination/pagination.dto.ts'

export class ArtistsService {
  constructor(private readonly db: Db) {}

  // UUID v7 começa pela data: ordenar pelo id é ordenar pela data de cadastro
  async findMany(query: PaginationQueryDto): Promise<Page<Artist>> {
    const [data, [{ total }]] = await Promise.all([
      this.db
        .select()
        .from(artistsTable)
        .orderBy(artistsTable.id)
        .limit(query.limit)
        .offset((query.page - 1) * query.limit),
      this.db.select({ total: count() }).from(artistsTable),
    ])

    return toPage(data, total, query)
  }

  async findOne(id: string): Promise<Artist> {
    const [artist] = await this.db
      .select()
      .from(artistsTable)
      .where(eq(artistsTable.id, id))
      .limit(1)

    if (!artist) {
      throw new NotFoundError(`Artista ${id} não encontrado`)
    }

    return artist
  }

  // SELECT ... WHERE id IN (...): usado pelo DataLoader
  async findByIds(ids: readonly string[]): Promise<Artist[]> {
    return this.db
      .select()
      .from(artistsTable)
      .where(inArray(artistsTable.id, [...ids]))
  }

  async create(data: CreateArtistRequestDto): Promise<Artist> {
    const [artist] = await this.db
      .insert(artistsTable)
      .values(data)
      .returning()

    if (!artist) {
      throw new InternalServerError('Não foi possível cadastrar o artista')
    }

    return artist
  }

  async update(id: string, data: UpdateArtistRequestDto): Promise<Artist> {
    if (Object.keys(data).length === 0) {
      throw new BadRequestError('Envie pelo menos um campo para atualizar')
    }

    await this.findOne(id)

    const [artist] = await this.db
      .update(artistsTable)
      .set(data)
      .where(eq(artistsTable.id, id))
      .returning()

    if (!artist) {
      throw new InternalServerError('Não foi possível atualizar o artista')
    }

    return artist
  }

  // O artista não é apagado: os eventos dele ficam no histórico de quem foi aos shows.
  // Ele só é desativado e deixa de aceitar eventos novos.
  async softDelete(id: string): Promise<Artist> {
    return this.update(id, { active: false })
  }
}
