import type { Channel } from 'amqplib'

export const EXCHANGE = 'ingressos'
export const QUEUE = 'emails'
export const DLQ = 'emails.dlq'

// Curto para caber na aula; em produção, seriam minutos ou horas
export const RETRY_DELAY_MS = 5_000
export const MAX_RETRY_DELAY_MS = 60_000
export const MAX_RETRIES = 3

// Cria tudo que o worker usa. Se já existir igual, não faz nada.
export const assertTopology = async (channel: Channel) => {
  await channel.assertExchange(EXCHANGE, 'topic', { durable: true })

  // Onde param as mensagens que falharam em todas as tentativas, para alguém olhar
  await channel.assertQueue(DLQ, { durable: true })

  // A fila é de quem consome: o worker escolhe o que quer receber
  await channel.assertQueue(QUEUE, {
    durable: true,
    deadLetterExchange: '', // a exchange padrão entrega na fila com o nome da routing key
    deadLetterRoutingKey: DLQ,
    arguments: {
      'x-queue-type': 'quorum', // o retry com espera só existe neste tipo de fila (RabbitMQ 4.3+)
      'x-delayed-retry-type': 'failed',
      'x-delayed-retry-min': RETRY_DELAY_MS, // a espera cresce a cada falha: 5 s, 10 s, 15 s
      'x-delayed-retry-max': MAX_RETRY_DELAY_MS, // até este teto. Sem ele, a espera não cresce
      'x-delivery-limit': MAX_RETRIES, // passou disso, vai para a DLQ
    },
  })
  await channel.bindQueue(QUEUE, EXCHANGE, 'purchase.created')
}
