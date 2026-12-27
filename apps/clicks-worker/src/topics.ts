// Cria os tópicos. Pode rodar de novo: o que já existe fica como está.
import { Admin } from '@platformatic/kafka'
import { BLOCKS_TOPIC, BROKERS, CLICKS_TOPIC } from './kafka.ts'

const admin = new Admin({ clientId: 'admin', bootstrapBrokers: BROKERS })
const existing = await admin.listTopics()

for (const topic of [CLICKS_TOPIC, BLOCKS_TOPIC]) {
  if (existing.includes(topic)) {
    console.log(`Tópico "${topic}" já existe`)
    continue
  }

  // 3 partições: até 3 instâncias do mesmo grupo dividem o trabalho
  // 1 réplica: só temos um broker. Em produção, 3
  await admin.createTopics({ topics: [topic], partitions: 3, replicas: 1 })
  console.log(`Tópico "${topic}" criado com 3 partições`)
}

await admin.close()
