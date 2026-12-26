// Cadastra eventos de demonstração pela própria API, como a Carla faria.
// Pode rodar de novo: o que já existe fica como está.
// Uso: npm run demo:data -w web (com a events-api e o venues-service no ar)
const API = 'http://localhost:3000'
const ALLIANZ = '01a25bc5-291f-7009-9b98-c68b2082fc73'
const VIBRA = '01a25bc5-291f-7bb8-9df5-810e567863b5'

let cookie = ''

async function call(method, path, body) {
  const response = await fetch(API + path, {
    method,
    headers: { cookie, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  })
  cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie
  const data = await response.json()
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${data.message}`)
  return data
}

// A Pista Premium e o Camarote vêm primeiro: o purchases.http usa essa ordem
const bigShow = { 'Pista Premium': 35000, Camarote: 90000, 'Cadeira Inferior Leste': 28000, 'Cadeira Inferior Oeste': 28000, 'Cadeira Superior Leste': 18000, 'Cadeira Superior Oeste': 18000 }
const smallShow = { 'Pista Premium': 22000, Camarote: 38000, 'Cadeira Inferior Leste': 16000, 'Cadeira Inferior Oeste': 16000, 'Arquibancada Norte': 9000 }

const events = [
  { artist: ['Banda Farol', 'rock'], name: 'Banda Farol: turnê Maré Alta', city: 'São Paulo', date: '2027-03-13T20:00:00-03:00', venueId: ALLIANZ, sectors: bigShow },
  { artist: ['Orquestra do Bixiga', 'samba'], name: 'Orquestra do Bixiga e convidados', city: 'São Paulo', date: '2027-02-20T19:30:00-03:00', venueId: VIBRA, sectors: smallShow },
  { artist: ['Lia Andrade', 'stand-up'], name: 'Lia Andrade: Reunião que podia ser e-mail', city: 'São Paulo', date: '2027-01-30T21:00:00-03:00', venueId: VIBRA, sectors: smallShow },
  { artist: ['Trio Serrano', 'forró'], name: 'Trio Serrano no Rio', city: 'Rio de Janeiro', date: '2027-04-17T20:00:00-03:00' },
  { artist: ['Clara Monteiro', 'MPB'], name: 'Clara Monteiro, voz e violão', city: 'Curitiba', date: '2027-05-08T20:30:00-03:00' },
]

await call('POST', '/auth/login', { email: 'carla@ingressos.com.br', password: 'sua-senha' })
const { data: existingEvents } = await call('GET', '/admin/events?limit=100')
const { data: existingArtists } = await call('GET', '/admin/artists?limit=100')

async function addSectors(event, sectors) {
  const existing = await call('GET', `/events/${event.slug}/sectors`)
  for (const [name, price] of Object.entries(sectors)) {
    if (!existing.some((sector) => sector.name === name)) await call('POST', `/admin/events/${event.id}/sectors`, { name, price })
  }
}

for (const { artist: [name, genre], sectors, ...data } of events) {
  let event = existingEvents.find((item) => item.name === data.name)

  if (!event) {
    const artist = existingArtists.find((item) => item.name === name) ?? await call('POST', '/admin/artists', { name, genre })
    event = await call('POST', '/admin/events', { ...data, artistId: artist.id })
  }

  if (sectors) await addSectors(event, sectors)
  console.log(`ok  ${event.name}`)
}

// O evento usado nas aulas ganha só os preços
const whindersson = existingEvents.find(({ slug }) => slug === 'whindersson-nunes-em-sao-paulo')
if (whindersson) {
  await addSectors(whindersson, bigShow)
  console.log(`ok  ${whindersson.name} (só os setores)`)
}
