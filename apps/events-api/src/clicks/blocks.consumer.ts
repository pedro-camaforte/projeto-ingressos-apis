import { z } from 'zod'
import type { FastifyBaseLogger } from 'fastify'
import type { UsersService } from '../users/users.service.ts'
import { UserStatus } from '../users/user-status.ts'
import { BLOCKS_TOPIC } from './click.messages.ts'
import { readTopic } from './kafka-reader.ts'

const BlockMessageSchema = z.object({ userId: z.uuid(), at: z.string() })

// O antibot avisa quem bloquear. O Kafka leva o aviso, e o bloqueio fica no banco.
export class BlocksConsumer {
  constructor(
    private readonly brokers: string[],
    private readonly usersService: UsersService,
    private readonly log: FastifyBaseLogger,
  ) {}

  listen(): void {
    void readTopic({
      brokers: this.brokers,
      topic: BLOCKS_TOPIC,
      groupId: 'events-api',
      from: 'committed', // continua de onde parou: nenhum bloqueio se perde se a API reiniciar
      log: this.log,
    }, async (message) => {
      const block = BlockMessageSchema.safeParse(message)

      if (!block.success) {
        this.log.warn('Bloqueio em formato inválido, ignorado')
        return
      }

      try {
        const { email } = await this.usersService.updateStatus(block.data.userId, UserStatus.BLOCKED)
        this.log.warn(`Usuário bloqueado pelo antibot: ${email}`)
      } catch (error) {
        this.log.error(error, 'Não foi possível bloquear o usuário')
      }
    })
  }
}
