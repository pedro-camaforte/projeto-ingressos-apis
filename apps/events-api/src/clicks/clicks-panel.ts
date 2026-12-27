import type { FastifyBaseLogger } from 'fastify'
import type { UserResponseDto } from '../users/dtos/user.dto.ts'
import type { UsersService } from '../users/users.service.ts'
import { UserStatus } from '../users/user-status.ts'
import { CLICKS_TOPIC, type ClickMessage } from './click.messages.ts'
import { readTopic } from './kafka-reader.ts'

const HISTORY_SECONDS = 60
const RANKING_SECONDS = 5

type ClicksByUser = Map<string, number>

export type PanelSnapshot = {
  seconds: number[] // cliques em cada segundo, do mais antigo para o mais novo
  mostActive: (UserResponseDto & { clicks: number })[]
  blocked: UserResponseDto[]
}

const sum = (clicks: ClicksByUser) => [...clicks.values()].reduce((total, count) => total + count, 0)

// Painel da Carla: conta os cliques que saem do Kafka, segundo a segundo
export class ClicksPanel {
  private current: ClicksByUser = new Map()
  private readonly history: ClicksByUser[] = Array.from({ length: HISTORY_SECONDS }, () => new Map())

  constructor(
    private readonly brokers: string[],
    private readonly usersService: UsersService,
    private readonly log: FastifyBaseLogger,
  ) {}

  listen(): void {
    void readTopic({
      brokers: this.brokers,
      topic: CLICKS_TOPIC,
      groupId: 'painel',
      from: 'latest', // só interessa o que acontece agora
      log: this.log,
    }, (message) => {
      const { userId } = message as ClickMessage
      this.current.set(userId, (this.current.get(userId) ?? 0) + 1)
    })

    setInterval(() => {
      this.history.push(this.current)
      this.history.shift()
      this.current = new Map()
    }, 1000)
  }

  async snapshot(): Promise<PanelSnapshot> {
    const users = await this.usersService.findAll()
    const recent = this.history.slice(-RANKING_SECONDS)

    return {
      seconds: this.history.map(sum),
      mostActive: users
        .map((user) => ({ ...user, clicks: recent.reduce((total, second) => total + (second.get(user.id) ?? 0), 0) }))
        .filter(({ clicks }) => clicks > 0)
        .sort((a, b) => b.clicks - a.clicks)
        .slice(0, 5),
      blocked: users.filter(({ status }) => status === UserStatus.BLOCKED),
    }
  }
}
