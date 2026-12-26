import type { Channel, ConsumeMessage } from 'amqplib'
import { PurchaseCreatedMessage, sendPurchaseEmail } from './purchase-email.ts'
import { DLQ, MAX_RETRIES, QUEUE, RETRY_DELAY_MS } from './topology.ts'

export const consumeEmails = async (channel: Channel) => {
  await channel.prefetch(10) // no máximo 10 mensagens sem ack por worker

  await channel.consume(QUEUE, async (msg) => {
    if (!msg) return

    const message = parseMessage(msg)

    if (!message) {
      console.error(`Mensagem inválida → ${DLQ}`)
      return channel.reject(msg, false) // false: não volta para a fila, vai direto para a DLQ
    }

    try {
      await sendPurchaseEmail(message)
      channel.ack(msg) // só aqui a mensagem sai da fila
      console.log(`E-mail enviado para ${message.buyer.email} (compra ${message.purchaseId})`)
    } catch (error) {
      logFailure(msg, error)
      // true: volta para a fila. O RabbitMQ conta a falha, segura a mensagem e entrega de novo.
      // Tem que ser reject: o nack não conta como falha, e a mensagem nunca chegaria na DLQ.
      channel.reject(msg, true)
    }
  })
}

// Formato errado: tentar de novo não resolve
const parseMessage = (msg: ConsumeMessage): PurchaseCreatedMessage | null => {
  try {
    return PurchaseCreatedMessage.parse(JSON.parse(msg.content.toString()))
  } catch {
    return null
  }
}

// O RabbitMQ manda no cabeçalho quantas vezes a mensagem já falhou
const logFailure = (msg: ConsumeMessage, error: unknown) => {
  const attempt = Number(msg.properties.headers?.['x-delivery-count'] ?? 0) + 1
  const next = attempt > MAX_RETRIES ? DLQ : `de novo em ${(RETRY_DELAY_MS * attempt) / 1000}s`

  console.error(`Tentativa ${attempt} falhou (${toText(error)}) → ${next}`)
}

// Conexão recusada chega sem message, só com o code (ECONNREFUSED)
const toText = (error: unknown) => {
  if (!(error instanceof Error)) return String(error)
  return error.message || (error as NodeJS.ErrnoException).code || error.name
}
