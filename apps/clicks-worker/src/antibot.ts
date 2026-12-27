// Antibot: lê os MESMOS cliques do painel da Carla, em outro grupo, e avisa quem clica rápido demais.
import { Producer, stringSerializers } from '@platformatic/kafka'
import { BLOCKS_TOPIC, BROKERS, readClicks } from './kafka.ts'

const MAX_CLICKS = 20
const WINDOW_MS = 5000

const producer = new Producer({
  clientId: 'antibot',
  bootstrapBrokers: BROKERS,
  serializers: stringSerializers,
})

const recentClicks = new Map<string, number[]>() // usuário → horário dos últimos cliques
const suspects = new Set<string>()
const reported = new Set<string>()

console.log(`Antibot ligado: mais de ${MAX_CLICKS} cliques em ${WINDOW_MS / 1000} s, bloqueia`)

await readClicks('antibot', 'latest', async ({ userId, at }) => {
  // Janela deslizante: só contam os cliques dos últimos 5 segundos
  const now = Date.parse(at)
  const clicks = (recentClicks.get(userId) ?? []).filter((time) => time > now - WINDOW_MS)
  clicks.push(now)
  recentClicks.set(userId, clicks)

  // Ficou 5 segundos parado: a contagem recomeça do zero
  if (clicks.length === 1) {
    suspects.delete(userId)
    reported.delete(userId)
  }

  if (clicks.length >= MAX_CLICKS / 2 && !suspects.has(userId)) {
    suspects.add(userId)
    console.log(`  de olho   ${userId}: ${clicks.length} cliques em ${WINDOW_MS / 1000} s`)
  }

  if (clicks.length > MAX_CLICKS && !reported.has(userId)) {
    // O antibot não mexe no banco da API: publica o aviso, e a events-api bloqueia a conta
    await producer.send({
      messages: [{ topic: BLOCKS_TOPIC, key: userId, value: JSON.stringify({ userId, at }) }],
    })
    reported.add(userId)
    console.log(`✖ BLOQUEAR  ${userId}: ${clicks.length} cliques em ${WINDOW_MS / 1000} s`)
  }
})
