// Um sistema que não existia quando os cliques aconteceram: grupo novo, lê o log desde o início (replay).
// De novo do início? Outro nome de grupo: npm run demo:report -- relatorio-2
import { readClicks } from '../apps/clicks-worker/src/kafka.ts'

const groupId = process.argv[2] ?? 'relatorio'

const clicksByUser = new Map<string, number>()
let total = 0
let printed = 0

setInterval(() => {
  if (total === printed) return // nada novo desde a última linha
  printed = total

  const [user, clicks] = [...clicksByUser].sort((a, b) => b[1] - a[1])[0]!
  console.log(`[${groupId}] ${total} cliques lidos · ${clicksByUser.size} usuários · quem mais clicou: ${user} (${clicks})`)
}, 1000)

await readClicks(groupId, 'earliest', ({ userId }) => {
  clicksByUser.set(userId, (clicksByUser.get(userId) ?? 0) + 1)
  total++
})
