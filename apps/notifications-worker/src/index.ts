import { connect, type ChannelModel } from 'amqplib'
import { consumeEmails } from './emails.consumer.ts'
import { assertTopology } from './topology.ts'

const RABBITMQ_URL = process.env.RABBITMQ_URL ?? 'amqp://localhost'

// Este serviço não tem porta HTTP: ninguém chama ele. Ele só consome a fila.
const connection = await connect(RABBITMQ_URL, {
  recovery: {
    waitForConnect: false,
    maxDelay: 5000,
    // Roda a cada conexão, inclusive depois de uma queda
    setup: async (model: ChannelModel) => {
      const channel = await model.createChannel()
      channel.on('error', (error: Error) => console.error('Erro no channel:', error.message))

      await assertTopology(channel)
      await consumeEmails(channel)
    },
  },
})

connection.on('connect', () => console.log('notifications-worker esperando compras'))
connection.on('connect-failed', (error: Error) => console.error('Sem conexão com o RabbitMQ:', error.message || error))
connection.on('disconnect', () => console.error('RabbitMQ desconectado, tentando de novo'))
connection.on('error', () => {}) // obrigatório ouvir; o disconnect acima já registra
