import { z } from 'zod'

// ?page=2&limit=20. Na URL tudo é texto: o coerce converte para número.
export const PaginationQueryDto = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
export type PaginationQueryDto = z.infer<typeof PaginationQueryDto>

// Resposta paginada: os itens da página em data e as contas em pagination
export type Page<T> = {
  data: T[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export const toPage = <T>(data: T[], total: number, { page, limit }: PaginationQueryDto): Page<T> => ({
  data,
  pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
})

// O mesmo formato, para o response das rotas (Swagger)
export const PageResponseDto = <T extends z.ZodType>(item: T) => z.object({
  data: z.array(item),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number(),
  }),
})
