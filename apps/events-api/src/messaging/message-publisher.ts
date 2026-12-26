import { connect, type ChannelModel, type ConfirmChannel } from 'amqplib'
import type { FastifyBaseLogger } from 'fastify'

export const EXCHANGE = 'ingressos'

// Publica na exchange. Não sabe quais filas existem nem quem consome.
export class MessagePublisher {
  private channel: ConfirmChannel | null = null

  constructor(
    private readonly url: string,
    private readonly log: FastifyBaseLogger,
  ) {}

  // waitForConnect: false → a API sobe e vende mesmo com o RabbitMQ fora. O amqplib reconecta sozinho.
  async connect(): Promise<void> {
    const connection = await connect(this.url, {
      recovery: {
        waitForConnect: false,
        maxDelay: 5000,
        setup: async (model: ChannelModel) => {
          const channel = await model.createConfirmChannel()
          await channel.assertExchange(EXCHANGE, 'topic', { durable: true })

          channel.on('error', (error) => this.log.error(error, 'Erro no channel do RabbitMQ'))
          // mandatory: o broker devolve a mensagem que nenhuma fila quis (ex.: o worker nunca subiu)
          channel.on('return', (msg) => this.log.warn(`Nenhuma fila recebeu ${msg.fields.routingKey}`))

          this.channel = channel
        },
      },
    })

    connection.on('connect', () => this.log.info('RabbitMQ conectado'))
    connection.on('error', () => {}) // obrigatório ouvir; o disconnect abaixo já registra
    connection.on('disconnect', (error: Error) => {
      this.channel = null
      this.log.error(`RabbitMQ desconectado: ${error.message}`)
    })
  }

  // Só termina quando o broker confirma que guardou a mensagem (publisher confirm)
  async publish(routingKey: string, messageId: string, message: object): Promise<void> {
    const { channel } = this

    if (!channel) {
      throw new Error('RabbitMQ fora do ar')
    }

    await new Promise<void>((resolve, reject) => {
      channel.publish(
        EXCHANGE,
        routingKey,
        Buffer.from(JSON.stringify(message)),
        { persistent: true, mandatory: true, contentType: 'application/json', messageId },
        (error) => (error ? reject(error) : resolve()),
      )
    })

    this.log.info(`Publicado ${routingKey} (${messageId})`)
  }

  logFailure(error: unknown, messageId: string): void {
    this.log.error(error, `Mensagem ${messageId} não foi publicada`)
  }
}
