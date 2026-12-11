import type { Layout, Seat } from './gen/venues.ts'

// Os layouts ficam em memória: o foco da aula é o gRPC, não o banco do venues.
// Um local fictício: 8 setores com 25 fileiras cada.
const buildStadium = (venueId: string, name: string, totalSeats: number): Layout => {
  const sectors = ['Cadeira Inferior Leste', 'Cadeira Inferior Oeste', 'Cadeira Superior Leste', 'Cadeira Superior Oeste',
    'Arquibancada Norte', 'Arquibancada Sul', 'Camarote', 'Pista Premium']
  const perSector = totalSeats / sectors.length
  const perRow = perSector / 25
  const seats: Seat[] = []

  sectors.forEach((sector, s) => {
    for (let i = 0; i < perSector; i++) {
      const row = Math.floor(i / perRow)
      const number = (i % perRow) + 1
      const accessible = i % 50 === 0

      seats.push({
        id: seats.length + 1,
        sector,
        row: String.fromCharCode(65 + row), // A, B, C...
        number,
        category: accessible ? 'PCD' : i % 7 === 0 ? 'MEIA' : 'INTEIRA',
        x: s * 1000 + number * 12 + 0.5,
        y: row * 14 + 0.25,
        accessible,
      })
    }
  })

  return { venueId, name, seats }
}

// Os ids são UUID v7 fixos: um id novo a cada subida quebraria os eventos que já apontam para o local
export const ALLIANZ_PARQUE_ID = '01a25bc5-291f-7009-9b98-c68b2082fc73'
export const VIBRA_SAO_PAULO_ID = '01a25bc5-291f-7bb8-9df5-810e567863b5'

export const layouts = new Map<string, Layout>([
  [ALLIANZ_PARQUE_ID, buildStadium(ALLIANZ_PARQUE_ID, 'Allianz Parque', 10_000)],
  [VIBRA_SAO_PAULO_ID, buildStadium(VIBRA_SAO_PAULO_ID, 'Vibra São Paulo', 2_000)],
])
