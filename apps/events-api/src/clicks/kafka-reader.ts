import { setTimeout as sleep } from 'node:timers/promises'
import { Consumer, stringDeserializers } from '@platformatic/kafka'
import type { FastifyBaseLogger } from 'fastify'

const RETRY_MS = 5000

type ReaderOptions = {
  brokers: string[]
  topic: string
  groupId: string
  from: 'committed' | 'latest' // de onde o grupo parou, ou só o que chegar a partir de agora
  log: FastifyBaseLogger
}

// Lê um tópico para sempre, em segundo plano. Com o Kafka fora, a API continua no ar e ele tenta de novo.
export const readTopic = async ({ brokers, topic, groupId, from, log }: ReaderOptions, onMessage: (message: unknown) => void | Promise<void>) => {
  let warned = false

  while (true) {
    const consumer = new Consumer({
      groupId,
      clientId: 'events-api',
      bootstrapBrokers: brokers,
      deserializers: stringDeserializers, // bytes → texto
      sessionTimeout: 10_000,
    })

    try {
      const stream = await consumer.consume({
        topics: [topic],
        mode: from,
        fallbackMode: from === 'committed' ? 'earliest' : 'latest', // grupo novo, sem offset salvo
        autocommit: false,
        maxWaitTime: 250,
      })
      log.info(`Lendo o tópico ${topic}`)
      warned = false

      for await (const message of stream) {
        await onMessage(JSON.parse(message.value))
        if (from === 'committed') await message.commit() // só depois de tratar
      }
    } catch (error) {
      if (!warned) log.warn(`Tópico ${topic} indisponível, tentando de novo: ${(error as Error).message}`)
      warned = true
    }

    await consumer.close(true).catch(() => {})
    await sleep(RETRY_MS)
  }
}
