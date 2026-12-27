// Abertura da venda: a Ana clica normal, e um robô logado acelera. Os dois tentam comprar.
// Tudo passa pela events-api, como no site.
const API = 'http://localhost:3000'
const DURATION = 45 // segundos
const ROBOT_START = 2 // cliques por segundo
const ROBOT_LIMIT = 200
const DOUBLE_EVERY = 5 // segundos

type Sector = { id: string; name: string }
type Seat = { id: number; sector: string }

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const fail = (message: string): never => {
  console.error(message)
  process.exit(1)
}

const getJson = async <T>(path: string): Promise<T | null> => {
  const response = await fetch(`${API}${path}`).catch(() => fail('A events-api está no ar (npm run dev:events)?'))
  return response.ok ? (response.json() as Promise<T>) : null
}

// As contas do npm run db:seed. O token vem no cookie, como no navegador
const login = async (email: string): Promise<string> => {
  const response = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'sua-senha' }),
  })
  if (!response.ok) fail(`Login de ${email} falhou. Rode npm run db:seed`)
  return response.headers.getSetCookie()[0]!.split(';')[0]!
}

// O primeiro evento com ingresso à venda
const findSale = async () => {
  for (const { slug } of (await getJson<{ slug: string }[]>('/events')) ?? []) {
    const sectors = await getJson<Sector[]>(`/events/${slug}/sectors`)
    if (!sectors?.length) continue

    const layout = await getJson<{ seats: Seat[] }>(`/events/${slug}/seats`)
    const seats = layout?.seats.filter((seat) => seat.sector === sectors[0]!.name)
    if (seats?.length) return { slug, sector: sectors[0]!, seats }
  }
  return fail('Nenhum evento à venda. O venues está no ar (npm run dev:venues)? Os eventos têm setores?')
}

const sale = await findSale()
const ana = await login('ana@exemplo.com')
const robot = await login('robo@exemplo.com')

const click = async (cookie: string): Promise<number> => {
  const response = await fetch(`${API}/events/${sale.slug}/clicks`, { method: 'POST', headers: { cookie } })
  await response.arrayBuffer() // libera a conexão
  return response.status
}

// Um assento qualquer do setor
const buy = async (cookie: string): Promise<string> => {
  const seat = sale.seats[Math.floor(Math.random() * sale.seats.length)]!
  const response = await fetch(`${API}/events/${sale.slug}/purchases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie },
    body: JSON.stringify({ sectors: [{ id: sale.sector.id, seatIds: [seat.id] }] }),
  })
  await response.arrayBuffer()
  if (response.status === 201) return '201 comprou'
  if (response.status === 403) return '403 BLOQUEADO'
  return String(response.status)
}

// Espalha os cliques dentro do segundo
const clickFor1Second = (cookie: string, perSecond: number) => Promise.all(
  Array.from({ length: perSecond }, async (_, i) => {
    await sleep((i * 1000) / perSecond)
    return click(cookie).catch(() => 0)
  }),
)

console.log(`Venda aberta: ${sale.slug}\n`)

for (let second = 1; second <= DURATION; second++) {
  const speed = Math.min(ROBOT_START * 2 ** Math.floor((second - 1) / DOUBLE_EVERY), ROBOT_LIMIT)
  const buying = second % DOUBLE_EVERY === 0

  // A compra também conta como clique: no segundo da compra, um clique a menos
  const [purchases] = await Promise.all([
    buying ? Promise.all([buy(robot), buy(ana)]) : null,
    clickFor1Second(robot, buying ? speed - 1 : speed),
    clickFor1Second(ana, buying ? 0 : 1),
    sleep(1000),
  ])

  const result = purchases ? `  |  compra do robô: ${purchases[0].padEnd(13)}  compra da Ana: ${purchases[1]}` : ''
  console.log(`${String(second).padStart(2)}s  robô ${String(speed).padStart(3)}/s  Ana 1/s${result}`)
}
