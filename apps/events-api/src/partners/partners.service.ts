import { createHash } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import type { Db } from '../db/client.ts'
import { partnersTable, type Partner } from '../db/schema.ts'

// Chave longa e aleatória: SHA-256 basta. A senha da Carla, curta, usa scrypt.
export const hashApiKey = (apiKey: string) => createHash('sha256').update(apiKey).digest('hex')

export class PartnersService {
  constructor(private readonly db: Db) {}

  async findByApiKey(apiKey: string): Promise<Partner | null> {
    const [partner] = await this.db
      .select()
      .from(partnersTable)
      .where(
        and(
          eq(partnersTable.apiKeyHash, hashApiKey(apiKey)),
          eq(partnersTable.active, true),
        )
      )
      .limit(1)

    return partner ?? null
  }
}
