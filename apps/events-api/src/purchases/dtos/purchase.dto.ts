import { z } from 'zod'

const SelectedSectorDto = z.object({
  id: z.uuid(),
  seatIds: z.array(z.int32().positive()).min(1),
})
export type SelectedSector = z.infer<typeof SelectedSectorDto>

// Os assentos, agrupados por setor: o preço vem do banco e o comprador vem do token
export const PurchaseRequestDto = z.object({
  sectors: z.array(SelectedSectorDto).min(1)
    .refine((sectors) => sectors.flatMap(({ seatIds }) => seatIds).length <= 6, 'No máximo 6 assentos por compra')
    .refine((sectors) => {
      const ids = sectors.flatMap(({ seatIds }) => seatIds)
      return new Set(ids).size === ids.length
    }, 'Assento repetido'),
})

export const PurchaseResponseDto = z.object({
  id: z.uuid(),
  purchasedAt: z.string(),
  tickets: z.array(z.object({
    id: z.uuid(),
    seatId: z.number(),
    sector: z.string(),
    row: z.string(),
    number: z.number(),
    price: z.number(),
  })),
})
export type PurchaseResponseDto = z.infer<typeof PurchaseResponseDto>
