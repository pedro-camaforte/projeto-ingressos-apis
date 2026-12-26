// Papéis de quem usa o sistema. Carla é admin; Ana é user (compra ingressos).
export const Role = {
  ADMIN: 'admin',
  USER: 'user',
} as const

export type Role = (typeof Role)[keyof typeof Role]
