import { eq } from 'drizzle-orm'
import type { Db } from '../db/client.ts'
import { usersTable } from '../db/schema.ts'
import { NotFoundError } from '../errors/http-errors.ts'
import type { UserResponseDto } from './dtos/user.dto.ts'
import { UserStatus } from './user-status.ts'

// Sem a senha
const publicColumns = {
  id: usersTable.id,
  name: usersTable.name,
  email: usersTable.email,
  status: usersTable.status,
}

export class UsersService {
  constructor(private readonly db: Db) {}

  findAll(): Promise<UserResponseDto[]> {
    return this.db.select(publicColumns).from(usersTable).orderBy(usersTable.id)
  }

  async updateStatus(id: string, status: UserStatus): Promise<UserResponseDto> {
    const [user] = await this.db
      .update(usersTable)
      .set({ status })
      .where(eq(usersTable.id, id))
      .returning(publicColumns)

    if (!user) {
      throw new NotFoundError(`Usuário ${id} não encontrado`)
    }

    return user
  }
}
