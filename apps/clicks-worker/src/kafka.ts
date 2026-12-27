import { Consumer, stringDeserializers } from '@platformatic/kafka'

export const BROKERS = (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(',')
export const CLICKS_TOPIC = 'cliques'
export const BLOCKS_TOPIC = 'bloqueios'

export type ClickMessage = {
  userId: string
  event: string
  at: string
}

// Chama onClick para cada clique, um por vez, para sempre. Cada grupo tem o seu próprio offset.
export const readClicks = async (
  groupId: string,
  startAt: 'earliest' | 'latest',
  onClick: (click: ClickMessage) => void | Promise<void>,
) => {
  const consumer = new Consumer({
    groupId,
    clientId: groupId,
    bootstrapBrokers: BROKERS,
    deserializers: stringDeserializers, // bytes → texto
    sessionTimeout: 10_000, // caiu sem avisar? o Kafka percebe em 10 s
  })

  const stream = await consumer.consume({
    topics: [CLICKS_TOPIC],
    mode: 'committed', // continua de onde o grupo parou
    fallbackMode: startAt, // grupo novo, sem offset salvo: começa daqui
    autocommit: true, // salva o offset sozinho
    maxWaitTime: 500,
  })

  // Ctrl+C: salva o offset e sai do grupo
  process.once('SIGINT', async () => {
    await stream.close()
    await consumer.close()
    process.exit(0)
  })

  for await (const { value } of stream) {
    await onClick(JSON.parse(value)) // texto → objeto
  }
}
