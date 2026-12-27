import { Producer, stringSerializers } from '@platformatic/kafka'
import type { FastifyBaseLogger } from 'fastify'
import { CLICKS_TOPIC, type ClickMessage } from './click.messages.ts'

// Publica no tópico. Não sabe quem lê, nem quantos leem.
export class ClicksProducer {
  private readonly producer

  constructor(
    brokers: string[],
    private readonly log: FastifyBaseLogger,
  ) {
    // Só conecta no primeiro envio: a API sobe e vende mesmo com o Kafka fora
    this.producer = new Producer({
      clientId: 'events-api',
      bootstrapBrokers: brokers,
      serializers: stringSerializers, // texto → bytes
      orderedSends: true, // mantém a ordem dos envios de cada partição, mesmo se um precisar repetir
    })
  }

  publish(click: ClickMessage): void {
    this.producer
      .send({
        messages: [{
          topic: CLICKS_TOPIC,
          key: click.userId, // mesmo usuário, mesma partição: os cliques dele ficam em ordem
          value: JSON.stringify(click),
        }],
      })
      .catch((error) => this.log.error(error, 'Clique não foi publicado'))
  }
}
